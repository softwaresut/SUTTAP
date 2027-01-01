import { evaluateNfcCardStatus, renderNfcCardHtml } from '../lib/nfc-ui.js';
import {
  findTableWithOpenTabBySerial,
  getOrCreateExactTablePix,
  recordNfcView,
} from '../lib/store.js';

/**
 * Rota Exclusiva por Número de Série da Mesa: /t/:serial
 * - Cache-Control: no-store OBRIGATÓRIO (zero cache compartilhado entre mesas!)
 * - Lê estritamente o consumo aberto daquele `serial_number`
 * - Gera BR Code Pix EMV no valor exato daquela mesa (Mesa 30 NUNCA vaza na Mesa 20)
 */
export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const rawSerial = String(req.query?.serial ?? url.searchParams.get('serial') ?? '');
  const serial = rawSerial.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 48);
  const srcParam = String(req.query?.s ?? url.searchParams.get('s') ?? '').toLowerCase();
  const source = srcParam === 'q' ? 'qr' : 'nfc';

  // ZERO CACHE EM TODAS AS RESPOSTAS DE MESA
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (!serial) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Número de série não informado.');
    return;
  }

  try {
    const found = await findTableWithOpenTabBySerial(serial, { incrementScan: true });
    if (!found) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Mesa não encontrada</title></head><body style="font-family:Inter,-apple-system,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0e0f12;color:#f4f2ed;margin:0;padding:20px;text-align:center"><div style="max-width:380px;background:#15171c;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:28px 22px"><h2 style="margin:0 0 8px;font-size:18px">Totem não cadastrado</h2><p style="color:#a1a1aa;margin:0;font-size:14px">Verifique o número de série deste totem com o estabelecimento.</p></div></body></html>',
      );
      return;
    }

    const { card, table, openTab, items } = found;
    const evalStatus = evaluateNfcCardStatus(card);
    if (!evalStatus.isAvailable) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Em manutenção</title></head><body style="font-family:Inter,-apple-system,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0e0f12;color:#f4f2ed;margin:0;padding:20px;text-align:center"><div style="max-width:380px;background:#15171c;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:30px 24px"><h2 style="margin:0 0 8px;font-size:19px">Estamos em manutenção</h2><p style="color:#a1a1aa;margin:0;font-size:14px">Esta página está passando por atualização.</p></div></body></html>',
      );
      return;
    }

    await recordNfcView(card.slug, source).catch(() => {});

    let pixPayment = null;
    if (openTab && Number(openTab.total_cents) > 0 && card.pixKey) {
      pixPayment = await getOrCreateExactTablePix({ card, table, openTab });
    }

    const tableContext = {
      serialNumber: table.serial_number,
      tableNumber: table.table_number,
      tableLabel: table.label || `Mesa ${table.table_number}`,
      tabId: openTab?.id || '',
      tabStatus: openTab?.status || 'free',
      totalCents: Number(openTab?.total_cents) || 0,
      items: (items || []).map((it) => ({
        id: it.id,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unitPriceCents: Number(it.unit_price_cents) || 0,
        subtotalCents: Number(it.subtotal_cents) || 0,
      })),
      pixBrcode: pixPayment?.brcode || '',
      pixTxid: pixPayment?.txid || '',
      hasPixKey: Boolean(card.pixKey),
    };

    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' https: data:; media-src 'self' https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self' https://suttap.com https://www.suttap.com; base-uri 'none'; form-action 'none';",
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.statusCode = 200;
    res.end(renderNfcCardHtml(card, { isPreview: false, tableContext }));
  } catch (err) {
    console.error('[suttap:table] error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Erro interno ao carregar mesa.');
  }
}
