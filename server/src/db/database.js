const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

function initializeSchema(db) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'manager',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      company_name TEXT NOT NULL,
      lead_source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New'
        CHECK (status IN ('New', 'Contacted', 'Interested', 'Converted', 'Lost')),
      follow_up_date TEXT,
      notes TEXT DEFAULT '',
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS follow_ups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      note TEXT NOT NULL,
      due_date TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(lead_source);
    CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id ON follow_ups(lead_id);
  `);
}

function seedDatabase(db) {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  let adminId;

  if (userCount === 0) {
    const passwordHash = bcrypt.hashSync('Admin@123', 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('Palak Gandhi', 'admin@leadflow.com', passwordHash, 'admin');
    adminId = Number(result.lastInsertRowid);
  } else {
    adminId = db.prepare('SELECT id FROM users ORDER BY id ASC LIMIT 1').get().id;
  }

  const leadCount = db.prepare('SELECT COUNT(*) AS count FROM leads').get().count;
  if (leadCount > 0) return;

  const sampleLeads = [
    {
      fullName: 'Aarav Mehta',
      email: 'aarav.mehta@finpulse.io',
      phone: '+91 98201 44120',
      companyName: 'FinPulse Technologies',
      leadSource: 'LinkedIn',
      status: 'New',
      followUpDate: '2026-12-01',
      notes: 'Requested product walkthrough for 40-seat sales team.',
      createdAt: '2026-11-27 10:15:00',
    },
    {
      fullName: 'Sophia Martinez',
      email: 'sophia@brightcart.co',
      phone: '+1 (415) 602-8841',
      companyName: 'BrightCart Commerce',
      leadSource: 'Website',
      status: 'Contacted',
      followUpDate: '2026-11-30',
      notes: 'Sent pricing deck and scheduled discovery call.',
      createdAt: '2026-11-25 14:30:00',
    },
    {
      fullName: 'Rohan Kapoor',
      email: 'rohan.kapoor@nexalogistics.in',
      phone: '+91 99104 77219',
      companyName: 'Nexa Logistics',
      leadSource: 'Referral',
      status: 'Interested',
      followUpDate: '2026-11-29',
      notes: 'Liked CRM pipeline automation; evaluating annual billing.',
      createdAt: '2026-11-23 09:45:00',
    },
    {
      fullName: 'Emily Chen',
      email: 'emily.chen@cloudorbit.dev',
      phone: '+1 (650) 391-2204',
      companyName: 'CloudOrbit Systems',
      leadSource: 'Website',
      status: 'Converted',
      followUpDate: '2026-12-10',
      notes: 'Signed annual Pro plan. Onboarding scheduled.',
      createdAt: '2026-11-20 16:20:00',
    },
    {
      fullName: 'Vikram Nair',
      email: 'vikram@vervehealth.org',
      phone: '+91 97450 11890',
      companyName: 'Verve HealthCare',
      leadSource: 'Event',
      status: 'Contacted',
      followUpDate: '2026-12-02',
      notes: 'Met at SaaS Summit; needs HIPAA compliance checklist.',
      createdAt: '2026-11-24 11:00:00',
    },
    {
      fullName: 'Liam OConnor',
      email: 'liam@northstarlabs.co.uk',
      phone: '+44 7700 900412',
      companyName: 'Northstar Labs',
      leadSource: 'Cold Outreach',
      status: 'Lost',
      followUpDate: null,
      notes: 'Chose an internal spreadsheet workflow for Q4; revisit in Q2.',
      createdAt: '2026-11-18 12:10:00',
    },
    {
      fullName: 'Ananya Sharma',
      email: 'ananya@zenithretail.in',
      phone: '+91 98112 55390',
      companyName: 'Zenith Retail Group',
      leadSource: 'Partner',
      status: 'Converted',
      followUpDate: '2026-12-05',
      notes: 'Closed 25-user CRM rollout with partner discount.',
      createdAt: '2026-11-19 15:40:00',
    },
    {
      fullName: 'Daniel Park',
      email: 'daniel.park@kinetixai.com',
      phone: '+1 (212) 844-1930',
      companyName: 'Kinetix AI',
      leadSource: 'LinkedIn',
      status: 'New',
      followUpDate: '2026-11-29',
      notes: 'Inbound inquiry regarding API webhook integrations.',
      createdAt: '2026-11-28 08:50:00',
    },
    {
      fullName: 'Priya Deshmukh',
      email: 'priya@eduspark.edu',
      phone: '+91 98670 33012',
      companyName: 'EduSpark Learning',
      leadSource: 'Website',
      status: 'Interested',
      followUpDate: '2026-12-01',
      notes: 'Requested custom demo for admissions counseling team.',
      createdAt: '2026-11-26 13:05:00',
    },
  ];

  const insertLead = db.prepare(`
    INSERT INTO leads (
      full_name, email, phone, company_name, lead_source, status,
      follow_up_date, notes, user_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertFollowUp = db.prepare(`
    INSERT INTO follow_ups (lead_id, user_id, note, due_date, completed)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const lead of sampleLeads) {
    const info = insertLead.run(
      lead.fullName,
      lead.email,
      lead.phone,
      lead.companyName,
      lead.leadSource,
      lead.status,
      lead.followUpDate,
      lead.notes,
      adminId,
      lead.createdAt,
      lead.createdAt
    );

    if (lead.followUpDate) {
      insertFollowUp.run(
        Number(info.lastInsertRowid),
        adminId,
        lead.notes,
        lead.followUpDate,
        lead.status === 'Converted' ? 1 : 0
      );
    }
  }
}

function createDatabase(dbPath, { seed = true } = {}) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  initializeSchema(db);
  if (seed) {
    seedDatabase(db);
  }
  return db;
}

module.exports = {
  createDatabase,
  initializeSchema,
  seedDatabase,
};
