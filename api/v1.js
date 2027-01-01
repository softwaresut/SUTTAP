import QRCode from 'qrcode';
import { buildVcardText } from '../lib/nfc-ui.js';
import { generatePixQrDataUrl } from '../lib/pix-emv.js';
import {
  findNfcCardBySlugOrHistory,
  findTableWithOpenTabBySerial,
  getOrCreateExactTablePix,
  recordNfcClick,
} from '../lib/store.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { getStealthPortalPaths } from '../lib/http.js';
import { buildWifiQrString, buildAppleWifiMobileConfig, parseWifiLink } from '../lib/wifi-profile.js';

function sendJson(res, status, obj, cacheControl = 'no-store') {
  res.statusCode = status;
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const route = String(req.query?.route ?? url.pathname.replace(/^\/api\/v1\/?/, '')).replace(/^\/+|\/+$/g, '');

  try {
    // 0. Health check seguro (somente booleanos, zero segredos)
    if (route === 'health' && req.method === 'GET') {
      const portals = getStealthPortalPaths();
      return sendJson(res, 200, {
        ok: true,
        dbConfigured: isSupabaseConfigured(),
        adminPortalConfigured: Boolean(portals.adminPath),
        merchantPortalConfigured: Boolean(portals.merchantPath),
      });
    }

    // 1. Track Hub link click
    if (route === 'nfc/click' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const slug = String(body.slug || '').trim().toLowerCase();
      const linkId = String(body.linkId || '').trim();
      if (slug) await recordNfcClick(slug, linkId).catch(() => {});
      return sendJson(res, 200, { ok: true });
    }

    // 2. Download vCard (.vcf)
    if (route === 'nfc/vcard' && req.method === 'GET') {
      const slug = String(req.query?.slug ?? url.searchParams.get('slug') ?? '').trim().toLowerCase();
      const { card } = await findNfcCardBySlugOrHistory(slug);
      if (!card) return sendJson(res, 404, { error: 'Cartão não encontrado.' });
      const vcf = buildVcardText(card);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${card.slug}.vcf"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(vcf);
      return;
    }

    // 3. Wi-Fi QR DataURL
    if (route === 'nfc/wifi-qr' && req.method === 'GET') {
      const slug = String(req.query?.slug ?? url.searchParams.get('slug') ?? '').trim().toLowerCase();
      const linkId = String(req.query?.linkId ?? url.searchParams.get('linkId') ?? '').trim();
      const { card } = await findNfcCardBySlugOrHistory(slug);
      if (!card) return sendJson(res, 404, { error: 'Cartão não encontrado.' });
      const link = (card.links || []).find((l) => l.id === linkId && l.type === 'wifi');
      if (!link) return sendJson(res, 404, { error: 'Link Wi-Fi não encontrado.' });
      const wifi = parseWifiLink(link);
      const qrString = buildWifiQrString(wifi);
      if (!qrString) return sendJson(res, 400, { error: 'SSID não configurado.' });
      const qrDataUrl = await QRCode.toDataURL(qrString, { margin: 2, width: 260 });
      return sendJson(res, 200, { ok: true, ssid: wifi.ssid, qrDataUrl });
    }

    // 4. Apple Wi-Fi .mobileconfig
    if (route === 'nfc/wifi-profile' && req.method === 'GET') {
      const slug = String(req.query?.slug ?? url.searchParams.get('slug') ?? '').trim().toLowerCase();
      const linkId = String(req.query?.linkId ?? url.searchParams.get('linkId') ?? '').trim();
      const { card } = await findNfcCardBySlugOrHistory(slug);
      if (!card) return sendJson(res, 404, { error: 'Cartão não encontrado.' });
      const link = (card.links || []).find((l) => l.id === linkId && l.type === 'wifi');
      if (!link) return sendJson(res, 404, { error: 'Link Wi-Fi não encontrado.' });
      const wifi = parseWifiLink(link);
      const xml = buildAppleWifiMobileConfig({
        slug: card.slug,
        businessName: card.businessName,
        ...wifi,
      });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-apple-aspen-config; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="wifi-${card.slug}.mobileconfig"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(xml);
      return;
    }

    // 5. Live Table Exact Pix EMV + QR Code endpoint (STRICTLY no-store & isolated by serial!)
    if (route === 'table/pix' && req.method === 'GET') {
      const serial = String(req.query?.serial ?? url.searchParams.get('serial') ?? '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '');
      if (!serial) return sendJson(res, 400, { error: 'Serial obrigatório.' });

      const found = await findTableWithOpenTabBySerial(serial);
      if (!found) return sendJson(res, 404, { error: 'Mesa não encontrada.' });

      const { card, table, openTab, items } = found;
      if (!openTab || Number(openTab.total_cents) <= 0) {
        return sendJson(res, 200, {
          ok: true,
          serial: table.serial_number,
          tableNumber: table.table_number,
          tableLabel: table.label || `Mesa ${table.table_number}`,
          hasOpenTab: false,
          totalCents: 0,
          items: [],
          brcode: '',
          qrDataUrl: '',
        });
      }

      const pix = await getOrCreateExactTablePix({ card, table, openTab });
      const qrDataUrl = pix?.brcode ? await generatePixQrDataUrl(pix.brcode) : '';

      return sendJson(res, 200, {
        ok: true,
        serial: table.serial_number,
        tableNumber: table.table_number,
        tableLabel: table.label || `Mesa ${table.table_number}`,
        hasOpenTab: true,
        tabId: openTab.id,
        status: openTab.status,
        totalCents: Number(openTab.total_cents),
        items: (items || []).map((it) => ({
          description: it.description,
          quantity: Number(it.quantity),
          unitPriceCents: Number(it.unit_price_cents),
          subtotalCents: Number(it.subtotal_cents),
        })),
        txid: pix?.txid || '',
        brcode: pix?.brcode || '',
        qrDataUrl,
      });
    }

    return sendJson(res, 404, { error: 'Rota não encontrada.' });
  } catch (err) {
    console.error('[suttap:v1] error:', err);
    return sendJson(res, 500, { error: 'Erro interno na API pública.' });
  }
}
