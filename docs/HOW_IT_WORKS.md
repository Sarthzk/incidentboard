# How IncidentBoard works

A plain-language walkthrough. Each section ends with likely interview questions and short answers.

## 1. Login and the JWT flow

1. The browser sends `POST /auth/login` with email and password.
2. `controllers/auth.js` finds the user by email and uses `bcrypt.compare` to check the password against the
   stored hash. A wrong email and a wrong password return the **same** 401, so nobody can discover which emails
   are registered.
3. On success the server signs a **JWT** (`utils/token.js`) containing the user's id and role, valid for 1 day,
   and returns it. The client saves it in `localStorage` (`client/src/api/client.js`).
4. Every later request carries `Authorization: Bearer <token>`. `middleware/auth.js` (`requireAuth`) verifies
   the signature and expiry, then **loads the user from the database** and puts it on `req.user`.
5. `middleware/requireRole.js` runs after it for admin-only routes and returns 403 for other roles.
6. If the server answers 401 while the client holds a token, the client deletes it and goes to the login page.

**Q: Why hash passwords with bcrypt and not just encrypt them?** Hashing is one-way, and bcrypt is deliberately
slow with a per-password salt, so a stolen database cannot be cheaply reversed or matched with lookup tables.

**Q: Why load the user on every request instead of trusting the role in the token?** A token stays valid until
it expires. Loading the user means a deleted user stops working immediately, and a role change takes effect
right away.

**Q: What is the weak spot of storing the token in localStorage?** Any XSS bug in the page could read it.
httpOnly cookies avoid that but need CSRF protection; I listed it under known limitations.

## 2. How a request travels

Example: `PATCH /api/v1/incidents/:id/status`.

`app.js` -> `routes/incidents.js` (applies `requireAuth`, then `validate(...)`) -> `controllers/incidents.js`
(`updateStatus`) -> `services/incidentStatusService.js` (the rules) -> the `Incident` model -> MongoDB, and the
controller sends the JSON back. If anything throws, Express skips to `middleware/errorHandler.js`.

- **Routes** only say which URL runs which middleware and controller.
- **Validators** (zod) check the body, params and query, strip unknown fields, and turn a bad id into a 400.
- **Controllers** are thin: read the request, call the model or service, send the response.
- **Services** exist only for real business logic. Simple CRUD controllers use Mongoose directly.
- **Models** define the schema, the constraints and the indexes.

**Q: Why is `app.js` separate from `server.js`?** `app.js` builds and exports the Express app without listening
on a port, so tests can call it directly with Supertest. `server.js` connects to the database and listens.

**Q: Why validate in zod and also in Mongoose?** zod gives the client precise 400 messages before touching the
database. Mongoose constraints and unique indexes are a safety net if something bypasses the route validation.

## 3. The status state machine

Allowed moves (one table, `utils/incidentStatus.js`):

| From          | To                             |
| ------------- | ------------------------------ |
| open          | investigating, resolved        |
| investigating | resolved                       |
| resolved      | closed, investigating (reopen) |
| closed        | nothing (final)                |

`changeStatus` in `services/incidentStatusService.js` does five things in order: (1) checks the user may change
this incident (admin, assignee, or unassigned), (2) checks the move is allowed, otherwise throws a 409 with a clear
message, (3) sets `resolvedAt` (now when resolved, cleared when reopened, kept when closed), (4) appends a system
entry to the timeline, (5) saves. The API returns `allowedNextStatuses`, so the UI only shows legal buttons.

**Q: Why enforce this on the server and not only hide buttons in the UI?** Anyone can call the API directly. The
UI is only a convenience; the server is the source of truth.

**Q: Why 409 and not 400 for an invalid transition?** The request is well-formed, but it conflicts with the
current state of the resource. 400 is for malformed input.

**Q: What does reopening do to MTTR?** `resolvedAt` is cleared, so the incident leaves the MTTR calculation until
it is resolved again. Otherwise a failed fix would count as a fast resolution.

## 4. How MTTR is computed

MTTR (mean time to resolve) is the average of `resolvedAt - createdAt` over incidents that are resolved or closed.
`services/statsService.js` runs a MongoDB aggregation: `$match` those incidents, then `$group` with
`$avg: { $subtract: ['$resolvedAt', '$createdAt'] }`. Subtracting two dates in MongoDB gives milliseconds. The
dashboard turns that into "5h 35m". Open-by-severity and per-service counts are two more small aggregations;
all three run in parallel with `Promise.all`.

**Q: Why an aggregation instead of loading incidents and averaging in JavaScript?** The database does the work
and only the result crosses the network, so it stays fast with thousands of incidents.

**Q: How do you test MTTR?** `tests/stats.test.js` inserts incidents with known timestamps (resolved after 1 hour
and 3 hours) and expects exactly 2 hours.

## 5. How errors are handled

Controllers just throw. `middleware/errorHandler.js` (registered last) turns any error into
`{ error: { code, message, details? } }`: zod errors to 400 with a list of fields, bad ids to 400, Mongoose
validation to 400, duplicate keys to 409, our own `AppError` to the status it carries, and everything else to a
generic 500 (the real error is only logged, never sent). Express 5 forwards errors from async functions
automatically, so there is no try/catch repeated in controllers. On the client, `api/client.js` converts every
failure to one `ApiError`, pages show a toast or an error panel, and an `ErrorBoundary` catches render crashes.

**Q: Why never send the real error for a 500?** Stack traces and messages can leak internals such as file paths
or query details.

## 6. How the tests run

- **Server:** Jest + Supertest. `tests/helpers.js` starts a `MongoMemoryServer` (a real MongoDB process on a
  temporary port), connects Mongoose to it, and clears all collections after each test. Tests call the real Express
  app, so routes, validation, auth and the database are exercised together. `tests/env.js` supplies dummy env vars.
- **Client:** Vitest + React Testing Library in a simulated browser (jsdom). The API module is replaced with a
  fake so the tests check what the UI does with data, not the network.
- `npm test` at the root runs both; CI (`.github/workflows/ci.yml`) runs lint and tests on every push.

**Q: Why an in-memory MongoDB instead of mocking Mongoose?** Mocks only prove the mock works. A real database
checks queries, indexes, populate and aggregations for real.

**Q: How do you test the permission rules?** Tests register an admin and an engineer through the real API and
check, for example, that an engineer gets 403 changing an incident assigned to someone else.
