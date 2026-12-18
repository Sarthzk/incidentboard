# Bugs and fixes

Real bugs only: symptom, root cause, fix, test added.

## 1. DB test failed under Jest with "Missing required sub-document 'driver'"

- **Symptom:** `tests/db.test.js` failed on `mongoose.connect` against mongodb-memory-server.
  The same connection worked in plain Node.
- **Root cause:** Mongoose 9 uses MongoDB driver 7.x, whose connection handshake did not work inside
  Jest's sandboxed environment. I did not trace the exact line inside the driver.
- **Fix:** pin `mongoose@8` (driver 6.x). The test then passed.
- **Test:** `server/tests/db.test.js` is the regression test.
