const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

function createAuthMiddleware(db) {
  return function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is missing.'));
    }

    try {
      const payload = jwt.verify(token, config.jwtSecret);
      const user = db
        .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
        .get(payload.sub);

      if (!user) {
        return next(new AppError(401, 'UNAUTHORIZED', 'User account no longer exists.'));
      }

      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
      };
      return next();
    } catch (_err) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token.'));
    }
  };
}

module.exports = { createAuthMiddleware };
