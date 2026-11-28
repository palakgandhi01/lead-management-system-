const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

async function startTestServer() {
  const { app, db } = createApp({ dbPath: ':memory:', seed: true });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
}

async function apiRequest(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, json };
}

test('LeadFlow CRM API integration suite', async (t) => {
  const srv = await startTestServer();
  t.after(() => srv.close());

  let token = '';
  let createdLeadId = null;

  await t.test('GET /api/health returns healthy status', async () => {
    const { status, json } = await apiRequest(srv.baseUrl, '/api/health');
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.status, 'ok');
  });

  await t.test('Protected routes reject unauthenticated requests', async () => {
    const { status, json } = await apiRequest(srv.baseUrl, '/api/leads');
    assert.equal(status, 401);
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'UNAUTHORIZED');
  });

  await t.test('POST /api/auth/login authenticates seeded admin user', async () => {
    const { status, json } = await apiRequest(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@leadflow.com', password: 'Admin@123' },
    });
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.ok(json.data.token);
    assert.equal(json.data.user.email, 'admin@leadflow.com');
    token = json.data.token;
  });

  await t.test('POST /api/auth/register creates a new user and rejects duplicate email', async () => {
    const first = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Test User', email: 'testuser@example.com', password: 'Password123' },
    });
    assert.equal(first.status, 201);
    assert.ok(first.data ? false : first.json.data.token);

    const dup = await apiRequest(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Test User', email: 'testuser@example.com', password: 'Password123' },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.json.error.code, 'EMAIL_EXISTS');
  });

  await t.test('POST /api/leads validates required fields and email format', async () => {
    const { status, json } = await apiRequest(srv.baseUrl, '/api/leads', {
      method: 'POST',
      token,
      body: { fullName: 'A', email: 'bad-email', phone: '12', companyName: '', leadSource: '' },
    });
    assert.equal(status, 400);
    assert.equal(json.error.code, 'VALIDATION_ERROR');
    assert.ok(json.error.details.fullName);
    assert.ok(json.error.details.email);
    assert.ok(json.error.details.phone);
    assert.ok(json.error.details.companyName);
    assert.ok(json.error.details.leadSource);
  });

  await t.test('POST /api/leads creates a new lead and increments stats', async () => {
    const before = await apiRequest(srv.baseUrl, '/api/leads/stats', { token });
    const { status, json } = await apiRequest(srv.baseUrl, '/api/leads', {
      method: 'POST',
      token,
      body: {
        fullName: 'Maya Lin',
        email: 'maya.lin@orbitcloud.io',
        phone: '+1 415 555 0192',
        companyName: 'OrbitCloud Inc.',
        leadSource: 'Website',
        status: 'New',
        followUpDate: '2026-12-15',
        notes: 'Interested in enterprise onboarding',
      },
    });
    assert.equal(status, 201);
    assert.equal(json.data.lead.fullName, 'Maya Lin');
    assert.equal(json.data.lead.status, 'New');
    createdLeadId = json.data.lead.id;

    const after = await apiRequest(srv.baseUrl, '/api/leads/stats', { token });
    assert.equal(after.json.data.total, before.json.data.total + 1);
    assert.equal(after.json.data.new, before.json.data.new + 1);
  });

  await t.test('GET /api/leads supports search and status filtering', async () => {
    const { status, json } = await apiRequest(
      srv.baseUrl,
      '/api/leads?search=OrbitCloud&status=New',
      { token }
    );
    assert.equal(status, 200);
    assert.equal(json.data.leads.length, 1);
    assert.equal(json.data.leads[0].email, 'maya.lin@orbitcloud.io');
  });

  await t.test('PUT /api/leads/:id and PATCH /api/leads/:id/status update lead details and status', async () => {
    const updateRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}`, {
      method: 'PUT',
      token,
      body: { companyName: 'OrbitCloud Global', leadSource: 'Referral' },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.json.data.lead.companyName, 'OrbitCloud Global');
    assert.equal(updateRes.json.data.lead.leadSource, 'Referral');

    const statusRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}/status`, {
      method: 'PATCH',
      token,
      body: { status: 'Converted' },
    });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.json.data.lead.status, 'Converted');

    const badStatusRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}/status`, {
      method: 'PATCH',
      token,
      body: { status: 'Archived' },
    });
    assert.equal(badStatusRes.status, 400);
  });

  await t.test('Follow-up creation and completion toggle work for a lead', async () => {
    const addRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}/follow-ups`, {
      method: 'POST',
      token,
      body: { note: 'Send kickoff calendar invite', dueDate: '2026-12-20' },
    });
    assert.equal(addRes.status, 201);
    const followUpId = addRes.json.data.followUp.id;
    assert.equal(addRes.json.data.followUp.completed, false);

    const toggleRes = await apiRequest(
      srv.baseUrl,
      `/api/leads/${createdLeadId}/follow-ups/${followUpId}`,
      { method: 'PATCH', token, body: { completed: true } }
    );
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.json.data.followUp.completed, true);
  });

  await t.test('DELETE /api/leads/:id removes lead and subsequent GET returns 404', async () => {
    const delRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(delRes.status, 200);

    const getRes = await apiRequest(srv.baseUrl, `/api/leads/${createdLeadId}`, { token });
    assert.equal(getRes.status, 404);
    assert.equal(getRes.json.error.code, 'LEAD_NOT_FOUND');
  });
});
