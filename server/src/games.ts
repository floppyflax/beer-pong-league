import { type PlayedGame, rankGames } from '@elofight/shared/games/ranking';
import { type GameDetail, type Side, toResult } from '@elofight/shared/games/result';
import { rankSeasons, seasonDates, seasonNumber } from '@elofight/shared/games/seasons';
import { findSheet } from '@elofight/shared/games/sheets';
import { type Context, Hono } from 'hono';
import { gameBody, gameId, readBody } from './body';
import type { InGroup, Member } from './member';
import { Refusal } from './refusal';
import { readSheets } from './sheets';

const PAGE = 50;

export interface GameView {
  id: string;
  sheetId: string;
  title: string | null;
  playedAt: string;
  status: PlayedGame['status'];
  sides: Side[];
  detail: GameDetail | null;
  /** Player who recorded it. */
  recordedBy: string;
  removedAt: string | null;
}

interface GameRow {
  id: string;
  sheet_id: string;
  title: string | null;
  played_at: string;
  status: PlayedGame['status'];
  sides: string;
  detail: string | null;
  recorded_by: string;
  removed_at: string | null;
}

const COLUMNS =
  'id, sheet_id, title, played_at, status, sides, detail, recorded_by, removed_at';

const toGameView = (row: GameRow): GameView => ({
  id: row.id,
  sheetId: row.sheet_id,
  title: row.title,
  playedAt: row.played_at,
  status: row.status,
  sides: JSON.parse(row.sides) as Side[],
  detail: row.detail === null ? null : (JSON.parse(row.detail) as GameDetail),
  recordedBy: row.recorded_by,
  removedAt: row.removed_at,
});

const readGame = async (db: D1Database, groupId: string, id: string): Promise<GameView> => {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM games WHERE group_id = ? AND id = ?`)
    .bind(groupId, id)
    .first<GameRow>();
  if (!row) throw new Refusal('unknown-game');
  return toGameView(row);
};

/** A game this person may change: they recorded it, or they run the group. */
const readOwnGame = async (
  db: D1Database,
  { groupId, playerId, role }: Member,
  id: string,
): Promise<GameView> => {
  const game = await readGame(db, groupId, id);
  if (game.recordedBy !== playerId && role !== 'admin') throw new Refusal('author-or-admin-only');
  return game;
};

/** Read what a phone entered and work out the places here, never on the phone. */
const readEntry = async (c: Context<InGroup>) => {
  const { groupId } = c.var.member;
  const { sheetId, title, playedAt, entry } = await readBody(c, gameBody);

  const sheet = findSheet(sheetId, await readSheets(c.env.DB, groupId));
  if (!sheet) throw new Refusal('unknown-sheet');
  const outcome = toResult(sheet, entry);
  if (!outcome.ok) throw new Refusal(outcome.reason);

  const { sides, detail } = outcome.result;
  const playerIds = sides.flatMap((side) => side.playerIds);
  const known = await c.env.DB.prepare(
    'SELECT COUNT(*) AS count FROM players WHERE group_id = ? AND id IN (SELECT value FROM json_each(?))',
  )
    .bind(groupId, JSON.stringify(playerIds))
    .first<number>('count');
  if (known !== playerIds.length) throw new Refusal('unknown-player');

  return {
    sheetId,
    title: title ?? null,
    playedAt,
    sides: JSON.stringify(sides),
    detail: detail ? JSON.stringify(detail) : null,
  };
};

/** The levels and the seasons of a game, worked out again from everything the group played. */
const readRanking = async (c: Context<InGroup>, sheetId: string) => {
  const { groupId } = c.var.member;
  if (!findSheet(sheetId, await readSheets(c.env.DB, groupId))) {
    throw new Refusal('unknown-sheet');
  }

  const { results } = await c.env.DB.prepare(
    `SELECT ${COLUMNS} FROM games WHERE group_id = ? AND sheet_id = ? AND removed_at IS NULL`,
  )
    .bind(groupId, sheetId)
    .all<GameRow>();
  const played = results.map((row): PlayedGame => {
    const { title, detail, ...game } = toGameView(row);
    return { ...game, title: title ?? undefined, detail: detail ?? undefined };
  });
  const createdAt = await c.env.DB.prepare('SELECT created_at FROM groups WHERE id = ?')
    .bind(groupId)
    .first<string>('created_at');
  if (createdAt === null) throw new Refusal('unknown-group');

  const title = c.req.query('title') || undefined;
  const players = rankGames(played, { sheetId, title, pace: 'group' });
  return { players, seasons: rankSeasons(players, played, createdAt), createdAt };
};

/** /groups/:groupId/games and /rankings, behind `requireMember`. */
export const games = new Hono<InGroup>()
  .get('/games', async (c) => {
    const { sheetId = null, before = null } = c.req.query();
    const { results } = await c.env.DB.prepare(
      `SELECT ${COLUMNS} FROM games
       WHERE group_id = ?1 AND removed_at IS NULL
         AND (?2 IS NULL OR sheet_id = ?2)
         AND (?3 IS NULL OR (played_at, id) <
           (SELECT played_at, id FROM games WHERE group_id = ?1 AND id = ?3))
       ORDER BY played_at DESC, id DESC LIMIT ?4`,
    )
      .bind(c.var.member.groupId, sheetId, before, PAGE + 1)
      .all<GameRow>();
    const page = results.slice(0, PAGE).map(toGameView);
    return c.json({ games: page, next: results.length > PAGE ? page[PAGE - 1].id : null });
  })
  .put('/games/:gameId', async (c) => {
    const { groupId, playerId } = c.var.member;
    const id = gameId.safeParse(c.req.param('gameId'));
    if (!id.success) throw new Refusal('invalid-request');
    const game = await readEntry(c);

    // The phone chose the id: sent again, the game is left as it stands, corrections included.
    const { meta } = await c.env.DB.prepare(
      `INSERT INTO games
         (group_id, id, sheet_id, title, played_at, sides, detail, recorded_by, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    )
      .bind(
        groupId,
        id.data,
        game.sheetId,
        game.title,
        game.playedAt,
        game.sides,
        game.detail,
        playerId,
        new Date().toISOString(),
      )
      .run();
    return c.json(await readGame(c.env.DB, groupId, id.data), meta.changes === 0 ? 200 : 201);
  })
  .patch('/games/:gameId', async (c) => {
    const { groupId } = c.var.member;
    const { id, removedAt } = await readOwnGame(c.env.DB, c.var.member, c.req.param('gameId'));
    if (removedAt !== null) throw new Refusal('unknown-game');
    const game = await readEntry(c);

    await c.env.DB.prepare(
      `UPDATE games SET sheet_id = ?, title = ?, played_at = ?, sides = ?, detail = ?
       WHERE group_id = ? AND id = ?`,
    )
      .bind(game.sheetId, game.title, game.playedAt, game.sides, game.detail, groupId, id)
      .run();
    return c.json(await readGame(c.env.DB, groupId, id));
  })
  .delete('/games/:gameId', async (c) => {
    const { groupId } = c.var.member;
    const { id } = await readOwnGame(c.env.DB, c.var.member, c.req.param('gameId'));
    await c.env.DB.prepare(
      'UPDATE games SET removed_at = ? WHERE group_id = ? AND id = ? AND removed_at IS NULL',
    )
      .bind(new Date().toISOString(), groupId, id)
      .run();
    return c.json(await readGame(c.env.DB, groupId, id));
  })
  .post('/games/:gameId/restore', async (c) => {
    const { groupId } = c.var.member;
    const { id } = await readOwnGame(c.env.DB, c.var.member, c.req.param('gameId'));
    await c.env.DB.prepare('UPDATE games SET removed_at = NULL WHERE group_id = ? AND id = ?')
      .bind(groupId, id)
      .run();
    return c.json(await readGame(c.env.DB, groupId, id));
  })
  .get('/rankings/:sheetId', async (c) => {
    const { players, seasons, createdAt } = await readRanking(c, c.req.param('sheetId'));
    const current = seasonNumber(createdAt, new Date().toISOString());
    const season = seasons.find(({ number }) => number === current) ?? {
      ...seasonDates(createdAt, current),
      players: [],
    };
    return c.json({ players, season });
  })
  .get('/rankings/:sheetId/seasons', async (c) => {
    const { seasons, createdAt } = await readRanking(c, c.req.param('sheetId'));
    const current = seasonNumber(createdAt, new Date().toISOString());
    return c.json({ seasons: seasons.filter(({ number }) => number < current).reverse() });
  });
