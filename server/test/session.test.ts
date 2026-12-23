import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import app from '../src/index';
import type { GroupView } from '../src/groups';
import { createBand, openApp, phoneWith, refused, routesOf } from './phone';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const setExpiry = (token: string | undefined, expiresAt: string) =>
  env.DB.prepare('UPDATE session SET expiresAt = ? WHERE token = ?')
    .bind(expiresAt, token?.split('.')[0])
    .run();

const readSession = (token: string | undefined) =>
  env.DB.prepare('SELECT expiresAt, ipAddress FROM session WHERE token = ?')
    .bind(token?.split('.')[0])
    .first<{ expiresAt: string; ipAddress: string | null }>();

describe('playing without an account', () => {
  it('lets a new phone create a group and join another, with nothing about its owner', async () => {
    const { invitation, ids } = await createBand();
    const phone = await openApp();

    const created = await phone.post<GroupView>('/groups', { name: 'Bureau', playerName: 'Zoé' });
    const joined = await phone.post<GroupView>(invitation, { playerId: ids.Bob });

    expect([created.status, joined.status]).toEqual([201, 200]);
  });

  it('still knows the phone two months later, for one more year', async () => {
    const { ana } = await createBand();
    await setExpiry(ana.token, inDays(365 - 60));

    const { body } = await ana.get<{ groups: unknown[] }>('/groups');

    expect(body.groups).toHaveLength(1);
    const session = await readSession(ana.token);
    expect(Date.parse(session?.expiresAt ?? '')).toBeGreaterThan(Date.now() + 364 * DAY);
  });

  it('forgets a phone unused for more than a year', async () => {
    const { ana } = await createBand();
    await setExpiry(ana.token, inDays(-1));

    expect(await ana.get('/groups')).toEqual(refused(401, 'signed-out'));
  });

  it('gives two phones two identities', async () => {
    const [{ ana, path }, other] = [await createBand(), await openApp()];

    expect((await other.get('/groups')).body).toEqual({ groups: [] });
    expect(await other.get(path)).toEqual(refused(404, 'unknown-group'));
    expect((await ana.get(path)).status).toBe(200);
  });

  it('goes by the token alone, on a phone that keeps cookies too', async () => {
    const signIn = (headers: Record<string, string> = {}) =>
      exports.default.fetch('http://localhost/api/auth/sign-in/anonymous', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: '{}',
      });
    const cookie = (await signIn()).headers.get('set-cookie')?.split(';')[0] ?? '';

    const withCookie = await exports.default.fetch('http://localhost/groups', {
      headers: { cookie },
    });

    expect(cookie).not.toBe('');
    expect(withCookie.status).toBe(401);
    expect((await signIn({ cookie })).status).toBe(200);
  });

  it('does not keep the IP address', async () => {
    const { token } = await openApp();
    expect((await readSession(token))?.ipAddress).toBeFalsy();
  });
});

describe('nothing without an identity', () => {
  const guarded = routesOf(app).filter(
    ({ path }) => path !== '/health' && !path.startsWith('/api/auth/'),
  );

  it('covers every route of the server', () => {
    expect(guarded.length).toBeGreaterThan(10);
  });

  it.each(guarded)('$method $path', async ({ method, path }) => {
    const { path: groupPath, invitation, ana } = await createBand([]);
    const realPath = path
      .replace('/groups/:groupId', groupPath)
      .replace('/invitations/:token', invitation);
    const [unsigned] = (ana.token ?? '').split('.');

    for (const token of [undefined, 'made-up', 'made-up.signature', unsigned]) {
      const answer = await phoneWith(token).send(method)(
        realPath,
        method === 'GET' ? undefined : {},
      );
      expect(answer).toEqual({ status: 401, body: { reason: 'signed-out' } });
    }
  });
});
