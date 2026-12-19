# IncidentBoard

A lightweight incident tracker for small engineering teams: log outages, assign owners, move them through a
controlled lifecycle, and see how fast the team resolves them. Built with **MongoDB, Express, React and Node.js**.

- **Live demo:** https://incidentboard-sarthzks-projects.vercel.app (hosted on Vercel with MongoDB Atlas; see [Deployment](#deployment))
- **Demo logins** (after `npm run seed`): `admin@demo.com`, `riya@demo.com`, `karan@demo.com`, password `password123`

![Dashboard](docs/screenshots/dashboard.jpg)

## Problem and who it is for

Small teams and startups track production incidents in WhatsApp groups and spreadsheets. Nobody knows what is
broken right now, who owns it, what has been tried, or how long fixes take. Tools like PagerDuty are heavy and
expensive for a team of 5 to 15 people. IncidentBoard gives them the essentials: one list of incidents, a clear
owner, a timeline of what happened, and a dashboard with MTTR (mean time to resolve).

**Roles**

| Role     | Can do                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------- |
| Admin    | Everything an engineer can, plus create/edit/delete services and delete incidents                 |
| Engineer | Create incidents; edit and change status of incidents that are **unassigned or assigned to them** |

The first account that registers becomes the admin; every later account is an engineer.

## Features

- Register, log in, log out (JWT, passwords hashed with bcrypt)
- Services (name, description, owner, tier) with admin-only management
- Incidents with severity SEV1 to SEV4, assignee, and description
- A **status lifecycle enforced on the server**: invalid moves return `409 Conflict`
- Timeline per incident: notes from people, plus automatic entries for every status change
- Incident list with filters (status, severity, service, assignee), title search, and server-side pagination;
  filters live in the URL so links can be shared
- Dashboard: open incidents by severity, incidents per service, and MTTR from a MongoDB aggregation
- Validation on both client and server, one central error handler, loading / empty / error states on every page

| Incidents list                               | Incident detail                                 |
| -------------------------------------------- | ----------------------------------------------- |
| ![Incidents](docs/screenshots/incidents.jpg) | ![Detail](docs/screenshots/incident-detail.jpg) |

## User workflows

1. **Report and triage:** an engineer logs in, clicks _New incident_, picks the service and severity, and assigns it.
2. **Work an incident:** the assignee moves it to _investigating_, adds notes as they learn things, then _resolved_.
   If the fix fails they reopen it (back to _investigating_); when it is confirmed fixed they _close_ it.
3. **Review:** anyone opens the dashboard to see what is open by severity and the team's MTTR.

## Tech stack

| Layer           | Choice                                                                              |
| --------------- | ----------------------------------------------------------------------------------- |
| Frontend        | React 18, Vite, React Router, Tailwind CSS v4, plain `fetch` wrapper                |
| Backend         | Node.js, Express 5                                                                  |
| Database        | MongoDB with Mongoose 8                                                             |
| Validation      | zod (server), inline checks (client)                                                |
| Auth            | jsonwebtoken + bcrypt                                                               |
| Security basics | helmet, CORS allow-list                                                             |
| Tests           | Jest + Supertest + mongodb-memory-server (API); Vitest + React Testing Library (UI) |
| Quality         | ESLint + Prettier, GitHub Actions CI                                                |

## Architecture

```mermaid
flowchart LR
  Browser["React app (Vite)"] -->|"HTTP + JSON, Bearer token"| API["Express API /api/v1"]
  API --> MW["middleware: auth, role, validate (zod)"]
  MW --> C["controllers"]
  C --> S["services: state machine, permissions, stats"]
  C --> M["Mongoose models"]
  S --> M
  M --> DB[("MongoDB")]
  API -.->|"any error"| EH["central errorHandler"]
```

A request travels `route -> middleware -> controller -> (service) -> model`. Plain CRUD controllers talk to
Mongoose directly; a `services/` file exists only where there is real business logic (status changes,
permissions, statistics).

```
incidentboard/
├── client/                    React app
│   ├── src/api/client.js      the only code that calls fetch
│   ├── src/context/           AuthContext (login state)
│   ├── src/hooks/useFetch.js  loads a URL and reports data / loading / error
│   ├── src/components/        badges, filter bar, timeline, status control, forms, toast, error boundary
│   ├── src/pages/             dashboard, incidents, incident detail, incident form, services, login/register
│   └── tests/
├── server/
│   ├── src/models/            User, Service, Incident
│   ├── src/routes/            one file per resource
│   ├── src/controllers/       thin: read request, call model/service, send response
│   ├── src/services/          incidentStatusService, permissions, statsService
│   ├── src/middleware/        auth, requireRole, validate, errorHandler, notFound
│   ├── src/validators/        zod schemas
│   ├── src/utils/             AppError, incidentStatus (the transition table), token, cleanJson
│   ├── scripts/seed.js        demo data
│   └── tests/
└── docs/                      HOW_IT_WORKS, TESTING, BUGS_AND_FIXES, CODE0_LOG, CODE0_REVIEW, screenshots
```

## Data model and status lifecycle

- **User:** name, email (unique), passwordHash (never returned), role (`admin` | `engineer`)
- **Service:** name (unique), description, owner (User), tier (`critical` | `high` | `standard`)
- **Incident:** title, description, service, severity, status, assignee, reportedBy, resolvedAt, and a `timeline`
  array of `{ author, message, type, createdAt }` (author `null` means a system entry)

```mermaid
stateDiagram-v2
  [*] --> open
  open --> investigating
  open --> resolved
  investigating --> resolved
  resolved --> closed
  resolved --> investigating: reopen (fix failed)
  closed --> [*]
```

The transition table lives in one file, `server/src/utils/incidentStatus.js`. The API returns
`allowedNextStatuses` with every incident, so the UI never keeps its own copy of the rules.
Resolving stamps `resolvedAt`; reopening clears it.

## API reference

Base path `/api/v1`. JSON only. Auth: `Authorization: Bearer <token>`.
Success: `{ data }` (lists add `page`, `limit`, `total`). Error: `{ error: { code, message, details? } }`.

| Method | Route                  | Auth                      | Purpose                                                                          |
| ------ | ---------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| POST   | /auth/register         | public                    | create user (first user = admin)                                                 |
| POST   | /auth/login            | public                    | returns `{ token, user }`                                                        |
| GET    | /auth/me               | any                       | current user                                                                     |
| GET    | /users                 | any                       | list users (assignee dropdown)                                                   |
| GET    | /services              | any                       | list services                                                                    |
| POST   | /services              | admin                     | create                                                                           |
| PATCH  | /services/:id          | admin                     | update                                                                           |
| DELETE | /services/:id          | admin                     | delete; **409 if it has open/investigating incidents**                           |
| GET    | /incidents             | any                       | list; query `status, severity, service, assignee, q, page, limit` (limit max 50) |
| POST   | /incidents             | any                       | create                                                                           |
| GET    | /incidents/:id         | any                       | detail with populated references, timeline, `allowedNextStatuses`                |
| PATCH  | /incidents/:id         | assignee/unassigned/admin | edit fields (not status)                                                         |
| PATCH  | /incidents/:id/status  | assignee/unassigned/admin | change status (state machine; 409 if invalid)                                    |
| POST   | /incidents/:id/updates | any                       | add a timeline note                                                              |
| DELETE | /incidents/:id         | admin                     | delete                                                                           |
| GET    | /stats/summary         | any                       | open by severity, per-service counts, MTTR                                       |
| GET    | /health                | public                    | `{ status: "ok" }`                                                               |

Status codes: 200, 201, 204, 400 (validation), 401 (no or invalid token), 403 (wrong role or not the assignee),
404, 409 (duplicate, invalid transition, service has open incidents), 500.

## Setup and installation

Prerequisites: Node.js 20+ and a MongoDB you can reach (local `mongod`, Docker, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/Sarthzk/incidentboard.git
cd incidentboard
npm install                          # installs client and server (npm workspaces)
cp server/.env.example server/.env   # then set a long random JWT_SECRET and your MONGODB_URI
```

`server/.env`:

| Variable        | Meaning                                        | Default in `.env.example`                 |
| --------------- | ---------------------------------------------- | ----------------------------------------- |
| `PORT`          | API port                                       | `5001`                                    |
| `MONGODB_URI`   | MongoDB connection string                      | `mongodb://127.0.0.1:27017/incidentboard` |
| `JWT_SECRET`    | secret used to sign tokens (min 16 characters) | change it                                 |
| `CLIENT_ORIGIN` | the one browser origin allowed by CORS         | `http://localhost:5173`                   |

> macOS note: port 5000 is used by AirPlay Receiver, which is why the API uses 5001.

## Running the application

```bash
npm run seed    # optional: fills the database with demo users, services and incidents (it DELETES existing data)
npm run dev     # API on http://localhost:5001, client on http://localhost:5173
```

Open http://localhost:5173. In development Vite proxies `/api` to the server, so there is no CORS setup to do.

Other scripts: `npm test` (both packages), `npm run lint`, `npm run format`, `npm run build -w client`.

## Testing

```bash
npm test               # server (Jest) then client (Vitest)
```

- **Server (120 tests):** auth, services, incidents (filters, search, pagination, permissions),
  the status state machine, stats and MTTR. The API tests run against a real in-memory MongoDB
  (`mongodb-memory-server`), so queries and aggregations are tested for real. The first run downloads a
  MongoDB binary (about 85 MB).
- **State machine:** all 16 from/to status pairs are tested through the API, plus the pure helper on its own.
- **Client (10 tests):** login form validation, incident list rendering and filtering, status control, session restore.
- Manual checklist and what was run by hand: [docs/TESTING.md](docs/TESTING.md).
- Real bugs found while building, with root cause and fix: [docs/BUGS_AND_FIXES.md](docs/BUGS_AND_FIXES.md).

## AI development experience (Code0)

I used **Code0 (CodeZero)** inside VS Code, with Claude as its model, to understand, trace and review this
codebase. Code0 did not write the code: the code was written by Claude Code in small phase-by-phase pull
requests, and every commit is tagged `[cc]`. After the build I used Code0 to question my own repository the way a
new teammate would, and I checked each answer against the real files.

Full log with screenshots and my verification notes: [docs/CODE0_LOG.md](docs/CODE0_LOG.md).

| #   | Activity                                                          | How Code0 helped                                                                                                                                                                                                         | What I verified myself                                                                                                                    | Outcome                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Repository mapping** (chat)                                     | Produced a map of routes, controllers, services and models, and flagged that the service layer is applied unevenly and that "services" is an ambiguous name                                                              | Opened `routes/` and `controllers/`: every route file has a matching controller, except `health`, as Code0 said                           | Accurate. No code change; recorded the layering trade-off under known limitations                                                                                                                                    |
| 2   | **Status-change feature trace** (chat + Graph)                    | Traced `PATCH /incidents/:id/status` through route, auth, validation, controller, service and model with file and line references, and warned the update is not atomic                                                   | Compared the transition table with the README diagram, found the timeline `$push`, and checked the Graph against the folders: all matched | Found a **real bug**: simultaneous requests could produce an impossible timeline. Fixed with an atomic conditional update (commit `62c38cc`) and a regression test that fails on the old code (bug 6 in the bug log) |
| 3   | **Blast radius of validation and error handling** (chat)          | Listed every file and test that depends on `validate.js` and `errorHandler.js`, and what could break if they change                                                                                                      | Ran the grep myself and got 12 `validate(` call sites, not the 15 Code0 reported                                                          | Accurate apart from the miscount. Added a test that locks in "auth is checked before validation"                                                                                                                     |
| 4   | **Retrospective diagnosis of the "Invalid hook call" bug** (chat) | Given the symptom, named a duplicate React copy as the root cause, explained why it gives a `null` hook dispatcher, and ranked other causes                                                                              | Confirmed the three packages are declared in `client/package.json` and `npm ls react` shows a single `react@18.3.1`                       | Matches the real cause of bug 4. No code change. Code0 had read the bug log, so this is a retrospective check, not a new find                                                                                        |
| 5   | **Test-gap review** (chat)                                        | Compared `server/src` with `server/tests` and listed untested paths by business priority: note permissions, the status-conflict branch, edge cases of edit, filters, stats, auth input and token handling, error handler | Checked the gaps against the tests before writing any                                                                                     | Gaps were real: added 18 tests (102 to 120) and found a **real bug** (stats returned no name for a deleted service; fixed, bug 7)                                                                                    |

What I learned from using it: Code0 is fast and good at tracing connections across files, but it is not always
exact (the call-site count was wrong), so I treated its answers as leads to verify, not as facts. The most
valuable result was the atomicity warning in Activity 2, which turned out to be a real defect.

## Design decisions and trade-offs

- **Status rules on the server, in one file.** The UI can be bypassed, so only the server decides. The API
  sends `allowedNextStatuses`, so the client never duplicates the table.
- **zod for request validation, Mongoose for defence in depth.** zod gives readable schemas and clear 400
  messages; Mongoose constraints and unique indexes catch anything that slips past.
- **MTTR with a MongoDB aggregation.** The database averages `resolvedAt - createdAt` over resolved and
  closed incidents. Nothing is loaded into Node, so it stays fast as data grows. Reopening clears
  `resolvedAt`, so unfinished work never skews the number.
- **Title search uses a case-insensitive regex, not a `$text` index.** It matches part of a word ("data"
  finds "database") which a text index does not. It cannot use an index, which is fine at this size. (A text
  index on `title` exists in the schema.) User input is escaped so it is matched literally.
- **Express 5.** Errors thrown in async handlers reach the error handler automatically, so there is no
  `asyncHandler` wrapper.
- **Service deletion keeps history.** Deleting is blocked while a service has open or investigating incidents;
  resolved and closed incidents of a deleted service stay and show "(deleted service)".
- **Small, plain code.** Plain JavaScript, files under about 150 lines, no state-management or UI libraries.

## Deployment

The live demo runs entirely on free tiers: **MongoDB Atlas** (database) and **two Vercel projects** from this one
repository.

| Part    | Vercel project      | Root directory | Notes                                                                                                                 |
| ------- | ------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| API     | `incidentboard-api` | `server`       | `server/api/index.js` runs the Express app as one serverless function; `server/vercel.json` sends every request to it |
| Web app | `incidentboard`     | `client`       | Vite build; `client/vercel.json` forwards `/api/*` to the API project and handles SPA routing                         |

Because the web app forwards `/api` to the API, the browser only talks to one site, so no CORS setup is needed and
`VITE_API_URL` stays empty.

To deploy your own copy:

1. Create a free Atlas M0 cluster, a database user, and allow access from anywhere (`0.0.0.0/0`, because Vercel has
   no fixed IP). Copy the connection string and add `/incidentboard` as the database name.
2. Create the API project from this repo with root directory `server`. Set environment variables `MONGODB_URI`,
   `JWT_SECRET` (a random string of at least 16 characters, for example `openssl rand -hex 32`) and
   `NODE_ENV=production`. Turn off Vercel's deployment protection so the site can call it.
3. Edit `client/vercel.json` so the `/api` rewrite points at your API project's URL.
4. Create the web project from this repo with root directory `client` (framework: Vite).
5. Load the demo data once from your machine:
   `MONGODB_URI="<your atlas string>" npm run seed` (this erases existing data in that database).

## Known limitations and future work

- **Demo data is shared.** The live demo uses the seeded demo accounts, so anyone with the logins can change its data.
  It runs on free tiers: the first request after a quiet period can be slow while the serverless function wakes up.
- The first-user-is-admin rule has a race: two simultaneous first sign-ups could both become admin.
- The token is stored in `localStorage`, so an XSS bug would expose it. There is no refresh token, and the
  token lasts 1 day. No password reset and no user-management screen.
- No rate limiting on login yet.
- `npm audit` reports advisories in the MongoDB driver used by Mongoose 8. The only fix is Mongoose 9, which
  failed under Jest here (bug 1 in the bug log); upgrading is future work.
- The "can this user edit?" rule exists on both server and client; the server is the one that enforces it.
- Layering is deliberately uneven: a `services/` file exists only for real business logic, so plain CRUD controllers
  query Mongoose directly, and a few cross-entity checks (for example, blocking a service delete) live in controllers.
  A Code0 review of the repo flagged this and the `services/` vs "Service" naming (see `docs/CODE0_LOG.md`).
- Out of scope: real-time updates, email/Slack notifications, on-call schedules, file attachments, SSO,
  multi-tenant organisations.

## Author

Sarthak Mohite, Computer Engineering student. Built for the Frigga Cloud Labs Software Developer Intern
technical assessment.

- GitHub: [github.com/Sarthzk](https://github.com/Sarthzk)
- LinkedIn: [linkedin.com/in/sarthak-mohite-508408377](https://www.linkedin.com/in/sarthak-mohite-508408377)
- Email: mohitesarthak74@gmail.com
