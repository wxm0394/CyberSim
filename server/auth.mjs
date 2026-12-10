import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'cybersim_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const VALID_SAVE_SLOTS = ['autosave', 'slot1', 'slot2', 'slot3'];

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,24}$/;
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECOVERY_CODE_CLEAN_RE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{16}$/;

export function validateUsername(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Username is required.' };
  }
  const username = raw.trim();
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      error:
        'Username must be 3–24 characters using letters, numbers, underscores, or hyphens.',
    };
  }
  return { ok: true, username, usernameLower: username.toLowerCase() };
}

export function validatePassword(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Password is required.' };
  }
  if (raw.length < 6 || raw.length > 128) {
    return {
      ok: false,
      error: 'Password must be between 6 and 128 characters.',
    };
  }
  return { ok: true, password: raw };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateRecoveryCode() {
  const bytes = crypto.randomBytes(16);
  let raw = '';
  for (let i = 0; i < 16; i += 1) {
    raw += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

export function normalizeRecoveryCode(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\s-]+/g, '').toUpperCase();
  if (!RECOVERY_CODE_CLEAN_RE.test(cleaned)) return null;
  return cleaned;
}

export function hashRecoveryCode(code) {
  const normalized = normalizeRecoveryCode(code);
  if (!normalized) {
    throw new Error('Invalid recovery code format.');
  }
  return hashPassword(normalized);
}

export function verifyRecoveryCode(raw, storedHash) {
  if (!storedHash) return false;
  const normalized = normalizeRecoveryCode(raw);
  if (!normalized) return false;
  return verifyPassword(normalized, storedHash);
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(cookieHeader) {
  const cookies = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function validateSavePayload(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { ok: false, error: 'Save state must be a JSON object.' };
  }
  if (state.saveVersion !== 3) {
    return { ok: false, error: 'Unsupported save version (expected v3).' };
  }
  const validScenes = new Set([
    'APARTMENT_NIGHT',
    'STREET_NIGHT',
    'LAUNDROMAT',
    'APARTMENT_RETURN',
  ]);
  if (!validScenes.has(state.currentScene)) {
    return { ok: false, error: 'Invalid currentScene in save payload.' };
  }
  if (
    !state.flags ||
    typeof state.flags !== 'object' ||
    typeof state.flags.evidence_count !== 'number'
  ) {
    return { ok: false, error: 'Invalid flags in save payload.' };
  }
  if (!Array.isArray(state.evidence)) {
    return { ok: false, error: 'Invalid evidence array in save payload.' };
  }
  return {
    ok: true,
    scene: state.currentScene,
    clockTime: typeof state.clockTime === 'string' ? state.clockTime : '02:17 AM',
    evidenceCount: Math.max(0, Math.min(6, Math.floor(state.flags.evidence_count))),
  };
}
