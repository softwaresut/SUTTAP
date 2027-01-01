import {
  buildNfcHref,
  evaluateNfcCardStatus,
  isLinkScheduledNow,
  renderNfcCardHtml,
} from '../lib/nfc-ui.js';
import { findNfcCardBySlugOrHistory, recordNfcClick, recordNfcView } from '../lib/store.js';

export default async function handler(req, res) {
  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const rawSlug = String(req.query?.slug ?? url.searchParams.get('slug') ?? '');
  const slug = rawSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  const srcParam = String(req.query?.s ?? url.searchParams.get('s') ?? '').toLowerCase();
  const source = srcParam === 'q' ? 'qr' : 'nfc';
  const isEmbed = String(req.query?.embed ?? url.searchParams.get('embed') ?? '') === '1';

  if (!slug) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('404 Not Found');
    return;
  }

  try {
    const { card, redirectedFromHistory } = await findNfcCardBySlugOrHistory(slug);

    if (!card) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Página não encontrada</title></head><body style="font-family:Inter,-apple-system,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0e0f12;color:#f4f2ed;margin:0;padding:20px;text-align:center"><div style="max-width:380px;background:#15171c;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:28px 22px"><h2 style="margin:0 0 8px;font-size:18px">Página não encontrada</h2><p style="color:#a1a1aa;margin:0;font-size:14px">Verifique o endereço informado.</p></div></body></html>',
      );
      return;
    }

    if (redirectedFromHistory) {
      const qs = srcParam ? `?s=${encodeURIComponent(srcParam)}` : '';
      res.statusCode = 301;
      res.setHeader('Location', `/nfc/${card.slug}${qs}`);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.end();
      return;
    }

    const evalStatus = evaluateNfcCardStatus(card);
    if (!evalStatus.isAvailable) {
      res.statusCode = 503;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Em manutenção</title></head><body style="font-family:Inter,-apple-system,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0e0f12;color:#f4f2ed;margin:0;padding:20px;text-align:center"><div style="max-width:380px;background:#15171c;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:30px 24px"><h2 style="margin:0 0 8px;font-size:19px">Estamos em manutenção</h2><p style="color:#a1a1aa;margin:0;font-size:14px;line-height:1.5">Esta página está sendo atualizada. Tente novamente em instantes.</p></div></body></html>',
      );
      return;
    }

    if (!isEmbed) {
      await recordNfcView(card.slug, source).catch(() => {});
    }

    if (card.directRedirect && Array.isArray(card.links) && card.links.length > 0) {
      const targetLink = card.links.find(
        (l) => l.type !== 'pix' && l.type !== 'wifi' && l.value && isLinkScheduledNow(l),
      );
      const targetHref = targetLink ? buildNfcHref(targetLink) : '';
      if (targetHref && /^https?:\/\//i.test(targetHref)) {
        await recordNfcClick(card.slug, targetLink.id).catch(() => {});
        res.statusCode = 302;
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Location', targetHref);
        res.end();
        return;
      }
    }

    const hasPixel = /^\d{5,20}$/.test(String(card.metaPixelId || '').trim());
    const scriptSrc = hasPixel
      ? "'self' 'unsafe-inline' https://connect.facebook.net"
      : "'self' 'unsafe-inline'";
    const connectSrc = hasPixel ? "'self' https://www.facebook.com" : "'self'";
    const frameAncestors = isEmbed
      ? "'self' https://suttap.com https://www.suttap.com https://suttap.gestcomp.app"
      : "'none'";

    res.setHeader(
      'Cache-Control',
      isEmbed ? 'no-store' : 'public, s-maxage=15, stale-while-revalidate=60',
    );
    res.setHeader('X-Frame-Options', isEmbed ? 'SAMEORIGIN' : 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; img-src 'self' https: data:; media-src 'self' https:; style-src 'self' 'unsafe-inline'; script-src ${scriptSrc}; connect-src ${connectSrc}; frame-ancestors ${frameAncestors}; base-uri 'none'; form-action 'none';`,
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.statusCode = 200;
    res.end(renderNfcCardHtml(card, { isPreview: false }));
  } catch (err) {
    console.error('[suttap:nfc] error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Erro interno ao carregar página.');
  }
}
