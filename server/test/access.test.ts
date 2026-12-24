import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import app from '../src/index';
import type { GroupView } from '../src/groups';
import {
  type Band,
  createBand,
  historyOf,
  newGameId,
  openApp,
  padelSet,
  type Phone,
  refused,
  routesOf,
} from './phone';

const TABLES = ['groups', 'players', 'sheets', 'games'];

const everything = () =>
  Promise.all(TABLES.map(async (table) => (await env.DB.prepare(`SELECT * FROM ${table}`).all()).results));

let band: Band;
let outsider: Phone;
let sheetId: string;
const gameId = newGameId();

beforeAll(async () => {
  band = await createBand();
  outsider = await openApp();
  const sheet = await band.ana.post<{ id: string }>(`${band.path}/sheets`, {
    name: 'Lancer de tongs',
    winBy: 'highest-score',
  });
  sheetId = sheet.body.id;
  await band.ana.put(`${band.path}/games/${gameId}`, set());
});

const set = () => padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [6, 4]);

describe('a group seen by someone who is not in it', () => {
  // Requests that would work for a member. A new route needs its line here.
  const bodies: Record<string, () => unknown> = {
    'POST /players': () => ({ name: 'Intrus' }),
    'PATCH /players/:playerId': () => ({ name: 'Intrus' }),
    'POST /players/:playerId/release': () => ({}),
    'POST /invitation': () => ({}),
    'POST /sheets': () => ({ name: 'Intrusion', winBy: 'winner' }),
    'PUT /games/:gameId': set,
    'PATCH /games/:gameId': set,
    'DELETE /games/:gameId': () => undefined,
    'POST /games/:gameId/restore': () => ({}),
  };
  const routes = routesOf(app)
    .filter(({ path }) => path.startsWith('/groups/:groupId'))
    .map(({ method, path }) => ({ method, path: path.replace('/groups/:groupId', '') }));

  it('covers every route of a group', () => {
    const writes = routes.filter(({ method }) => method !== 'GET');
    expect(writes.map(({ method, path }) => `${method} ${path}`).sort()).toEqual(
      Object.keys(bodies).sort(),
    );
    expect(routes.length - writes.length).toBe(4);
  });

  it.each(routes)('$method $path: same answer as for a group that does not exist', async (route) => {
    const before = await everything();
    const ask = (groupPath: string) =>
      outsider.send(route.method)(
        groupPath +
          route.path
            .replace(':playerId', band.ids.Bob)
            .replace(':gameId', gameId)
            .replace(':sheetId', 'padel'),
        bodies[`${route.method} ${route.path}`]?.(),
      );

    expect(await ask(band.path)).toEqual({ status: 404, body: { reason: 'unknown-group' } });
    expect(await ask(`/groups/${crypto.randomUUID()}`)).toEqual({
      status: 404,
      body: { reason: 'unknown-group' },
    });
    expect(await everything()).toEqual(before);
  });
});

describe('a group seen from another group', () => {
  it('cannot reach its players, its games or the games it created', async () => {
    const other = await createBand();
    const { ana, path } = other;
    const before = (await everything()).map((rows) => rows.length);

    const attempts = [
      await ana.patch(`${path}/players/${band.ids.Bob}`, { name: 'Volé' }),
      await ana.post(`${path}/players/${band.ids.Bob}/release`),
      await ana.put(`${path}/games/${newGameId()}`, set()),
      await ana.put(`${path}/games/${newGameId()}`, {
        sheetId,
        playedAt: '2026-01-06T19:00:00Z',
        entry: { kind: 'score', sides: [[other.ids.Ana], [other.ids.Bob]], scores: [3, 1] },
      }),
      await ana.patch(
        `${path}/games/${gameId}`,
        padelSet(other, [['Ana', 'Bob'], ['Chloé', 'Dan']], [0, 6]),
      ),
      await ana.delete(`${path}/games/${gameId}`),
      await ana.post(`${path}/games/${gameId}/restore`),
    ];

    expect(attempts).toEqual([
      refused(404, 'unknown-player'),
      refused(404, 'unknown-player'),
      refused(404, 'unknown-player'),
      refused(404, 'unknown-sheet'),
      refused(404, 'unknown-game'),
      refused(404, 'unknown-game'),
      refused(404, 'unknown-game'),
    ]);
    expect((await everything()).map((rows) => rows.length)).toEqual(before);
  });

  it('keeps two games apart, even with the same id', async () => {
    const other = await createBand();
    const theirs = padelSet(other, [['Ana', 'Bob'], ['Chloé', 'Dan']], [0, 6]);

    expect((await other.ana.put(`${other.path}/games/${gameId}`, theirs)).status).toBe(201);

    const [mine] = (await historyOf(band.ana, band.path)).games;
    expect(mine.detail).toEqual({ kind: 'sets', sets: [[6, 4]] });
  });

  it('lists the groups of the phone, and no other', async () => {
    const { ana } = band;
    const { body: second } = await ana.post<GroupView>('/groups', {
      name: 'Bureau',
      playerName: 'Ana',
    });

    const { body } = await ana.get<{ groups: { id: string; name: string }[] }>('/groups');

    expect(body.groups).toEqual([
      { id: second.id, name: 'Bureau' },
      { id: band.path.replace('/groups/', ''), name: 'Padel du mardi' },
    ]);
  });
});
