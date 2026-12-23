import { type PlayedGame, rankGames, type RankedPlayer } from '@elofight/shared/games/ranking';
import { expect, it } from 'vitest';
import { createBand, newGameId, padelSet } from './phone';

/** Always the same numbers between 0 and 1. */
const drawFrom = (seed: number) => () => {
  seed = (seed * 48_271) % 2_147_483_647;
  return seed / 2_147_483_647;
};

it('ranks a season of padel, kept on one phone, exactly as the shared code does', async () => {
  const band = await createBand(['Bob', 'Chloé', 'Dan']);
  const { ana, path, ids } = band;
  const draw = drawFrom(2026);
  const pairs: [string[], string[]][] = [
    [['Ana', 'Bob'], ['Chloé', 'Dan']],
    [['Ana', 'Chloé'], ['Bob', 'Dan']],
    [['Ana', 'Dan'], ['Bob', 'Chloé']],
  ];

  // Five Tuesdays, six sets each, partners changing after every set.
  const sets = Array.from({ length: 30 }, (_, i) => {
    const playedAt = new Date(Date.UTC(2026, 0, 6 + 7 * Math.floor(i / 6), 19, (i % 6) * 15));
    const lost = Math.floor(draw() * 5);
    const score: [number, number] = draw() < 0.5 ? [6, lost] : [lost, 6];
    return { id: newGameId(), pair: pairs[i % 3], score, playedAt: playedAt.toISOString() };
  });
  for (const { id, pair, score, playedAt } of sets) {
    const { status } = await ana.put(`${path}/games/${id}`, padelSet(band, pair, score, playedAt));
    expect(status).toBe(201);
  }

  const [wrong, removed] = [sets[3], sets[17]];
  wrong.score = [wrong.score[1], wrong.score[0]];
  await ana.patch(
    `${path}/games/${wrong.id}`,
    padelSet(band, wrong.pair, wrong.score, wrong.playedAt),
  );
  await ana.delete(`${path}/games/${removed.id}`);

  const expected = rankGames(
    sets
      .filter((set) => set !== removed)
      .map(
        ({ id, pair, score, playedAt }): PlayedGame => ({
          id,
          sheetId: 'padel',
          playedAt,
          status: 'confirmed',
          sides: pair.map((names, side) => ({
            playerIds: names.map((name) => ids[name]),
            place: score[side] === 6 ? 1 : 2,
          })),
        }),
      ),
    { sheetId: 'padel', pace: 'group' },
  );
  const { body } = await ana.get<{ players: RankedPlayer[] }>(`${path}/rankings/padel`);
  expect(body.players).toEqual(expected);
  expect(body.players.map(({ played }) => played)).toEqual([29, 29, 29, 29]);
});
