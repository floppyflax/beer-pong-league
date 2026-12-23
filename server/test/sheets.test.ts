import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { addSheet, readSheets } from '../src/sheets';
import { createBand } from './phone';

it('sees a game that someone else created between its check and its write', async () => {
  const { path } = await createBand([]);
  const groupId = path.replace('/groups/', '');
  const someoneElse = () => addSheet(env.DB, groupId, { name: 'Baby-foot', winBy: 'order' });

  const lateDb = {
    prepare: (sql: string) => {
      const statement = env.DB.prepare(sql);
      if (!sql.startsWith('INSERT')) return statement;
      return {
        bind: (...values: unknown[]) => ({
          run: async () => {
            await someoneElse();
            return statement.bind(...values).run();
          },
        }),
      };
    },
  } as D1Database;

  await expect(addSheet(lateDb, groupId, { name: 'baby foot', winBy: 'order' })).rejects.toThrow(
    'name-taken',
  );
  expect((await readSheets(env.DB, groupId)).map(({ name }) => name)).toEqual(['Baby-foot']);
});
