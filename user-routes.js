const express = require('express');
const jwt = require('jsonwebtoken');

const httpError = (status, message) => Object.assign(new Error(message), { status });

// Accounts now live in Odoo. Odoo (/re/auth/login, /re/auth/register) signs the token with
// the same secret as JWT_SECRET here; this backend only verifies it.
module.exports = function createUserRoutes({ pool, wrap }) {
  const favoritesRouter = express.Router();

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

  // ----------------------------------------------------------- favourites
  // A favourite belongs to the account email from the token.
  favoritesRouter.use(userAuth);

  favoritesRouter.get('/', wrap(async (req, res) => {
    const { rows } = await pool.query(
      'SELECT unit_odoo_id FROM favorites WHERE customer_account_email = $1 ORDER BY created_at DESC',
      [req.user.email]);
    res.json(rows.map((r) => r.unit_odoo_id));
  }));

  favoritesRouter.put('/:unitId', wrap(async (req, res) => {
    const unitId = Number(req.params.unitId);
    if (!Number.isInteger(unitId)) throw httpError(400, 'invalid unit id');
    const unit = await pool.query('SELECT 1 FROM units WHERE odoo_id = $1 AND active', [unitId]);
    if (!unit.rows.length) throw httpError(404, 'unit not found');
    await pool.query(
      `INSERT INTO favorites (customer_account_email, customer_account_name, unit_odoo_id)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [req.user.email, req.user.name, unitId]);
    res.json({ ok: true });
  }));

  favoritesRouter.delete('/:unitId', wrap(async (req, res) => {
    const unitId = Number(req.params.unitId);
    if (!Number.isInteger(unitId)) throw httpError(400, 'invalid unit id');
    await pool.query(
      'DELETE FROM favorites WHERE customer_account_email = $1 AND unit_odoo_id = $2',
      [req.user.email, unitId]);
    res.json({ ok: true });
  }));

  return { favoritesRouter, userAuth };
};