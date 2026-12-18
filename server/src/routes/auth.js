const express = require('express');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const { registerBody, loginBody } = require('../validators/auth');
const { register, login, me } = require('../controllers/auth');

const router = express.Router();

router.post('/register', validate({ body: registerBody }), register);
router.post('/login', validate({ body: loginBody }), login);
router.get('/me', requireAuth, me);

module.exports = router;
