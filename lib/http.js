import crypto from 'node:crypto';

const loginAttempts = new Map();

export function parseCookies(req) {
  const raw = String(req.headers?.cookie || '');
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function setSecureCookie(res, name, value, { maxAgeSeconds = 60 * 60 * 12, path = '/' } = {}) {
  const isProd =
    process.env.VERCEL === '1' ||
    process.env.NODE_ENV === 'production';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
    'HttpOnly',
    'SameSite=Strict',
  ];
  if (isProd) parts.push('Secure');
  const prev = res.getHeader('Set-Cookie');
  if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, parts.join('; ')]);
  } else if (prev) {
    res.setHeader('Set-Cookie', [String(prev), parts.join('; ')]);
  } else {
    res.setHeader('Set-Cookie', parts.join('; '));
  }
}

export function clearSecureCookie(res, name, path = '/') {
  setSecureCookie(res, name, '', { maxAgeSeconds: 0, path });
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function sendHtml(res, status, html, { frameAncestors = "'none'", stealth = false } = {}) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('X-Frame-Options', 'DENY');
  if (stealth) {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
  }
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; img-src 'self' https: data:; media-src 'self' https: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co; frame-ancestors ${frameAncestors}; base-uri 'none'; form-action 'self';`,
  );
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
}

export function sendStealth404(res, asJson = false) {
  res.statusCode = 404;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (asJson) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Not Found' }));
    return;
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('404 Not Found');
}

export function getStealthPortalPaths() {
  const adminPath = String(process.env.SUTTAP_ADMIN_SECRET_PATH || '').trim();
  const merchantPath = String(process.env.SUTTAP_MERCHANT_SECRET_PATH || '').trim();
  const isStrong = (p) => /^[A-Za-z0-9_-]{24,128}$/.test(p);
  const validAdmin = isStrong(adminPath) ? adminPath : '';
  const validMerchant = isStrong(merchantPath) && merchantPath !== validAdmin ? merchantPath : '';
  return {
    adminPath: validAdmin,
    merchantPath: validMerchant,
  };
}

export function matchesSecretPath(candidate, expected) {
  const a = String(candidate || '').trim();
  const b = String(expected || '').trim();
  if (!a || !b || a.length < 24 || b.length < 24) return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function readRawBody(req, maxBytes = 1024 * 1024) {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('Payload excedeu o tamanho máximo permitido.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function readJsonBody(req, maxBytes = 1024 * 1024) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const raw = (await readRawBody(req, maxBytes)).trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function getClientIp(req) {
  const xff = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || String(req.socket?.remoteAddress || 'unknown');
}

/** Limite de tentativas de login em memória (10 tentativas a cada 15 min por IP+escopo) */
export function checkLoginRateLimit(scope, ip) {
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 10;
  const rec = loginAttempts.get(key);
  if (!rec || rec.resetAt < now) {
    return { allowed: true, remaining: maxAttempts };
  }
  if (rec.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, remaining: maxAttempts - rec.count };
}

export function recordFailedLogin(scope, ip) {
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const rec = loginAttempts.get(key);
  if (!rec || rec.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    rec.count += 1;
  }
}

export function clearFailedLogins(scope, ip) {
  loginAttempts.delete(`${scope}:${ip}`);
}

/** Valida Origin/Referer em mutações para impedir CSRF */
export function isSameOriginRequest(req) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const host = String(req.headers?.host || '').toLowerCase();
  const origin = String(req.headers?.origin || '').trim();
  if (!origin) return true; // API clients / same-origin form posts without Origin header
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

export function verifyMercadoPagoSignature({ xSignature, xRequestId, dataId, webhookSecret }) {
  const sigHeader = String(xSignature || '').trim();
  const secret = String(webhookSecret || '').trim();
  if (!sigHeader || !secret) return false;
  const parts = {};
  for (const seg of sigHeader.split(',')) {
    const [k, v] = seg.split('=').map((s) => s.trim());
    if (k && v) parts[k] = v;
  }
  if (!parts.ts || !parts.v1) return false;
  const manifestParts = [];
  if (dataId) manifestParts.push(`id:${String(dataId).toLowerCase()};`);
  if (xRequestId) manifestParts.push(`request-id:${String(xRequestId)};`);
  manifestParts.push(`ts:${parts.ts};`);
  const manifest = manifestParts.join('');
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(parts.v1, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
