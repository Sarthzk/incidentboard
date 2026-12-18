# Code0 usage log

> **STATUS: NOT COMPLETE. This file has no real entries yet.**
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

### Activity 1: TODO (repository mapping)

- **When / where:** TODO
- **What I asked Code0 / which feature I used:** TODO
- **What it showed or suggested:** TODO (paste or summarise the real output)
- **What I verified independently (and how):** TODO (Sarthak)
- **Outcome:** TODO

### Activity 2: TODO (status-change trace)

- **When / where:** TODO
- **What I asked Code0 / which feature I used:** TODO
- **What it showed or suggested:** TODO
- **What I verified independently (and how):** TODO (Sarthak)
- **Outcome:** TODO

### Activity 3: TODO (blast radius)

- **When / where:** TODO
- **What I asked Code0 / which feature I used:** TODO
- **What it showed or suggested:** TODO
- **What I verified independently (and how):** TODO (Sarthak)
- **Outcome:** TODO
