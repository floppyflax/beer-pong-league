/**
 * The seasons of a group: every three months the count starts again from zero,
 * and whoever took the most points is the champion. Levels never restart.
 *
 * Nothing is stored here either. The calendar comes from the day the group was
 * created, never from a game: fixing a game must not move the seasons.
 *
 * Pure module, no platform dependency: it runs in the app and on the server.
 */

import type { PlayedGame, RankedPlayer } from './ranking';

export interface SeasonDates {
  /** From 1. */
  number: number;
  /** ISO dates. The season stops just before `endsAt`. */
  startsAt: string;
  endsAt: string;
}

export interface SeasonPlayer {
  playerId: string;
  /** Points won and lost during the season. */
  points: number;
  /** Games played during the season. */
  played: number;
  /**
   * Shared by players with the same points. A newcomer has none. Once the season
   * is over, position 1 is the champion.
   */
  position: number | null;
}

export interface Season extends SeasonDates {
  /** Most points first, newcomers included. */
  players: SeasonPlayer[];
}

const SEASON_MONTHS = 3;

/** Seasons change on the 1st at 4:00 UTC, so that an evening stays in one season across Europe. */
const CHANGE_HOUR = 4;

/** Months since year 0, a night belonging to the day before. */
const monthOf = (date: string): number => {
  const day = new Date(Date.parse(date) - CHANGE_HOUR * 3_600_000);
  return day.getUTCFullYear() * 12 + day.getUTCMonth();
};

const startOf = (month: number): string =>
  new Date(Date.UTC(Math.floor(month / 12), month % 12, 1, CHANGE_HOUR)).toISOString();

/** The season of a date, for a group created on `createdAt`. Older games belong to the first one. */
export const seasonNumber = (createdAt: string, date: string): number =>
  Math.max(1, Math.ceil((monthOf(date) - monthOf(createdAt)) / SEASON_MONTHS));

/** The first season also has what is left of the month the group was created in. */
export const seasonDates = (createdAt: string, number: number): SeasonDates => {
  const lastMonth = monthOf(createdAt) + number * SEASON_MONTHS;
  return {
    number,
    startsAt: number === 1 ? createdAt : startOf(lastMonth - SEASON_MONTHS + 1),
    endsAt: startOf(lastMonth + 1),
  };
};

/**
 * Every season in which the game was played, oldest first. `ranking` is what
 * `rankGames` made of `games`.
 */
export const rankSeasons = (
  ranking: readonly RankedPlayer[],
  games: readonly PlayedGame[],
  createdAt: string,
): Season[] => {
  const seasonOf = new Map(
    games.map(({ id, playedAt }) => [id, seasonNumber(createdAt, playedAt)]),
  );
  const careers = ranking.map(({ playerId, changes }) => ({
    playerId,
    changes: changes.map(({ gameId, change }) => ({ change, season: seasonOf.get(gameId) ?? 1 })),
  }));
  const numbers = [
    ...new Set(careers.flatMap(({ changes }) => changes.map(({ season }) => season))),
  ].sort((a, b) => a - b);

  return numbers.map((number) => {
    const players = careers
      .flatMap(({ playerId, changes }) => {
        const own = changes.filter(({ season }) => season === number);
        if (own.length === 0) return [];
        return {
          playerId,
          points: own.reduce((sum, { change }) => sum + change, 0),
          played: own.length,
          // Everyone starts at the same level in the first season of a game: nobody is new.
          isNewcomer: number !== numbers[0] && changes[0].season === number,
        };
      })
      .sort((a, b) => b.points - a.points || (a.playerId < b.playerId ? -1 : 1));
    const ranked = players.filter(({ isNewcomer }) => !isNewcomer);

    return {
      ...seasonDates(createdAt, number),
      players: players.map(({ isNewcomer, ...player }) => ({
        ...player,
        position: isNewcomer
          ? null
          : 1 + ranked.findIndex(({ points }) => points === player.points),
      })),
    };
  });
};
