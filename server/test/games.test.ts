import { beforeEach, describe, expect, it } from 'vitest';
import type { RankedPlayer } from '@elofight/shared/games/ranking';
import { pointChanges } from '@elofight/shared/games/ranking';
import type { GameView } from '../src/games';
import {
  type Band,
  createBand,
  historyOf,
  newGameId,
  padelSet,
  pointsIn,
  refused,
  takeSeat,
} from './phone';

const HOUR = 60 * 60 * 1000;

let band: Band;
beforeEach(async () => {
  band = await createBand();
});

const anaBob: [string[], string[]] = [['Ana', 'Bob'], ['Chloé', 'Dan']];
const anaChloe: [string[], string[]] = [['Ana', 'Chloé'], ['Bob', 'Dan']];

const record = async (body: unknown, id = newGameId(), phone = band.ana) => {
  const answer = await phone.put<GameView>(`${band.path}/games/${id}`, body);
  return { id, ...answer };
};

describe('recording a game', () => {
  it('counts at once, with its score in the history', async () => {
    const { id, status, body } = await record(padelSet(band, anaBob, [6, 4]));

    const { Ana, Bob, Chloé, Dan } = band.ids;
    expect(status).toBe(201);
    expect(body).toEqual({
      id,
      sheetId: 'padel',
      title: null,
      playedAt: '2026-01-06T19:00:00.000Z',
      status: 'confirmed',
      sides: [
        { playerIds: [Ana, Bob], place: 1 },
        { playerIds: [Chloé, Dan], place: 2 },
      ],
      detail: { kind: 'sets', sets: [[6, 4]] },
      recordedBy: Ana,
      removedAt: null,
    });
    expect((await historyOf(band.ana, band.path)).games).toEqual([body]);
    expect(await pointsIn(band.ana, band)).toEqual({ Ana: 1016, Bob: 1016, Chloé: 984, Dan: 984 });
  });

  it('needs one phone for the whole band', async () => {
    const { status } = await record(padelSet(band, [['Bob', 'Chloé'], ['Dan', 'Eva']], [6, 4]));

    expect(status).toBe(201);
    expect(await pointsIn(band.ana, band)).toEqual({ Bob: 1016, Chloé: 1016, Dan: 984, Eva: 984 });
  });

  it.each([
    ['one player against two', [['Ana'], ['Chloé', 'Dan']], [6, 4], 422, 'wrong-player-count'],
    ['twice the same player', [['Ana', 'Ana'], ['Chloé', 'Dan']], [6, 4], 422, 'duplicate-player'],
    ['a set without a winner', anaBob, [6, 6], 422, 'impossible-set'],
  ] as const)('refuses an impossible game: %s', async (_, sides, score, status, reason) => {
    const [first, second] = sides;
    const answer = await record(padelSet(band, [[...first], [...second]], [score[0], score[1]]));

    expect(answer).toMatchObject({ status, body: { reason } });
    expect((await historyOf(band.ana, band.path)).games).toEqual([]);
  });

  it('refuses a player who is not in the group', async () => {
    const stranger = { ids: { ...band.ids, Bob: crypto.randomUUID() } };
    expect(await record(padelSet(stranger, anaBob, [6, 4]))).toMatchObject({
      status: 404,
      body: { reason: 'unknown-player' },
    });
  });

  it('refuses an unknown game', async () => {
    const body = { ...padelSet(band, anaBob, [6, 4]), sheetId: 'curling' };
    expect(await record(body)).toMatchObject({ status: 404, body: { reason: 'unknown-sheet' } });
  });

  it('ignores places and points worked out by the phone', async () => {
    const honest = padelSet(band, anaBob, [4, 6]);
    const { body } = await record({
      ...honest,
      status: 'rejected',
      recordedBy: band.ids.Dan,
      points: 5000,
      sides: [{ playerIds: [band.ids.Ana], place: 1 }],
      entry: { ...honest.entry, places: [1, 2] },
    });

    expect(body.sides.map(({ place }) => place)).toEqual([2, 1]);
    expect([body.status, body.recordedBy]).toEqual(['confirmed', band.ids.Ana]);
    expect((await pointsIn(band.ana, band)).Ana).toBe(984);
  });

  it.each([
    ['nothing', undefined],
    ['no entry', { sheetId: 'padel', playedAt: '2026-01-06T19:00:00Z' }],
    [
      'an unknown way to enter',
      { sheetId: 'padel', playedAt: '2026-01-06T19:00:00Z', entry: { kind: 'dice', sides: [] } },
    ],
  ])('refuses a request it cannot read: %s', async (_, body) => {
    const { status, body: answer } = await record(body);
    expect(status).toBeGreaterThanOrEqual(400);
    expect(status).toBeLessThan(500);
    expect(answer).toHaveProperty('reason');
  });

  it('refuses a huge request', async () => {
    const body = { ...padelSet(band, anaBob, [6, 4]), note: 'x'.repeat(70_000) };
    expect(await record(body)).toMatchObject({ status: 413, body: { reason: 'too-large' } });
  });

  it('refuses an id that is not one', async () => {
    expect(await record(padelSet(band, anaBob, [6, 4]), 'game-1')).toMatchObject({
      status: 400,
      body: { reason: 'invalid-request' },
    });
  });
});

describe('a game received late or twice', () => {
  it('counts once when sent twice', async () => {
    const body = padelSet(band, anaBob, [6, 4]);
    const first = await record(body);
    const second = await record(body, first.id);

    expect([first.status, second.status]).toEqual([201, 200]);
    expect(second.body).toEqual(first.body);
    expect((await historyOf(band.ana, band.path)).games).toHaveLength(1);
    expect((await pointsIn(band.ana, band)).Ana).toBe(1016);
  });

  it('counts once when sent twice at the same time', async () => {
    const body = padelSet(band, anaBob, [6, 4]);
    const id = newGameId();
    const answers = await Promise.all([record(body, id), record(body, id)]);

    expect(answers.map(({ status }) => status).sort()).toEqual([200, 201]);
    expect((await historyOf(band.ana, band.path)).games).toHaveLength(1);
  });

  it('ranks by the time it was played, whatever the time zone', async () => {
    const other = await createBand();
    const games = (of: Band) => [
      padelSet(of, anaBob, [6, 4], '2026-01-06T20:30:00+01:00'), // 19:30 UTC
      padelSet(of, anaChloe, [6, 2], '2026-01-06T20:00:00Z'),
      padelSet(of, anaBob, [3, 6], '2026-01-06T21:00:00Z'),
    ];
    for (const game of games(band)) await record(game);
    for (const game of games(other).reverse()) {
      await other.ana.put(`${other.path}/games/${newGameId()}`, game);
    }

    expect(await pointsIn(other.ana, other)).toEqual(await pointsIn(band.ana, band));
    expect((await historyOf(other.ana, other.path)).games.map(({ playedAt }) => playedAt)).toEqual([
      '2026-01-06T21:00:00.000Z',
      '2026-01-06T20:00:00.000Z',
      '2026-01-06T19:30:00.000Z',
    ]);
  });

  it('leaves a correction or a removal in place when sent again', async () => {
    const wrong = padelSet(band, anaBob, [6, 4]);
    const corrected = await record(wrong);
    const removed = await record(wrong);
    await band.ana.patch(
      `${band.path}/games/${corrected.id}`,
      padelSet(band, anaBob, [4, 6]),
    );
    await band.ana.delete(`${band.path}/games/${removed.id}`);

    await record(wrong, corrected.id);
    const again = await record(wrong, removed.id);

    expect(again.body.removedAt).not.toBeNull();
    const { games } = await historyOf(band.ana, band.path);
    expect(games.map(({ id, detail }) => [id, detail])).toEqual([
      [corrected.id, { kind: 'sets', sets: [[4, 6]] }],
    ]);
  });

  it.each([
    ['missing', () => undefined],
    ['not a date', () => 'mardi'],
    ['without a time zone', () => '2026-01-06T19:00:00'],
    ['two days ahead', () => new Date(Date.now() + 48 * HOUR).toISOString()],
  ])('refuses an impossible date: %s', async (_, playedAt) => {
    const body = { ...padelSet(band, anaBob, [6, 4]), playedAt: playedAt() };
    expect(await record(body)).toMatchObject({ status: 422, body: { reason: 'impossible-date' } });
  });

  it('accepts a clock a few hours ahead', async () => {
    const ahead = new Date(Date.now() + 3 * HOUR).toISOString();
    expect((await record(padelSet(band, anaBob, [6, 4], ahead))).status).toBe(201);
  });
});

describe('correcting or removing a game', () => {
  it('ranks as if the right score had been entered first', async () => {
    const other = await createBand();
    const { id } = await record(padelSet(band, anaBob, [6, 4]));
    await record(padelSet(band, anaChloe, [6, 1], '2026-01-06T20:00:00Z'));

    const { status } = await band.ana.patch(
      `${band.path}/games/${id}`,
      padelSet(band, anaBob, [4, 6]),
    );

    expect(status).toBe(200);
    for (const game of [
      padelSet(other, anaBob, [4, 6]),
      padelSet(other, anaChloe, [6, 1], '2026-01-06T20:00:00Z'),
    ]) {
      await other.ana.put(`${other.path}/games/${newGameId()}`, game);
    }
    expect(await pointsIn(band.ana, band)).toEqual(await pointsIn(other.ana, other));
  });

  it('puts a removed game back exactly as it was', async () => {
    const bob = await takeSeat(band, 'Bob');
    const { id } = await record(padelSet(band, anaBob, [6, 4]), newGameId(), bob);
    await record(padelSet(band, anaChloe, [6, 1], '2026-01-06T20:00:00Z'));
    const [points, history] = [await pointsIn(band.ana, band), await historyOf(band.ana, band.path)];

    expect((await band.ana.delete(`${band.path}/games/${id}`)).status).toBe(200);
    expect((await historyOf(band.ana, band.path)).games).toHaveLength(1);
    expect(await pointsIn(band.ana, band)).toEqual({ Ana: 1016, Chloé: 1016, Bob: 984, Dan: 984 });

    expect((await band.ana.post(`${band.path}/games/${id}/restore`)).status).toBe(200);
    expect(await pointsIn(band.ana, band)).toEqual(points);
    expect(await historyOf(band.ana, band.path)).toEqual(history);
  });

  it('is kept to the person who recorded it and the admin', async () => {
    const bob = await takeSeat(band, 'Bob');
    const chloe = await takeSeat(band, 'Chloé');
    const { id } = await record(padelSet(band, anaBob, [6, 4]), newGameId(), bob);
    const path = `${band.path}/games/${id}`;
    const theirs = padelSet(band, anaBob, [0, 6]);
    const notAllowed = refused(403, 'author-or-admin-only');

    expect(await chloe.patch(path, theirs)).toEqual(notAllowed);
    expect(await chloe.delete(path)).toEqual(notAllowed);
    expect(await chloe.post(`${path}/restore`)).toEqual(notAllowed);
    expect((await historyOf(chloe, band.path)).games[0].detail).toEqual({
      kind: 'sets',
      sets: [[6, 4]],
    });

    expect((await bob.patch(path, padelSet(band, anaBob, [7, 5]))).status).toBe(200);
    const byAdmin = await band.ana.patch<GameView>(path, padelSet(band, anaBob, [6, 3]));
    expect([byAdmin.status, byAdmin.body.recordedBy]).toEqual([200, band.ids.Bob]);
  });

  it('refuses an impossible correction and keeps the game', async () => {
    const { id } = await record(padelSet(band, anaBob, [6, 4]));
    const answer = await band.ana.patch(
      `${band.path}/games/${id}`,
      padelSet(band, anaBob, [6, 6]),
    );
    expect(answer).toEqual(refused(422, 'impossible-set'));
    expect((await pointsIn(band.ana, band)).Ana).toBe(1016);
  });

  it('refuses to correct a game that is unknown or removed', async () => {
    const { id } = await record(padelSet(band, anaBob, [6, 4]));
    await band.ana.delete(`${band.path}/games/${id}`);
    for (const gone of [id, newGameId()]) {
      expect(
        await band.ana.patch(`${band.path}/games/${gone}`, padelSet(band, anaBob, [4, 6])),
      ).toEqual(refused(404, 'unknown-game'));
    }
  });
});

describe('the history', () => {
  it('comes 50 games at a time, latest first', async () => {
    const at = (minute: number) =>
      new Date(Date.UTC(2026, 0, 6, 19) + minute * 60_000).toISOString();
    // Two games a minute: games played at the same time must not get lost between pages.
    await Promise.all(
      Array.from({ length: 60 }, (_, i) =>
        record(padelSet(band, anaBob, [6, 4], at(Math.floor(i / 2)))),
      ),
    );

    const first = await historyOf(band.ana, band.path);
    const second = await historyOf(band.ana, band.path, `?before=${first.next}`);

    expect([first.games.length, second.games.length, second.next]).toEqual([50, 10, null]);
    const all = [...first.games, ...second.games];
    expect(new Set(all.map(({ id }) => id)).size).toBe(60);
    const dates = all.map(({ playedAt }) => playedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('has no next page after exactly 50 games', async () => {
    await Promise.all(Array.from({ length: 50 }, () => record(padelSet(band, anaBob, [6, 4]))));
    const { games, next } = await historyOf(band.ana, band.path);
    expect([games.length, next]).toEqual([50, null]);
  });

  it('can be limited to one game', async () => {
    await record(padelSet(band, anaBob, [6, 4]));
    await record({
      sheetId: 'beer-pong',
      playedAt: '2026-01-06T22:00:00Z',
      entry: { kind: 'cups', sides: [[band.ids.Ana], [band.ids.Bob]], winner: 0, cupsLeft: 2 },
    });

    const { games } = await historyOf(band.ana, band.path, '?sheetId=padel');
    expect(games.map(({ sheetId }) => sheetId)).toEqual(['padel']);
    expect((await historyOf(band.ana, band.path)).games).toHaveLength(2);
  });
});

describe('the ranking', () => {
  const rankingOf = async (phone = band.ana, sheetId = 'padel') =>
    (await phone.get<{ players: RankedPlayer[] }>(`${band.path}/rankings/${sheetId}`)).body.players;

  it('is the same on every phone', async () => {
    const bob = await takeSeat(band, 'Bob');
    await record(padelSet(band, anaBob, [6, 4]));
    await record(padelSet(band, anaChloe, [2, 6], '2026-01-06T20:00:00Z'));

    const [mine, theirs] = await Promise.all([rankingOf(), rankingOf(bob)]);
    expect(mine).toHaveLength(4);
    expect(theirs).toEqual(mine);
  });

  it('counts two games recorded at the same time', async () => {
    const bob = await takeSeat(band, 'Bob');
    await Promise.all([
      record(padelSet(band, anaBob, [6, 4])),
      record(padelSet(band, anaBob, [6, 4]), newGameId(), bob),
    ]);
    expect((await rankingOf()).map(({ played }) => played)).toEqual([2, 2, 2, 2]);
  });

  it('can follow one board game', async () => {
    const boardGame = (title: string, winner: number) => ({
      sheetId: 'board-games',
      title,
      playedAt: '2026-01-06T21:00:00Z',
      entry: { kind: 'winner', sides: [[band.ids.Ana], [band.ids.Bob]], winner },
    });
    await record(boardGame('Catan', 0));
    await record(boardGame('Uno', 1));

    expect(await pointsIn(band.ana, band, 'board-games', '?title=CATAN')).toEqual({
      Ana: 1016,
      Bob: 984,
    });
    const together = await rankingOf(band.ana, 'board-games');
    expect(together.map(({ played }) => played)).toEqual([2, 2]);
  });

  it('is enough for the app to show the points at stake', async () => {
    await record(padelSet(band, anaBob, [6, 4]));
    const standings = new Map((await rankingOf()).map((player) => [player.playerId, player]));

    const next = await record(padelSet(band, anaChloe, [6, 4], '2026-01-06T20:00:00Z'));
    const forecast = pointChanges(next.body.sides, standings, 'group');

    for (const { playerId, changes } of await rankingOf()) {
      expect(changes[1]).toEqual({ gameId: next.id, change: forecast.get(playerId) });
    }
  });

  it('is empty before the first game', async () => {
    expect(await rankingOf()).toEqual([]);
  });

  it('refuses an unknown game', async () => {
    expect(await band.ana.get(`${band.path}/rankings/curling`)).toEqual(
      refused(404, 'unknown-sheet'),
    );
  });
});
