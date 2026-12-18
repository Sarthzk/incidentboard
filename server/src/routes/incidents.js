const express = require('express');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { idParams } = require('../validators/common');
const v = require('../validators/incidents');
const c = require('../controllers/incidents');

const router = express.Router();
router.use(requireAuth);

router.get('/', validate({ query: v.listQuery }), c.list);
router.post('/', validate({ body: v.createBody }), c.create);
router.get('/:id', validate({ params: idParams }), c.getOne);
router.patch('/:id', validate({ params: idParams, body: v.updateBody }), c.update);
router.patch('/:id/status', validate({ params: idParams, body: v.statusBody }), c.updateStatus);
router.post('/:id/updates', validate({ params: idParams, body: v.noteBody }), c.addNote);
router.delete('/:id', requireRole('admin'), validate({ params: idParams }), c.remove);

module.exports = router;
