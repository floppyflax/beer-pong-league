import { env } from 'cloudflare:workers';
import { expect, it, vi } from 'vitest';
import { createBand, refused } from './phone';

it('says nothing about what broke', async () => {
  const { ana, path } = await createBand([]);
  const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await env.DB.prepare('DROP TABLE games').run();

  expect(await ana.get(`${path}/games`)).toEqual({
    status: 500,
    body: { reason: 'server-error' },
  });
  expect(logged).toHaveBeenCalled();
});

it('answers an unknown address like any other refusal', async () => {
  const { ana, path } = await createBand([]);
  expect(await ana.get(`${path}/nothing`)).toEqual(refused(404, 'unknown-route'));
});
