const express = require('express');
const requireAuth = require('../middleware/auth');
const { list } = require('../controllers/users');

const router = express.Router();

router.get('/', requireAuth, list);

module.exports = router;
