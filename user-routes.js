const jwt = require('jsonwebtoken');

// Accounts live in Odoo. Odoo (/re/auth/login, /re/auth/register) signs the token with
// the same secret as JWT_SECRET here; this backend only verifies it.
// Favourites now live in Odoo too (/re/favorites), so only the token check remains here.
module.exports = function createUserRoutes() {
  function userAuth(req, res, next) {
    const header = req.get('authorization') || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Please log in.', code: 'invalid_token' });
    }
    try {
      const claims = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
      const email = String(claims.email || '').trim().toLowerCase();
      if (!email) throw new Error('token has no email');
      req.user = { id: claims.id, name: String(claims.name || ''), email };
      next();
    } catch (_) {
      res.status(401).json({ error: 'Session expired. Please log in again.', code: 'invalid_token' });
    }
  }

  return { userAuth };
};