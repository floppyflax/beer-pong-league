import { betterAuth } from 'better-auth';
import { anonymous, bearer } from 'better-auth/plugins';
import { createMiddleware } from 'hono/factory';
import { Refusal } from './refusal';

const DAY = 24 * 60 * 60;

export const createAuth = (env: Env, baseURL: string) =>
  betterAuth({
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL,
    // A year without opening the app, counted again from each day it is opened.
    session: { expiresIn: 365 * DAY, updateAge: DAY },
    advanced: { ipAddress: { disableIpTracking: true } },
    plugins: [
      // Deleting oneself comes with accounts: it would leave a group without its admin.
      anonymous({ disableDeleteAnonymousUser: true }),
      bearer({ requireSignature: true }),
    ],
  });

export interface SignedIn {
  Bindings: Env;
  Variables: { userId: string };
}

export const requireSession = createMiddleware<SignedIn>(async (c, next) => {
  const auth = createAuth(c.env, new URL(c.req.url).origin);
  const authorization = c.req.header('authorization') ?? '';
  const session = await auth.api.getSession({ headers: new Headers({ authorization }) });
  if (!session) throw new Refusal('signed-out');
  c.set('userId', session.user.id);
  await next();
});
