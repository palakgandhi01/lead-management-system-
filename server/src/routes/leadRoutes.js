const express = require('express');
const { AppError } = require('../middleware/errorHandler');
const {
  LEAD_STATUSES,
  validateLeadInput,
  validateFollowUpInput,
} = require('../utils/validation');

function serializeLead(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    companyName: row.company_name,
    leadSource: row.lead_source,
    status: row.status,
    followUpDate: row.follow_up_date || null,
    notes: row.notes || '',
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeFollowUp(row) {
  return {
    id: row.id,
    leadId: row.lead_id,
    userId: row.user_id,
    note: row.note,
    dueDate: row.due_date || null,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
  };
}

function computeStats(db) {
  const rows = db
    .prepare('SELECT status, COUNT(*) AS count FROM leads GROUP BY status')
    .all();

  const counts = {
    New: 0,
    Contacted: 0,
    Interested: 0,
    Converted: 0,
    Lost: 0,
  };

  let total = 0;
  for (const row of rows) {
    counts[row.status] = row.count;
    total += row.count;
  }

  const upcomingRow = db
    .prepare(
      `SELECT COUNT(*) AS count FROM leads
       WHERE follow_up_date IS NOT NULL
         AND follow_up_date >= date('now')
         AND status NOT IN ('Converted', 'Lost')`
    )
    .get();

  return {
    total,
    new: counts.New,
    contacted: counts.Contacted,
    interested: counts.Interested,
    converted: counts.Converted,
    lost: counts.Lost,
    conversionRate: total > 0 ? Number(((counts.Converted / total) * 100).toFixed(1)) : 0,
    upcomingFollowUps: upcomingRow ? upcomingRow.count : 0,
  };
}

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function createLeadRoutes(db) {
  const router = express.Router();

  router.get('/stats', (_req, res) => {
    res.json({
      success: true,
      data: computeStats(db),
    });
  });

  router.get('/', (req, res, next) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const source = typeof req.query.source === 'string' ? req.query.source.trim() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    if (status && status !== 'All' && !LEAD_STATUSES.includes(status)) {
      return next(
        new AppError(400, 'INVALID_FILTER', `Status filter must be one of: ${LEAD_STATUSES.join(', ')}.`)
      );
    }

    const conditions = [];
    const params = [];

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        '(full_name LIKE ? OR email LIKE ? OR company_name LIKE ? OR phone LIKE ? OR lead_source LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    if (status && status !== 'All') {
      conditions.push('status = ?');
      params.push(status);
    }

    if (source && source !== 'All') {
      conditions.push('lead_source = ?');
      params.push(source);
    }

    const sortColumnMap = {
      createdAt: 'created_at',
      fullName: 'full_name',
      companyName: 'company_name',
      status: 'status',
      followUpDate: 'follow_up_date',
    };
    const sortColumn = sortColumnMap[sortBy] || 'created_at';
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db
      .prepare(`SELECT * FROM leads ${whereClause} ORDER BY ${sortColumn} ${sortOrder}, id DESC`)
      .all(...params);

    return res.json({
      success: true,
      data: {
        leads: rows.map(serializeLead),
        stats: computeStats(db),
      },
    });
  });

  router.get('/:id', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID must be a positive integer.'));
    }

    const row = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    if (!row) {
      return next(new AppError(404, 'LEAD_NOT_FOUND', `Lead with ID ${id} was not found.`));
    }

    const followUps = db
      .prepare('SELECT * FROM follow_ups WHERE lead_id = ? ORDER BY completed ASC, created_at DESC')
      .all(id)
      .map(serializeFollowUp);

    return res.json({
      success: true,
      data: {
        lead: serializeLead(row),
        followUps,
      },
    });
  });

  router.post('/', (req, res, next) => {
    const { isValid, errors, data } = validateLeadInput(req.body, { partial: false });
    if (!isValid) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted lead fields.', errors));
    }

    const result = db
      .prepare(
        `INSERT INTO leads (
          full_name, email, phone, company_name, lead_source, status,
          follow_up_date, notes, user_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.fullName,
        data.email,
        data.phone,
        data.companyName,
        data.leadSource,
        data.status,
        data.followUpDate || null,
        data.notes || '',
        req.user.id
      );

    const leadId = Number(result.lastInsertRowid);

    if (data.followUpDate || data.notes) {
      db.prepare('INSERT INTO follow_ups (lead_id, user_id, note, due_date) VALUES (?, ?, ?, ?)')
        .run(
          leadId,
          req.user.id,
          data.notes || `Scheduled follow-up for ${data.fullName}`,
          data.followUpDate || null
        );
    }

    const created = db.prepare('SELECT * FROM leads WHERE id = ?').get(leadId);
    return res.status(201).json({
      success: true,
      data: { lead: serializeLead(created) },
    });
  });

  router.put('/:id', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID must be a positive integer.'));
    }

    const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    if (!existing) {
      return next(new AppError(404, 'LEAD_NOT_FOUND', `Lead with ID ${id} was not found.`));
    }

    const { isValid, errors, data } = validateLeadInput(req.body, { partial: true });
    if (!isValid) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted lead fields.', errors));
    }

    if (Object.keys(data).length === 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'No valid fields provided to update.'));
    }

    const columnMap = {
      fullName: 'full_name',
      email: 'email',
      phone: 'phone',
      companyName: 'company_name',
      leadSource: 'lead_source',
      status: 'status',
      followUpDate: 'follow_up_date',
      notes: 'notes',
    };

    const setClauses = ["updated_at = datetime('now')"];
    const values = [];

    for (const [key, value] of Object.entries(data)) {
      if (columnMap[key]) {
        setClauses.push(`${columnMap[key]} = ?`);
        values.push(value);
      }
    }

    values.push(id);
    db.prepare(`UPDATE leads SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);

    const updated = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    return res.json({
      success: true,
      data: { lead: serializeLead(updated) },
    });
  });

  router.patch('/:id/status', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID must be a positive integer.'));
    }

    const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    if (!existing) {
      return next(new AppError(404, 'LEAD_NOT_FOUND', `Lead with ID ${id} was not found.`));
    }

    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!LEAD_STATUSES.includes(status)) {
      return next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          `Status must be one of: ${LEAD_STATUSES.join(', ')}.`,
          { status: `Invalid status '${status}'.` }
        )
      );
    }

    db.prepare("UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
    const updated = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);

    return res.json({
      success: true,
      data: { lead: serializeLead(updated) },
    });
  });

  router.delete('/:id', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID must be a positive integer.'));
    }

    const existing = db.prepare('SELECT id FROM leads WHERE id = ?').get(id);
    if (!existing) {
      return next(new AppError(404, 'LEAD_NOT_FOUND', `Lead with ID ${id} was not found.`));
    }

    db.prepare('DELETE FROM leads WHERE id = ?').run(id);
    return res.json({
      success: true,
      data: { deletedId: id },
      message: 'Lead deleted successfully.',
    });
  });

  router.post('/:id/follow-ups', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID must be a positive integer.'));
    }

    const existing = db.prepare('SELECT id FROM leads WHERE id = ?').get(id);
    if (!existing) {
      return next(new AppError(404, 'LEAD_NOT_FOUND', `Lead with ID ${id} was not found.`));
    }

    const { isValid, errors, data } = validateFollowUpInput(req.body);
    if (!isValid) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid follow-up payload.', errors));
    }

    const result = db
      .prepare('INSERT INTO follow_ups (lead_id, user_id, note, due_date) VALUES (?, ?, ?, ?)')
      .run(id, req.user.id, data.note, data.dueDate);

    if (data.dueDate) {
      db.prepare("UPDATE leads SET follow_up_date = ?, updated_at = datetime('now') WHERE id = ?").run(
        data.dueDate,
        id
      );
    }

    const followUp = db
      .prepare('SELECT * FROM follow_ups WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json({
      success: true,
      data: { followUp: serializeFollowUp(followUp) },
    });
  });

  router.patch('/:id/follow-ups/:followUpId', (req, res, next) => {
    const id = parsePositiveId(req.params.id);
    const followUpId = parsePositiveId(req.params.followUpId);
    if (!id || !followUpId) {
      return next(new AppError(400, 'INVALID_ID', 'Lead ID and Follow-up ID must be positive integers.'));
    }

    const existing = db
      .prepare('SELECT * FROM follow_ups WHERE id = ? AND lead_id = ?')
      .get(followUpId, id);

    if (!existing) {
      return next(new AppError(404, 'FOLLOW_UP_NOT_FOUND', 'Follow-up item not found for this lead.'));
    }

    const completed = req.body?.completed !== undefined ? (req.body.completed ? 1 : 0) : existing.completed ? 0 : 1;
    db.prepare('UPDATE follow_ups SET completed = ? WHERE id = ?').run(completed, followUpId);

    const updated = db.prepare('SELECT * FROM follow_ups WHERE id = ?').get(followUpId);
    return res.json({
      success: true,
      data: { followUp: serializeFollowUp(updated) },
    });
  });

  return router;
}

module.exports = { createLeadRoutes };
