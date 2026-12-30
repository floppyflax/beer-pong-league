/**
 * One-time move of the first site's matches into groups of the new app.
 * Plan: openspec/changes/import-first-party. Delete this folder once it is done.
 *
 * It reads the copy of the old database and writes SQL; it sends nothing.
 * The server does not check these rows, so every rule it has is applied here.
 */

import { nameKey } from '../../packages/shared/src/games/sheets.ts';

interface Player {
  id: string;
  pseudo: string;
  user_id: string | null;
}
interface Membership {
  id: string;
  event_id?: string;
  league_id?: string;
  player_id: string;
  pseudo_override: string | null;
  joined_at: string;
}
interface Container {
  id: string;
  name: string;
  creator_user_id: string | null;
  created_at: string;
}
interface Match {
  id: string;
  event_id: string | null;
  league_id: string | null;
  status: string;
  score_a: number;
  score_b: number;
  team_a_player_ids: string[];
  team_b_player_ids: string[];
  created_by_user_id: string | null;
  created_at: string;
}

export interface Copy {
  players: Player[];
  events: Container[];
  leagues: Container[];
  event_memberships: Membership[];
  league_memberships: Membership[];
  matches: Match[];
}

const TABLES = [
  'players',
  'events',
  'leagues',
  'event_memberships',
  'league_memberships',
  'matches',
] as const satisfies (keyof Copy)[];

export interface Imported {
  sql: string;
  summary: {
    group: string;
    inviteToken: string;
    admin: string;
    players: number;
    games: number;
    /** Matches left out, by reason. */
    skipped: Record<string, number>;
    /** Names that had to change, and players a match names without a registration. */
    notes: string[];
  };
}

const MAX_NAME = 40;

/** Rows of a CSV file. A quoted cell may hold commas, quotes ("") and line breaks. */
const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y;
  while (cell.lastIndex < text.length) {
    const match = cell.exec(text);
    if (!match) throw new Error('The copy is cut or is not a CSV file.');
    const [, quoted, plain, end] = match;
    row.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
    if (end !== ',') {
      rows.push(row);
      row = [];
    }
  }
  return rows;
};

/** The copy has three columns: table, number of rows, rows in JSON. */
export const readCopy = (csv: string): Copy => {
  const lines = new Map(parseCsv(csv.replace(/^\uFEFF/, '')).map(([t, n, data]) => [t, { n, data }]));
  const read = (table: string): unknown[] => {
    const line = lines.get(table);
    if (!line) throw new Error(`The copy has no table "${table}".`);
    // An empty table was exported without rows at all.
    const rows: unknown = line.data?.startsWith('[') ? JSON.parse(line.data) : [];
    if (!Array.isArray(rows) || rows.length !== Number(line.n)) {
      throw new Error(`The copy is incomplete: "${table}" should have ${line.n} rows.`);
    }
    return rows;
  };
  return Object.fromEntries(TABLES.map((table) => [table, read(table)])) as unknown as Copy;
};

const quote = (value: string | null): string =>
  value === null ? 'NULL' : `'${value.replaceAll("'", "''")}'`;

/** Same format as the server, which sorts dates as texts. */
const isoDate = (date: string): string => new Date(date).toISOString();

const skipReason = ({ status, score_a, score_b }: Match): string | null => {
  if (status !== 'confirmed') return status;
  return score_a === score_b ? 'tied' : null;
};

const checkTeams = ({ id, team_a_player_ids: a, team_b_player_ids: b }: Match): void => {
  const isPossible = [a, b].every((team) => team.length >= 1 && team.length <= 3);
  if (!isPossible) throw new Error(`Match ${id} has impossible teams.`);
  if (new Set([...a, ...b]).size !== a.length + b.length) {
    throw new Error(`Match ${id} has the same player twice.`);
  }
};

/** Turn an event or a league into a group. `newToken` makes its private link. */
export const convert = (
  copy: Copy,
  kind: 'event' | 'league',
  id: string,
  newToken: () => string,
): Imported => {
  const key = kind === 'event' ? 'event_id' : 'league_id';
  const container = copy[`${kind}s`].find((row) => row.id === id);
  if (!container) throw new Error(`The copy has no ${kind} ${id}.`);

  const matches = copy.matches.filter((match) => match[key] === id);
  const skipped: Record<string, number> = {};
  const kept = matches.filter((match) => {
    const reason = skipReason(match);
    if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
    return !reason;
  });
  kept.forEach(checkTeams);

  const known = new Map(copy.players.map((player) => [player.id, player]));
  const notes: string[] = [];
  const taken = new Set<string>();

  /** A name of 40 characters at most that nobody has in this group. */
  const freeName = (wanted: string): string => {
    const base = nameKey(wanted) === '' ? 'Joueur' : wanted.trim();
    let name = base.slice(0, MAX_NAME).trim();
    for (let i = 2; taken.has(nameKey(name)); i++) {
      name = `${base.slice(0, MAX_NAME - ` ${i}`.length).trim()} ${i}`;
    }
    if (name !== wanted.trim()) notes.push(`"${wanted}" becomes "${name}"`);
    taken.add(nameKey(name));
    return name;
  };

  // The same person can be in two groups: a seat has its own id, not the person's.
  const seats = new Map<string, { id: string; name: string; userId: string | null }>();
  const addSeat = (playerId: string, seatId: string, override: string | null): void => {
    const player = known.get(playerId);
    if (!player) throw new Error(`The copy has no player ${playerId}.`);
    const name = freeName(override ?? player.pseudo);
    seats.set(playerId, { id: seatId, name, userId: player.user_id });
  };

  copy[`${kind}_memberships`]
    .filter((row) => row[key] === id)
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at) || a.id.localeCompare(b.id))
    .forEach((row) => addSeat(row.player_id, row.id, row.pseudo_override));

  for (const playerId of kept.flatMap((m) => [...m.team_a_player_ids, ...m.team_b_player_ids])) {
    if (seats.has(playerId)) continue;
    addSeat(playerId, `${playerId}-${id}`, null);
    notes.push(`"${seats.get(playerId)?.name}" played without being registered: added`);
  }

  const seatOf = (userId: string | null) =>
    userId === null ? undefined : [...seats.values()].find((seat) => seat.userId === userId);
  const admin = seatOf(container.creator_user_id);
  if (!admin) throw new Error(`The person who created ${kind} ${id} is not one of its players.`);

  const dates = kept.map((match) => isoDate(match.created_at)).sort();
  const createdAt = dates[0] ?? isoDate(container.created_at);
  const inviteToken = newToken();
  const group = container.name.trim().slice(0, MAX_NAME).trim();

  const insert = (table: string, columns: string, unique: string, values: (string | null)[]) =>
    `INSERT INTO ${table} (${columns}) VALUES (${values.map(quote).join(', ')}) ON CONFLICT (${unique}) DO NOTHING;`;

  const sql = [
    insert('groups', 'id, name, invite_token, created_at', 'id', [id, group, inviteToken, createdAt]),
    ...[...seats.values()].map((seat) =>
      insert('players', 'id, group_id, name, name_key, role, created_at', 'id', [
        seat.id,
        id,
        seat.name,
        nameKey(seat.name),
        seat === admin ? 'admin' : 'member',
        createdAt,
      ]),
    ),
    ...kept.map((match) => {
      const side = (team: string[], isWinner: boolean) => ({
        playerIds: team.map((playerId) => seats.get(playerId)?.id),
        place: isWinner ? 1 : 2,
      });
      const isFirst = match.score_a > match.score_b;
      const playedAt = isoDate(match.created_at);
      return insert(
        'games',
        'group_id, id, sheet_id, played_at, sides, recorded_by, recorded_at',
        'group_id, id',
        [
          id,
          match.id,
          'beer-pong',
          playedAt,
          JSON.stringify([
            side(match.team_a_player_ids, isFirst),
            side(match.team_b_player_ids, !isFirst),
          ]),
          (seatOf(match.created_by_user_id) ?? admin).id,
          playedAt,
        ],
      );
    }),
  ];

  return {
    sql: `${sql.join('\n')}\n`,
    summary: {
      group,
      inviteToken,
      admin: admin.name,
      players: seats.size,
      games: kept.length,
      skipped,
      notes,
    },
  };
};
