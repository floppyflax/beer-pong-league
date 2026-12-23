/**
 * From what players enter, different for each game, to the one result the
 * ranking understands: sides with a place.
 *
 * Pure module, no platform dependency.
 */

import type { GameSheet, Range } from './sheets';

export interface Side {
  playerIds: string[];
  /** 1 + the number of sides that finished ahead. Tied sides share a place. */
  place: number;
}

/** Kept to be shown again. The ranking never reads it. */
export type GameDetail =
  | { kind: 'cups'; cupsLeft: number }
  | { kind: 'sets'; sets: [number, number][] }
  | { kind: 'score'; scores: number[] };

export interface GameResult {
  sides: Side[];
  detail?: GameDetail;
}

/**
 * `sides` lists the player ids of each side. `winner` is an index in `sides`;
 * `scores` and `ranks` follow the order of `sides`. `null` = left empty.
 */
export type GameEntry = { sides: string[][] } & (
  | { kind: 'cups'; winner: number | null; cupsLeft: number }
  | { kind: 'sets'; sets: [number, number][] }
  | { kind: 'score'; scores: (number | null)[] }
  | { kind: 'order'; ranks: (number | null)[] }
  | { kind: 'winner'; winner: number | null }
);

/** Codes, not messages: each screen words them for its players. */
export type RefusalReason =
  | 'entry-not-allowed'
  | 'wrong-side-count'
  | 'wrong-player-count'
  | 'duplicate-player'
  | 'missing-winner'
  | 'missing-score'
  | 'missing-rank'
  | 'impossible-cups'
  | 'impossible-set';

export type GameOutcome =
  | { ok: true; result: GameResult }
  | { ok: false; reason: RefusalReason };

const refuse = (reason: RefusalReason): GameOutcome => ({ ok: false, reason });

const within = (count: number, { min, max }: Range): boolean => count >= min && count <= max;

const isComplete = (values: (number | null)[], sides: string[][]): values is number[] =>
  values.length === sides.length && values.every(Number.isFinite);

/** Turn one value per side, the higher the better, into places. */
const accept = (sides: string[][], values: number[], detail?: GameDetail): GameOutcome => ({
  ok: true,
  result: {
    sides: sides.map((playerIds, i) => ({
      playerIds,
      place: 1 + values.filter((value) => value > values[i]).length,
    })),
    ...(detail && { detail }),
  },
});

export const toResult = (sheet: GameSheet, entry: GameEntry): GameOutcome => {
  const { sides } = entry;
  const playerIds = sides.flat();

  if (!sheet.entries.includes(entry.kind)) return refuse('entry-not-allowed');
  if (!within(sides.length, sheet.sides)) return refuse('wrong-side-count');
  if (!sides.every((side) => within(side.length, sheet.playersPerSide))) {
    return refuse('wrong-player-count');
  }
  if (new Set(playerIds).size !== playerIds.length) return refuse('duplicate-player');

  switch (entry.kind) {
    case 'cups':
    case 'winner': {
      const { winner } = entry;
      if (winner === null || !(winner in sides)) return refuse('missing-winner');
      const values = sides.map((_, i) => (i === winner ? 1 : 0));
      if (entry.kind === 'winner') return accept(sides, values);

      const { cupsLeft } = entry;
      if (!Number.isInteger(cupsLeft) || !within(cupsLeft, { min: 1, max: 10 })) {
        return refuse('impossible-cups');
      }
      return accept(sides, values, { kind: 'cups', cupsLeft });
    }

    case 'sets': {
      const { sets } = entry;
      const isPossible = ([a, b]: [number, number]) =>
        Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a !== b;
      if (sets.length === 0 || !sets.every(isPossible)) return refuse('impossible-set');
      const wonByFirst = sets.filter(([a, b]) => a > b).length;
      return accept(sides, [wonByFirst, sets.length - wonByFirst], { kind: 'sets', sets });
    }

    case 'score': {
      const { scores } = entry;
      if (!isComplete(scores, sides)) return refuse('missing-score');
      const values = sheet.bestScore === 'lowest' ? scores.map((score) => -score) : scores;
      return accept(sides, values, { kind: 'score', scores });
    }

    case 'order': {
      const { ranks } = entry;
      if (!isComplete(ranks, sides)) return refuse('missing-rank');
      return accept(sides, ranks.map((rank) => -rank));
    }
  }
};
