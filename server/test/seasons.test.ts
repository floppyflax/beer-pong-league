import type { RankedPlayer } from '@elofight/shared/games/ranking';
import type { Season } from '@elofight/shared/games/seasons';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Band, createBand, newGameId, openApp, padelSet, refused } from './phone';

interface Ranking {
  players: RankedPlayer[];
  season: Season;
}

const at = (date: string) => vi.setSystemTime(new Date(date));

let band: Band;

// Season 1 runs until March 31st, season 2 until June 30th.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T22:31:00Z') });
  band = await createBand(['Bob', 'Chloé', 'Dan']);
});
afterEach(() => {
  vi.useRealTimers();
});

const play = async (playedAt: string, first: string[], second: string[], id = newGameId()) => {
  const { status } = await band.ana.put(
    `${band.path}/games/${id}`,
    padelSet(band, [first, second], [6, 4], playedAt),
  );
  expect(status).toBe(201);
  return id;
};

const playWinter = async () => {
  at('2027-02-02T21:00:00Z');
  await play('2027-02-02T19:00:00Z', ['Ana', 'Bob'], ['Chloé', 'Dan']);
  await play('2027-02-02T19:30:00Z', ['Ana', 'Chloé'], ['Bob', 'Dan']);
  await play('2027-02-02T20:00:00Z', ['Ana', 'Dan'], ['Bob', 'Chloé']);
};
const playSpring = async () => {
  at('2027-04-06T21:00:00Z');
  await play('2027-04-06T19:00:00Z', ['Dan', 'Bob'], ['Ana', 'Chloé']);
  await play('2027-04-06T19:30:00Z', ['Dan', 'Ana'], ['Bob', 'Chloé']);
};

const readRanking = async (query = '', sheetId = 'padel') =>
  (await band.ana.get<Ranking>(`${band.path}/rankings/${sheetId}${query}`)).body;

const readSeasons = async (query = '', sheetId = 'padel') =>
  (await band.ana.get<{ seasons: Season[] }>(`${band.path}/rankings/${sheetId}/seasons${query}`))
    .body.seasons;

/** Name, points and position of each player, as listed. */
const table = ({ players }: Season) =>
  players.map(({ playerId, points, position }) => [
    Object.keys(band.ids).find((name) => band.ids[name] === playerId),
    points,
    position,
  ]);

describe('the current season', () => {
  it('comes with the ranking of the game', async () => {
    await playWinter();
    await playSpring();

    const { players, season } = await readRanking();

    expect(players.map(({ points }) => points)).toEqual([1046, 1016, 986, 952]);
    expect(season).toMatchObject({
      number: 2,
      startsAt: '2027-04-01T04:00:00.000Z',
      endsAt: '2027-07-01T04:00:00.000Z',
    });
    expect(table(season)).toEqual([
      ['Dan', 32, 1],
      ['Bob', 2, 2],
      ['Ana', -2, 3],
      ['Chloé', -32, 4],
    ]);
  });

  it('is empty before its first game, and the levels stay', async () => {
    await playWinter();
    at('2027-04-02T10:00:00Z');

    const { players, season } = await readRanking();

    expect(season).toEqual({
      number: 2,
      startsAt: '2027-04-01T04:00:00.000Z',
      endsAt: '2027-07-01T04:00:00.000Z',
      players: [],
    });
    expect(players.map(({ points }) => points)).toEqual([1048, 984, 984, 984]);
  });

  it('follows the title asked for', async () => {
    const { ana, path, ids } = band;
    at('2027-02-02T21:00:00Z');
    const boardGame = (title: string, order: string[]) => ({
      sheetId: 'board-games',
      title,
      playedAt: '2027-02-02T19:00:00Z',
      entry: { kind: 'order', sides: order.map((name) => [ids[name]]), ranks: [1, 2] },
    });
    for (const body of [boardGame('Catan', ['Ana', 'Bob']), boardGame('Uno', ['Dan', 'Bob'])]) {
      expect((await ana.put(`${path}/games/${newGameId()}`, body)).status).toBe(201);
    }

    const { season } = await readRanking('?title=catan', 'board-games');

    expect(table(season)).toEqual([
      ['Ana', 16, 1],
      ['Bob', -16, 2],
    ]);
  });
});

describe('the finished seasons', () => {
  it('come newest first, with everyone in them', async () => {
    await playWinter();
    await playSpring();
    at('2027-07-02T10:00:00Z');

    const seasons = await readSeasons();

    expect(seasons.map(({ number, endsAt }) => [number, endsAt])).toEqual([
      [2, '2027-07-01T04:00:00.000Z'],
      [1, '2027-04-01T04:00:00.000Z'],
    ]);
    expect(seasons.map((season) => table(season)[0])).toEqual([
      ['Dan', 32, 1],
      ['Ana', 48, 1],
    ]);
    expect(seasons[1].players).toHaveLength(4);
  });

  it('leave out the season being played', async () => {
    await playWinter();
    expect(await readSeasons()).toEqual([]);
    at('2027-04-01T03:59:59Z');
    expect(await readSeasons()).toEqual([]);
    at('2027-04-01T04:00:00Z');
    expect((await readSeasons()).map(({ number }) => number)).toEqual([1]);
  });

  it('count a game received after the end in the season it was played', async () => {
    await playWinter();
    at('2027-04-02T10:00:00Z');
    await play('2027-03-31T21:00:00Z', ['Dan', 'Bob'], ['Ana', 'Chloé']);

    const [first] = await readSeasons();

    expect(first.number).toBe(1);
    expect(table(first)[0]).toEqual(['Ana', 31, 1]);
    expect((await readRanking()).season.players).toEqual([]);
  });

  it('follow a correction, champion included', async () => {
    at('2027-02-02T21:00:00Z');
    const id = await play('2027-02-02T19:00:00Z', ['Ana', 'Bob'], ['Chloé', 'Dan']);
    at('2027-05-01T10:00:00Z');
    await band.ana.patch(
      `${band.path}/games/${id}`,
      padelSet(band, [['Ana', 'Bob'], ['Chloé', 'Dan']], [4, 6], '2027-02-02T19:00:00Z'),
    );

    const champions = table((await readSeasons())[0]).filter(([, , position]) => position === 1);

    expect(champions.map(([name]) => name).sort()).toEqual(['Chloé', 'Dan']);
  });

  it('are refused for an unknown game, and to someone who is not in the group', async () => {
    const outsider = await openApp();
    expect(await band.ana.get(`${band.path}/rankings/curling/seasons`)).toEqual(
      refused(404, 'unknown-sheet'),
    );
    expect(await outsider.get(`${band.path}/rankings/padel/seasons`)).toEqual(
      refused(404, 'unknown-group'),
    );
  });
});
