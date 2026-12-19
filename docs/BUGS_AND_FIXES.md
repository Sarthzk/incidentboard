# Bugs and fixes

Real bugs only: symptom, root cause, fix, test added.

## 1. DB test failed under Jest with "Missing required sub-document 'driver'"

- **Symptom:** `tests/db.test.js` failed on `mongoose.connect` against mongodb-memory-server.
  The same connection worked in plain Node.
- **Root cause:** Mongoose 9 uses MongoDB driver 7.x, whose connection handshake did not work inside
  Jest's sandboxed environment. I did not trace the exact line inside the driver.
- **Fix:** pin `mongoose@8` (driver 6.x). The test then passed.
- **Test:** `server/tests/db.test.js` is the regression test.

## 2. Deleted-user test passed when it should not have

- **Symptom:** the test "token of a deleted user returns 401" failed: `/auth/me` returned 200.
- **Root cause:** user JSON exposed `_id` but no `id`, so the test called `findByIdAndDelete(undefined)`,
  which deleted nothing. The auth code was right; the API response shape was inconsistent.
- **Fix:** `User.toJSON` now returns a plain string `id` and drops `_id`.
- **Test:** the register test asserts `id` is present and `_id` is absent; the deleted-user test now passes.

## 3. API on port 5000 was unreachable on macOS

- **Symptom:** `curl localhost:5000/api/v1/health` returned an empty `403 Forbidden` with the header
  `Server: AirTunes`, even though the Express server logged "listening on port 5000".
- **Root cause:** macOS's AirPlay Receiver listens on port 5000, so requests went to it instead of Express.
- **Fix:** default API port changed to 5001 (`server/.env.example`, `config/env.js`, Vite proxy, README).
- **Test:** none automated (it is a machine setting); verified by curl after the change.

## 4. App crashed with "Invalid hook call" (two copies of React)

- **Symptom:** the login page showed the error boundary; the console said `Invalid hook call` from `BrowserRouter`.
- **Root cause:** the client's `package.json` never listed `react`, `react-dom` or `react-router-dom`, so
  npm hoisted React 19 (pulled in by another package) to the root while the client used 18. `react-router`
  loaded one copy and the app another. A fresh clone would also have failed to build.
- **Fix:** declared the three packages in `client/package.json` and reinstalled from scratch
  (`rm -rf node_modules package-lock.json && npm install`), which gives one React (18.3.1).
- **Test:** none automated; a fresh install plus `npm run build -w client` and a manual login now work.

## 5. Client test called the mock with no arguments

- **Symptom:** `TypeError: Cannot read properties of undefined (reading 'startsWith')` in `Incidents.test.jsx`.
- **Root cause:** `beforeEach(() => api.get.mockImplementation(...))` returned the mock function, and Vitest
  runs a function returned from `beforeEach` as a cleanup hook, calling it with no arguments.
- **Fix:** wrapped the body in braces so nothing is returned.

## 6. Simultaneous status changes could corrupt the timeline

- **Symptom:** four simultaneous status requests on one open incident returned 200, 200, 200 and 409. The final
  status was "investigating" but the timeline read "open to investigating", "open to resolved", "open to
  investigating": an impossible history (and a possible wrong `resolvedAt`).
- **Root cause:** `changeStatus` read the incident, checked the transition, then saved. Two requests could both
  read "open" and both pass the check, and the later save overwrote the earlier one. It was spotted by Code0's
  trace of the status-change feature (docs/CODE0_LOG.md, activity 2) and then reproduced with a throwaway test.
- **Fix:** commit `62c38cc`: the update is now one `findOneAndUpdate` whose filter includes the old status, so it only
  applies if nobody changed the status in between; otherwise the request gets `409 STATUS_CHANGED`.
- **Test:** `status.test.js`, "simultaneous status changes": fires four requests at once and checks every
  timeline entry starts where the previous one ended. It failed 3 out of 3 runs on the old code and passes on the fix.

## 7. Stats left out the service name for an incident of a deleted service

- **Symptom:** `GET /stats/summary` returned `{ serviceId, total, open }` with no `name` key for a deleted service,
  although the code comment and README say the name is `null`.
- **Root cause:** `$arrayElemAt` on an empty array gives a missing field, not `null`. The dashboard still showed
  "(deleted service)" because it only checks whether the name is falsy, so the mismatch was invisible in the UI.
- **Fix:** wrapped it in `$ifNull` in `statsService.js` so the API returns `name: null`.
- **Test:** `statsEdge.test.js`, "still lists incidents of a deleted service, with a null name". It failed before
  the fix. Found while writing the tests suggested by Code0's test-gap review (activity 5).

## 8. A short server outage logged users out

- **Symptom:** with the API stopped, reloading the app sent the user to the login page, and after the API came back
  they had to log in again.
- **Root cause:** when the app starts it asks `/auth/me` who the saved token belongs to. `AuthContext` cleared the token
  on **any** failure of that call, including a network error or a 500, not only a rejected token.
- **Fix:** only a 401 logs the user out (the API client already clears the token on 401). Other failures keep the token,
  so the session returns when the server does.
- **Test:** `client/tests/AuthContext.test.jsx`, "keeps the saved token when the server cannot be reached". It fails on
  the old code. Found while running manual checklist row 14.
