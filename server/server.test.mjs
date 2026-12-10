import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from './db.mjs';
import { createApp } from './app.mjs';

function makeValidSaveState(overrides = {}) {
  return {
    saveVersion: 3,
    shellState: 'playing',
    currentScene: 'APARTMENT_NIGHT',
    clockTime: '02:24 AM',
    flags: {
      evidence_count: 2,
      trust_nadia: 65,
      corporate_suspicion: 10,
      player_exposure: 5,
    },
    evidence: [
      { id: 'EV-01', discovered: true, correlated: false },
      { id: 'EV-02', discovered: true, correlated: false },
    ],
    ...overrides,
  };
}

async function startTestServer() {
  const db = await createDatabase({ databaseUrl: '', filePath: ':memory:' });
  const app = createApp(db, { disableRateLimit: true });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return '';
  return raw.split(';')[0];
}

test('CyberSim Cloud Accounts & Saves Backend API', async (t) => {
  const srv = await startTestServer();
  t.after(async () => {
    await srv.close();
  });

  await t.test('1. health check reports ok and storage kind', async () => {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.storage, 'memory');
  });

  let cookieA = '';

  await t.test('2. registers user, rejects duplicate username, sets HttpOnly cookie', async () => {
    const bad = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'a', password: '123' }),
    });
    assert.equal(bad.status, 400);

    const res = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Eli_Ward', password: 'password123' }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.user.username, 'Eli_Ward');
    const setCookie = res.headers.get('set-cookie') || '';
    assert.match(setCookie, /cybersim_session=/);
    assert.match(setCookie, /HttpOnly/i);
    cookieA = extractCookie(res);

    // Case-insensitive duplicate rejection
    const dup = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'eli_ward', password: 'password123' }),
    });
    assert.equal(dup.status, 409);
  });

  await t.test('3. /api/auth/me resolves session and rejects unauthenticated saves', async () => {
    const unauth = await fetch(`${srv.baseUrl}/api/saves`);
    assert.equal(unauth.status, 401);

    const meRes = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.user.username, 'Eli_Ward');
  });

  await t.test('4. saves, lists, loads, validates, and deletes cloud save slots', async () => {
    // Reject invalid slot
    const badSlot = await fetch(`${srv.baseUrl}/api/saves/slot99`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ state: makeValidSaveState() }),
    });
    assert.equal(badSlot.status, 400);

    // Reject invalid save version
    const badState = await fetch(`${srv.baseUrl}/api/saves/slot1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ state: { saveVersion: 1 } }),
    });
    assert.equal(badState.status, 400);

    // Save to slot1
    const putRes = await fetch(`${srv.baseUrl}/api/saves/slot1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        label: 'Before Laundromat',
        state: makeValidSaveState({ currentScene: 'STREET_NIGHT', clockTime: '02:41 AM' }),
      }),
    });
    assert.equal(putRes.status, 200);
    const putBody = await putRes.json();
    assert.equal(putBody.save.slot, 'slot1');
    assert.equal(putBody.save.scene, 'STREET_NIGHT');
    assert.equal(putBody.save.evidenceCount, 2);

    // List saves
    const listRes = await fetch(`${srv.baseUrl}/api/saves`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.saves.length, 1);
    assert.equal(listBody.saves[0].label, 'Before Laundromat');

    // Load slot1
    const getRes = await fetch(`${srv.baseUrl}/api/saves/slot1`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(getRes.status, 200);
    const getBody = await getRes.json();
    assert.equal(getBody.save.state.currentScene, 'STREET_NIGHT');
    assert.equal(getBody.save.state.flags.trust_nadia, 65);

    // Delete slot1
    const delRes = await fetch(`${srv.baseUrl}/api/saves/slot1`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert.equal(delRes.status, 200);

    const afterDel = await fetch(`${srv.baseUrl}/api/saves/slot1`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(afterDel.status, 404);
  });

  await t.test('5. isolates saves strictly between users and supports login/logout', async () => {
    await fetch(`${srv.baseUrl}/api/saves/autosave`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ state: makeValidSaveState() }),
    });

    const regB = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Nadia_P', password: 'secretpassword' }),
    });
    assert.equal(regB.status, 201);
    const cookieB = extractCookie(regB);

    // User B should see 0 saves
    const listB = await fetch(`${srv.baseUrl}/api/saves`, {
      headers: { Cookie: cookieB },
    });
    const listBBody = await listB.json();
    assert.equal(listBBody.saves.length, 0);

    // Wrong password rejected
    const badLogin = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Nadia_P', password: 'wrong' }),
    });
    assert.equal(badLogin.status, 401);

    // Logout invalidates session
    const logoutRes = await fetch(`${srv.baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieB },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieB },
    });
    const afterLogoutBody = await afterLogout.json();
    assert.equal(afterLogoutBody.user, null);
  });
});
