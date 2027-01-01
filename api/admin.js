import crypto from 'node:crypto';
import {
  encryptSecret,
  safeEqualString,
  signSessionToken,
  verifySessionToken,
} from '../lib/crypto.js';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  clearSecureCookie,
  getClientIp,
  isSameOriginRequest,
  parseCookies,
  readJsonBody,
  recordFailedLogin,
  sendHtml,
  sendJson,
  setSecureCookie,
} from '../lib/http.js';
import { ALLOWED_NFC_TYPES, NFC_LINK_CATALOG } from '../lib/nfc-icons.js';
import {
  createMerchantUser,
  createSignedMediaUpload,
  createTablesBatch,
  deleteMerchantUser,
  deleteNfcCard,
  deleteTableRecord,
  findNfcCardById,
  listAuditLogs,
  listMerchantUsers,
  listNfcCards,
  listTablesWithStatusByCard,
  recordAuditLog,
  sanitizeCardForClient,
  updateMerchantUser,
  updateTableRecord,
  upsertNfcCard,
} from '../lib/store.js';
import { renderAdminHtml } from '../lib/admin-ui.js';

export const ADMIN_COOKIE_NAME = 'suttap_admin_session';

function getAdminCredentials() {
  const user = String(process.env.SUTTAP_ADMIN_USER || '').trim();
  const password = String(process.env.SUTTAP_ADMIN_PASSWORD || '').trim();
  return { user, password, configured: Boolean(user && password) };
}

function getAuthenticatedAdmin(req) {
  const cookies = parseCookies(req);
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session || session.role !== 'master_admin') return null;
  return session;
}

function normalizeSlug(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

function sanitizeLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  return rawLinks
    .slice(0, 40)
    .map((item) => {
      const type = ALLOWED_NFC_TYPES.has(String(item?.type || '')) ? String(item.type) : 'website';
      const label = String(item?.label || '').trim().slice(0, 80);
      const url = String(item?.url || '').trim().slice(0, 1200);
      if (!label && !url) return null;
      return {
        id: String(item?.id || crypto.randomUUID()),
        type,
        label: label || 'Link',
        url,
        highlight: Boolean(item?.highlight),
        clicksCount: Math.max(0, Number(item?.clicksCount) || 0),
      };
    })
    .filter(Boolean);
}

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const rawRoute = String(req.query?.route ?? '').replace(/^\/+|\/+$/g, '');
  const isApiPath = url.pathname.startsWith('/api/admin') || Boolean(rawRoute);
  const route = rawRoute || url.pathname.replace(/^\/api\/admin\/?/, '').replace(/^\/+|\/+$/g, '');

  // Página HTML principal do /admin
  if (!isApiPath || (url.pathname === '/admin' && req.method === 'GET')) {
    const creds = getAdminCredentials();
    const session = getAuthenticatedAdmin(req);
    return sendHtml(
      res,
      200,
      renderAdminHtml({
        authenticated: Boolean(session),
        adminUser: session?.user || '',
        configured: creds.configured,
      }),
    );
  }

  if (!isSameOriginRequest(req)) {
    return sendJson(res, 403, { error: 'Origem da requisição não autorizada.' });
  }

  try {
    // 1. Login administrativo mestre
    if (route === 'login' && req.method === 'POST') {
      const creds = getAdminCredentials();
      if (!creds.configured) {
        return sendJson(res, 503, {
          error: 'Defina SUTTAP_ADMIN_USER e SUTTAP_ADMIN_PASSWORD nas variáveis de ambiente da Vercel.',
        });
      }
      const ip = getClientIp(req);
      const rl = checkLoginRateLimit('admin', ip);
      if (!rl.allowed) {
        return sendJson(res, 429, {
          error: `Muitas tentativas de acesso. Tente novamente em ${rl.retryAfterSeconds}s.`,
        });
      }

      const body = await readJsonBody(req).catch(() => ({}));
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      const okUser = safeEqualString(username, creds.user);
      const okPass = safeEqualString(password, creds.password);

      if (!okUser || !okPass) {
        recordFailedLogin('admin', ip);
        await recordAuditLog({
          actorType: 'admin',
          actorId: username || 'anon',
          action: 'admin_login_failed',
          details: { ip },
        });
        return sendJson(res, 401, { error: 'Usuário ou senha inválidos.' });
      }

      clearFailedLogins('admin', ip);
      const token = signSessionToken({ role: 'master_admin', user: creds.user }, 60 * 60 * 12);
      setSecureCookie(res, ADMIN_COOKIE_NAME, token, { maxAgeSeconds: 60 * 60 * 12 });
      await recordAuditLog({
        actorType: 'admin',
        actorId: creds.user,
        action: 'admin_login',
        details: { ip },
      });
      return sendJson(res, 200, { ok: true, user: creds.user });
    }

    // 2. Logout
    if (route === 'logout' && req.method === 'POST') {
      clearSecureCookie(res, ADMIN_COOKIE_NAME);
      return sendJson(res, 200, { ok: true });
    }

    // Todas as rotas abaixo exigem sessão criptografada de admin mestre
    const session = getAuthenticatedAdmin(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Sessão administrativa expirada. Faça login novamente.' });
    }

    // 3. Bootstrap (Hubs, contas de comerciantes, auditoria e catálogo de canais)
    if (route === 'bootstrap' && req.method === 'GET') {
      const [cards, merchantUsers, auditLogs] = await Promise.all([
        listNfcCards(),
        listMerchantUsers(),
        listAuditLogs(80),
      ]);
      return sendJson(res, 200, {
        ok: true,
        adminUser: session.user,
        cards: cards.map(sanitizeCardForClient),
        merchantUsers,
        auditLogs,
        catalog: NFC_LINK_CATALOG,
      });
    }

    // 4. Criar / Atualizar Hub Linktree NFC
    if (route === 'cards' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const businessName = String(body.businessName || '').trim().slice(0, 90);
      const slug = normalizeSlug(body.slug || businessName);
      if (!businessName) return sendJson(res, 400, { error: 'Informe o nome do estabelecimento.' });
      if (slug.length < 2) return sendJson(res, 400, { error: 'Slug inválido (mínimo 2 caracteres).' });

      const existing = body.id ? await findNfcCardById(body.id) : null;
      const previousSlugs = Array.isArray(existing?.previousSlugs) ? [...existing.previousSlugs] : [];
      if (existing && existing.slug && existing.slug !== slug && !previousSlugs.includes(existing.slug)) {
        previousSlugs.push(existing.slug);
      }

      let pixGatewaySecretEnc = existing?.pixGatewaySecretEnc || '';
      if (body.clearGatewaySecret) {
        pixGatewaySecretEnc = '';
      } else if (typeof body.pixGatewaySecret === 'string' && body.pixGatewaySecret.trim()) {
        pixGatewaySecretEnc = encryptSecret(body.pixGatewaySecret.trim());
      }

      let pixWebhookSecretEnc = existing?.pixWebhookSecretEnc || '';
      if (body.clearWebhookSecret) {
        pixWebhookSecretEnc = '';
      } else if (typeof body.pixWebhookSecret === 'string' && body.pixWebhookSecret.trim()) {
        pixWebhookSecretEnc = encryptSecret(body.pixWebhookSecret.trim());
      }

      const design = body.design && typeof body.design === 'object' ? body.design : {};
      const saved = await upsertNfcCard({
        id: existing?.id || body.id || crypto.randomUUID(),
        slug,
        previousSlugs,
        businessName,
        subtitle: String(body.subtitle || '').trim().slice(0, 180),
        logoUrl: String(body.logoUrl || '').trim().slice(0, 600),
        theme: body.theme === 'light' ? 'light' : 'dark',
        accentColor: /^#[0-9a-fA-F]{6}$/.test(String(body.accentColor || '')) ? body.accentColor : '#2563EB',
        design: {
          bgMode: String(design.bgMode || 'solid'),
          bgColor: String(design.bgColor || '#0E0F12'),
          bgGradient: String(design.bgGradient || ''),
          bgImageUrl: String(design.bgImageUrl || '').slice(0, 600),
          bgVideoUrl: String(design.bgVideoUrl || '').slice(0, 600),
          ambientAudioUrl: String(design.ambientAudioUrl || '').slice(0, 600),
          ambientAudioTitle: String(design.ambientAudioTitle || '').slice(0, 80),
          ambientAudioLoop: design.ambientAudioLoop !== false,
          ambientAudioVolume: Math.min(1, Math.max(0.05, Number(design.ambientAudioVolume ?? 0.35))),
          bannerUrl: String(design.bannerUrl || '').slice(0, 600),
          overlayOpacity: Math.min(0.95, Math.max(0, Number(design.overlayOpacity ?? 0.42))),
          buttonStyle: ['solid', 'glass', 'outline', 'soft'].includes(design.buttonStyle) ? design.buttonStyle : 'glass',
          buttonRadius: ['pill', 'rounded', 'sharp'].includes(design.buttonRadius) ? design.buttonRadius : 'rounded',
          layout: String(design.layout || 'centered'),
          font: String(design.font || 'inter'),
          headerStyle: String(design.headerStyle || 'classic'),
        },
        verified: Boolean(body.verified),
        hideBranding: Boolean(body.hideBranding),
        directRedirect: Boolean(body.directRedirect),
        metaPixelId: String(body.metaPixelId || '').replace(/\D/g, '').slice(0, 20),
        vcard: body.vcard && typeof body.vcard === 'object' ? body.vcard : existing?.vcard || {},
        planName: String(body.planName || 'SUT Tap Exclusive').slice(0, 60),
        monthlyPriceCents: Math.max(0, Math.round(Number(body.monthlyPriceCents) || 0)),
        validUntil: body.validUntil || null,
        gracePeriodDays: Number(body.gracePeriodDays ?? 5),
        ownerPhone: String(body.ownerPhone || '').trim().slice(0, 40),
        active: body.active !== false,
        links: sanitizeLinks(body.links),
        versions: existing?.versions || [],
        pixKey: String(body.pixKey || '').trim().slice(0, 140),
        pixMerchantName: String(body.pixMerchantName || businessName).trim().slice(0, 25),
        pixMerchantCity: String(body.pixMerchantCity || 'GOIANIA').trim().slice(0, 15),
        pixGateway: ['manual', 'mercadopago', 'asaas'].includes(body.pixGateway) ? body.pixGateway : 'manual',
        pixGatewaySecretEnc,
        pixWebhookSecretEnc,
        tablesEnabled: Boolean(body.tablesEnabled),
      });

      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: saved.id,
        action: existing ? 'card_updated' : 'card_created',
        details: { slug: saved.slug, planName: saved.planName, tablesEnabled: saved.tablesEnabled },
      });

      return sendJson(res, 200, { ok: true, card: sanitizeCardForClient(saved) });
    }

    // 5. Excluir Hub Linktree
    if (route === 'cards' && req.method === 'DELETE') {
      const id = String(req.query?.id ?? url.searchParams.get('id') ?? '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID do Hub obrigatório.' });
      await deleteNfcCard(id);
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: id,
        action: 'card_deleted',
        details: {},
      });
      return sendJson(res, 200, { ok: true });
    }

    // 6. Assinar URL de upload de mídia (suttap-media bucket)
    if (route === 'media/sign' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const upload = await createSignedMediaUpload({
        cardSlug: body.cardSlug || 'geral',
        fileName: body.fileName || 'arquivo.png',
      });
      return sendJson(res, 200, { ok: true, upload });
    }

    // 7. Listar mesas & números de série de um Hub
    if (route === 'tables' && req.method === 'GET') {
      const cardId = String(req.query?.cardId ?? url.searchParams.get('cardId') ?? '').trim();
      if (!cardId) return sendJson(res, 400, { error: 'cardId obrigatório.' });
      const tables = await listTablesWithStatusByCard(cardId);
      return sendJson(res, 200, { ok: true, tables });
    }

    // 8. Gerar lote de mesas com números de série imutáveis
    if (route === 'tables/batch' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cardId = String(body.cardId || '').trim();
      if (!cardId) return sendJson(res, 400, { error: 'Selecione um Hub.' });
      const card = await findNfcCardById(cardId);
      if (!card) return sendJson(res, 404, { error: 'Hub não encontrado.' });

      const created = await createTablesBatch({
        cardId: card.id,
        slug: card.slug,
        startNumber: body.startNumber ?? 1,
        count: body.count ?? 10,
        labelPrefix: String(body.labelPrefix || 'Mesa').trim().slice(0, 20) || 'Mesa',
      });

      if (!card.tablesEnabled) {
        await upsertNfcCard({ ...card, tablesEnabled: true });
      }

      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: card.id,
        action: 'tables_batch_created',
        details: {
          startNumber: Number(body.startNumber ?? 1),
          count: Number(body.count ?? 10),
          createdCount: created.length,
        },
      });

      const tables = await listTablesWithStatusByCard(card.id);
      return sendJson(res, 200, { ok: true, createdCount: created.length, tables });
    }

    // 9. Atualizar mesa (rótulo / ativo)
    if (route === 'tables' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID da mesa obrigatório.' });
      const updated = await updateTableRecord(id, {
        label: body.label,
        active: typeof body.active === 'boolean' ? body.active : undefined,
      });
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: updated.card_id,
        action: 'table_updated',
        details: { serial: updated.serial_number, active: updated.active, label: updated.label },
      });
      return sendJson(res, 200, { ok: true, table: updated });
    }

    // 10. Excluir mesa
    if (route === 'tables' && req.method === 'DELETE') {
      const id = String(req.query?.id ?? url.searchParams.get('id') ?? '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID da mesa obrigatório.' });
      await deleteTableRecord(id);
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        action: 'table_deleted',
        details: { tableId: id },
      });
      return sendJson(res, 200, { ok: true });
    }

    // 11. Contas dos comerciantes (/painel)
    if (route === 'merchants' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const cardId = String(body.cardId || '').trim();
      if (!cardId) return sendJson(res, 400, { error: 'Selecione o Hub do comerciante.' });
      const card = await findNfcCardById(cardId);
      if (!card) return sendJson(res, 404, { error: 'Hub não encontrado.' });

      const user = await createMerchantUser({
        cardId: card.id,
        username: body.username,
        password: body.password,
        displayName: body.displayName,
        role: body.role || 'manager',
      });
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: card.id,
        action: 'merchant_user_created',
        details: { username: user.username, role: user.role },
      });
      return sendJson(res, 200, { ok: true, user });
    }

    if (route === 'merchants' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID do usuário obrigatório.' });
      const user = await updateMerchantUser(id, {
        password: body.password,
        displayName: body.displayName,
        role: body.role,
        active: typeof body.active === 'boolean' ? body.active : undefined,
      });
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        cardId: user.card_id,
        action: 'merchant_user_updated',
        details: { username: user.username, active: user.active, passwordChanged: Boolean(body.password) },
      });
      return sendJson(res, 200, { ok: true, user });
    }

    if (route === 'merchants' && req.method === 'DELETE') {
      const id = String(req.query?.id ?? url.searchParams.get('id') ?? '').trim();
      if (!id) return sendJson(res, 400, { error: 'ID do usuário obrigatório.' });
      await deleteMerchantUser(id);
      await recordAuditLog({
        actorType: 'admin',
        actorId: session.user,
        action: 'merchant_user_deleted',
        details: { merchantUserId: id },
      });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'Rota administrativa não encontrada.' });
  } catch (err) {
    console.error('[suttap:admin] error:', err);
    return sendJson(res, 500, { error: err?.message || 'Erro interno no painel administrativo.' });
  }
}
