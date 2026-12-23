import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { games } from './games';
import { group, groups, invitations } from './groups';
import { requireMember } from './member';
import { Refusal } from './refusal';
import { createAuth, requireSession, type SignedIn } from './session';

const app = new Hono<SignedIn>();

app.onError((error, c) => {
  if (error instanceof Refusal) {
    const { reason, existing, status } = error;
    return c.json({ reason, ...(existing && { existing }) }, status);
  }
  console.error(error);
  return c.json({ reason: 'server-error' }, 500);
});
app.notFound(() => {
  throw new Refusal('unknown-route');
});

app.use(
  bodyLimit({
    maxSize: 64 * 1024,
    onError: () => {
      throw new Refusal('too-large');
    },
  }),
);

app.get('/health', (c) => c.json({ ok: true }));
app.on(['GET', 'POST'], '/api/auth/*', (c) => {
  // Phones keep cookies on their own, and Better Auth would then treat them as browsers.
  const request = new Request(c.req.raw);
  request.headers.delete('cookie');
  return createAuth(c.env, new URL(c.req.url).origin).handler(request);
});

// Everything below needs an identity, and everything in a group needs to be in it.
app.use(requireSession);
app.route('/groups', groups);
app.route('/invitations', invitations);
app.use('/groups/:groupId/*', requireMember);
app.route('/groups/:groupId', group);
app.route('/groups/:groupId', games);

export default app;
