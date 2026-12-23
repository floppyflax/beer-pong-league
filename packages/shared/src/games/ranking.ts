/**
 * The ranking of a group or of an evening, for one game, replayed from the list
 * of played games. Nothing is stored: fixing a game fixes the ranking.
 *
 * It reads who finished ahead of whom and nothing else, so every game follows
 * the same rules. With two sides and a winner it gives the exact points of
 * `calculateEloChange` (utils/elo.ts), which still serves the current site.
 *
 * Pure module, no platform dependency: it runs in the app and on the server.
 */

import { nameKey } from './sheets';
import type { GameResult, Side } from './result';

export interface PlayedGame extends GameResult {
  id: string;
  sheetId: string;
  /** Which board game it was, e.g. « Catan ». */
  title?: string;
  /** ISO date. */
  playedAt: string;
  status: 'pending' | 'confirmed' | 'rejected';
}

/** `group` is a lasting ranking, `evening` starts from scratch and moves fast. */
export type Pace = 'group' | 'evening';

export interface Standing {
  points: number;
  /** Games played in this ranking. */
  played: number;
}

export interface RankedPlayer extends Standing {
  playerId: string;
  /** Players with the same points share a position: 1, 1, 3. */
  position: number;
  /** Games finished alone in first place. */
  wins: number;
  /** Points won or lost, oldest game first. */
  changes: { gameId: string; change: number }[];
}

const START_POINTS = 1000;

/** Points at stake in a game: `first` for the first `firstGames`, `then` afterwards. */
const STAKES: Record<Pace, { first: number; firstGames: number; then: number }> = {
  group: { first: 32, firstGames: 20, then: 16 },
  evening: { first: 64, firstGames: Infinity, then: 64 },
};

const newcomer: Standing = { points: START_POINTS, played: 0 };

const expectedScore = (own: number, other: number): number =>
  1 / (1 + Math.pow(10, (other - own) / 400));

const actualScore = (own: Side, other: Side): number => {
  if (own.place === other.place) return 0.5;
  return own.place < other.place ? 1 : 0;
};

/**
 * Points each player wins or loses in one game. Each side meets every other
 * side, then the meetings are averaged: a game of eight has the same stake as a
 * game of two. A player missing from `standings` is a newcomer.
 */
export const pointChanges = (
  sides: readonly Side[],
  standings: ReadonlyMap<string, Standing>,
  pace: Pace,
): Map<string, number> => {
  const standingOf = (playerId: string) => standings.get(playerId) ?? newcomer;
  const strengths = sides.map(
    ({ playerIds }) =>
      playerIds.reduce((sum, playerId) => sum + standingOf(playerId).points, 0) / playerIds.length,
  );
  const stake = STAKES[pace];

  const changes = new Map<string, number>();
  sides.forEach((side, i) => {
    const surprise =
      sides.reduce(
        (sum, other, j) =>
          i === j ? sum : sum + actualScore(side, other) - expectedScore(strengths[i], strengths[j]),
        0,
      ) /
      (sides.length - 1);

    side.playerIds.forEach((playerId) => {
      const atStake = standingOf(playerId).played < stake.firstGames ? stake.first : stake.then;
      changes.set(playerId, Math.round(atStake * surprise) + 0); // + 0 turns -0 into 0
    });
  });
  return changes;
};

const byDate = (a: PlayedGame, b: PlayedGame): number =>
  Date.parse(a.playedAt) - Date.parse(b.playedAt) || (a.id < b.id ? -1 : 1);

export interface RankingOptions {
  /** The game to rank: games of other sheets are left out. */
  sheetId: string;
  /** Only the games played under this title, however it was typed. */
  title?: string;
  pace: Pace;
}

/** Rank the players of `games`, best first. The order of the list does not matter. */
export const rankGames = (
  games: readonly PlayedGame[],
  { sheetId, title, pace }: RankingOptions,
): RankedPlayer[] => {
  const counted = games
    .filter(
      (game) =>
        game.status === 'confirmed' &&
        game.sheetId === sheetId &&
        (title === undefined || nameKey(game.title ?? '') === nameKey(title)),
    )
    .sort(byDate);

  const players = new Map<string, Omit<RankedPlayer, 'position'>>();
  counted.forEach(({ id, sides }) => {
    const winners = sides.filter(({ place }) => place === 1);
    const changes = pointChanges(sides, players, pace);

    sides.forEach((side) => {
      const won = winners.length === 1 && winners[0] === side;
      side.playerIds.forEach((playerId) => {
        const player = players.get(playerId) ?? { ...newcomer, playerId, wins: 0, changes: [] };
        const change = changes.get(playerId) ?? 0;
        player.points += change;
        player.played += 1;
        player.wins += won ? 1 : 0;
        player.changes.push({ gameId: id, change });
        players.set(playerId, player);
      });
    });
  });

  const best = [...players.values()].sort(
    (a, b) => b.points - a.points || (a.playerId < b.playerId ? -1 : 1),
  );
  return best.map((player) => ({
    ...player,
    position: 1 + best.findIndex(({ points }) => points === player.points),
  }));
};
