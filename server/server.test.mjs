import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

async function startTestServer(extraOptions = {}) {
  const db = await createDatabase({ databaseUrl: '', filePath: ':memory:' });
  const app = createApp(db, { disableRateLimit: true, ...extraOptions });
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
  const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'cybersim-dist-'));
  fs.mkdirSync(path.join(tmpDist, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(tmpDist, 'index.html'), '<!doctype html><title>CyberSim</title>');
  fs.writeFileSync(path.join(tmpDist, 'assets', 'app-abc123.js'), 'console.log("ok");');

  const srv = await startTestServer({ distDir: tmpDist });
  t.after(async () => {
    await srv.close();
    fs.rmSync(tmpDist, { recursive: true, force: true });
  });

  await t.test('1. health check reports ok and storage kind', async () => {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.storage, 'memory');
  });

  let cookieA = '';
  let recoveryCodeA = '';

  await t.test('2. registers user, returns recoveryCode, rejects duplicate username, sets HttpOnly cookie', async () => {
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
    assert.match(body.recoveryCode, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    recoveryCodeA = body.recoveryCode;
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

  await t.test('6. resets password with one-time recovery code, rotates code, and revokes old sessions', async () => {
    // Wrong recovery code rejected
    const badReset = await fetch(`${srv.baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Eli_Ward',
        recoveryCode: 'AAAA-BBBB-CCCC-DDDD',
        newPassword: 'newpassword123',
      }),
    });
    assert.equal(badReset.status, 401);

    // Valid recovery code (lowercase & without hyphens) succeeds
    const normalizedInput = recoveryCodeA.replace(/-/g, '').toLowerCase();
    const okReset = await fetch(`${srv.baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'eli_ward',
        recoveryCode: normalizedInput,
        newPassword: 'newpassword456',
      }),
    });
    assert.equal(okReset.status, 200);
    const resetBody = await okReset.json();
    assert.equal(resetBody.user.username, 'Eli_Ward');
    assert.match(resetBody.recoveryCode, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.notEqual(resetBody.recoveryCode, recoveryCodeA);

    // Old session cookieA is revoked
    const oldMe = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieA },
    });
    const oldMeBody = await oldMe.json();
    assert.equal(oldMeBody.user, null);

    // Old recovery code cannot be reused
    const reuseReset = await fetch(`${srv.baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Eli_Ward',
        recoveryCode: recoveryCodeA,
        newPassword: 'anotherpassword',
      }),
    });
    assert.equal(reuseReset.status, 401);

    // New password works for login
    const loginNew = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'Eli_Ward', password: 'newpassword456' }),
    });
    assert.equal(loginNew.status, 200);
  });

  await t.test('7. serves immutable cache headers for /assets/* and no-store for index.html', async () => {
    const assetRes = await fetch(`${srv.baseUrl}/assets/app-abc123.js`);
    assert.equal(assetRes.status, 200);
    const assetCache = assetRes.headers.get('cache-control') || '';
    assert.match(assetCache, /immutable/i);
    assert.match(assetCache, /max-age=31536000/i);

    const htmlRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const htmlCache = htmlRes.headers.get('cache-control') || '';
    assert.match(htmlCache, /no-store/i);
  });
});
