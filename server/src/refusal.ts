import type { RefusalReason as GameRefusalReason } from '@elofight/shared/games/result';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

const STATUS = {
  'invalid-request': 400,
  'signed-out': 401,
  'admin-only': 403,
  'author-or-admin-only': 403,
  // Also the answer to someone who is not in the group: they must not learn it exists.
  'unknown-group': 404,
  'unknown-player': 404,
  'unknown-sheet': 404,
  'unknown-game': 404,
  'unknown-route': 404,
  'invalid-link': 404,
  'name-taken': 409,
  'seat-taken': 409,
  'admin-keeps-seat': 409,
  'too-large': 413,
  'impossible-name': 422,
  'impossible-date': 422,
  'entry-not-allowed': 422,
  'wrong-side-count': 422,
  'wrong-player-count': 422,
  'duplicate-player': 422,
  'missing-winner': 422,
  'missing-score': 422,
  'missing-rank': 422,
  'impossible-cups': 422,
  'impossible-set': 422,
} as const satisfies Record<GameRefusalReason, 422> & Record<string, ContentfulStatusCode>;

/** Codes, not messages: the app words them for its players. */
export type Reason = keyof typeof STATUS;

export const isReason = (text: string): text is Reason => Object.hasOwn(STATUS, text);

/** Thrown anywhere in a request to refuse it. `existing` is the owner of a taken name. */
export class Refusal extends Error {
  readonly status: ContentfulStatusCode;

  constructor(
    readonly reason: Reason,
    readonly existing?: { id: string; name: string },
  ) {
    super(reason);
    this.status = STATUS[reason];
  }
}
