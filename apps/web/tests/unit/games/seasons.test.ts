import { describe, it, expect } from 'vitest';
import { rankGames } from '@elofight/shared/games/ranking';
import type { PlayedGame } from '@elofight/shared/games/ranking';
import { rankSeasons, seasonDates, seasonNumber } from '@elofight/shared/games/seasons';
import type { Season } from '@elofight/shared/games/seasons';

/** The group of the examples: season 1 until March 31st, season 2 until June 30th. */
const CREATED = '2026-12-23T22:31:00.000Z';

let count = 0;
/** `finish` lists the sides from first to last. Each string is a side: 'ana+bob'. */
const game = (playedAt: string, finish: string[], over: Partial<PlayedGame> = {}): PlayedGame => ({
  id: `g${String(count++).padStart(5, '0')}`,
  sheetId: 'padel',
  playedAt: new Date(playedAt).toISOString(),
  status: 'confirmed',
  sides: finish.map((side, i) => ({ playerIds: side.split('+'), place: i + 1 })),
  ...over,
});

const seasonsOf = (games: PlayedGame[], sheetId = 'padel') =>
  rankSeasons(rankGames(games, { sheetId, pace: 'group' }), games, CREATED);

const levelsOf = (games: PlayedGame[], sheetId = 'padel') =>
  Object.fromEntries(
    rankGames(games, { sheetId, pace: 'group' }).map(({ playerId, points }) => [playerId, points]),
  );

const season = (seasons: Season[], number: number) => {
  const found = seasons.find((one) => one.number === number);
  if (!found) throw new Error(`no season ${number}`);
  return found;
};

const pointsOf = ({ players }: Season) =>
  Object.fromEntries(players.map(({ playerId, points }) => [playerId, points]));

const positionsOf = ({ players }: Season) =>
  Object.fromEntries(players.map(({ playerId, position }) => [playerId, position]));

const championsOf = ({ players }: Season) =>
  players.filter(({ position }) => position === 1).map(({ playerId }) => playerId);

const winter = () => [
  game('2027-02-02T19:00Z', ['ana+bob', 'chloe+dan']),
  game('2027-02-02T19:30Z', ['ana+chloe', 'bob+dan']),
  game('2027-02-02T20:00Z', ['ana+dan', 'bob+chloe']),
];
const spring = () => [
  game('2027-04-06T19:00Z', ['dan+bob', 'ana+chloe']),
  game('2027-04-06T19:30Z', ['dan+ana', 'bob+chloe']),
];

describe('Un calendrier par groupe', () => {
  it('finit la première saison avec le troisième mois qui suit la création', () => {
    expect(seasonNumber(CREATED, CREATED)).toBe(1);
    expect(seasonDates(CREATED, 1)).toEqual({
      number: 1,
      startsAt: CREATED,
      endsAt: '2027-04-01T04:00:00.000Z',
    });
  });

  it('laisse trois mois entiers à un groupe créé en début de mois', () => {
    expect(seasonDates('2027-01-01T10:00:00.000Z', 1).endsAt).toBe('2027-05-01T04:00:00.000Z');
  });

  it('ouvre la saison suivante toute seule', () => {
    expect(seasonNumber(CREATED, '2027-04-02T10:00:00.000Z')).toBe(2);
    expect(seasonDates(CREATED, 2)).toEqual({
      number: 2,
      startsAt: '2027-04-01T04:00:00.000Z',
      endsAt: '2027-07-01T04:00:00.000Z',
    });
  });

  it('garde dans la même saison une séance qui passe minuit', () => {
    // Lisbon is one hour ahead of UTC since March 28th.
    expect(seasonNumber(CREATED, '2027-03-31T23:30:00+01:00')).toBe(1);
    expect(seasonNumber(CREATED, '2027-04-01T00:30:00+01:00')).toBe(1);
  });

  it('change de saison à 4 h, pas une seconde avant', () => {
    expect(seasonNumber(CREATED, '2027-04-01T03:59:59.999Z')).toBe(1);
    expect(seasonNumber(CREATED, '2027-04-01T04:00:00.000Z')).toBe(2);
  });

  it('compte pour la saison 1 une partie jouée avant la création du groupe', () => {
    expect(seasonNumber(CREATED, '2026-10-01T19:00:00.000Z')).toBe(1);
  });

  it('place chaque date entre le début et la fin de sa saison', () => {
    let seed = 2026;
    const draw = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
    for (let i = 0; i < 1000; i++) {
      const created = Date.UTC(2026, 0, 1) + draw() * 3 * 365 * 86_400_000;
      const date = new Date(created + draw() * 5 * 365 * 86_400_000).toISOString();
      const createdAt = new Date(created).toISOString();
      const { startsAt, endsAt } = seasonDates(createdAt, seasonNumber(createdAt, date));
      expect(startsAt <= date && date < endsAt, `${date}, group of ${createdAt}`).toBe(true);
    }
  });
});

describe('Les points de la saison', () => {
  it('additionne les points gagnés et perdus pendant la saison', () => {
    expect(pointsOf(season(seasonsOf(winter()), 1))).toEqual({
      ana: 48,
      bob: -16,
      chloe: -16,
      dan: -16,
    });
  });

  it('repart de zéro sans toucher au niveau', () => {
    const games = [...winter(), ...spring()];
    expect(pointsOf(season(seasonsOf(games), 2))).toEqual({ dan: 32, bob: 2, ana: -2, chloe: -32 });
    expect(levelsOf(games)).toEqual({ ana: 1046, dan: 1016, bob: 986, chloe: 952 });
  });

  it('donne à chaque joueur son niveau, à la somme de ses saisons près', () => {
    let seed = 7;
    const draw = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
    const band = ['ana', 'bob', 'chloe', 'dan', 'eva', 'farid'];
    const games = Array.from({ length: 400 }, (_, i) => {
      const [a, b, c, d] = [...band].sort(() => draw() - 0.5);
      return game(new Date(Date.UTC(2027, 0, 1 + i * 3)).toISOString(), [`${a}+${b}`, `${c}+${d}`]);
    });

    const seasons = seasonsOf(games);
    expect(seasons.length).toBeGreaterThan(10);
    const totals: Record<string, number> = {};
    seasons.forEach(({ players }) =>
      players.forEach(({ playerId, points }) => {
        totals[playerId] = (totals[playerId] ?? 1000) + points;
      }),
    );
    expect(totals).toEqual(levelsOf(games));
  });

  it('sépare deux jeux', () => {
    const beerPong = game('2027-02-03T19:00Z', ['bob', 'ana'], { sheetId: 'beer-pong' });
    const games = [...winter(), beerPong];
    expect(pointsOf(season(seasonsOf(games, 'beer-pong'), 1))).toEqual({ bob: 16, ana: -16 });
    expect(pointsOf(season(seasonsOf(games), 1)).ana).toBe(48);
  });

  it('laisse de côté un joueur absent de la saison', () => {
    const games = [...winter(), game('2027-04-06T19:00Z', ['ana+chloe', 'dan+eva'])];
    expect(pointsOf(season(seasonsOf(games), 2))).not.toHaveProperty('bob');
    expect(levelsOf(games).bob).toBe(984);
  });
});

describe('Le champion', () => {
  it('peut être un autre que le plus fort', () => {
    const seasons = seasonsOf([...winter(), ...spring()]);
    expect(championsOf(season(seasons, 1))).toEqual(['ana']);
    expect(championsOf(season(seasons, 2))).toEqual(['dan']);
  });

  it('partage le titre en cas d’égalité', () => {
    const [one] = seasonsOf([game('2027-02-02T19:00Z', ['ana+bob', 'chloe+dan'])]);
    expect(championsOf(one)).toEqual(['ana', 'bob']);
    expect(positionsOf(one)).toEqual({ ana: 1, bob: 1, chloe: 3, dan: 3 });
  });

  it('saute une saison sans partie et garde les numéros', () => {
    const games = [...winter(), ...spring(), game('2027-10-05T19:00Z', ['ana+bob', 'chloe+dan'])];
    expect(seasonsOf(games).map(({ number }) => number)).toEqual([1, 2, 4]);
  });

  it('n’en donne aucun sans partie', () => {
    expect(seasonsOf([])).toEqual([]);
  });
});

describe('Un nouveau venu est hors classement', () => {
  const withEva = [
    ...winter(),
    ...spring(),
    game('2027-04-13T19:00Z', ['eva+chloe', 'ana+bob']),
    game('2027-04-13T19:30Z', ['eva+chloe', 'ana+bob']),
    game('2027-04-13T20:00Z', ['eva+chloe', 'ana+bob']),
  ];

  it('montre ses points, sans place, et laisse le titre au joueur suivant', () => {
    const second = season(seasonsOf(withEva), 2);
    expect(second.players.slice(0, 2)).toEqual([
      { playerId: 'eva', points: expect.any(Number), played: 3, position: null },
      { playerId: 'dan', points: 32, played: 2, position: 1 },
    ]);
    expect(championsOf(second)).toEqual(['dan']);
  });

  it('lui donne une place la saison d’après', () => {
    const third = season(seasonsOf([...withEva, game('2027-07-06T19:00Z', ['eva+ana', 'dan+bob'])]), 3);
    expect(championsOf(third)).toContain('eva');
  });

  it('classe tout le monde la saison où le groupe découvre le jeu', () => {
    const late = game('2027-03-30T19:00Z', ['eva+farid', 'chloe+dan']);
    expect(Object.values(positionsOf(season(seasonsOf([...winter(), late]), 1)))).not.toContain(null);
  });

  it('classe tout le monde pour un nouveau jeu dans un ancien groupe', () => {
    const darts = game('2027-05-04T19:00Z', ['bob', 'eva'], { sheetId: 'flechettes' });
    const games = [...winter(), ...spring(), darts];
    expect(positionsOf(season(seasonsOf(games, 'flechettes'), 2))).toEqual({ bob: 1, eva: 2 });
  });

  it('juge chaque jeu à part', () => {
    const games = [
      ...winter(),
      game('2027-05-04T19:00Z', ['ana', 'eva'], { sheetId: 'flechettes' }),
      game('2027-07-06T19:00Z', ['bob', 'ana'], { sheetId: 'flechettes' }),
      game('2027-07-06T19:30Z', ['bob+ana', 'chloe+dan']),
    ];
    expect(positionsOf(season(seasonsOf(games, 'flechettes'), 3))).toEqual({ bob: null, ana: 1 });
    expect(positionsOf(season(seasonsOf(games), 3)).bob).toBe(1);
  });

  it('ne donne pas de champion à une saison de nouveaux venus', () => {
    const games = [...winter(), game('2027-04-06T19:00Z', ['eva+farid', 'gina+hugo'])];
    expect(championsOf(season(seasonsOf(games), 2))).toEqual([]);
  });
});

describe('Les saisons viennent toujours des parties', () => {
  const late = game('2027-03-31T21:00Z', ['dan+bob', 'ana+chloe']);

  it('compte une partie reçue après la fin dans la saison où elle a été jouée', () => {
    const [sent, received] = [
      seasonsOf([...winter(), late, ...spring()]),
      seasonsOf([...winter(), ...spring(), late]),
    ].map((seasons) => seasons.map(pointsOf));
    expect(received).toEqual(sent);
    expect(pointsOf(season(seasonsOf([...winter(), late]), 1)).ana).toBe(31);
  });

  it('refait les saisons quand on corrige une partie d’une saison finie', () => {
    const [first, ...others] = winter();
    const wrong = { ...first, sides: [first.sides[1], first.sides[0]].map((side, i) => ({ ...side, place: i + 1 })) };
    const fixed = seasonsOf([first, ...others, ...spring()]);

    expect(championsOf(season(seasonsOf([wrong, ...others, ...spring()]), 1))).not.toEqual(['ana']);
    expect(championsOf(season(fixed, 1))).toEqual(['ana']);
    expect(pointsOf(season(fixed, 2))).toEqual({ dan: 32, bob: 2, ana: -2, chloe: -32 });
  });

  it('ne compte ni les parties en attente, ni les parties refusées', () => {
    const waiting = game('2027-04-20T19:00Z', ['ana+bob', 'chloe+dan'], { status: 'pending' });
    expect(seasonsOf([...winter(), waiting]).map(({ number }) => number)).toEqual([1]);
  });
});
