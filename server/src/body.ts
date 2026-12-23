import type { GameEntry } from '@elofight/shared/games/result';
import { nameKey } from '@elofight/shared/games/sheets';
import type { Context } from 'hono';
import { z } from 'zod';
import { isReason, Refusal } from './refusal';

// The error message of a field is the reason sent back to the app.

const DAY = 24 * 60 * 60 * 1000;

const name = z
  .string('impossible-name')
  .trim()
  .max(40, 'impossible-name')
  .refine((text) => nameKey(text) !== '', 'impossible-name');

/** A phone may be ahead by a few hours, never by days. Stored in UTC. */
const playedAt = z.iso
  .datetime({ offset: true, error: 'impossible-date' })
  .refine((date) => Date.parse(date) <= Date.now() + DAY, 'impossible-date')
  .transform((date) => new Date(date).toISOString());

const sides = z.array(z.array(z.string()));
const winner = z.number().nullable();
const perSide = z.array(z.number().nullable());

const entry = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('cups'), sides, winner, cupsLeft: z.number() }),
  z.object({ kind: z.literal('sets'), sides, sets: z.array(z.tuple([z.number(), z.number()])) }),
  z.object({ kind: z.literal('score'), sides, scores: perSide }),
  z.object({ kind: z.literal('order'), sides, ranks: perSide }),
  z.object({ kind: z.literal('winner'), sides, winner }),
]) satisfies z.ZodType<GameEntry>;

export const groupBody = z.object({ name, playerName: name });
export const playerBody = z.object({ name });
/** Take the seat of a player without the app, or come in under a new name. */
export const joinBody = z.object({
  playerId: z.string().optional(),
  playerName: name.optional(),
});
export const sheetBody = z.object({
  name,
  winBy: z.enum(['winner', 'order', 'highest-score', 'lowest-score']),
});
export const gameBody = z.object({
  sheetId: z.string(),
  title: name.nullish(),
  playedAt,
  entry,
});
export const gameId = z.uuid();

/** Fields the schema does not name are dropped: the server never reads them. */
export const readBody = async <T>(c: Context, schema: z.ZodType<T>): Promise<T> => {
  const json: unknown = await c.req.json().catch(() => undefined);
  const { data, error } = schema.safeParse(json);
  if (error) {
    const reason = error.issues.map(({ message }) => message).find(isReason);
    throw new Refusal(reason ?? 'invalid-request');
  }
  return data;
};
