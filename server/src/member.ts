import { createMiddleware } from 'hono/factory';
import { Refusal } from './refusal';
import type { SignedIn } from './session';

export type Role = 'admin' | 'member';

/** The person asking, as a player of the group in the address. */
export interface Member {
  groupId: string;
  playerId: string;
  role: Role;
}

export interface InGroup extends SignedIn {
  Variables: SignedIn['Variables'] & { member: Member };
}

export const findMember = async (
  db: D1Database,
  groupId: string,
  userId: string,
): Promise<Member | null> => {
  const player = await db
    .prepare('SELECT id, role FROM players WHERE group_id = ? AND user_id = ?')
    .bind(groupId, userId)
    .first<{ id: string; role: Role }>();
  return player && { groupId, playerId: player.id, role: player.role };
};

/** The only way into /groups/:groupId. D1 has no row level security: this replaces it. */
export const requireMember = createMiddleware<InGroup>(async (c, next) => {
  const member = await findMember(c.env.DB, c.req.param('groupId') ?? '', c.var.userId);
  if (!member) throw new Refusal('unknown-group');
  c.set('member', member);
  await next();
});

export const requireAdmin = createMiddleware<InGroup>(async (c, next) => {
  if (c.var.member.role !== 'admin') throw new Refusal('admin-only');
  await next();
});
