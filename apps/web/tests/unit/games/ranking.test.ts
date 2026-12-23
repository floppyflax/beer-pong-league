import { describe, it, expect } from 'vitest';
import { pointChanges, rankGames } from '@elofight/shared/games/ranking';
import type { Pace, PlayedGame, RankedPlayer } from '@elofight/shared/games/ranking';
import { toResult } from '@elofight/shared/games/result';
import { createSheet } from '@elofight/shared/games/sheets';
import { calculateEloChange } from '@elofight/shared/utils/elo';
import type { EloPlayer } from '@elofight/shared/utils/elo';

/** One game per minute, in the order of the list. */
const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 20, minute)).toISOString();

/** `finish` lists the sides from first to last. Each string is a side: 'ana+bob'. */
const game = (id: string, minute: number, finish: string[], over: Partial<PlayedGame> = {}): PlayedGame => ({
  id,
  sheetId: 'beer-pong',
  playedAt: at(minute),
  status: 'confirmed',
  sides: finish.map((side, i) => ({ playerIds: side.split('+'), place: i + 1 })),
  ...over,
});

const inGroup = { sheetId: 'beer-pong', pace: 'group' } as const;
const inEvening = { sheetId: 'beer-pong', pace: 'evening' } as const;

const pointsOf = (ranking: RankedPlayer[]) =>
  Object.fromEntries(ranking.map(({ playerId, points }) => [playerId, points]));

const lastChanges = (ranking: RankedPlayer[]) =>
  Object.fromEntries(ranking.map(({ playerId, changes }) => [playerId, changes[changes.length - 1].change]));

/** The current site's calculation, replayed on two-team games: change per player, game after game. */
const replayLikeTheSite = (games: PlayedGame[], context: 'league' | 'event') => {
  const players: Record<string, EloPlayer> = {};
  const changes: Record<string, { gameId: string; change: number }[]> = {};
  games.forEach(({ id, sides }) => {
    const [teamA, teamB] = sides.map((side) =>
      side.playerIds.map((playerId) => players[playerId] ?? { id: playerId, elo: 1000, matchesPlayed: 0 }),
    );
    const after = calculateEloChange(teamA, teamB, sides[0].place === 1 ? 'A' : 'B', context);
    [...teamA, ...teamB].forEach((player) => {
      changes[player.id] = [...(changes[player.id] ?? []), { gameId: id, change: after[player.id] - player.elo }];
      players[player.id] = { id: player.id, elo: after[player.id], matchesPlayed: player.matchesPlayed + 1 };
    });
  });
  return Object.fromEntries(
    Object.values(players).map(({ id, elo }) => [id, { points: elo, changes: changes[id] }]),
  );
};

const summary = (ranking: RankedPlayer[]) =>
  Object.fromEntries(ranking.map(({ playerId, points, changes }) => [playerId, { points, changes }]));

describe('Un classement par jeu', () => {
  const beerPong = [0, 1, 2].map((i) => game(`b${i}`, i, ['ana', 'bob']));
  const padel = [3, 4].map((i) => game(`p${i}`, i, ['chloe+dan', 'eva+ana'], { sheetId: 'padel' }));

  it('sépare deux jeux du même groupe', () => {
    const games = [...beerPong, ...padel];
    expect(rankGames(games, inGroup)).toEqual(rankGames(beerPong, inGroup));
    const padelRanking = rankGames(games, { sheetId: 'padel', pace: 'group' });
    expect(padelRanking.every(({ played }) => played === 2)).toBe(true);
    expect(padelRanking.map(({ playerId }) => playerId)).not.toContain('bob');
  });

  it('sépare deux jeux créés par le groupe', () => {
    const games = [
      game('1', 0, ['ana', 'bob'], { sheetId: 'baby-foot-du-groupe' }),
      game('2', 1, ['bob', 'ana'], { sheetId: 'tongs-du-groupe' }),
    ];
    expect(pointsOf(rankGames(games, { sheetId: 'baby-foot-du-groupe', pace: 'group' }))).toEqual({
      ana: 1016,
      bob: 984,
    });
    expect(pointsOf(rankGames(games, { sheetId: 'tongs-du-groupe', pace: 'group' }))).toEqual({
      ana: 984,
      bob: 1016,
    });
  });

  it('classe les jeux de société ensemble, ou par titre', () => {
    const titles = ['Catan', 'Uno', 'catan', 'Uno', 'Catan'];
    const games = titles.map((title, i) =>
      game(`g${i}`, i, ['ana', 'bob'], { sheetId: 'board-games', title }),
    );
    const untitled = game('g9', 9, ['ana', 'bob'], { sheetId: 'board-games' });
    const playedBy = (title?: string) =>
      rankGames([...games, untitled], { sheetId: 'board-games', title, pace: 'group' })[0].played;
    expect(playedBy()).toBe(6);
    expect(playedBy('Catan')).toBe(3);
    expect(playedBy('uno')).toBe(2);
  });
});

describe('Points d’une partie', () => {
  it('deux camps de même force : +16 et -16', () => {
    expect(pointsOf(rankGames([game('1', 0, ['ana', 'bob'])], inGroup))).toEqual({ ana: 1016, bob: 984 });
  });

  it('quatre joueurs de même force : +16, +5, -5 et -16', () => {
    expect(lastChanges(rankGames([game('1', 0, ['ana', 'bob', 'chloe', 'dan'])], inGroup))).toEqual({
      ana: 16,
      bob: 5,
      chloe: -5,
      dan: -16,
    });
  });

  it('douze joueurs de même force : le premier gagne 16, le dernier perd 16', () => {
    const players = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const changes = lastChanges(rankGames([game('1', 0, players)], inGroup));
    expect(changes.p0).toBe(16);
    expect(changes.p11).toBe(-16);
  });

  it('le vainqueur seul connu : +16, et -5 pour chacun des trois autres', () => {
    const sides = ['ana', 'bob', 'chloe', 'dan'].map((id, i) => ({ playerIds: [id], place: i ? 2 : 1 }));
    expect(lastChanges(rankGames([game('1', 0, [], { sides })], inGroup))).toEqual({
      ana: 16,
      bob: -5,
      chloe: -5,
      dan: -5,
    });
  });

  it('un match nul entre joueurs de même force ne change rien', () => {
    const sides = ['ana', 'bob'].map((id) => ({ playerIds: [id], place: 1 }));
    expect(lastChanges(rankGames([game('1', 0, [], { sides })], inGroup))).toEqual({ ana: 0, bob: 0 });
  });
});

describe('Points selon la force des joueurs', () => {
  const duel = (places: [number, number], points: [number, number], played: number, pace: Pace = 'group') =>
    Object.fromEntries(
      pointChanges(
        ['ana', 'bob'].map((id, i) => ({ playerIds: [id], place: places[i] })),
        new Map(['ana', 'bob'].map((id, i) => [id, { points: points[i], played }])),
        pace,
      ),
    );

  it('victoire surprise : 900 bat 1100, +24 et -24', () => {
    expect(duel([1, 2], [900, 1100], 0)).toEqual({ ana: 24, bob: -24 });
  });

  it('match nul entre 900 et 1100 : +8 et -8', () => {
    expect(duel([1, 1], [900, 1100], 0)).toEqual({ ana: 8, bob: -8 });
  });

  it('une défaite sans surprise vaut 0 point, jamais « -0 »', () => {
    expect(duel([1, 2], [2000, 200], 0)).toEqual({ ana: 0, bob: 0 });
  });

  it('à partir de la 21e partie dans un groupe : +8 et -8', () => {
    expect(duel([1, 2], [1000, 1000], 19)).toEqual({ ana: 16, bob: -16 });
    expect(duel([1, 2], [1000, 1000], 20)).toEqual({ ana: 8, bob: -8 });
  });

  it('dans une soirée, la mise ne baisse jamais', () => {
    expect(duel([1, 2], [1000, 1000], 20, 'evening')).toEqual({ ana: 32, bob: -32 });
  });

  it('la force d’un camp est la moyenne de ses joueurs', () => {
    const changes = pointChanges(
      [
        { playerIds: ['ana', 'bob'], place: 1 },
        { playerIds: ['chloe'], place: 2 },
      ],
      new Map([
        ['ana', { points: 1200, played: 0 }],
        ['bob', { points: 800, played: 0 }],
      ]),
      'group',
    );
    expect(Object.fromEntries(changes)).toEqual({ ana: 16, bob: 16, chloe: -16 });
  });
});

describe('Rythme du groupe et rythme de la soirée', () => {
  it('la même partie vaut 32 dans la soirée et 16 dans le groupe', () => {
    const games = [game('1', 0, ['ana', 'bob'])];
    expect(lastChanges(rankGames(games, inEvening))).toEqual({ ana: 32, bob: -32 });
    expect(lastChanges(rankGames(games, inGroup))).toEqual({ ana: 16, bob: -16 });
  });

  it('une soirée repart de 1000, quel que soit le niveau dans le groupe', () => {
    const before = Array.from({ length: 15 }, (_, i) => game(`g${i}`, i, ['ana', 'bob']));
    const evening = [game('soir', 30, ['bob', 'ana'])];
    expect(pointsOf(rankGames(before, inGroup)).ana).toBeGreaterThan(1100);
    expect(pointsOf(rankGames(evening, inEvening))).toEqual({ ana: 968, bob: 1032 });
  });
});

describe('Mêmes points qu’aujourd’hui à deux camps', () => {
  /** Small seeded generator, so that a failure can be replayed (mulberry32). */
  const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const random = seeded(20261223);
  const matches = Array.from({ length: 2000 }, (_, i) => {
    const pool = Array.from({ length: 24 }, (_, p) => `p${p}`)
      .map((id) => ({ id, key: random() }))
      .sort((a, b) => a.key - b.key)
      .map(({ id }) => id);
    const sizeA = 1 + Math.floor(random() * 3);
    const sizeB = 1 + Math.floor(random() * 3);
    const firstWins = random() < 0.5;
    return game(String(i).padStart(4, '0'), i, [], {
      sides: [
        { playerIds: pool.slice(0, sizeA), place: firstWins ? 1 : 2 },
        { playerIds: pool.slice(sizeA, sizeA + sizeB), place: firstWins ? 2 : 1 },
      ],
    });
  });

  it.each([
    ['league', 'group'],
    ['event', 'evening'],
  ] as const)('2 000 matchs de 1 à 3 joueurs, match après match : %s', (context, pace) => {
    const ranking = rankGames(matches, { sheetId: 'beer-pong', pace });
    expect(ranking).toHaveLength(24);
    expect(ranking.some(({ played }) => played > 20)).toBe(true);
    expect(summary(ranking)).toEqual(replayLikeTheSite(matches, context));
  });
});

describe('Le classement vient toujours des parties', () => {
  const ten = Array.from({ length: 10 }, (_, i) =>
    game(`g${i}`, i, i % 3 ? ['ana', 'bob'] : ['chloe', 'ana']),
  );

  it('corriger la première partie suffit', () => {
    const corrected = [game('g0', 0, ['ana', 'chloe']), ...ten.slice(1)];
    const before = rankGames(ten, inGroup);
    const after = rankGames(corrected, inGroup);
    expect(after).not.toEqual(before);
    expect(summary(after)).toEqual(replayLikeTheSite(corrected, 'league'));
  });

  it('retirer une partie suffit', () => {
    const without = ten.filter(({ id }) => id !== 'g4');
    rankGames(ten, inGroup);
    expect(summary(rankGames(without, inGroup))).toEqual(replayLikeTheSite(without, 'league'));
  });

  it('ne dépend pas de l’ordre de la liste, même à heure égale', () => {
    const sameTime = [
      game('a', 0, ['ana', 'bob']),
      game('b', 0, ['bob', 'chloe']),
      game('c', 0, ['chloe', 'ana']),
      game('d', 1, ['ana', 'chloe']),
    ];
    const expected = rankGames(sameTime, inGroup);
    expect(rankGames([...sameTime].reverse(), inGroup)).toEqual(expected);
    expect(rankGames([sameTime[2], sameTime[0], sameTime[3], sameTime[1]], inGroup)).toEqual(expected);
  });

  it('compare des heures, pas des textes', () => {
    const games = [
      game('a', 0, ['bob', 'ana'], { playedAt: '2026-01-01T20:00:00.500Z' }),
      game('b', 0, ['ana', 'bob'], { playedAt: '2026-01-01T20:00:00Z' }),
    ];
    const [first] = rankGames(games, inGroup);
    expect(first.changes.map(({ gameId }) => gameId)).toEqual(['b', 'a']);
  });

  it('ne modifie pas la liste reçue', () => {
    const list = [...ten].reverse();
    const copy = structuredClone(list);
    rankGames(list, inGroup);
    expect(list).toEqual(copy);
  });
});

describe('Seules les parties confirmées comptent', () => {
  it('ignore une partie en attente et une partie refusée', () => {
    const confirmed = [game('1', 0, ['ana', 'bob']), game('2', 1, ['bob', 'ana'])];
    const games = [
      ...confirmed,
      game('3', 2, ['ana', 'bob'], { status: 'pending' }),
      game('4', 3, ['ana', 'chloe'], { status: 'rejected' }),
    ];
    expect(rankGames(games, inGroup)).toEqual(rankGames(confirmed, inGroup));
  });
});

describe('Ce que montre un classement', () => {
  it('donne position, points, parties, victoires et points de chaque partie', () => {
    const games = [game('1', 0, ['ana', 'bob']), game('2', 1, ['ana', 'bob'])];
    expect(rankGames(games, inGroup)).toEqual([
      {
        playerId: 'ana',
        position: 1,
        points: 1031,
        played: 2,
        wins: 2,
        changes: [
          { gameId: '1', change: 16 },
          { gameId: '2', change: 15 },
        ],
      },
      {
        playerId: 'bob',
        position: 2,
        points: 969,
        played: 2,
        wins: 0,
        changes: [
          { gameId: '1', change: -16 },
          { gameId: '2', change: -15 },
        ],
      },
    ]);
  });

  it('deux joueurs aux mêmes points sont premiers, le suivant est troisième', () => {
    const ranking = rankGames([game('1', 0, ['ana+bob', 'chloe'])], inGroup);
    expect(ranking.map(({ playerId, position }) => [playerId, position])).toEqual([
      ['ana', 1],
      ['bob', 1],
      ['chloe', 3],
    ]);
  });

  it('un match nul compte comme une partie, pas comme une victoire', () => {
    const draw = game('3', 2, [], {
      sides: ['ana', 'bob'].map((id) => ({ playerIds: [id], place: 1 })),
    });
    const ranking = rankGames([game('1', 0, ['ana', 'bob']), game('2', 1, ['ana', 'bob']), draw], inGroup);
    expect(ranking[0]).toMatchObject({ playerId: 'ana', played: 3, wins: 2 });
  });

  it('aucune partie : classement vide', () => {
    expect(rankGames([], inGroup)).toEqual([]);
  });
});

describe('Un jeu inventé, de la création au classement', () => {
  it('se classe comme un beer pong', () => {
    const creation = createSheet({ id: 'tongs', name: 'Lancer de tongs', winBy: 'highest-score' }, []);
    if (!creation.ok) throw new Error(creation.reason);
    const outcome = toResult(creation.sheet, {
      kind: 'score',
      sides: [['chloe'], ['dan']],
      scores: [12.5, 9],
    });
    if (!outcome.ok) throw new Error(outcome.reason);

    const thrown = game('t', 0, [], { sheetId: creation.sheet.id, ...outcome.result });
    const tongs = rankGames([thrown], { sheetId: 'tongs', pace: 'group' });
    const beerPong = rankGames([game('b', 0, ['ana', 'bob'])], inGroup);

    expect(tongs.map(({ playerId }) => playerId)).toEqual(['chloe', 'dan']);
    expect(tongs.map(({ points }) => points)).toEqual(beerPong.map(({ points }) => points));
  });
});
