import { describe, it, expect } from 'vitest';
import { toResult } from '@elofight/shared/games/result';
import type { GameEntry } from '@elofight/shared/games/result';
import { createSheet, findSheet } from '@elofight/shared/games/sheets';
import type { GameSheet, NewGame } from '@elofight/shared/games/sheets';

const ready = (id: string): GameSheet => {
  const sheet = findSheet(id);
  if (!sheet) throw new Error(`unknown game ${id}`);
  return sheet;
};

const invented = (name: string, winBy: NewGame['winBy']): GameSheet => {
  const outcome = createSheet({ id: name, name, winBy }, []);
  if (!outcome.ok) throw new Error(outcome.reason);
  return outcome.sheet;
};

const beerPong = ready('beer-pong');
const padel = ready('padel');
const boardGames = ready('board-games');

const PAIRS = [['ana', 'bob'], ['chloe', 'dan']];
const FOUR = [['ana'], ['bob'], ['chloe'], ['dan']];

const placesOf = (sheet: GameSheet, entry: GameEntry): number[] => {
  const outcome = toResult(sheet, entry);
  if (!outcome.ok) throw new Error(outcome.reason);
  return outcome.result.sides.map((side) => side.place);
};

const detailOf = (sheet: GameSheet, entry: GameEntry) => {
  const outcome = toResult(sheet, entry);
  if (!outcome.ok) throw new Error(outcome.reason);
  return outcome.result.detail;
};

const refused = (reason: string) => ({ ok: false, reason });

describe('Une partie est une liste de camps classés', () => {
  it('beer pong en 2 contre 2', () => {
    expect(toResult(beerPong, { kind: 'cups', sides: PAIRS, winner: 0, cupsLeft: 3 })).toEqual({
      ok: true,
      result: {
        sides: [
          { playerIds: ['ana', 'bob'], place: 1 },
          { playerIds: ['chloe', 'dan'], place: 2 },
        ],
        detail: { kind: 'cups', cupsLeft: 3 },
      },
    });
  });

  it('ex æquo en tête : 1, 1, 3 et 4, que le rang suivant soit saisi 2 ou 3', () => {
    expect(placesOf(boardGames, { kind: 'order', sides: FOUR, ranks: [1, 1, 3, 4] })).toEqual([1, 1, 3, 4]);
    expect(placesOf(boardGames, { kind: 'order', sides: FOUR, ranks: [1, 1, 2, 3] })).toEqual([1, 1, 3, 4]);
  });
});

describe('Saisie en gobelets restants', () => {
  it('garde le vainqueur saisi en second et ses gobelets', () => {
    const entry: GameEntry = { kind: 'cups', sides: PAIRS, winner: 1, cupsLeft: 3 };
    expect(placesOf(beerPong, entry)).toEqual([2, 1]);
    expect(detailOf(beerPong, entry)).toEqual({ kind: 'cups', cupsLeft: 3 });
  });

  it.each([1, 10])('accepte %s gobelets', (cupsLeft) => {
    expect(placesOf(beerPong, { kind: 'cups', sides: PAIRS, winner: 0, cupsLeft })).toEqual([1, 2]);
  });

  it.each([0, 11, 2.5, NaN])('refuse %s gobelets', (cupsLeft) => {
    expect(toResult(beerPong, { kind: 'cups', sides: PAIRS, winner: 0, cupsLeft })).toEqual(
      refused('impossible-cups'),
    );
  });
});

describe('Saisie en sets', () => {
  it('victoire en trois sets', () => {
    const entry: GameEntry = { kind: 'sets', sides: PAIRS, sets: [[6, 4], [3, 6], [6, 2]] };
    expect(placesOf(padel, entry)).toEqual([1, 2]);
    expect(detailOf(padel, entry)).toEqual({ kind: 'sets', sets: [[6, 4], [3, 6], [6, 2]] });
  });

  it('un set partout : match nul', () => {
    expect(placesOf(padel, { kind: 'sets', sides: PAIRS, sets: [[6, 4], [3, 6]] })).toEqual([1, 1]);
  });

  it.each([
    ['un set à égalité', [[5, 5]]],
    ['aucun set', []],
    ['un score négatif', [[6, -1]]],
    ['un score manquant', [[6, NaN]]],
  ] as [string, [number, number][]][])('refuse %s', (_, sets) => {
    expect(toResult(padel, { kind: 'sets', sides: PAIRS, sets })).toEqual(refused('impossible-set'));
  });
});

describe('Saisie en score', () => {
  it('le plus haut score gagne', () => {
    const entry: GameEntry = { kind: 'score', sides: [['ana'], ['bob'], ['chloe']], scores: [142, 118, 118] };
    expect(placesOf(invented('Bowling', 'highest-score'), entry)).toEqual([1, 2, 2]);
    expect(detailOf(invented('Bowling', 'highest-score'), entry)).toEqual({
      kind: 'score',
      scores: [142, 118, 118],
    });
  });

  it('le plus bas score gagne, décimales comprises', () => {
    expect(
      placesOf(invented('Course', 'lowest-score'), {
        kind: 'score',
        sides: [['ana'], ['bob']],
        scores: [41.2, 39.8],
      }),
    ).toEqual([2, 1]);
  });

  it('scores non notés : l’ordre ou le vainqueur seul suffit', () => {
    const bowling = invented('Bowling', 'highest-score');
    expect(placesOf(bowling, { kind: 'order', sides: FOUR, ranks: [2, 1, 3, 4] })).toEqual([2, 1, 3, 4]);
    expect(placesOf(bowling, { kind: 'winner', sides: FOUR, winner: 1 })).toEqual([2, 1, 2, 2]);
  });

  it('un score peut être nul ou négatif', () => {
    expect(placesOf(boardGames, { kind: 'score', sides: FOUR, scores: [0, -5, 3, 0] })).toEqual([2, 4, 1, 2]);
  });

  it.each([[[12, null, 8, 3]], [[12, NaN, 8, 3]], [[12, 8, 3]]])('refuse un score manquant : %s', (scores) => {
    expect(toResult(boardGames, { kind: 'score', sides: FOUR, scores })).toEqual(refused('missing-score'));
  });
});

describe('Saisie par ordre d’arrivée', () => {
  it('Catan à quatre', () => {
    expect(placesOf(boardGames, { kind: 'order', sides: FOUR, ranks: [1, 2, 3, 4] })).toEqual([1, 2, 3, 4]);
  });

  it('accepte une égalité à toutes les places', () => {
    expect(placesOf(boardGames, { kind: 'order', sides: FOUR, ranks: [2, 1, 3, 3] })).toEqual([2, 1, 3, 3]);
  });

  it.each([[[1, 2, null, 4]], [[1, 2, 3]]])('refuse un rang manquant : %s', (ranks) => {
    expect(toResult(boardGames, { kind: 'order', sides: FOUR, ranks })).toEqual(refused('missing-rank'));
  });
});

describe('Saisie du vainqueur seul', () => {
  it('met tous les autres à égalité derrière lui', () => {
    expect(placesOf(boardGames, { kind: 'winner', sides: FOUR, winner: 0 })).toEqual([1, 2, 2, 2]);
  });

  it.each([null, -1, 4])('refuse un vainqueur qui ne joue pas : %s', (winner) => {
    expect(toResult(boardGames, { kind: 'winner', sides: FOUR, winner })).toEqual(refused('missing-winner'));
  });

  it('refuse aussi un beer pong sans vainqueur', () => {
    expect(toResult(beerPong, { kind: 'cups', sides: PAIRS, winner: null, cupsLeft: 3 })).toEqual(
      refused('missing-winner'),
    );
  });
});

describe('Une partie impossible est refusée', () => {
  it('le même joueur dans deux camps', () => {
    expect(
      toResult(beerPong, { kind: 'cups', sides: [['ana', 'bob'], ['ana', 'dan']], winner: 0, cupsLeft: 3 }),
    ).toEqual(refused('duplicate-player'));
  });

  it('le même joueur deux fois dans son camp', () => {
    expect(
      toResult(beerPong, { kind: 'cups', sides: [['ana', 'ana'], ['bob', 'dan']], winner: 0, cupsLeft: 3 }),
    ).toEqual(refused('duplicate-player'));
  });

  it('padel à trois', () => {
    expect(
      toResult(padel, { kind: 'sets', sides: [['ana', 'bob'], ['chloe']], sets: [[6, 4]] }),
    ).toEqual(refused('wrong-player-count'));
  });

  it('un camp vide', () => {
    expect(toResult(boardGames, { kind: 'winner', sides: [['ana'], []], winner: 0 })).toEqual(
      refused('wrong-player-count'),
    );
  });

  it('beer pong saisi par ordre d’arrivée', () => {
    expect(toResult(beerPong, { kind: 'order', sides: PAIRS, ranks: [1, 2] })).toEqual(
      refused('entry-not-allowed'),
    );
  });

  it('un seul camp, ou trop de camps', () => {
    expect(toResult(boardGames, { kind: 'winner', sides: [['ana']], winner: 0 })).toEqual(
      refused('wrong-side-count'),
    );
    const nine = Array.from({ length: 9 }, (_, i) => [`p${i}`]);
    expect(toResult(boardGames, { kind: 'winner', sides: nine, winner: 0 })).toEqual(
      refused('wrong-side-count'),
    );
  });
});
