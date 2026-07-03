CREATE TYPE match_status AS ENUM (
  'SCHEDULED','TIMED','LIVE','IN_PLAY','PAUSED','FINISHED','POSTPONED','CANCELED'
);
CREATE TYPE match_stage AS ENUM (
  'GROUP','ROUND_OF_32','ROUND_OF_16','QUARTER_FINAL','SEMI_FINAL','THIRD_PLACE','FINAL'
);

CREATE TABLE teams (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  short_name  text,
  tla         text,
  crest_b64   text,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE matches (
  id                 text PRIMARY KEY,
  stage              match_stage NOT NULL,
  group_name         char(1),
  fifa_match_number  int UNIQUE,
  bracket_slot       int,
  utc_date           timestamptz,
  status             match_status NOT NULL DEFAULT 'SCHEDULED',
  home_team_id       text REFERENCES teams(id),
  away_team_id       text REFERENCES teams(id),
  home_placeholder   text,
  away_placeholder   text,
  home_score         int,
  away_score         int,
  home_score_ht      int,
  away_score_ht      int,
  home_score_et      int,
  away_score_et      int,
  home_pens          int,
  away_pens          int,
  winner             text CHECK (winner IN ('HOME','AWAY','DRAW')),
  feeds_into_id      text REFERENCES matches(id),
  last_updated       timestamptz NOT NULL DEFAULT now(),
  raw                jsonb
);
CREATE INDEX matches_stage_slot_idx ON matches (stage, bracket_slot);
CREATE INDEX matches_kickoff_idx ON matches (utc_date)
  WHERE status NOT IN ('FINISHED','CANCELED');

CREATE TABLE scrape_runs (
  id               bigserial PRIMARY KEY,
  started_at       timestamptz NOT NULL DEFAULT now(),
  finished_at      timestamptz,
  target           text NOT NULL,
  ok               boolean,
  matches_upserted int,
  error            text
);
