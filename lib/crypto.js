import crypto from 'node:crypto';

function getMasterKeyBuffer() {
  const raw = String(process.env.SUTTAP_MASTER_KEY || process.env.SUTTAP_ADMIN_PASSWORD || '').trim();
  if (!raw) {
    throw new Error('SUTTAP_MASTER_KEY não configurada no ambiente do servidor.');
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  return crypto.createHash('sha256').update(`suttap:master:v1:${raw}`).digest();
}

/** Criptografia autenticada AES-256-GCM para segredos de gateway Pix em repouso */
export function encryptSecret(plaintext) {
  const clean = String(plaintext || '').trim();
  if (!clean) return '';
  const key = getMasterKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptSecret(payload) {
  const raw = String(payload || '').trim();
  if (!raw) return '';
  if (!raw.startsWith('v1:')) return '';
  const parts = raw.split(':');
  if (parts.length !== 4) return '';
  try {
    const key = getMasterKeyBuffer();
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const data = Buffer.from(parts[3], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

/** Hash de senha resistente a força bruta (scrypt + salt aleatório de 16 bytes) */
export function hashPassword(password) {
  const clean = String(password || '');
  if (clean.length < 6) throw new Error('Senha deve ter ao menos 6 caracteres.');
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  const raw = String(storedHash || '');
  const parts = raw.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(String(password || ''), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Assinatura HMAC-SHA256 de tokens de sessão (Admin Mestre & Painel Comerciante) */
export function signSessionToken(payloadObj, ttlSeconds = 60 * 60 * 12) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = Buffer.from(JSON.stringify({ ...payloadObj, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getMasterKeyBuffer()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token) {
  const raw = String(token || '').trim();
  const dot = raw.indexOf('.');
  if (dot <= 0) return null;
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  try {
    const expected = crypto.createHmac('sha256', getMasterKeyBuffer()).update(body).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function safeEqualString(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/** Gera número de série imutável e legível para cada mesa física (ex: SUT-BRAV-M30-A7K9) */
export function generateTableSerial(slug, tableNumber) {
  const prefix =
    String(slug || 'SUT')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'SUT';
  const numStr = String(Math.max(1, Math.min(9999, Number(tableNumber) || 1))).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SUT-${prefix}-M${numStr}-${suffix}`;
}

/** Gera txid válido pelo padrão BACEN EMV (somente A-Z0-9, até 25 caracteres) */
export function generatePixTxid(tableNumber) {
  const numStr = String(Math.max(1, Math.min(9999, Number(tableNumber) || 1))).padStart(2, '0');
  const rand = crypto.randomBytes(5).toString('hex').toUpperCase();
  return `SUTM${numStr}${rand}`.slice(0, 25);
}
