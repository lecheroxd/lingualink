-- =====================================================================
-- LinguaLink - Language Exchange Matching App (Topic T-04)
-- Database schema (SQLite 3). Normalised to Third Normal Form (3NF).
--
-- Tables (6): users, languages, user_languages, connections,
--             messages, reports
-- All foreign keys are enforced: the backend runs
-- "PRAGMA foreign_keys = ON" on every connection.
-- Running this file drops and recreates every table (all data is lost).
-- =====================================================================

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS connections;
DROP TABLE IF EXISTS user_languages;
DROP TABLE IF EXISTS languages;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- users: one row per account (regular users and administrators)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id             INTEGER      PRIMARY KEY AUTOINCREMENT,
    email          VARCHAR(100) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,                -- bcrypt hash, never plaintext
    display_name   VARCHAR(50)  NOT NULL,
    -- CHECK constraints keep role and status to the values the backend knows
    -- (they mirror ROLES and USER_STATUSES in backend/src/utils/constants.js)
    role           VARCHAR(20)  NOT NULL DEFAULT 'user'
                   CHECK (role IN ('user', 'admin')),
    status         VARCHAR(20)  NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active', 'blocked')),
    country        VARCHAR(60),
    bio            VARCHAR(500),
    token_version  INTEGER      NOT NULL DEFAULT 0,      -- incremented on logout to revoke old JWTs
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- languages: catalogue of languages managed by administrators
-- ---------------------------------------------------------------------
CREATE TABLE languages (
    id          INTEGER     PRIMARY KEY AUTOINCREMENT,
    code        VARCHAR(10) NOT NULL UNIQUE,              -- ISO 639-1 code, e.g. "ar", "en"
    name        VARCHAR(50) NOT NULL UNIQUE,
    created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- user_languages: languages a user speaks natively or is learning
-- (resolves the many-to-many relationship between users and languages)
-- ---------------------------------------------------------------------
CREATE TABLE user_languages (
    id           INTEGER     PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER     NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
    language_id  INTEGER     NOT NULL REFERENCES languages(id) ON DELETE RESTRICT,
    type         VARCHAR(10) NOT NULL CHECK (type IN ('native', 'learning')),
    level        VARCHAR(10) NOT NULL,
    created_at   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, language_id),
    -- Foreign keys:
    --   user_id     -> users(id)     ON DELETE CASCADE: when an account is deleted,
    --                  its language entries are deleted with it.
    --   language_id -> languages(id) ON DELETE RESTRICT: a catalogue language that
    --                  is still used by a profile cannot be deleted (the backend
    --                  also checks this and answers 409 with a clear message).
    -- UNIQUE (user_id, language_id): a user lists each language only once,
    -- so the same language cannot be both native and learning.
    -- a native language always has level NATIVE; a learning language uses a CEFR level
    -- (A1 = beginner ... C2 = mastery), so an impossible pair such as
    -- ('native', 'B1') is refused by the database itself.
    CHECK (
        (type = 'native'   AND level = 'NATIVE') OR
        (type = 'learning' AND level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'))
    )
);

-- ---------------------------------------------------------------------
-- connections: exchange-partner requests between two users
-- ---------------------------------------------------------------------
CREATE TABLE connections (
    id             INTEGER      PRIMARY KEY AUTOINCREMENT,
    requester_id   INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status         VARCHAR(20)  NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'accepted', 'declined')),
    intro_message  VARCHAR(300),
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Foreign keys: requester_id and receiver_id -> users(id) ON DELETE CASCADE,
    -- so a deleted account also loses its requests and partnerships.
    -- a user cannot send a partner request to themselves
    CHECK (requester_id <> receiver_id)
);

-- Only one connection may exist between the same two users, whatever the direction.
-- MIN/MAX sort the two ids, so a request 2 -> 5 and a request 5 -> 2 both give the
-- key (2, 5) and the second one is refused as a duplicate.
CREATE UNIQUE INDEX ux_connections_pair
    ON connections (MIN(requester_id, receiver_id), MAX(requester_id, receiver_id));

-- ---------------------------------------------------------------------
-- messages: chat messages exchanged inside an accepted connection
-- ---------------------------------------------------------------------
CREATE TABLE messages (
    id             INTEGER       PRIMARY KEY AUTOINCREMENT,
    connection_id  INTEGER       NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
    sender_id      INTEGER       NOT NULL REFERENCES users(id)       ON DELETE CASCADE,
    content        VARCHAR(1000) NOT NULL,
    -- SQLite has no BOOLEAN type: 0 = never edited, 1 = edited
    is_edited      INTEGER       NOT NULL DEFAULT 0 CHECK (is_edited IN (0, 1)),
    created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at        DATETIME
    -- Foreign keys (both ON DELETE CASCADE):
    --   connection_id -> connections(id): removing a partner deletes the chat history.
    --   sender_id     -> users(id):       a deleted account loses its messages.
);

-- ---------------------------------------------------------------------
-- reports: complaints about a user, reviewed by administrators
-- ---------------------------------------------------------------------
CREATE TABLE reports (
    id                INTEGER      PRIMARY KEY AUTOINCREMENT,
    reporter_id       INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reported_user_id  INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason            VARCHAR(30)  NOT NULL
                      CHECK (reason IN ('spam', 'harassment', 'inappropriate', 'fake_profile', 'other')),
    details           VARCHAR(500),
    status            VARCHAR(20)  NOT NULL DEFAULT 'open'
                      CHECK (status IN ('open', 'resolved', 'dismissed')),
    admin_note        VARCHAR(500),
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at       DATETIME,
    -- Foreign keys: reporter_id and reported_user_id -> users(id) ON DELETE CASCADE,
    -- so reports disappear together with the account of either user.
    -- a user cannot report their own account
    CHECK (reporter_id <> reported_user_id)
);

-- ---------------------------------------------------------------------
-- Indexes: every foreign key column is indexed (SQLite does not do it
-- automatically), plus the columns used in WHERE / ORDER BY clauses.
-- users.email and languages.code/name are already indexed by UNIQUE.
-- ---------------------------------------------------------------------
-- Profile page and partner search: languages of one user
CREATE INDEX ix_user_languages_user     ON user_languages (user_id);
-- usageCount on the admin languages page, and the delete check
CREATE INDEX ix_user_languages_language ON user_languages (language_id);
-- Connections page: requests sent by / received by a user
CREATE INDEX ix_connections_requester   ON connections (requester_id);
CREATE INDEX ix_connections_receiver    ON connections (receiver_id);
-- Chat: messages of one conversation, last message, unread counter
CREATE INDEX ix_messages_connection     ON messages (connection_id, created_at);
-- Speeds up deleting a user's messages (ON DELETE CASCADE)
CREATE INDEX ix_messages_sender         ON messages (sender_id);
-- Duplicate open-report check, and cascade deletes of reports
CREATE INDEX ix_reports_reporter        ON reports (reporter_id);
CREATE INDEX ix_reports_reported_user   ON reports (reported_user_id);
-- Admin reports page filtered by status (open / resolved / dismissed)
CREATE INDEX ix_reports_status          ON reports (status);
-- Admin user filters and the partner search (role = 'user' AND status = 'active')
CREATE INDEX ix_users_role_status       ON users (role, status);
