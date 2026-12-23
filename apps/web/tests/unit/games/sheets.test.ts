import { describe, it, expect } from 'vitest';
import { createSheet, findSheet, READY_SHEETS } from '@elofight/shared/games/sheets';
import type { GameSheet } from '@elofight/shared/games/sheets';

const create = (name: string, groupSheets: GameSheet[] = [], id = 'new-game') =>
  createSheet({ id, name, winBy: 'highest-score' }, groupSheets);

const created = (name: string, id: string): GameSheet => {
  const outcome = create(name, [], id);
  if (!outcome.ok) throw new Error(outcome.reason);
  return outcome.sheet;
};

describe('Des jeux prêts à l’emploi', () => {
  it('donne les limites de chaque jeu', () => {
    expect(findSheet('beer-pong')).toMatchObject({
      sides: { min: 2, max: 2 },
      playersPerSide: { min: 1, max: 3 },
    });
    expect(findSheet('padel')).toMatchObject({
      sides: { min: 2, max: 2 },
      playersPerSide: { min: 2, max: 2 },
    });
    const boardGames = findSheet('board-games');
    expect(boardGames?.sides).toEqual({ min: 2, max: 8 });
    expect(boardGames?.playersPerSide.min).toBe(1);
    expect(boardGames?.playersPerSide.max).toBeGreaterThan(1);
  });

  it('donne pour chaque jeu un nom, des façons de saisir, un vocabulaire et un thème', () => {
    expect(READY_SHEETS.map((sheet) => sheet.id)).toEqual(['beer-pong', 'padel', 'board-games']);
    READY_SHEETS.forEach((sheet) => {
      expect(sheet.name).not.toBe('');
      expect(sheet.entries.length).toBeGreaterThan(0);
      expect(sheet.words.game).not.toBe('');
      expect(sheet.words.side).not.toBe('');
      expect(sheet.theme).not.toBe('');
    });
  });

  it('dit qu’un jeu est inconnu, sans en choisir un autre', () => {
    expect(findSheet('curling')).toBeUndefined();
  });

  it('retrouve aussi un jeu créé par le groupe', () => {
    const tongs = created('Lancer de tongs', 'g1');
    expect(findSheet('g1', [tongs])).toBe(tongs);
  });
});

describe('Un groupe crée le jeu qu’il veut', () => {
  it('complète tout ce que le groupe n’a pas dit', () => {
    const outcome = createSheet({ id: 'g1', name: '  Lancer de tongs ', winBy: 'highest-score' }, []);
    expect(outcome).toEqual({
      ok: true,
      sheet: {
        id: 'g1',
        name: 'Lancer de tongs',
        sides: { min: 2, max: 16 },
        playersPerSide: { min: 1, max: 8 },
        entries: ['score', 'order', 'winner'],
        bestScore: 'highest',
        words: { game: 'partie', side: 'camp' },
        theme: 'neutral',
      },
    });
  });

  it.each([
    ['winner', ['winner', 'order'], undefined],
    ['order', ['order', 'winner'], undefined],
    ['highest-score', ['score', 'order', 'winner'], 'highest'],
    ['lowest-score', ['score', 'order', 'winner'], 'lowest'],
  ] as const)('propose d’abord la façon de gagner choisie : %s', (winBy, entries, bestScore) => {
    const outcome = createSheet({ id: 'g1', name: 'Lancer de tongs', winBy }, []);
    expect(outcome.ok && outcome.sheet.entries).toEqual(entries);
    expect(outcome.ok && outcome.sheet.bestScore).toBe(bestScore);
  });

  it.each(['', '   ', ' - '])('refuse un nom manquant : « %s »', (name) => {
    expect(create(name)).toEqual({ ok: false, reason: 'missing-name' });
  });

  it.each(['baby foot', 'BABYFOOT', 'Bâby-Foot'])(
    'refuse « %s » quand le groupe a déjà « Baby-foot », et le désigne',
    (name) => {
      const existing = created('Baby-foot', 'g1');
      expect(create(name, [existing])).toEqual({ ok: false, reason: 'name-taken', existing });
    },
  );

  it('refuse un jeu déjà prêt à l’emploi, et désigne sa fiche', () => {
    expect(create('Padel')).toEqual({
      ok: false,
      reason: 'name-taken',
      existing: findSheet('padel'),
    });
  });
});
