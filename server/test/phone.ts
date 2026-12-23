import type { GameEntry } from '@elofight/shared/games/result';
import type { RankedPlayer } from '@elofight/shared/games/ranking';
import { exports } from 'cloudflare:workers';
import { expect } from 'vitest';
import type { GameView } from '../src/games';
import type { GroupView } from '../src/groups';

export interface Answer<T> {
  status: number;
  body: T;
}

/** What a refused request receives. */
export const refused = (status: number, reason: string) => ({
  status,
  body: expect.objectContaining({ reason }),
});

const request = (method: string, path: string, token?: string, body?: unknown) =>
  exports.default.fetch(`http://localhost${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.7', // Cloudflare always adds it
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** Someone's phone, with the identity in `token`. */
export const phoneWith = (token?: string) => {
  const send =
    (method: string) =>
    async <T>(path: string, body?: unknown): Promise<Answer<T>> => {
      const response = await request(method, path, token, body);
      return { status: response.status, body: await response.json<T>() };
    };
  return {
    token,
    send,
    get: send('GET'),
    post: send('POST'),
    put: send('PUT'),
    patch: send('PATCH'),
    delete: send('DELETE'),
  };
};
export type Phone = ReturnType<typeof phoneWith>;

/** First launch of the app on a new phone. */
export const openApp = async (): Promise<Phone> => {
  const response = await request('POST', '/api/auth/sign-in/anonymous', undefined, {});
  await response.body?.cancel();
  return phoneWith(response.headers.get('set-auth-token') ?? undefined);
};

/** Ana's group, with Ana on her phone and the others without the app. */
export const createBand = async (guests = ['Bob', 'Chloé', 'Dan', 'Eva']) => {
  const ana = await openApp();
  const { body: group } = await ana.post<GroupView>('/groups', {
    name: 'Padel du mardi',
    playerName: 'Ana',
  });
  const path = `/groups/${group.id}`;
  const ids: Record<string, string> = { Ana: group.me.id };
  for (const name of guests) {
    const { body } = await ana.post<{ id: string }>(`${path}/players`, { name });
    ids[name] = body.id;
  }
  return { ana, path, ids, invitation: `/invitations/${group.inviteToken}` };
};
export type Band = Awaited<ReturnType<typeof createBand>>;

/** Someone opens the link of the group and takes the seat of a player without the app. */
export const takeSeat = async ({ invitation, ids }: Band, name: string): Promise<Phone> => {
  const phone = await openApp();
  await phone.post(invitation, { playerId: ids[name] });
  return phone;
};

/** A set of padel, first side against second side. */
export const padelSet = (
  { ids }: Pick<Band, 'ids'>,
  [first, second]: [string[], string[]],
  score: [number, number],
  playedAt = '2026-01-06T19:00:00.000Z',
) => ({
  sheetId: 'padel',
  playedAt,
  entry: {
    kind: 'sets',
    sides: [first, second].map((side) => side.map((name) => ids[name])),
    sets: [score],
  } satisfies GameEntry,
});

/** Every route the server declares, once each. */
export const routesOf = ({ routes }: { routes: { method: string; path: string }[] }) => {
  const names = routes
    .filter(({ method }) => method !== 'ALL')
    .map(({ method, path }) => `${method} ${path}`);
  return [...new Set(names)].map((name) => {
    const [method, path] = name.split(' ');
    return { method, path };
  });
};

export const newGameId = () => crypto.randomUUID();

export const historyOf = async (phone: Phone, path: string, query = '') =>
  (await phone.get<{ games: GameView[]; next: string | null }>(`${path}/games${query}`)).body;

/** Points of each player, by name. */
export const pointsIn = async (phone: Phone, { path, ids }: Band, sheetId = 'padel', query = '') => {
  const { body } = await phone.get<{ players: RankedPlayer[] }>(
    `${path}/rankings/${sheetId}${query}`,
  );
  return Object.fromEntries(
    Object.entries(ids).flatMap(([name, id]) => {
      const player = body.players.find(({ playerId }) => playerId === id);
      return player ? [[name, player.points]] : [];
    }),
  );
};
