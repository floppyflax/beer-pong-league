import { env, exports } from 'cloudflare:workers';
import { getMigrations } from 'better-auth/db/migration';
import { expect, it } from 'vitest';
import { createAuth } from '../src/session';

it('answers once the database is ready', async () => {
  const response = await exports.default.fetch('http://localhost/health');
  expect([response.status, await response.json()]).toEqual([200, { ok: true }]);
});

it('has the tables Better Auth expects, and nothing left to create', async () => {
  const { toBeCreated, toBeAdded } = await getMigrations(
    createAuth(env, 'http://localhost').options,
  );
  expect({ toBeCreated, toBeAdded }).toEqual({ toBeCreated: [], toBeAdded: [] });
});
