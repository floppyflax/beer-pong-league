import { createSheet, type GameSheet, nameKey, type NewGame } from '@elofight/shared/games/sheets';
import { Refusal } from './refusal';

/** The games a group created. The ready ones come with the app. */
export const readSheets = async (db: D1Database, groupId: string): Promise<GameSheet[]> => {
  const { results } = await db
    .prepare('SELECT data FROM sheets WHERE group_id = ? ORDER BY name_key')
    .bind(groupId)
    .all<{ data: string }>();
  return results.map(({ data }) => JSON.parse(data) as GameSheet);
};

export const addSheet = async (
  db: D1Database,
  groupId: string,
  game: Omit<NewGame, 'id'>,
): Promise<GameSheet> => {
  const created = createSheet(
    { ...game, id: crypto.randomUUID() },
    await readSheets(db, groupId),
  );
  if (!created.ok) {
    throw created.reason === 'name-taken'
      ? new Refusal('name-taken', { id: created.existing.id, name: created.existing.name })
      : new Refusal('impossible-name');
  }

  const { sheet } = created;
  const { meta } = await db
    .prepare(
      `INSERT INTO sheets (id, group_id, name_key, data, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT DO NOTHING`,
    )
    .bind(sheet.id, groupId, nameKey(sheet.name), JSON.stringify(sheet), new Date().toISOString())
    .run();
  // Someone created the same game in between: this time, createSheet sees it.
  return meta.changes === 0 ? addSheet(db, groupId, game) : sheet;
};
