/**
 * Game sheets — what the app must know about a game to record it and rank it.
 *
 * A sheet is plain data, never code: the sheets a group creates are meant to be
 * stored and read back in this same shape. Pure module, no platform dependency.
 */

/** How a result can be entered. */
export type EntryKind = 'cups' | 'sets' | 'score' | 'order' | 'winner';

export interface Range {
  min: number;
  max: number;
}

export interface GameSheet {
  id: string;
  name: string;
  /** Teams, or single players, facing each other in one game. */
  sides: Range;
  playersPerSide: Range;
  /** Allowed ways to enter a result. The first one is the one to offer. */
  entries: readonly EntryKind[];
  /** Which score wins. Set if and only if `entries` contains 'score'. */
  bestScore?: 'highest' | 'lowest';
  /** Singular words shown to players. */
  words: { game: string; side: string };
  /** Name of the visual theme. The colors and pictures live in the app. */
  theme: string;
}

export const READY_SHEETS: readonly GameSheet[] = [
  {
    id: 'beer-pong',
    name: 'Beer pong',
    sides: { min: 2, max: 2 },
    playersPerSide: { min: 1, max: 3 },
    entries: ['cups'],
    words: { game: 'match', side: 'équipe' },
    theme: 'beer-pong',
  },
  {
    id: 'padel',
    name: 'Padel',
    sides: { min: 2, max: 2 },
    playersPerSide: { min: 2, max: 2 },
    entries: ['sets'],
    words: { game: 'match', side: 'équipe' },
    theme: 'padel',
  },
  {
    id: 'board-games',
    name: 'Jeux de société',
    sides: { min: 2, max: 8 },
    playersPerSide: { min: 1, max: 8 },
    entries: ['order', 'score', 'winner'],
    bestScore: 'highest',
    words: { game: 'partie', side: 'camp' },
    theme: 'board-games',
  },
];

/** The sheet of a game, or `undefined` when neither the app nor the group knows it. */
export const findSheet = (
  id: string,
  groupSheets: readonly GameSheet[] = [],
): GameSheet | undefined => [...READY_SHEETS, ...groupSheets].find((sheet) => sheet.id === id);

/** Same key for « Baby-foot », « baby foot » and « BABYFOOT ». */
export const nameKey = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // accents
    .replace(/[\s\-\u2010-\u2015]/g, '') // spaces, hyphens and dashes
    .toLowerCase();

export interface NewGame {
  /** Chosen by the caller, unique: two games sharing an id would share a ranking. */
  id: string;
  name: string;
  winBy: 'winner' | 'order' | 'highest-score' | 'lowest-score';
}

export type NewSheet =
  | { ok: true; sheet: GameSheet }
  | { ok: false; reason: 'missing-name' }
  | { ok: false; reason: 'name-taken'; existing: GameSheet };

/**
 * Whatever the group chose, it can still enter an order or a lone winner: the
 * scores are not always written down.
 */
const ENTRIES: Record<NewGame['winBy'], Pick<GameSheet, 'entries' | 'bestScore'>> = {
  winner: { entries: ['winner', 'order'] },
  order: { entries: ['order', 'winner'] },
  'highest-score': { entries: ['score', 'order', 'winner'], bestScore: 'highest' },
  'lowest-score': { entries: ['score', 'order', 'winner'], bestScore: 'lowest' },
};

/** Build the sheet of a game invented by a group, from its name and how it is won. */
export const createSheet = (game: NewGame, groupSheets: readonly GameSheet[]): NewSheet => {
  const key = nameKey(game.name);
  if (key === '') return { ok: false, reason: 'missing-name' };

  const existing = [...READY_SHEETS, ...groupSheets].find((sheet) => nameKey(sheet.name) === key);
  if (existing) return { ok: false, reason: 'name-taken', existing };

  return {
    ok: true,
    sheet: {
      id: game.id,
      name: game.name.trim(),
      sides: { min: 2, max: 16 },
      playersPerSide: { min: 1, max: 8 },
      ...ENTRIES[game.winBy],
      words: { game: 'partie', side: 'camp' },
      theme: 'neutral',
    },
  };
};
