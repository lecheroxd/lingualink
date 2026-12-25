# LinguaLink - Language Exchange Matching App

**Software Project Training · Topic T-04** · Full-stack web application (React 18 + Express + SQLite)

LinguaLink helps students find language exchange partners. Each learner lists the languages they speak natively and
the languages they are learning (with a CEFR level). The application ranks compatible partners. For example, an Arabic speaker
learning English is matched with an English speaker learning Arabic. Learners connect through partner requests and chat
privately. Administrators manage users, the language catalogue and user reports.

## Team

| Member | Student ID | Part | Contribution |
|---|---|---|---|
| LABBANE ABDELLAH (leader) | 202353080109 | Requirements, authentication & administration | 25 % |
| FAHD KHALLOUKI | 202353080080 | System design, database & profile module | 25 % |
| AIT ABBOU YASSMINA | 202353080007 | UI/UX design, matching & connections module | 25 % |
| AMINE AZENKOUK | 202353080076 | Messaging, reports & quality assurance | 25 % |

## Features

**Learner (role `user`)**
- Register with a native language, a target language and a CEFR level; log in and log out (JWT, revoked on logout)
- Dashboard: number of partners, requests to answer, requests sent, unread messages, best new suggestions
- Find partners: compatibility score (0-100), keyword search, filters (native language, country, perfect exchanges only), pagination
- Public profiles with the languages each person can teach the other
- Partner requests: send with an introduction, accept, decline, cancel, remove a partner
- Private messages between accepted partners (refreshed every 4 seconds), edit and delete own messages, unread counters
- My profile: edit details, add / change / remove languages, change password, delete account
- Report a user to the administrators

**Administrator (role `admin`)**
- Overview with statistics and a chart of native speakers and learners per language
- User management: search, filter by role and status, block / unblock, change role, delete
- Language catalogue: add, rename, delete (refused while a profile uses the language)
- Reports: resolve or dismiss with a note, reopen, block the reported user, delete

**Technical**
- Separate frontend and backend communicating through a REST API (36 endpoints, JSON)
- bcrypt password hashing, JWT authentication, role-based access control on the server
- SQLite database in Third Normal Form: 6 tables, enforced foreign keys, UNIQUE and CHECK constraints
- Input validation, correct HTTP status codes (400/401/403/404/409/500), loading and error states in the UI
- Responsive layout (desktop from 1280 px and mobile)
- Layered backend: routes -> controllers -> services -> mappers (SQL) -> database, with a unified response body `{ code, message, data }` and a global error handler
- Interactive API documentation (Swagger UI) at http://localhost:5000/api/docs
- Public homepage for visitors: illustrations, how it works, live anonymous counters and the most practised languages (`GET /api/public/stats`)
- Live updates while logged in: unread-message and request badges in the menu, notifications and the unread count in the tab title (refreshed every 15 s)
- Dashboard greeting by time of day, "hello" in the languages you learn and an exchange tip of the day
- 93 automated backend tests (65 API functional + 28 unit, including boundary-value cases) and 25 browser UI tests

## Prerequisites

- **Node.js 18 or newer** (tested with Node.js 20.20) and npm
- A modern browser (Chrome, Edge or Firefox)
- No database server is needed: SQLite is embedded through `better-sqlite3`, which installs a prebuilt binary
- Optional: Google Chrome for the UI tests, Postman for manual API testing

## Setup and run

```bash
# 1. Backend (REST API on http://localhost:5000)
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env  -> then set a long random JWT_SECRET
npm run db:init             # creates database/tables and loads the demo data (also done automatically on first start)
npm start                   # or: npm run dev (restarts on file changes)

# 2. Frontend (React app on http://localhost:5173) - in a second terminal
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server forwards every `/api` request to the backend on port 5000.

To reset the demo data at any time: `cd backend && npm run db:init` (use `npm run db:init -- --no-seed` for empty tables).

### Configuration (`backend/.env`)

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | 5000 | API port |
| `JWT_SECRET` | (required in production) | Secret used to sign tokens. Never commit it. |
| `JWT_EXPIRES_IN` | 2h | Token lifetime |
| `DB_FILE` | data/lingualink.db | SQLite file, relative to `backend/` |
| `CORS_ORIGIN` | http://localhost:5173 | Allowed frontend origin |

## Database

SQLite 3, one file (`backend/data/lingualink.db` by default, never committed). The tables are created by
`database/schema.sql` and the demo data comes from `database/seed.sql`. The schema is in Third Normal Form (3NF)
and the backend turns on foreign keys (`PRAGMA foreign_keys = ON`) for every connection.

| Table | Content | Main rules |
|---|---|---|
| `users` | accounts (learners and administrators) | unique email, role `user`/`admin`, status `active`/`blocked`, bcrypt password hash |
| `languages` | catalogue managed by administrators | unique ISO code and unique name |
| `user_languages` | native and learning languages of each user (many-to-many) | one row per user and language; native -> level `NATIVE`, learning -> `A1`..`C2` |
| `connections` | partner requests | status `pending`/`accepted`/`declined`; only one connection per pair of users |
| `messages` | chat messages of an accepted connection | `is_edited` flag, `read_at` for read receipts |
| `reports` | complaints about a user | reason from a fixed list, status `open`/`resolved`/`dismissed` |

Relationships:

```
users 1 ──< user_languages >── 1 languages
users 1 ──< connections (requester_id, receiver_id)
connections 1 ──< messages >── 1 users (sender_id)
users 1 ──< reports (reporter_id, reported_user_id)
```

Deleting a user deletes their languages, connections, messages and reports (`ON DELETE CASCADE`).
A language that is still used in a profile cannot be deleted (`ON DELETE RESTRICT`).
`npm run db:init` drops and recreates every table, so all data is lost. The automated tests use a separate
in-memory database and never touch this file.

## Default accounts

| Role | Email | Password |
|---|---|---|
| **Administrator** | **admin@lingualink.com** | **Admin@123** |
| Learner (Arabic -> English) | youssef@example.com | Password@123 |
| Learner (English -> Arabic) | emily@example.com | Password@123 |
| Learner (Chinese -> English, Arabic) | liwei@example.com | Password@123 |
| Blocked learner (for testing) | daniel@example.com | Password@123 |

All demo learners use the password `Password@123` (see `database/seed.sql`). Change these passwords before any public deployment.

## Tests

```bash
cd backend
npm test                 # 93 tests: API functional (TC-01..TC-65) + unit (UT-01..UT-28)

# Browser UI tests (backend and frontend must be running; uses the installed Google Chrome)
cd e2e
npm install
npm test                 # 25 tests (UI-01..UI-25); resets the demo data; screenshots in docs/screenshots/
```

A Postman collection with every endpoint is in `docs/LinguaLink.postman_collection.json`. Run **Auth > Login** first;
it stores the token in the `token` collection variable. With the backend running, Swagger UI at
http://localhost:5000/api/docs shows the same endpoints (OpenAPI file: `backend/openapi.json`); use **Authorize** to paste a token.

## Project structure

```
LinguaLink/
├── backend/            Express REST API: src/{routes,controllers,services,mappers,models,middleware,config,db,utils},
│                       tests/, openapi.json, .env.example
├── frontend/           React 18 + Vite + Ant Design single-page application
├── database/
│   ├── schema.sql      CREATE TABLE statements (6 tables, 3NF)
│   └── seed.sql        demo data
├── e2e/                browser UI tests (Playwright-core + Chrome)
└── docs/               project report, D-1 SRS, D-2 Design report, D-3 Test report, D-4 slides,
                        diagrams, wireframes, screenshots, Postman collection
```

## Login and security

1. **Log in:** `POST /api/auth/login` checks the password against its bcrypt hash (cost 10) and returns a JWT.
   The token contains the user id, the role and a *token version*; it is signed with `JWT_SECRET` (HS256 only)
   and expires after `JWT_EXPIRES_IN` (2 hours by default).
2. **Use the token:** the frontend keeps it in `localStorage` and sends `Authorization: Bearer <token>` with every request.
3. **Check on every request:** `backend/src/middleware/auth.js` verifies the signature and expiry, reloads the user and
   compares the token version. Blocked accounts are refused at once; administrator routes also check the role.
4. **Log out:** the user's token version is increased, so every older token stops working, even before it expires.

Other protections:

- 5 wrong passwords for one email within 15 minutes lock the login for that email (HTTP 429, code 42901).
- Unknown email and wrong password get the same message, so accounts cannot be discovered.
- Passwords and hashes are never returned by the API; SQL uses prepared statements only.
- Security headers on every response (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Cache-Control: no-store`), no `X-Powered-By` header.
- In production the server refuses to start without a `JWT_SECRET` of at least 32 characters.

| Situation | HTTP | Code |
|---|---|---|
| No token / not `Bearer <token>` | 401 | 40101 |
| Invalid, expired or logged-out token | 401 | 40102 |
| Wrong email or password | 401 | 40103 |
| Logged in, but not allowed (e.g. a learner on an admin route) | 403 | 40301 |
| Account blocked by an administrator | 403 | 40302 |
| Too many failed logins | 429 | 42901 |

The frontend ends the session only for 40101 and 40102; for 40103 it just shows the message.

## REST API

Base URL `http://localhost:5000/api`. Protected endpoints need `Authorization: Bearer <token>`.
Every JSON response has the form `{ "code": 0, "message": "ok", "data": { ... } }`. Errors use the same body with a
business code that starts with the HTTP status, e.g. `{ "code": 40401, "message": "User not found", "data": null }`
(40001 validation - `data` lists the fields, 40101 no token, 40102 invalid token, 40103 wrong password, 40301 forbidden,
40302 blocked, 40901 conflict, 42901 too many failed logins, 50001 server error). DELETE requests answer 204 without a body.
Parameters and responses are documented in D-2, section 6.

| # | Method | Path | Access | Description |
|---|---|---|---|---|
| 1 | `POST` | `/api/auth/register` | Public | Create a learner account |
| 2 | `POST` | `/api/auth/login` | Public | Log in, receive a JWT (5 wrong passwords in 15 min -> 429) |
| 3 | `POST` | `/api/auth/logout` | User, Admin | Revoke all tokens of the user |
| 4 | `GET` | `/api/auth/me` | User, Admin | Current user with languages |
| 5 | `PUT` | `/api/users/me` | User, Admin | Update own profile |
| 6 | `PUT` | `/api/users/me/password` | User, Admin | Change password |
| 7 | `DELETE` | `/api/users/me` | User | Delete own account |
| 8 | `GET` | `/api/users/:id` | User, Admin | Public profile with match details |
| 9 | `GET` | `/api/users/me/languages` | User | List own languages |
| 10 | `POST` | `/api/users/me/languages` | User | Add a language |
| 11 | `PUT` | `/api/users/me/languages/:id` | User | Change type or level |
| 12 | `DELETE` | `/api/users/me/languages/:id` | User | Remove a language |
| 13 | `GET` | `/api/languages` | Public | Language catalogue (with usage count) |
| 14 | `POST` | `/api/languages` | Admin | Add a language to the catalogue |
| 15 | `PUT` | `/api/languages/:id` | Admin | Rename a language |
| 16 | `DELETE` | `/api/languages/:id` | Admin | Delete an unused language |
| 17 | `GET` | `/api/partners` | User | Search compatible partners |
| 18 | `GET` | `/api/dashboard` | User | Dashboard numbers and suggestions |
| 19 | `GET` | `/api/connections` | User | List requests and partners |
| 20 | `POST` | `/api/connections` | User | Send a partner request |
| 21 | `PUT` | `/api/connections/:id` | User (receiver) | Answer a request |
| 22 | `DELETE` | `/api/connections/:id` | User (member) | Cancel request / remove partner |
| 23 | `GET` | `/api/connections/:id/messages` | User (member) | Conversation (marks received as read) |
| 24 | `POST` | `/api/connections/:id/messages` | User (member) | Send a message |
| 25 | `PUT` | `/api/messages/:id` | User (sender) | Edit own message |
| 26 | `DELETE` | `/api/messages/:id` | User (sender) | Delete own message |
| 27 | `POST` | `/api/reports` | User | Report a user |
| 28 | `GET` | `/api/admin/reports` | Admin | List reports |
| 29 | `PUT` | `/api/admin/reports/:id` | Admin | Resolve / dismiss / reopen |
| 30 | `DELETE` | `/api/admin/reports/:id` | Admin | Delete a report |
| 31 | `GET` | `/api/admin/stats` | Admin | Platform statistics |
| 32 | `GET` | `/api/admin/users` | Admin | Search users |
| 33 | `PUT` | `/api/admin/users/:id` | Admin | Block, unblock, change role |
| 34 | `DELETE` | `/api/admin/users/:id` | Admin | Delete a user |
| 35 | `GET` | `/api/public/stats` | Public | Anonymous counters and most used languages for the homepage |
| 36 | `GET` | `/api/health` | Public | Health check |

## Deliverables

| ID | Deliverable | File |
|---|---|---|
| D-1 | Software Requirements Specification | `docs/D-1_SRS_LinguaLink.docx` / `.pdf` |
| D-2 | System Design & Develop Report | `docs/D-2_Design_and_Development_Report_LinguaLink.docx` / `.pdf` |
| D-3 | Test Report | `docs/D-3_Test_Report_LinguaLink.docx` / `.pdf` |
| D-4 | Presentation slides (27 slides; short version for a 5-minute talk) | `docs/D-4_Presentation_LinguaLink.pptx`, `docs/D-4_Presentation_LinguaLink_short_5min.pptx` |
| - | Complete project report (all phases with evidence) | `docs/LinguaLink_Project_Report.docx` / `.pdf` |
| D-5 | README + full source code | this file, `frontend/`, `backend/`, `database/schema.sql` |

## Known limitations

- Chat messages are refreshed by polling every 4 seconds (no WebSocket).
- No profile pictures, no email verification or password reset by email.
- The application is run locally; it is not deployed to a cloud server.
- The failed-login counters are kept in memory, so they reset when the backend restarts.

## Credits (open-source libraries)

Frontend: React, React DOM, React Router, Ant Design, @ant-design/icons, Axios, Day.js, Vite, @vitejs/plugin-react.
Backend: Express, cors, dotenv, jsonwebtoken, bcryptjs, better-sqlite3, swagger-ui-express (Swagger UI). Tests: Node.js test runner, playwright-core.
All are used through npm under their own open-source licences (MIT, Apache-2.0 or similar). No source code was copied
from other projects.
