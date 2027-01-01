import { signSessionToken, verifyPassword, verifySessionToken } from '../lib/crypto.js';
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
import {
  addTabItem,
  closeTableTab,
  findMerchantUserByUsername,
  findNfcCardById,
  getCardSalesReport,
  listTablesWithStatusByCard,
  recordAuditLog,
  removeTabItem,
  touchMerchantLastLogin,
} from '../lib/store.js';
import { renderMerchantHtml } from '../lib/merchant-ui.js';

export const MERCHANT_COOKIE_NAME = 'suttap_merchant_session';

function getAuthenticatedMerchant(req) {
  const cookies = parseCookies(req);
  const token = cookies[MERCHANT_COOKIE_NAME];
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session || session.role !== 'merchant' || !session.cardId) return null;
  return session;
}

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const rawRoute = String(req.query?.route ?? '').replace(/^\/+|\/+$/g, '');
  const isApiPath = url.pathname.startsWith('/api/merchant') || Boolean(rawRoute);
  const route = rawRoute || url.pathname.replace(/^\/api\/merchant\/?/, '').replace(/^\/+|\/+$/g, '');

  // Página HTML principal do /painel
  if (!isApiPath || (url.pathname === '/painel' && req.method === 'GET')) {
    const session = getAuthenticatedMerchant(req);
    return sendHtml(
      res,
      200,
      renderMerchantHtml({
        authenticated: Boolean(session),
        displayName: session?.displayName || session?.username || '',
        businessName: session?.businessName || '',
      }),
    );
  }

  if (!isSameOriginRequest(req)) {
    return sendJson(res, 403, { error: 'Origem da requisição não autorizada.' });
  }

  try {
    // 1. Login do estabelecimento
    if (route === 'login' && req.method === 'POST') {
      const ip = getClientIp(req);
      const rl = checkLoginRateLimit('merchant', ip);
      if (!rl.allowed) {
        return sendJson(res, 429, {
          error: `Muitas tentativas. Tente novamente em ${rl.retryAfterSeconds}s.`,
        });
      }

      const body = await readJsonBody(req).catch(() => ({}));
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');

      const user = await findMerchantUserByUsername(username);
      if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
        recordFailedLogin('merchant', ip);
        await recordAuditLog({
          actorType: 'merchant',
          actorId: username || 'anon',
          cardId: user?.card_id || '',
          action: 'merchant_login_failed',
          details: { ip },
        });
        return sendJson(res, 401, { error: 'Login ou senha inválidos.' });
      }

      const card = await findNfcCardById(user.card_id);
      if (!card || !card.active) {
        return sendJson(res, 403, { error: 'Estabelecimento inativo. Contate o suporte SUT Tap.' });
      }

      clearFailedLogins('merchant', ip);
      await touchMerchantLastLogin(user.id);

      const token = signSessionToken(
        {
          role: 'merchant',
          userId: user.id,
          cardId: card.id,
          username: user.username,
          displayName: user.display_name || user.username,
          businessName: card.businessName,
          merchantRole: user.role,
        },
        60 * 60 * 14,
      );
      setSecureCookie(res, MERCHANT_COOKIE_NAME, token, { maxAgeSeconds: 60 * 60 * 14 });
      await recordAuditLog({
        actorType: 'merchant',
        actorId: user.username,
        cardId: card.id,
        action: 'merchant_login',
        details: { ip },
      });

      return sendJson(res, 200, {
        ok: true,
        businessName: card.businessName,
        displayName: user.display_name || user.username,
      });
    }

    // 2. Logout
    if (route === 'logout' && req.method === 'POST') {
      clearSecureCookie(res, MERCHANT_COOKIE_NAME);
      return sendJson(res, 200, { ok: true });
    }

    // Todas as rotas abaixo exigem sessão merchant isolada por cardId
    const session = getAuthenticatedMerchant(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Sessão expirada. Faça login novamente.' });
    }

    // 3. Visão geral do salão (mesas + consumo aberto APENAS do cardId logado)
    if (route === 'overview' && req.method === 'GET') {
      const [card, tables] = await Promise.all([
        findNfcCardById(session.cardId),
        listTablesWithStatusByCard(session.cardId),
      ]);
      if (!card) return sendJson(res, 404, { error: 'Estabelecimento não encontrado.' });
      return sendJson(res, 200, {
        ok: true,
        businessName: card.businessName,
        slug: card.slug,
        pixGateway: card.pixGateway,
        hasPixKey: Boolean(card.pixKey || card.hasGatewaySecret),
        displayName: session.displayName,
        merchantRole: session.merchantRole,
        tables,
      });
    }

    // 4. Lançar item de consumo em uma mesa (atualiza automaticamente o Pix em /t/:serial!)
    if (route === 'tabs/item' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const tableId = String(body.tableId || '').trim();
      if (!tableId) return sendJson(res, 400, { error: 'Mesa obrigatória.' });

      const tab = await addTabItem({
        cardId: session.cardId, // ISOLAMENTO MULTI-TENANT ESTRITO
        tableId,
        description: body.description,
        quantity: body.quantity ?? 1,
        unitPriceCents: body.unitPriceCents,
        addedBy: session.displayName || session.username,
        customerNote: body.customerNote || '',
      });

      await recordAuditLog({
        actorType: 'merchant',
        actorId: session.username,
        cardId: session.cardId,
        action: 'tab_item_added',
        details: {
          tableId,
          description: String(body.description || '').slice(0, 80),
          quantity: Number(body.quantity ?? 1),
          unitPriceCents: Number(body.unitPriceCents || 0),
          newTotalCents: tab.total_cents,
        },
      });

      return sendJson(res, 200, { ok: true, tab });
    }

    // 5. Remover item de consumo de uma mesa
    if (route === 'tabs/item' && req.method === 'DELETE') {
      const body = await readJsonBody(req);
      const tableId = String(body.tableId || '').trim();
      const itemId = String(body.itemId || '').trim();
      if (!tableId || !itemId) return sendJson(res, 400, { error: 'tableId e itemId obrigatórios.' });

      const tab = await removeTabItem({
        cardId: session.cardId,
        tableId,
        itemId,
      });

      await recordAuditLog({
        actorType: 'merchant',
        actorId: session.username,
        cardId: session.cardId,
        action: 'tab_item_removed',
        details: { tableId, itemId, newTotalCents: tab.total_cents },
      });

      return sendJson(res, 200, { ok: true, tab });
    }

    // 6. Fechar comanda / confirmar pagamento e zerar mesa
    if (route === 'tabs/close' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const tableId = String(body.tableId || '').trim();
      if (!tableId) return sendJson(res, 400, { error: 'Mesa obrigatória.' });
      const status = body.status === 'cancelled' ? 'cancelled' : 'paid';
      const paymentMethod = ['pix_manual', 'pix_auto', 'card', 'cash'].includes(body.paymentMethod)
        ? body.paymentMethod
        : 'pix_manual';

      const closed = await closeTableTab({
        cardId: session.cardId,
        tableId,
        status,
        paymentMethod,
      });

      await recordAuditLog({
        actorType: 'merchant',
        actorId: session.username,
        cardId: session.cardId,
        action: status === 'paid' ? 'tab_closed_paid' : 'tab_cancelled',
        details: { tableId, paidCents: closed?.paid_cents || 0, paymentMethod },
      });

      return sendJson(res, 200, { ok: true, closed });
    }

    // 7. Relatório de vendas por período e por mesa
    if (route === 'report' && req.method === 'GET') {
      const days = Number(req.query?.days ?? url.searchParams.get('days') ?? 30);
      const report = await getCardSalesReport(session.cardId, days);
      return sendJson(res, 200, { ok: true, report });
    }

    return sendJson(res, 404, { error: 'Rota não encontrada.' });
  } catch (err) {
    console.error('[suttap:merchant] error:', err);
    return sendJson(res, 500, { error: err?.message || 'Erro interno no painel.' });
  }
}
