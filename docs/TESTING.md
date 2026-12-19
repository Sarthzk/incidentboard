# Testing

## Automated

Run with `npm test` (server Jest, then client Vitest). At the time of writing: **120 server tests, 10 client
tests, all passing**, and `npm run lint` reports no errors.

| Area          | File                                                         | What it proves                                                                                                                                                      |
| ------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health        | `server/tests/health.test.js`                                | `/health` returns `{ status: "ok" }`                                                                                                                                |
| DB            | `server/tests/db.test.js`                                    | tests can talk to a real in-memory MongoDB                                                                                                                          |
| Auth          | `server/tests/auth.test.js`                                  | register, first user is admin, duplicate email 409, bad input 400, wrong password 401, no or bad token 401, deleted user's token 401, password hash never returned  |
| Roles         | `server/tests/requireRole.test.js`                           | role guard allows or returns 403                                                                                                                                    |
| Services      | `server/tests/services.test.js`                              | admin CRUD, engineer 403, duplicate name 409, bad id 400, missing 404                                                                                               |
| Users         | `server/tests/users.test.js`                                 | needs a token, never exposes hashes                                                                                                                                 |
| Incidents     | `server/tests/incidents.test.js`                             | create/validation, filters, case-insensitive partial search, pagination and limit cap, edit permissions, admin-only delete, service delete blocked by open incident |
| State machine | `server/tests/status.test.js`, `incidentStatus.unit.test.js` | all 16 from/to pairs (allowed gives 200, others 409), `resolvedAt` set/cleared/kept, timeline entries, assignee and admin permissions                               |
| Stats         | `server/tests/stats.test.js`                                 | MTTR for known timestamps, severity counts, per-service grouping, empty state                                                                                       |
| Client        | `client/tests/*.test.jsx`                                    | login validation, incident list and filter request, status control shows only allowed statuses, session restore keeps the token when the server is down             |

## Manual checklist

"Verified" means it was done by hand in the browser against the seeded database. Rows 1 to 5 were run on 18 Dec 2026
by the Claude Code agent that built the app. Rows 6 to 13 were run by Sarthak on 19 Dec 2026. Row 14 was run on 19 Dec
by Sarthak (login failed with "Request failed" while the API was stopped) and then in full by Claude Code (see below).

| #   | Workflow                                                                                                                                                            | Result                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | Open the app logged out: redirected to the login page                                                                                                               | Verified                                                    |
| 2   | Log in as admin@demo.com: lands on the dashboard                                                                                                                    | Verified                                                    |
| 3   | Dashboard shows severity counts, MTTR 6h 0m (matches the seed data), per-service table                                                                              | Verified                                                    |
| 4   | Incidents list: filter by severity through the URL (`?severity=SEV1`) shows 3 incidents                                                                             | Verified                                                    |
| 5   | Open an incident, "Move to resolved": status badge changes, timeline gains a system entry, buttons now offer only "closed" and "investigating", success toast shows | Verified                                                    |
| 6   | Register a new account: becomes an engineer (first account only becomes admin)                                                                                      | Verified (Sarthak)                                          |
| 7   | Log in with a wrong password: inline error message, no crash                                                                                                        | Verified (Sarthak)                                          |
| 8   | Admin creates a service; engineer cannot see the add form                                                                                                           | Verified (Sarthak)                                          |
| 9   | Create an incident from the form; validation messages show for a short title                                                                                        | Verified (Sarthak)                                          |
| 10  | Add a note; it appears in the timeline with your name                                                                                                               | Verified (Sarthak)                                          |
| 11  | Reopen a resolved incident ("Move to investigating"), then resolve and close it                                                                                     | Verified (Sarthak)                                          |
| 12  | As an engineer, open an incident assigned to someone else: status buttons are hidden                                                                                | Verified (Sarthak)                                          |
| 13  | Delete a service that has an open incident: error toast "Service has 1 open incident(s)"                                                                            | Verified (Sarthak)                                          |
| 14  | Stop the API while logged in and open a page: an error panel with "Try again" shows, not a blank page                                                               | Verified (Sarthak + Claude Code); found and fixed bug 8     |
| 15  | Resolve an incident, then check the dashboard MTTR changed                                                                                                          | Verified (6h 0m became 5h 35m after resolving one incident) |

## Known limitations

See "Known limitations and future work" in the README.

### Notes on row 14

With the API stopped, logging in showed a red "Request failed" message. Re-running it with a logged-in page open:
stopping the API and clicking a link to a page that loads data shows the error panel with a "Try again" button, and
"Try again" loads the page once the API is back. Reloading the page while the API is down sends you to the login page.
That is expected (the session cannot be checked), but it exposed a real bug: the app used to delete the saved login on
that failure, so a short outage logged everyone out. It now keeps the token (bug 8 in `docs/BUGS_AND_FIXES.md`).
In development the message reads "Request failed" because the Vite dev proxy answers with a non-JSON error; a direct
connection failure shows "Cannot reach the server".
