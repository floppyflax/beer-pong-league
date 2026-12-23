import { beforeEach, describe, expect, it } from 'vitest';
import type { GroupView, InvitationView, PlayerView } from '../src/groups';
import {
  type Band,
  createBand,
  historyOf,
  newGameId,
  openApp,
  padelSet,
  type Phone,
  pointsIn,
  refused,
  takeSeat,
} from './phone';

let band: Band;
beforeEach(async () => {
  band = await createBand(['Bob', 'Chloé', 'Dan']);
});

const read = async (phone: Phone, path: string) => (await phone.get<GroupView>(path)).body;
const namesIn = async (phone: Phone, path: string) =>
  (await read(phone, path)).players.map(({ name }) => name);

describe('creating a group', () => {
  it('starts with its creator, as admin', async () => {
    const ana = await openApp();
    const { status, body } = await ana.post<GroupView>('/groups', {
      name: ' Padel du mardi ',
      playerName: 'Ana',
    });

    expect(status).toBe(201);
    expect(body).toEqual({
      id: expect.any(String),
      name: 'Padel du mardi',
      inviteToken: expect.stringMatching(/^[0-9a-f]{32}$/),
      me: { id: body.players[0].id, role: 'admin' },
      players: [{ id: expect.any(String), name: 'Ana', role: 'admin', hasApp: true }],
      sheets: [],
    });
  });

  it.each([
    ['only spaces', '   '],
    ['41 characters', 'x'.repeat(41)],
    ['only hyphens', '--'],
    ['missing', undefined],
  ])('refuses a name: %s', async (_, name) => {
    const { ana, path } = band;
    const impossible = refused(422, 'impossible-name');

    expect(await ana.post('/groups', { name, playerName: 'Ana' })).toEqual(impossible);
    expect(await ana.post('/groups', { name: 'Bureau', playerName: name })).toEqual(impossible);
    expect(await ana.post(`${path}/players`, { name })).toEqual(impossible);
    expect(await ana.post(`${path}/sheets`, { name, winBy: 'order' })).toEqual(impossible);
    expect((await ana.get<{ groups: unknown[] }>('/groups')).body.groups).toHaveLength(1);
  });

  it('accepts a name of 40 characters', async () => {
    const { status } = await band.ana.post('/groups', { name: 'x'.repeat(40), playerName: 'Ana' });
    expect(status).toBe(201);
  });
});

describe('adding a player without the app', () => {
  it('lets them appear in a game and in the ranking', async () => {
    const { ana, path } = band;
    await ana.put(
      `${path}/games/${newGameId()}`,
      padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [6, 4]),
    );

    expect(await pointsIn(ana, band)).toEqual({ Ana: 1016, Bob: 1016, Chloé: 984, Dan: 984 });
    expect((await read(ana, path)).players).toContainEqual({
      id: band.ids.Bob,
      name: 'Bob',
      role: 'member',
      hasApp: false,
    });
  });

  it('is open to every member', async () => {
    const bob = await takeSeat(band, 'Bob');
    const { status, body } = await bob.post<PlayerView>(`${band.path}/players`, { name: 'Eva' });
    expect([status, body.name]).toEqual([201, 'Eva']);
  });

  it('refuses a name already taken, and says whose it is', async () => {
    expect(await band.ana.post(`${band.path}/players`, { name: 'chloe' })).toEqual({
      status: 409,
      body: { reason: 'name-taken', existing: { id: band.ids.Chloé, name: 'Chloé' } },
    });
  });
});

describe('renaming a player', () => {
  it('keeps the games and the points', async () => {
    const { ana, path, ids } = band;
    await ana.put(
      `${path}/games/${newGameId()}`,
      padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [6, 4]),
    );

    const { status } = await ana.patch(`${path}/players/${ids.Bob}`, { name: 'Bobby' });

    expect(status).toBe(200);
    expect(await namesIn(ana, path)).toContain('Bobby');
    expect((await pointsIn(ana, band)).Bob).toBe(1016);
  });

  it('is open to every member for a player without the app', async () => {
    const bob = await takeSeat(band, 'Bob');
    const { status } = await bob.patch(`${band.path}/players/${band.ids.Dan}`, { name: 'Daniel' });
    expect(status).toBe(200);
  });

  it('is kept to oneself and the admin for a player with the app', async () => {
    const { ana, path, ids } = band;
    const bob = await takeSeat(band, 'Bob');
    const chloe = await takeSeat(band, 'Chloé');

    expect(await bob.patch(`${path}/players/${ids.Ana}`, { name: 'Nana' })).toEqual(
      refused(403, 'admin-only'),
    );
    expect(await bob.patch(`${path}/players/${ids.Chloé}`, { name: 'Clo' })).toEqual(
      refused(403, 'admin-only'),
    );
    expect((await chloe.patch(`${path}/players/${ids.Chloé}`, { name: 'Clo' })).status).toBe(200);
    expect((await ana.patch(`${path}/players/${ids.Bob}`, { name: 'BOB' })).status).toBe(200);
    expect(await namesIn(ana, path)).toEqual(['Ana', 'BOB', 'Clo', 'Dan']);
  });

  it('refuses the name of someone else', async () => {
    const { ana, path, ids } = band;
    expect(await ana.patch(`${path}/players/${ids.Bob}`, { name: 'DAN' })).toEqual({
      status: 409,
      body: { reason: 'name-taken', existing: { id: ids.Dan, name: 'Dan' } },
    });
  });
});

describe('joining with the link', () => {
  it('gives a player back their games and points', async () => {
    const { ana, path, ids, invitation } = band;
    for (let i = 0; i < 5; i += 1) {
      await ana.put(
        `${path}/games/${newGameId()}`,
        padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [6, 4]),
      );
    }
    const points = await pointsIn(ana, band);

    const bob = await openApp();
    const { status, body } = await bob.post<GroupView>(invitation, { playerId: ids.Bob });

    expect([status, body.me]).toEqual([200, { id: ids.Bob, role: 'member' }]);
    expect((await historyOf(bob, path)).games).toHaveLength(5);
    expect(await pointsIn(bob, band)).toEqual(points);
    expect((await read(ana, path)).players.find(({ id }) => id === ids.Bob)?.hasApp).toBe(true);
  });

  it('lets a newcomer in under a new name', async () => {
    const eva = await openApp();
    const { status, body } = await eva.post<GroupView>(band.invitation, { playerName: 'Eva' });

    expect(status).toBe(200);
    expect(body.players).toContainEqual({ ...body.me, name: 'Eva', hasApp: true });
    expect(await namesIn(band.ana, band.path)).toEqual(['Ana', 'Bob', 'Chloé', 'Dan', 'Eva']);
  });

  it('refuses a newcomer under a name already taken', async () => {
    const eva = await openApp();
    expect(await eva.post(band.invitation, { playerName: 'bob' })).toEqual({
      status: 409,
      body: { reason: 'name-taken', existing: { id: band.ids.Bob, name: 'Bob' } },
    });
    expect(await eva.get(band.path)).toEqual(refused(404, 'unknown-group'));
  });

  it('shows the name of the group and the free seats, nothing else', async () => {
    await takeSeat(band, 'Chloé');
    const eva = await openApp();

    expect(await eva.get<InvitationView>(band.invitation)).toEqual({
      status: 200,
      body: {
        groupName: 'Padel du mardi',
        freeSeats: [
          { id: band.ids.Bob, name: 'Bob' },
          { id: band.ids.Dan, name: 'Dan' },
        ],
        joinedGroupId: null,
      },
    });
  });

  it('gives a seat to one person only, even when two ask at once', async () => {
    const phones = await Promise.all([openApp(), openApp()]);
    const answers = await Promise.all(
      phones.map((phone) => phone.post(band.invitation, { playerId: band.ids.Bob })),
    );

    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(answers).toContainEqual(refused(409, 'seat-taken'));
    const inside = await Promise.all(phones.map((phone) => phone.get(band.path)));
    expect(inside.map(({ status }) => status).sort()).toEqual([200, 404]);
  });

  it('lets a phone in once when it asks twice at the same time', async () => {
    const { ana, path, ids, invitation } = band;
    for (const request of [{ playerId: ids.Bob }, { playerName: 'Eva' }]) {
      const phone = await openApp();
      const answers = await Promise.all([1, 2].map(() => phone.post<GroupView>(invitation, request)));
      expect(answers.map(({ status }) => status)).toEqual([200, 200]);
      expect(answers[0].body.me).toEqual(answers[1].body.me);
    }
    expect(await namesIn(ana, path)).toEqual(['Ana', 'Bob', 'Chloé', 'Dan', 'Eva']);
  });

  it('refuses the seat of the admin', async () => {
    const eva = await openApp();
    expect(await eva.post(band.invitation, { playerId: band.ids.Ana })).toEqual(
      refused(409, 'seat-taken'),
    );
  });

  it('brings a member back in the group, without a second player', async () => {
    const { ana, path, ids, invitation } = band;
    const before = await namesIn(ana, path);

    const seen = await ana.get<InvitationView>(invitation);
    const again = await ana.post<GroupView>(invitation, { playerName: 'Ana bis' });
    const asBob = await ana.post<GroupView>(invitation, { playerId: ids.Bob });

    expect(seen.body.joinedGroupId).toBe(path.replace('/groups/', ''));
    for (const { status, body } of [again, asBob]) {
      expect([status, body.me]).toEqual([200, { id: ids.Ana, role: 'admin' }]);
    }
    expect(await namesIn(ana, path)).toEqual(before);
    expect((await read(ana, path)).players.find(({ id }) => id === ids.Bob)?.hasApp).toBe(false);
  });

  it('refuses a player who is not in the group, and an empty request', async () => {
    const other = await createBand(['Zoé']);
    const eva = await openApp();
    expect(await eva.post(band.invitation, { playerId: other.ids.Zoé })).toEqual(
      refused(404, 'unknown-player'),
    );
    expect(await eva.post(band.invitation, {})).toEqual(refused(400, 'invalid-request'));
  });

  it('refuses a link that does not exist', async () => {
    const eva = await openApp();
    expect(await eva.get('/invitations/nope')).toEqual(refused(404, 'invalid-link'));
    expect(await eva.post('/invitations/nope', { playerName: 'Eva' })).toEqual(
      refused(404, 'invalid-link'),
    );
  });
});

describe('running a group', () => {
  it('frees a seat: the old phone is out, the new one finds everything back', async () => {
    const { ana, path, ids, invitation } = band;
    const oldPhone = await takeSeat(band, 'Bob');
    await oldPhone.put(
      `${path}/games/${newGameId()}`,
      padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [6, 4]),
    );

    expect((await ana.post(`${path}/players/${ids.Bob}/release`)).status).toBe(200);

    expect(await oldPhone.get(path)).toEqual(refused(404, 'unknown-group'));
    const newPhone = await openApp();
    await newPhone.post(invitation, { playerId: ids.Bob });
    expect((await pointsIn(newPhone, band)).Bob).toBe(1016);
    const [game] = (await historyOf(newPhone, path)).games;
    expect(game.recordedBy).toBe(ids.Bob);
  });

  it('replaces the link: the old one is refused, members stay in', async () => {
    const { ana, path, invitation } = band;
    const bob = await takeSeat(band, 'Bob');

    const { body } = await ana.post<{ inviteToken: string }>(`${path}/invitation`);

    const eva = await openApp();
    expect(await eva.get(invitation)).toEqual(refused(404, 'invalid-link'));
    expect(await eva.post(invitation, { playerName: 'Eva' })).toEqual(refused(404, 'invalid-link'));
    expect((await bob.get(path)).status).toBe(200);
    expect((await eva.get(`/invitations/${body.inviteToken}`)).status).toBe(200);
    expect((await read(bob, path)).inviteToken).toBe(body.inviteToken);
  });

  it('is kept to the admin', async () => {
    const { ana, path, ids, invitation } = band;
    const bob = await takeSeat(band, 'Bob');
    const chloe = await takeSeat(band, 'Chloé');
    const adminOnly = refused(403, 'admin-only');

    expect(await bob.post(`${path}/invitation`)).toEqual(adminOnly);
    expect(await bob.post(`${path}/players/${ids.Chloé}/release`)).toEqual(adminOnly);

    expect((await chloe.get(path)).status).toBe(200);
    expect((await ana.get(invitation)).status).toBe(200);
  });

  it('always keeps an admin', async () => {
    const { ana, path, ids } = band;
    expect(await ana.post(`${path}/players/${ids.Ana}/release`)).toEqual(
      refused(409, 'admin-keeps-seat'),
    );
    expect((await read(ana, path)).me.role).toBe('admin');
  });
});

describe('creating a game', () => {
  it('opens it to the whole group, and to no other', async () => {
    const { ana, path, ids } = band;
    const bob = await takeSeat(band, 'Bob');
    const sheet = await ana.post<{ id: string }>(`${path}/sheets`, {
      name: 'Lancer de tongs',
      winBy: 'highest-score',
    });

    const recorded = await bob.put(`${path}/games/${newGameId()}`, {
      sheetId: sheet.body.id,
      playedAt: '2026-01-06T19:00:00Z',
      entry: { kind: 'score', sides: [[ids.Ana], [ids.Bob]], scores: [3, 7] },
    });

    expect([sheet.status, recorded.status]).toEqual([201, 201]);
    expect((await read(bob, path)).sheets).toEqual([sheet.body]);
    expect(await pointsIn(ana, band, sheet.body.id)).toEqual({ Ana: 984, Bob: 1016 });
    const other = await createBand([]);
    expect((await read(other.ana, other.path)).sheets).toEqual([]);
  });

  it('creates one game when two members create it at once', async () => {
    const { ana, path } = band;
    const bob = await takeSeat(band, 'Bob');

    const answers = await Promise.all([
      ana.post<{ id: string; name: string }>(`${path}/sheets`, { name: 'Baby-foot', winBy: 'order' }),
      bob.post<{ id: string; name: string }>(`${path}/sheets`, { name: 'baby foot', winBy: 'order' }),
    ]);

    const [created, late] = [...answers].sort((a, b) => a.status - b.status);
    const { sheets } = await read(ana, path);
    expect(sheets).toEqual([created.body]);
    expect([created.status, late]).toEqual([
      201,
      {
        status: 409,
        body: { reason: 'name-taken', existing: { id: created.body.id, name: created.body.name } },
      },
    ]);
  });

  it('refuses the name of a ready game', async () => {
    expect(await band.ana.post(`${band.path}/sheets`, { name: 'PADEL', winBy: 'order' })).toEqual({
      status: 409,
      body: { reason: 'name-taken', existing: { id: 'padel', name: 'Padel' } },
    });
  });

  it('refuses an unknown way to win', async () => {
    expect(await band.ana.post(`${band.path}/sheets`, { name: 'Dés', winBy: 'luck' })).toEqual(
      refused(400, 'invalid-request'),
    );
  });
});
