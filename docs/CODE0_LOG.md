# Code0 usage log

> **STATUS: 5 real entries (Activities 1 to 5).** Every entry is written from real Code0 output (screenshots are in
> `docs/screenshots/code0-*.png`). Code0 was used to understand, trace and review this codebase; it did not write
> any of the code. All code was written by Claude Code, and every commit is tagged `[cc]`.

## How each entry was produced

1. I ran the prompt in the CodeZero panel in VS Code (agent Code-Zero, Claude Opus 5.5) against this repository on `main`.
2. I screenshotted the answer and checked its claims against the real files myself (the "What I verified
   independently" line is my own check).
3. Claude Code then re-checked Code0's claims with grep and tests, and fixed anything real. Those checks are labelled
   "Also checked by Claude Code" so it is clear who did what.

## Prompts used

1. **Repository mapping:** layers, gaps and inconsistencies.
2. **Feature trace:** the status-change feature, end to end (plus the Graph tab).
3. **Blast radius:** what depends on `validate.js` and `errorHandler.js`.
4. **Retrospective debugging:** diagnose the already-fixed "Invalid hook call" bug (bug 4).
5. **Test gaps:** which server code paths the tests do not cover.

## Entries

### Activity 1: Repository mapping and layer review (Chat with codebase context)

- **When / where:** 19 Dec 2026, in the CodeZero panel in VS Code, on `main` (all phases merged, working tree clean).
  Screenshots: `docs/screenshots/code0-1.png`, `docs/screenshots/code0-2.png`.
- **What I asked Code0 / which feature I used:** Chat with codebase context, agent Code-Zero with Claude (Opus 5.5)
  as the model. Prompt: "Map the structure of this repository. Which folders hold routes, controllers, services and
  models, and are there any gaps or inconsistencies in how the layers are organised?"
- **What it showed or suggested:** A table of the layers in `server/src/` (6 route files, 5 controllers, 3 services,
  3 models, plus middleware, validators, utils, config), then these findings:
  1. The service layer is applied unevenly. Only `stats` goes route, controller, service, model. Incident status
     changes and permission checks use services, but create, list, update, notes and delete sit in the controller.
     The `services`, `auth` and `users` controllers query models directly.
  2. Cross-entity checks live in controllers (`controllers/services.js` checks `Incident` before a delete;
     `controllers/incidents.js` checks `Service` and `User`).
  3. The name `services/` is ambiguous because "Service" is also a domain entity (`controllers/services.js` next to
     `services/statsService.js`), and `permissions.js` does not follow the `*Service` naming of the other two files.
  4. The state machine is split between `utils/incidentStatus.js` (rules) and `services/incidentStatusService.js`
     (applies them), which is reasonable but puts domain rules in `utils/`.
  5. Validation and auth wiring differ between route files (`incidents` uses `router.use(requireAuth)`, `services`
     adds guards per route; `users` and `stats` have no validators). It said the route files should be checked.
  6. Its index wrongly listed `DELETE /:id` at `middleware/requireRole.js:3`; that is only a comment. It counted
     17 real endpoints, and said there is no repository/data-access layer (about 25 query calls in 7 files).
     Code0 also stated what it did not check: controller bodies, model definitions, and whether `users` and `stats`
     apply auth.
- **What I verified independently (and how):** I opened `server/src/routes/` and `server/src/controllers/` in
  VS Code and compared them. Every route file has a matching controller; the only exception is `health`, which has
  no controller, exactly as Code0 said.
  Also checked by Claude Code (not by me) with grep on 19 Dec: 17 `router.*` endpoints exist; `users`, `stats`,
  `services` GET, `auth/me` and all `incidents` routes apply `requireAuth`, which settles the question Code0 left
  open; `controllers/incidents.js` imports three models; the `DELETE` mention in `requireRole.js` is a usage comment.
- **Outcome:** All checkable claims were accurate. No code was changed because of it. The uneven layering is a
  deliberate choice from the project brief (a `services/` file only where there is real business logic; plain CRUD
  talks to Mongoose directly), but the review is useful: the `services` vs "Service" naming and the cross-entity
  checks in controllers are now recorded under "Known limitations" in the README.

### Activity 2: Status-change feature trace and module graph (Chat + Graph)

- **When / where:** 19 Dec 2026, CodeZero panel in VS Code, on `main`. Screenshots (chat answer in 4 parts, then
  the Graph tab): `docs/screenshots/code0-3-status-trace-1.png` to `code0-6-status-trace-4.png`, and
  `docs/screenshots/code0-7-graph.png`.
- **What I asked Code0 / which feature I used:** Chat with codebase context (Claude Opus 5.5, agent Code-Zero),
  then the **Graph** tab. Prompt: "Trace the incident status-change feature end to end: from the PATCH
  /api/v1/incidents/:id/status route through validation, the service layer and the Incident model, including where
  the timeline entry is added. List every file and function involved."
- **What it showed or suggested:**
  - A step-by-step request flow with file and line references: `app.js` mounts the router; `routes/incidents.js:16`
    (`router.patch('/:id/status', validate(...), c.updateStatus)`) after `router.use(requireAuth)`;
    `middleware/auth.js` (`requireAuth`, `verifyToken`, `User.findById`); `middleware/validate.js` with `idParams`
    and `statusBody` (`validators/incidents.js:20`); `controllers/incidents.js:91` `updateStatus` (calls
    `findForChange`, `changeStatus`, `loadDetail`, `detailResponse`); `services/incidentStatusService.js:7`
    `changeStatus` (permission check, `canTransition`, `resolvedAt` handling, the timeline entry at lines 27 to 31,
    one `save()`); `models/Incident.js` (`timelineEntrySchema`, `cleanJson`); `AppError` and `errorHandler`.
  - The transition table (it matches the README diagram) and a table of 14 files with their functions.
  - Observations: (1) the `canModifyIncident` check sits in different layers for sibling routes (in the controller for
    `update`, in the service for `updateStatus`), which fits the layering note already in the README; (2)
    `findForChange` then `changeStatus` is **not atomic**: two concurrent requests could both pass `canTransition`
    against the same stale status and the later `save()` would win; (3) it did not read the tests, `token.js`,
    `cleanJson.js` or `User.js`. The answer took 23s, 4.8k tokens and 12 tool calls.
  - The Graph tab (Modules view) showed 17 nodes and 29 edges: a green server cluster (routes, controllers, services,
    models, middleware, validators, utils, config, scripts) and a blue client cluster (pages, components, hooks, api,
    context, utils), with arrows pointing at what is depended on. It reported no service-to-service edges, so the
    client and server appear as separate clusters.
- **What I verified independently (and how):** I opened `server/src/utils/incidentStatus.js` and compared its
  transition table with the status diagram in the README: they match. I opened
  `server/src/services/incidentStatusService.js` and found where the timeline entry is added (the `$push`), as
  Code0 described. I also compared the Graph tab with the folders in the project and it matched how I understand
  them.
  Also checked by Claude Code (not by me) on 19 Dec: the file and function list matches the code. Observation (1) is
  right about two call sites in different layers, but each request runs the check once, not twice. Observation (2)
  was reproduced with a throwaway test: four simultaneous requests gave 200, 200, 200, 409 and a timeline of
  "open to investigating", "open to resolved", "open to investigating".
- **Outcome:** The trace was accurate and complete, and observation (2) was a **real bug**. It was fixed in commit
  `62c38cc` by making the update one atomic `findOneAndUpdate` conditioned on the old status (a stale request now gets
  `409 STATUS_CHANGED`). A regression test was added that fails on the old code (3 of 3 runs) and passes on the
  fix; see bug 6 in `docs/BUGS_AND_FIXES.md`. The layer-inconsistency note is recorded in the README's known
  limitations.

### Activity 3: Blast radius before touching validation and error handling (Chat)

- **When / where:** 19 Dec 2026, CodeZero panel in VS Code, on `main`. Screenshots:
  `docs/screenshots/code0-8-blast-radius-1.png` and `docs/screenshots/code0-9-blast-radius-2.png`.
- **What I asked Code0 / which feature I used:** Chat with codebase context (Claude Opus 5.5, agent Code-Zero).
  Prompt: "Before I move request validation and error handling into shared middleware, show me every file that depends
  on server/src/middleware/validate.js and server/src/middleware/errorHandler.js, and what could break if I change
  them."
- **What it showed or suggested:** It said it used the Code0 index for a first pass, then read the working tree
  (clean). The answer took 21s, 4.0k tokens and 5 tool calls.
  - `validate.js`: direct importers are three route files (`routes/auth.js:9-10`, `routes/incidents.js:12-18`,
    `routes/services.js:13-15`), which it counted as "15 call sites". Indirect: `controllers/incidents.js:15` is the
    only reader of `req.validQuery`; every controller relies on `req.body` and `req.params` being the stripped,
    coerced zod output.
  - Five things that could break: (1) `req.query` is read-only in Express 5, hence `validQuery`; (2) middleware order:
    `requireRole`/`adminOnly` run before `validate`, so moving validation earlier would give unauthorised callers a 400
    instead of 401/403 and leak schema details; (3) validation works by throwing, which Express 5 catches; (4) zod
    stripping unknown fields is what blocks mass-assignment (a client sending `role` or `status`); (5) `idParams` on
    delete turns a malformed id into a 400 instead of a Mongoose `CastError`.
  - `errorHandler.js`: imported by `app.js:12` and registered last at `app.js:31`. Dependents: `AppError`, every
    controller or service that throws it (it listed ten error codes), zod, Mongoose and body-parser errors,
    `client/src/api/client.js:46` (the client reads `{ error: { code, message, details } }`), and the tests that
    assert codes (`auth.test.js`, `incidents.test.js`, `services.test.js`, `status.test.js`).
  - Five more risks: changing the response shape breaks the client and about 15 test assertions; the `instanceof`
    order must keep `AppError` first; the handler must stay last and keep four arguments; a duplicate install of zod
    or mongoose would make `instanceof` fail silently (errors become 500s); keep the `console.error` for 500s.
  - It said what it did not check: it did not run the tests, and its search is name-based so a dynamic `require`
    would be missed (it found none).
- **What I verified independently (and how):** I ran `grep -rn "validate(" server/src/routes` myself and got
  **12** matches, not the 15 call sites Code0 reported, so its count was wrong.
  Also checked by Claude Code (not by me) on 19 Dec: the file and line references and the `validQuery` and
  `app.js` claims are accurate. **One error:** there are **12** `validate(` call sites (2 in auth, 7 in incidents,
  3 in services), not 15. Its error-code list leaves out `UNAUTHORIZED` and `FORBIDDEN`, and the test line list
  misses `auth.test.js:47`; neither changes the conclusions.
- **Outcome:** The analysis was accurate apart from the miscount, and no code had to change: the validation and
  error handling were already shared middleware, so the move it asked about was not done. Its risk (2) turned out to
  have no test, so I added one: `services.test.js`, "middleware order: auth is checked before validation" (an engineer
  or anonymous caller sending an invalid body must get 403 or 401, not 400). I confirmed it fails (400 instead of 403)
  when validation is moved ahead of the auth check, and passes on the real code. Mass-assignment protection (risk 4)
  was already covered by "ignores a status field" in `incidents.test.js`. 102 server tests pass.

### Activity 4: Retrospective diagnosis of the "Invalid hook call" bug (Chat)

- **When / where:** 19 Dec 2026, CodeZero panel in VS Code, on `main`. Screenshots:
  `docs/screenshots/code0-10-hook-bug-1.png` and `docs/screenshots/code0-11-hook-bug-2.png`.
- **What I asked Code0 / which feature I used:** Chat with codebase context (Claude Opus 5.5, agent Code-Zero). The bug
  was already fixed (bug 4 in `docs/BUGS_AND_FIXES.md`), so I said so and asked how it would diagnose it. Prompt: the
  login page showed the error boundary, the console said "Invalid hook call" and "Cannot read properties of null
  (reading 'useRef') at BrowserRouter"; which code paths or configuration could cause this, where is the most likely
  root cause, and check `client/package.json` and the dependency setup.
- **What it showed or suggested:** It named the root cause as **two copies of React** in the module graph, and
  explained why: `BrowserRouter` calls `React.useRef`, which reads a hook dispatcher that `react-dom` sets only on its
  own React instance, so a second React copy sees `null`. Causes ranked by likelihood: (1) `react`, `react-dom` and
  `react-router-dom` not declared in `client/package.json`, so npm hoists whichever React another package pulls in
  (for example 19) while the client uses 18; (2) a stale lockfile or `node_modules` with a nested copy; (3) a
  `react` / `react-dom` version mismatch; (4) a missing Vite `resolve.dedupe` (not the cause here, it has no alias);
  (5) hooks called outside a component (ruled out, because the stack is inside a library component). It then
  reported the current state: the three packages are declared, and `npm ls` shows one `react@18.3.1`, deduped. It
  suggested confirming on a broken checkout with `npm ls react`, `find . -path '*/node_modules/react/package.json'`,
  or comparing `window.React1 === window.React2`. The answer took 43s, 3.5k tokens and 4 tool calls.
  **Caveat Code0 stated itself:** it read `docs/BUGS_AND_FIXES.md` entry 4 alongside the code, so it did not
  diagnose the bug blind, and it did not run a build or reproduce the failure.
- **What I verified independently (and how):** I opened `client/package.json` and confirmed `react`, `react-dom`
  and `react-router-dom` are listed under `dependencies`. I ran `npm ls react` in the terminal and it shows one
  version only, `react@18.3.1`, with every other entry marked "deduped". I compared this with Code0's diagnosis and it
  matches the real root cause of bug 4 (undeclared React dependencies leading to two copies of React).
  Also checked by Claude Code (not by me) on 19 Dec: `client/package.json` lists `react ^18.3.1`, `react-dom ^18.3.1`
  and `react-router-dom ^7.18.8`; `npm ls react` shows a single `react@18.3.1` (every other entry is "deduped"); a
  search for nested `node_modules/react` copies found none; `vite.config.js` has no alias or dedupe, as Code0 said.
- **Outcome:** Code0's diagnosis agrees with the real root cause and fix already recorded in bug 4, so no code
  changed. This is a retrospective check, not a new bug found by Code0. Its value is the explanation of why a
  duplicate React gives a `null` dispatcher, and the quick `npm ls react` check, which is now the first thing to run
  if this error ever returns. Code0 was not wrong on any checkable point.

### Activity 5: Test-gap review of the server (Chat)

- **When / where:** 19 Dec 2026, CodeZero panel in VS Code, on `main`. Screenshots:
  `docs/screenshots/code0-12-test-gaps-1.png`, `code0-13-test-gaps-2.png` and `code0-14-test-gaps-3.png`.
- **What I asked Code0 / which feature I used:** Chat with codebase context (Claude Opus 5.5, agent Code-Zero).
  Prompt: "Which features and code paths in server/src are not covered by the tests in server/tests? Prioritise the
  business-logic ones. For each gap, name the file and function and the test you would write."
- **What it showed or suggested:** It said it read all of `server/src` (about 820 lines) against every test, and
  that it ran no coverage tool, so the gaps come from reading test names. It listed 12 gaps, business logic first:
  `addNote` has no permission rule or 404 test; the `STATUS_CHANGED` branch of `changeStatus` is only hit by timing;
  `update` edge cases (unassign, bad service or assignee on PATCH, unknown id, admin edit); the 404 paths of `remove`;
  filter combinations and a page past the end; stats boundary cases; register and login input rules; then
  infrastructure: expired or wrong-secret tokens, `Basic` and empty `Bearer` headers, `errorHandler` branches
  (500 must not leak the message, 11000 duplicate), validator limits, `cleanJson`, and `config/env.js`. It said
  `server.js`, `app.js`, `config/db.js` and the route files do not need tests. It took 41s, 4.4k tokens and 4 tool
  calls, and it told me to grep the tests before writing them.
- **What I verified independently (and how):** I took two of Code0's gaps, the expired token and the `addNote`
  rule, and went through the existing tests in `server/tests/` to see whether they were covered. Neither was: the
  auth tests only try a garbage token (no expired or wrong-secret token), and the only note test adds a note as
  one user, with no test of who is allowed to post or of an unknown incident. So both gaps were real.
  Also checked by Claude Code (not by me): I grepped the test names and read the code for every gap before writing
  any test.
- **Outcome:** The gaps were real. I added 18 tests in three new files: `incidentsEdge.test.js`,
  `authAndErrors.test.js` and `statsEdge.test.js` (server tests went from 102 to 120, all passing). I skipped one
  suggestion on purpose: the `config/env.js` startup check (Code0 itself called it low value), and the "two first
  users both become admin" race (documented as a known limit in the README).
  - **It found a real bug.** The stats API is documented to return `name: null` for an incident whose service was
    deleted, but the field was missing instead of `null` (the client still showed "(deleted service)" because it uses a
    falsy check). Fixed in `statsService.js` with `$ifNull`, and the new test covers it (bug 7 in the bug log).
  - **A rule I had to decide:** `addNote` has no permission check, so any signed-in user can add a note to any
    incident. I kept this on purpose (anyone can comment on an incident, only the assignee or an admin can change
    it) and the new test pins it as 201, so a change to that rule would be noticed.
