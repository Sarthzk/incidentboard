const requireRole = require('../src/middleware/requireRole');

describe('requireRole', () => {
  it('calls next() with no error when the role matches', () => {
    const next = jest.fn();
    requireRole('admin')({ user: { role: 'admin' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next() with a 403 error when the role differs', () => {
    const next = jest.fn();
    requireRole('admin')({ user: { role: 'engineer' } }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(403);
  });
});
