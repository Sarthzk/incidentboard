# Code0 usage log

> **STATUS: IN PROGRESS. 2 real entries so far (Activities 1 and 2). 3 to 5 are required.**
> Frigga requires 3 to 5 documented activities where Code0 was used. Nothing here is invented: an entry may only
> be written from real Code0 output. All code in this repository so far was written by Claude Code (every commit
> is tagged `[cc]`).

## How to finish this (about 25 minutes)

1. Install the **Code0** extension in VS Code (https://marketplace.visualstudio.com/items?itemName=frigga.code0),
   sign in, and index this repository (https://github.com/Sarthzk/incidentboard).
2. Run each prompt below in Code0, one at a time, and copy Code0's full answer.
3. Replace the matching `TODO` entry below with: what you asked, what Code0 actually showed, and the outcome.
4. For "What I verified independently", open the named file yourself, check Code0's claim against the real code,
   and write what you checked. Screenshot the Code0 panel into `docs/screenshots/code0-<n>.png`.
5. If Code0 was wrong or unhelpful about something, say so. That is a good entry too.
6. Then copy your best 3 to 5 into the README section "AI development experience (Code0)".

## Prompts to run (adapted to the real code)

1. **Repository mapping.** "Map the structure of this repository. Which folders hold routes, controllers,
   services and models, and are there any gaps or inconsistencies in how the layers are organised?"
   _Check yourself:_ that every route file in `server/src/routes` has a matching controller.
2. **Feature trace (status change).** "Trace the incident status-change feature end to end: from the
   PATCH /api/v1/incidents/:id/status route through validation, the service layer and the Incident model,
   including where the timeline entry is added. List every file and function involved."
   _Check yourself:_ open `server/src/utils/incidentStatus.js` and confirm the transition table matches the diagram
   in the README; confirm Code0 found `changeStatus` in `server/src/services/incidentStatusService.js`.
3. **Blast radius before refactoring.** "Before I move request validation and error handling into shared
   middleware, show me every file that depends on `server/src/middleware/validate.js` and
   `server/src/middleware/errorHandler.js`, and what could break if I change them."
   _Check yourself:_ grep for `validate(` and `errorHandler` and compare.
4. **Debugging a real bug (retrospective).** Pick one real bug from `docs/BUGS_AND_FIXES.md` (for example
   bug 4, "Invalid hook call") and ask: "<paste the symptom>. Which code paths could produce this, and where is
   the most likely root cause?" State clearly in the log that the bug was already fixed when you asked.
5. **Test gaps.** "Which features and code paths in server/src are not covered by the tests in server/tests?
   Prioritise the business-logic ones."
   _Check yourself:_ decide whether each gap Code0 names is real, and add a test for one if it is.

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
- **What I verified independently (and how):** TODO (Sarthak): open `server/src/routes/` and
  `server/src/controllers/` and confirm each route file has a matching controller (health is the exception, as Code0
  said). Then say whether you agree with finding 1.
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
- **What I verified independently (and how):** TODO (Sarthak): open `server/src/utils/incidentStatus.js` and compare
  the table with the README diagram, then open `server/src/services/incidentStatusService.js` and find the timeline
  `$push`. Then say whether the Graph matches how you understand the folders.
  Also checked by Claude Code (not by me) on 19 Dec: the file and function list matches the code. Observation (1) is
  right about two call sites in different layers, but each request runs the check once, not twice. Observation (2)
  was reproduced with a throwaway test: four simultaneous requests gave 200, 200, 200, 409 and a timeline of
  "open to investigating", "open to resolved", "open to investigating".
- **Outcome:** The trace was accurate and complete, and observation (2) was a **real bug**. It was fixed in commit
  `62c38cc` by making the update one atomic `findOneAndUpdate` conditioned on the old status (a stale request now gets
  `409 STATUS_CHANGED`). A regression test was added that fails on the old code (3 of 3 runs) and passes on the
  fix; see bug 6 in `docs/BUGS_AND_FIXES.md`. The layer-inconsistency note is recorded in the README's known
  limitations.

### Activity 3: TODO (blast radius)

- **When / where:** TODO
- **What I asked Code0 / which feature I used:** TODO
- **What it showed or suggested:** TODO
- **What I verified independently (and how):** TODO (Sarthak)
- **Outcome:** TODO
