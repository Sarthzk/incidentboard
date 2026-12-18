const AppError = require('../utils/AppError');

// Use after requireAuth. Example: router.delete('/:id', requireAuth, requireRole('admin'), ...)
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return next(new AppError(403, 'FORBIDDEN', `Requires ${role} role`));
    }
    next();
  };
}

module.exports = requireRole;
