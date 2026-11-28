const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { validateRegisterInput, validateLoginInput } = require('../utils/validation');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function serializeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function createAuthRoutes(db, requireAuth) {
  const router = express.Router();

  router.post('/register', (req, res, next) => {
    const { isValid, errors, data } = validateRegisterInput(req.body);
    if (!isValid) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid registration details.', errors));
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
    if (existing) {
      return next(new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.'));
    }

    const passwordHash = bcrypt.hashSync(data.password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(data.name, data.email, passwordHash, 'manager');

    const userRow = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    const user = serializeUser(userRow);
    const token = signToken(user);

    return res.status(201).json({
      success: true,
      data: { token, user },
    });
  });

  router.post('/login', (req, res, next) => {
    const { isValid, errors, data } = validateLoginInput(req.body);
    if (!isValid) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid login credentials.', errors));
    }

    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(data.email);
    if (!userRow || !bcrypt.compareSync(data.password, userRow.password_hash)) {
      return next(new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.'));
    }

    const user = serializeUser(userRow);
    const token = signToken(user);

    return res.json({
      success: true,
      data: { token, user },
    });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({
      success: true,
      data: { user: req.user },
    });
  });

  router.post('/logout', requireAuth, (_req, res) => {
    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  });

  return router;
}

module.exports = { createAuthRoutes };
