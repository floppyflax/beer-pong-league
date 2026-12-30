import type { RankedPlayer } from '@elofight/shared/games/ranking';
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { convert, readCopy } from '../legacy/convert';
import type { GroupView } from '../src/groups';
import { historyOf, openApp } from './phone';

// Invented people. Ana runs the evening and the league; Eva only played, never registered.
const PEOPLE = ['ana', 'bob', 'chloe', 'dan', 'eva'];
const PSEUDOS: Record<string, string> = { chloe: "Chloé d'Arc", dan: 'Alex', bob: 'alex' };
const at = (minute: number) => `2026-05-23T20:${minute}:00.123456+00:00`;

const match = (id: string, a: string[], b: string[], score: [number, number], more = {}) => ({
  id,
  event_id: 'evening',
  league_id: null as string | null,
  status: 'confirmed',
  score_a: score[0],
  score_b: score[1],
  team_a_player_ids: a,
  team_b_player_ids: b,
  created_by_user_id: 'user-bob',
  created_at: at(15),
  ...more,
});

const seat = (scope: 'event_id' | 'league_id', container: string, person: string, i: number) => ({
  id: `${container}-${person}`,
  [scope]: container,
  player_id: person,
  pseudo_override: null,
  joined_at: at(10 + i),
});

const tables = () => ({
  players: PEOPLE.map((id) => ({ id, pseudo: PSEUDOS[id] ?? id, user_id: `user-${id}` })),
  users: [{ id: 'user-ana', email: 'ana@example.test' }],
  events: [{ id: 'evening', name: 'Soirée', creator_user_id: 'user-ana', created_at: at(10) }],
  leagues: [{ id: 'league', name: 'Ligue', creator_user_id: 'user-ana', created_at: at(10) }],
  event_memberships: PEOPLE.slice(0, 4).map((p, i) => seat('event_id', 'evening', p, i)),
  league_memberships: PEOPLE.slice(0, 3).map((p, i) => seat('league_id', 'league', p, i)),
  matches: [
    match('m1', ['ana', 'bob'], ['chloe', 'dan'], [10, 6]),
    match('m2', ['ana', 'chloe'], ['bob', 'dan'], [3, 10], { created_at: at(40), league_id: 'league' }),
    match('m3', ['ana'], ['bob'], [10, 2], { status: 'rejected' }),
    match('m4', ['ana'], ['bob'], [5, 5]),
  ],
});
type Tables = ReturnType<typeof tables>;

const csvOf = (all: Tables, counts: Partial<Record<keyof Tables, number>> = {}) =>
  [
    't,n,data',
    ...Object.entries(all).map(([name, rows]) => {
      const data = JSON.stringify(rows).replaceAll('"', '""');
      return `${name},${counts[name as keyof Tables] ?? rows.length},"${data}"`;
    }),
    'player_achievements,0,',
  ].join('\r\n');

let tokens = 0;
const run = (kind: 'event' | 'league' = 'event', change: (all: Tables) => void = () => {}) => {
  const all = tables();
  change(all);
  const id = kind === 'event' ? 'evening' : 'league';
  return convert(readCopy(csvOf(all)), kind, id, () => `token-${++tokens}`);
};

const send = (sql: string) =>
  env.DB.batch(
    sql
      .trim()
      .split('\n')
      .map((line) => env.DB.prepare(line)),
  );
const count = (table: string) => env.DB.prepare(`SELECT COUNT(*) FROM ${table}`).first('COUNT(*)');

describe('an event becomes a group', () => {
  it('can be opened by its admin, with its players, matches and ranking', async () => {
    const { sql, summary } = run();
    await send(sql);

    const ana = await openApp();
    const { body: group } = await ana.post<GroupView>(`/invitations/${summary.inviteToken}`, {
      playerId: 'evening-ana',
    });
    expect(group.me).toEqual({ id: 'evening-ana', role: 'admin' });
    expect(group.players.map(({ name }) => name).sort()).toEqual([
      'Alex 2',
      'alex',
      'ana',
      "Chloé d'Arc",
    ].sort());
    expect((await ana.post(`/groups/evening/invitation`)).status).toBeLessThan(300);

    const { games } = await historyOf(ana, '/groups/evening');
    expect(games.map(({ id, playedAt, recordedBy }) => [id, playedAt, recordedBy])).toEqual([
      ['m2', '2026-05-23T20:40:00.123Z', 'evening-bob'],
      ['m1', '2026-05-23T20:15:00.123Z', 'evening-bob'],
    ]);
    expect(games[0].sides).toEqual([
      { playerIds: ['evening-ana', 'evening-chloe'], place: 2 },
      { playerIds: ['evening-bob', 'evening-dan'], place: 1 },
    ]);

    const { body } = await ana.get<{ players: RankedPlayer[] }>('/groups/evening/rankings/beer-pong');
    expect(body.players[0].playerId).toBe('evening-bob');
  });

  it('leaves out refused and tied matches, and says so', () => {
    expect(run().summary).toMatchObject({ games: 2, skipped: { rejected: 1, tied: 1 } });
  });

  it('gives the admin the matches of someone who is not in the group', () => {
    const { sql } = run('event', ({ matches }) => {
      matches[0].created_by_user_id = 'user-eva';
    });
    expect(sql.split('\n').find((line) => line.includes("'m1'"))).toContain("'evening-ana', '2026");
  });
});

describe('a league becomes a group', () => {
  it('takes the matches of the league only, and adds who played without registering', () => {
    const { sql, summary } = run('league');
    expect(summary).toMatchObject({ players: 4, games: 1 });
    expect(summary.notes).toContain('"Alex 2" played without being registered: added');
    expect(sql).not.toContain("'m1'");
  });

  it('keeps one distinct player per group for the same person', async () => {
    await send(run('event').sql);
    await send(run('league').sql);
    expect(await count('players')).toBe(8);
  });
});

it('sends nothing twice', async () => {
  await send(run().sql);
  const before = [await count('groups'), await count('players'), await count('games')];
  await send(run().sql); // another private link, same rows
  expect([await count('groups'), await count('players'), await count('games')]).toEqual(before);
});

it('changes a name already taken or too long, and says so', () => {
  const { sql, summary } = run('event', ({ players }) => {
    players[2].pseudo = 'x'.repeat(50);
  });
  expect(summary.notes).toEqual([
    `"${'x'.repeat(50)}" becomes "${'x'.repeat(40)}"`,
    '"Alex" becomes "Alex 2"',
  ]);
  expect(sql).not.toContain('x'.repeat(41));
});

it('takes no contact detail', () => {
  const { sql, summary } = run();
  expect(sql + JSON.stringify(summary)).not.toMatch(/@|user-/);
});

describe('refuses', () => {
  it.each<[string, (all: Tables) => void, string]>([
    ['a team of four', (all) => all.matches[0].team_a_player_ids.push('x', 'y'), 'impossible teams'],
    ['an empty team', (all) => (all.matches[0].team_b_player_ids = []), 'impossible teams'],
    ['a player on both sides', (all) => (all.matches[0].team_b_player_ids = ['ana']), 'twice'],
    ['an unknown player', (all) => (all.matches[0].team_b_player_ids = ['zoe']), 'no player zoe'],
    ['a creator who did not play', (all) => all.event_memberships.shift(), 'not one of its players'],
  ])('%s', (_, change, message) => {
    // Ana also plays in every match: without her, only her registration is missing.
    const alone = message.startsWith('not one')
      ? (all: Tables) => {
          change(all);
          all.matches = [];
        }
      : change;
    expect(() => run('event', alone)).toThrow(message);
  });

  it('a copy with missing rows, naming the table', () => {
    expect(() => readCopy(csvOf(tables(), { matches: 83 }))).toThrow('"matches" should have 83');
  });

  it('a file cut in the middle', () => {
    expect(() => readCopy(csvOf(tables()).slice(0, -300))).toThrow('cut');
  });
});
