import assert from 'node:assert/strict';
import crypto from 'node:crypto';

// Chave mestra temporária apenas para o teste unitário local
process.env.SUTTAP_MASTER_KEY = crypto.randomBytes(32).toString('hex');

import {
  decryptSecret,
  encryptSecret,
  generatePixTxid,
  generateTableSerial,
  hashPassword,
  safeEqualString,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../lib/crypto.js';
import { verifyMercadoPagoSignature } from '../lib/http.js';
import { buildPixEmvBrCode, crc16CcittFalse } from '../lib/pix-emv.js';
import { renderNfcCardHtml } from '../lib/nfc-ui.js';
import { renderAdminHtml } from '../lib/admin-ui.js';
import { renderMerchantHtml } from '../lib/merchant-ui.js';

// 1. Criptografia AES-256-GCM
const secretOrig = 'APP_USR-998877665544-suttap-test-token';
const encrypted = encryptSecret(secretOrig);
assert.ok(encrypted.startsWith('v1:'), 'Formato v1 esperado');
assert.notEqual(encrypted, secretOrig);
assert.equal(decryptSecret(encrypted), secretOrig, 'Decriptografia AES-256-GCM deve recuperar segredo exato');
assert.equal(decryptSecret(encrypted.slice(0, -2) + 'XX'), '', 'Payload adulterado deve ser rejeitado');

// 2. Hash de senha scrypt
const pwHash = hashPassword('SenhaForte#2027');
assert.ok(pwHash.startsWith('scrypt$'));
assert.equal(verifyPassword('SenhaForte#2027', pwHash), true);
assert.equal(verifyPassword('SenhaErrada', pwHash), false);

// 3. Isolamento de Sessões HMAC-SHA256 (Admin vs Comerciante A vs Comerciante B)
const adminToken = signSessionToken({ role: 'master_admin', user: 'sut_admin' }, 3600);
const merchantAToken = signSessionToken({ role: 'merchant', cardId: 'card-rest-A', username: 'joao' }, 3600);
const merchantBToken = signSessionToken({ role: 'merchant', cardId: 'card-rest-B', username: 'maria' }, 3600);

const decAdmin = verifySessionToken(adminToken);
const decA = verifySessionToken(merchantAToken);
const decB = verifySessionToken(merchantBToken);

assert.equal(decAdmin.role, 'master_admin');
assert.equal(decA.role, 'merchant');
assert.equal(decA.cardId, 'card-rest-A');
assert.notEqual(decA.cardId, decB.cardId, 'Comerciante A e B devem ter cardId completamente isolados');
assert.equal(verifySessionToken(merchantAToken + 'tamper'), null, 'Token adulterado deve ser rejeitado');
assert.equal(verifySessionToken(signSessionToken({ role: 'master_admin' }, -10)), null, 'Token expirado deve ser rejeitado');

// 4. Isolamento Mesa 30 (R$ 230,00) vs Mesa 20 (R$ 85,00) no Pix EMV e no HTML
const serial30 = generateTableSerial('bravus-bar', 30);
const serial20 = generateTableSerial('bravus-bar', 20);
assert.ok(serial30.startsWith('SUT-BRAV-M30-'));
assert.ok(serial20.startsWith('SUT-BRAV-M20-'));
assert.notEqual(serial30, serial20);

const txid30 = generatePixTxid(30);
const txid20 = generatePixTxid(20);
assert.notEqual(txid30, txid20);

const pix30 = buildPixEmvBrCode({
  pixKey: 'financeiro@bravusbar.com.br',
  merchantName: 'BRAVUS BAR',
  merchantCity: 'GOIANIA',
  amountCents: 23000,
  txid: txid30,
  description: 'Mesa 30',
});
const pix20 = buildPixEmvBrCode({
  pixKey: 'financeiro@bravusbar.com.br',
  merchantName: 'BRAVUS BAR',
  merchantCity: 'GOIANIA',
  amountCents: 8500,
  txid: txid20,
  description: 'Mesa 20',
});

// Valida CRC-16 EMV oficial
assert.equal(pix30.slice(-4), crc16CcittFalse(pix30.slice(0, -4)), 'CRC-16 da Mesa 30 inválido');
assert.equal(pix20.slice(-4), crc16CcittFalse(pix20.slice(0, -4)), 'CRC-16 da Mesa 20 inválido');

// Valida travamento de valor exato e zero vazamento cruzado
assert.ok(pix30.includes('5406230.00'), 'Mesa 30 deve travar 230.00 no campo 54');
assert.ok(!pix30.includes('85.00'), 'Mesa 30 NÃO pode conter valor da Mesa 20');
assert.ok(pix20.includes('540585.00'), 'Mesa 20 deve travar 85.00 no campo 54');
assert.ok(!pix20.includes('230.00'), 'Mesa 20 NÃO pode conter valor da Mesa 30');

const mockCard = {
  id: 'card-demo',
  slug: 'bravus-bar',
  businessName: 'Bravus Bar',
  subtitle: 'Goiânia',
  theme: 'dark',
  accentColor: '#2563EB',
  links: [],
  design: {},
};

const html30 = renderNfcCardHtml(mockCard, {
  tableContext: {
    serial: serial30,
    tableNumber: 30,
    tableLabel: 'Mesa 30',
    totalCents: 23000,
    items: [{ description: 'Picanha Completa', quantity: 1, subtotal_cents: 23000 }],
    brcode: pix30,
  },
});
const html20 = renderNfcCardHtml(mockCard, {
  tableContext: {
    serial: serial20,
    tableNumber: 20,
    tableLabel: 'Mesa 20',
    totalCents: 8500,
    items: [{ description: 'Porção Filé', quantity: 1, subtotal_cents: 8500 }],
    brcode: pix20,
  },
});

assert.ok(html30.includes('Mesa 30') && html30.includes('230,00') && !html30.includes('85,00'));
assert.ok(html20.includes('Mesa 20') && html20.includes('85,00') && !html20.includes('230,00'));
assert.ok(html30.includes(`https://suttap.com/t/${serial30}`));

// 5. Verificação de Assinatura Webhook Mercado Pago & Asaas
const mpSecret = 'whsec_suttap_test_999';
const ts = '1735732800';
const reqId = 'req-abc-123';
const dataId = '987654321';
const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
const validV1 = crypto.createHmac('sha256', mpSecret).update(manifest).digest('hex');

assert.equal(
  verifyMercadoPagoSignature({
    xSignature: `ts=${ts},v1=${validV1}`,
    xRequestId: reqId,
    dataId,
    webhookSecret: mpSecret,
  }),
  true,
  'Assinatura válida do Mercado Pago deve ser aceita',
);
assert.equal(
  verifyMercadoPagoSignature({
    xSignature: `ts=${ts},v1=${'0'.repeat(64)}`,
    xRequestId: reqId,
    dataId,
    webhookSecret: mpSecret,
  }),
  false,
  'Assinatura forjada do Mercado Pago deve ser rejeitada',
);
assert.equal(safeEqualString('asaas-tok-123', 'asaas-tok-123'), true);
assert.equal(safeEqualString('asaas-tok-123', 'asaas-tok-999'), false);

// 6. Renderização das UIs (/admin e /painel) + Import de todas as rotas serverless
assert.ok(renderAdminHtml({ authenticated: false, configured: true }).includes('Acesso Administrativo'));
assert.ok(renderAdminHtml({ authenticated: true, adminUser: 'sut' }).includes('Mesas &amp; Seriais'));
assert.ok(renderMerchantHtml({ authenticated: false }).includes('Entrar no seu Painel'));
assert.ok(renderMerchantHtml({ authenticated: true, displayName: 'Gerente', businessName: 'Bravus' }).includes('Mapa de Mesas'));

const handlers = await Promise.all([
  import('../api/nfc.js'),
  import('../api/table.js'),
  import('../api/v1.js'),
  import('../api/admin.js'),
  import('../api/merchant.js'),
  import('../api/webhooks-pix.js'),
  import('../api/portal.js'),
]);
for (const mod of handlers) {
  assert.equal(typeof mod.default, 'function', 'Cada endpoint em api/ deve exportar função default');
}

// 7. Defesa Stealth de Links Criptografados (/admin, /painel, /gestao -> 404 seco!)
process.env.SUTTAP_ADMIN_SECRET_PATH = 'k9v2x8m4q7p1w6z3r5t8n2b4c6f1h3j5';
process.env.SUTTAP_MERCHANT_SECRET_PATH = 'm4n7p2q9r5s1t8v3w6x2y9z4b7c1d5e8';
process.env.SUTTAP_ADMIN_USER = 'admin';
process.env.SUTTAP_ADMIN_PASSWORD = 'StrongTestPassword!2027';

async function mockInvoke(fn, { method = 'GET', url = '/', query = {}, headers = {} } = {}) {
  const resHeaders = {};
  let body = '';
  const res = {
    statusCode: 200,
    setHeader(k, v) { resHeaders[String(k).toLowerCase()] = v; },
    getHeader(k) { return resHeaders[String(k).toLowerCase()]; },
    end(chunk = '') { body += String(chunk); },
  };
  await fn({ method, url, query, headers, socket: { remoteAddress: '127.0.0.1' } }, res);
  return { status: res.statusCode, headers: resHeaders, body };
}

const portalHandler = handlers[6].default;
const adminHandler = handlers[3].default;
const merchantHandler = handlers[4].default;

for (const guess of ['admin', 'painel', 'gestao', 'login', 'dashboard', 'wp-admin', 'suttap-admin']) {
  const r = await mockInvoke(portalHandler, { url: '/' + guess, query: { k: guess } });
  assert.equal(r.status, 404, `Rota previsível /${guess} deve retornar 404 invisível`);
}

// API admin/merchant sem token stealth ou com token trocado -> 404
assert.equal((await mockInvoke(adminHandler, { url: '/api/admin/bootstrap', query: { route: 'bootstrap' } })).status, 404);
assert.equal(
  (await mockInvoke(adminHandler, {
    url: '/api/admin/bootstrap',
    query: { route: 'bootstrap' },
    headers: { 'x-suttap-portal-key': process.env.SUTTAP_MERCHANT_SECRET_PATH },
  })).status,
  404,
  'Token de comerciante não pode revelar API admin',
);
assert.equal((await mockInvoke(merchantHandler, { url: '/api/merchant/overview', query: { route: 'overview' } })).status, 404);
assert.equal(
  (await mockInvoke(merchantHandler, {
    url: '/api/merchant/overview',
    query: { route: 'overview' },
    headers: { 'x-suttap-portal-key': process.env.SUTTAP_ADMIN_SECRET_PATH },
  })).status,
  404,
  'Token de admin não pode abrir API de comerciante',
);

// Somente o link criptografado exato responde 200 com Referrer-Policy: no-referrer e noindex
const okAdmin = await mockInvoke(portalHandler, {
  url: '/' + process.env.SUTTAP_ADMIN_SECRET_PATH,
  query: { k: process.env.SUTTAP_ADMIN_SECRET_PATH },
});
assert.equal(okAdmin.status, 200);
assert.equal(okAdmin.headers['referrer-policy'], 'no-referrer');
assert.ok(String(okAdmin.headers['x-robots-tag']).includes('noindex'));
assert.ok(okAdmin.body.includes('Acesso Administrativo'));
assert.ok(!okAdmin.body.includes('href="/painel"'), 'Nenhum link óbvio /painel deve aparecer no HTML');

const okMerchant = await mockInvoke(portalHandler, {
  url: '/' + process.env.SUTTAP_MERCHANT_SECRET_PATH,
  query: { k: process.env.SUTTAP_MERCHANT_SECRET_PATH },
});
assert.equal(okMerchant.status, 200);
assert.equal(okMerchant.headers['referrer-policy'], 'no-referrer');
assert.ok(String(okMerchant.headers['x-robots-tag']).includes('noindex'));
assert.ok(okMerchant.body.includes('Entrar no seu Painel'));

console.log('[SUTTAP:TEST] SUITE COMPLETA APROVADA: AES-256-GCM, scrypt, HMAC Admin/Merchant, Pix EMV CRC-16, Isolamento Mesa 30 vs Mesa 20, Webhooks MP/Asaas, 7 rotas API e Defesa Stealth 404!');
