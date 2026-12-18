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
