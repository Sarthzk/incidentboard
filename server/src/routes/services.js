const express = require('express');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { idParams } = require('../validators/common');
const { createBody, updateBody } = require('../validators/services');
const { list, create, update, remove } = require('../controllers/services');

const router = express.Router();
const adminOnly = [requireAuth, requireRole('admin')];

router.get('/', requireAuth, list);
router.post('/', ...adminOnly, validate({ body: createBody }), create);
router.patch('/:id', ...adminOnly, validate({ params: idParams, body: updateBody }), update);
router.delete('/:id', ...adminOnly, validate({ params: idParams }), remove);

module.exports = router;
