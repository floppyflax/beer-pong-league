import { type GameSheet, nameKey } from '@elofight/shared/games/sheets';
import { Hono } from 'hono';
import { groupBody, joinBody, playerBody, readBody, sheetBody } from './body';
import { findMember, type InGroup, type Member, requireAdmin, type Role } from './member';
import { Refusal } from './refusal';
import type { SignedIn } from './session';
import { addSheet, readSheets } from './sheets';

export interface PlayerView {
  id: string;
  name: string;
  role: Role;
  /** Someone plays as them on their own phone. */
  hasApp: boolean;
}

/** All the app needs to open a group. */
export interface GroupView {
  id: string;
  name: string;
  inviteToken: string;
  me: { id: string; role: Role };
  players: PlayerView[];
  sheets: GameSheet[];
}

/** What the link shows before joining. */
export interface InvitationView {
  groupName: string;
  /** Players without the app: one of them may be the person holding the phone. */
  freeSeats: { id: string; name: string }[];
  /** Set when this phone is already in the group. */
  joinedGroupId: string | null;
}

interface PlayerRow {
  id: string;
  name: string;
  role: Role;
  user_id: string | null;
}

const toPlayerView = ({ id, name, role, user_id }: PlayerRow): PlayerView => ({
  id,
  name,
  role,
  hasApp: user_id !== null,
});

const now = () => new Date().toISOString();

/** 128 random bits: a link is passed on, never typed or guessed. */
const newInviteToken = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

const readPlayers = async (db: D1Database, groupId: string): Promise<PlayerRow[]> => {
  const { results } = await db
    .prepare('SELECT id, name, role, user_id FROM players WHERE group_id = ? ORDER BY name_key')
    .bind(groupId)
    .all<PlayerRow>();
  return results;
};

const readPlayer = async (db: D1Database, groupId: string, id: string): Promise<PlayerRow> => {
  const player = await db
    .prepare('SELECT id, name, role, user_id FROM players WHERE group_id = ? AND id = ?')
    .bind(groupId, id)
    .first<PlayerRow>();
  if (!player) throw new Refusal('unknown-player');
  return player;
};

const readGroup = async (db: D1Database, member: Member): Promise<GroupView> => {
  const { groupId } = member;
  const [group, players, sheets] = await Promise.all([
    db
      .prepare('SELECT id, name, invite_token FROM groups WHERE id = ?')
      .bind(groupId)
      .first<{ id: string; name: string; invite_token: string }>(),
    readPlayers(db, groupId),
    readSheets(db, groupId),
  ]);
  if (!group) throw new Refusal('unknown-group');
  return {
    id: group.id,
    name: group.name,
    inviteToken: group.invite_token,
    me: { id: member.playerId, role: member.role },
    players: players.map(toPlayerView),
    sheets,
  };
};

const nameTaken = async (db: D1Database, groupId: string, name: string): Promise<Refusal> => {
  const owner = await db
    .prepare('SELECT id, name FROM players WHERE group_id = ? AND name_key = ?')
    .bind(groupId, nameKey(name))
    .first<{ id: string; name: string }>();
  return new Refusal('name-taken', owner ?? undefined);
};

const insertPlayer = (
  db: D1Database,
  player: { id: string; groupId: string; name: string; userId: string | null; role: Role },
) =>
  db
    .prepare(
      `INSERT INTO players (id, group_id, name, name_key, user_id, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    )
    .bind(
      player.id,
      player.groupId,
      player.name,
      nameKey(player.name),
      player.userId,
      player.role,
      now(),
    );

/** /groups: the groups of this phone, and a new one. */
export const groups = new Hono<SignedIn>()
  .get('/', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT groups.id, groups.name FROM players JOIN groups ON groups.id = players.group_id
       WHERE players.user_id = ? ORDER BY groups.name, groups.created_at`,
    )
      .bind(c.var.userId)
      .all<{ id: string; name: string }>();
    return c.json({ groups: results });
  })
  .post('/', async (c) => {
    const { name, playerName } = await readBody(c, groupBody);
    const member: Member = {
      groupId: crypto.randomUUID(),
      playerId: crypto.randomUUID(),
      role: 'admin',
    };
    await c.env.DB.batch([
      c.env.DB.prepare(
        'INSERT INTO groups (id, name, invite_token, created_at) VALUES (?, ?, ?, ?)',
      ).bind(member.groupId, name, newInviteToken(), now()),
      insertPlayer(c.env.DB, {
        id: member.playerId,
        groupId: member.groupId,
        name: playerName,
        userId: c.var.userId,
        role: member.role,
      }),
    ]);
    return c.json(await readGroup(c.env.DB, member), 201);
  });

const readInvitation = async (db: D1Database, token: string) => {
  const group = await db
    .prepare('SELECT id, name FROM groups WHERE invite_token = ?')
    .bind(token)
    .first<{ id: string; name: string }>();
  if (!group) throw new Refusal('invalid-link');
  return group;
};

/** /invitations: the private link of a group. */
export const invitations = new Hono<SignedIn>()
  .get('/:token', async (c) => {
    const group = await readInvitation(c.env.DB, c.req.param('token'));
    const [players, member] = await Promise.all([
      readPlayers(c.env.DB, group.id),
      findMember(c.env.DB, group.id, c.var.userId),
    ]);
    return c.json<InvitationView>({
      groupName: group.name,
      freeSeats: players
        .filter(({ user_id }) => user_id === null)
        .map(({ id, name }) => ({ id, name })),
      joinedGroupId: member && group.id,
    });
  })
  .post('/:token', async (c) => {
    const { DB } = c.env;
    const { userId } = c.var;
    const { playerId, playerName } = await readBody(c, joinBody);
    const { id: groupId } = await readInvitation(DB, c.req.param('token'));

    const already = await findMember(DB, groupId, userId);
    if (already) return c.json(await readGroup(DB, already));

    if (playerId !== undefined) {
      // One write, nothing read before: two people cannot both get the seat.
      await DB.prepare(
        'UPDATE OR IGNORE players SET user_id = ? WHERE group_id = ? AND id = ? AND user_id IS NULL',
      )
        .bind(userId, groupId, playerId)
        .run();
    } else if (playerName !== undefined) {
      const id = crypto.randomUUID();
      await insertPlayer(DB, { id, groupId, name: playerName, userId, role: 'member' }).run();
    } else {
      throw new Refusal('invalid-request');
    }

    // Also true for a phone that asked twice at once, and got in with its other request.
    const member = await findMember(DB, groupId, userId);
    if (member) return c.json(await readGroup(DB, member));
    if (playerName !== undefined && playerId === undefined) {
      throw await nameTaken(DB, groupId, playerName);
    }
    await readPlayer(DB, groupId, playerId ?? '');
    throw new Refusal('seat-taken');
  });

/** /groups/:groupId, behind `requireMember`. */
export const group = new Hono<InGroup>()
  .get('/', async (c) => c.json(await readGroup(c.env.DB, c.var.member)))
  .post('/players', async (c) => {
    const { groupId } = c.var.member;
    const { name } = await readBody(c, playerBody);
    const id = crypto.randomUUID();
    const { meta } = await insertPlayer(c.env.DB, {
      id,
      groupId,
      name,
      userId: null,
      role: 'member',
    }).run();
    if (meta.changes === 0) throw await nameTaken(c.env.DB, groupId, name);
    return c.json(toPlayerView(await readPlayer(c.env.DB, groupId, id)), 201);
  })
  .patch('/players/:playerId', async (c) => {
    const { groupId, playerId: myId, role } = c.var.member;
    const { name } = await readBody(c, playerBody);
    const player = await readPlayer(c.env.DB, groupId, c.req.param('playerId'));
    if (player.user_id !== null && player.id !== myId && role !== 'admin') {
      throw new Refusal('admin-only');
    }

    const { meta } = await c.env.DB.prepare(
      'UPDATE OR IGNORE players SET name = ?, name_key = ? WHERE group_id = ? AND id = ?',
    )
      .bind(name, nameKey(name), groupId, player.id)
      .run();
    if (meta.changes === 0) throw await nameTaken(c.env.DB, groupId, name);
    return c.json(toPlayerView({ ...player, name }));
  })
  .post('/players/:playerId/release', requireAdmin, async (c) => {
    const { groupId, playerId: myId } = c.var.member;
    const player = await readPlayer(c.env.DB, groupId, c.req.param('playerId'));
    if (player.id === myId) throw new Refusal('admin-keeps-seat');
    await c.env.DB.prepare('UPDATE players SET user_id = NULL WHERE group_id = ? AND id = ?')
      .bind(groupId, player.id)
      .run();
    return c.json(toPlayerView({ ...player, user_id: null }));
  })
  .post('/invitation', requireAdmin, async (c) => {
    const inviteToken = newInviteToken();
    await c.env.DB.prepare('UPDATE groups SET invite_token = ? WHERE id = ?')
      .bind(inviteToken, c.var.member.groupId)
      .run();
    return c.json({ inviteToken });
  })
  .post('/sheets', async (c) => {
    const game = await readBody(c, sheetBody);
    return c.json(await addSheet(c.env.DB, c.var.member.groupId, game), 201);
  });
