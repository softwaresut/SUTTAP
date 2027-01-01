import { verifySessionToken } from '../lib/crypto.js';
import {
  getStealthPortalPaths,
  matchesSecretPath,
  parseCookies,
  sendHtml,
  sendStealth404,
} from '../lib/http.js';
import { renderAdminHtml } from '../lib/admin-ui.js';
import { renderMerchantHtml } from '../lib/merchant-ui.js';
import { ADMIN_COOKIE_NAME } from './admin.js';
import { MERCHANT_COOKIE_NAME } from './merchant.js';

/**
 * Roteador Criptográfico Invisível (Stealth Portal)
 * - Nenhuma rota previsível (/admin, /painel, /gestao, /login) existe.
 * - Somente o link criptografado exato configurado em SUTTAP_ADMIN_SECRET_PATH
 *   ou SUTTAP_MERCHANT_SECRET_PATH responde 200 (com Referrer-Policy: no-referrer e noindex).
 * - Qualquer outra URL retorna 404 Not Found sem vazar nenhuma pista.
 */
export default async function handler(req, res) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    return sendStealth404(res);
  }

  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const candidate = String(req.query?.k ?? url.pathname.replace(/^\/+|\/+$/g, '')).trim();
  if (!candidate || candidate.includes('/')) {
    return sendStealth404(res);
  }

  const { adminPath, merchantPath } = getStealthPortalPaths();
  const cookies = parseCookies(req);

  // 1. Portal Mestre Administrativo (exclusivo SUT Tap)
  if (adminPath && matchesSecretPath(candidate, adminPath)) {
    const token = cookies[ADMIN_COOKIE_NAME];
    const session = token ? verifySessionToken(token) : null;
    const isAdmin = Boolean(session && session.role === 'master_admin');
    const configured = Boolean(
      String(process.env.SUTTAP_ADMIN_USER || '').trim() &&
        String(process.env.SUTTAP_ADMIN_PASSWORD || '').trim(),
    );
    return sendHtml(
      res,
      200,
      renderAdminHtml({
        authenticated: isAdmin,
        adminUser: isAdmin ? session.user : '',
        configured,
        portalKey: adminPath,
        merchantPortalUrl: isAdmin && merchantPath ? `https://suttap.com/${merchantPath}` : '',
      }),
      { stealth: true },
    );
  }

  // 2. Portal do Comerciante / Salão de Mesas
  if (merchantPath && matchesSecretPath(candidate, merchantPath)) {
    const token = cookies[MERCHANT_COOKIE_NAME];
    const session = token ? verifySessionToken(token) : null;
    const isMerchant = Boolean(session && session.role === 'merchant' && session.cardId);
    return sendHtml(
      res,
      200,
      renderMerchantHtml({
        authenticated: isMerchant,
        displayName: isMerchant ? session.displayName || session.username : '',
        businessName: isMerchant ? session.businessName || '' : '',
        portalKey: merchantPath,
      }),
      { stealth: true },
    );
  }

  // Qualquer tentativa de adivinhação (/admin, /painel, /gestao, etc.) cai em 404 seco
  return sendStealth404(res);
}
