-- Dates are ISO texts in UTC, so they sort as they are.
-- `name_key` is the name without capitals, accents, spaces or hyphens (nameKey).

CREATE TABLE groups (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  invite_token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
) STRICT;

-- A player without the app has no `user_id`. Games point to players, never to
-- users: joining, leaving a seat or linking an account touches one row here.
CREATE TABLE players (
  id TEXT NOT NULL PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups (id),
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  user_id TEXT REFERENCES user (id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TEXT NOT NULL,
  UNIQUE (group_id, name_key),
  UNIQUE (group_id, user_id)
) STRICT;
CREATE INDEX players_by_user ON players (user_id);

-- Games created by a group. `data` is a GameSheet (packages/shared/src/games/sheets.ts).
CREATE TABLE sheets (
  id TEXT NOT NULL PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups (id),
  name_key TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (group_id, name_key)
) STRICT;

-- `id` comes from the phone, so that a game sent twice is recorded once.
-- `sides` and `detail` are a GameResult (packages/shared/src/games/result.ts).
CREATE TABLE games (
  group_id TEXT NOT NULL REFERENCES groups (id),
  id TEXT NOT NULL,
  sheet_id TEXT NOT NULL,
  title TEXT,
  played_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  sides TEXT NOT NULL,
  detail TEXT,
  recorded_by TEXT NOT NULL REFERENCES players (id),
  recorded_at TEXT NOT NULL,
  removed_at TEXT,
  PRIMARY KEY (group_id, id)
) STRICT;
CREATE INDEX games_by_date ON games (group_id, played_at, id);
