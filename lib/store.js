import crypto from 'node:crypto';
import { getSupabaseAdmin, isSupabaseConfigured } from './supabase.js';
import { decryptSecret, generatePixTxid, generateTableSerial, hashPassword } from './crypto.js';
import { buildPixEmvBrCode } from './pix-emv.js';

export const MEDIA_BUCKET = 'suttap-media';

export function sanitizeCardForClient(card) {
  if (!card) return null;
  const { pixGatewaySecretEnc: _a, pixWebhookSecretEnc: _b, ...safe } = card;
  return safe;
}

// ============================================================================
// MAPPERS
// ============================================================================

export function mapCardFromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    slug: r.slug,
    previousSlugs: Array.isArray(r.previous_slugs) ? r.previous_slugs : [],
    businessName: r.business_name,
    subtitle: r.subtitle || '',
    logoUrl: r.logo_url || '',
    theme: r.theme || 'dark',
    accentColor: r.accent_color || '#2563EB',
    design: r.design && typeof r.design === 'object' ? r.design : {},
    verified: Boolean(r.verified),
    hideBranding: Boolean(r.hide_branding),
    directRedirect: Boolean(r.direct_redirect),
    metaPixelId: r.meta_pixel_id || '',
    vcard: r.vcard && typeof r.vcard === 'object' ? r.vcard : {},
    planName: r.plan_name || 'SUT Tap Exclusive',
    monthlyPriceCents: Number(r.monthly_price_cents) || 0,
    validUntil: r.valid_until || null,
    gracePeriodDays: Number(r.grace_period_days ?? 5),
    ownerPhone: r.owner_phone || '',
    active: r.active !== false,
    links: Array.isArray(r.links) ? r.links : [],
    versions: Array.isArray(r.versions) ? r.versions : [],
    viewsCount: Number(r.views_count) || 0,
    clicksCount: Number(r.clicks_count) || 0,
    nfcViewsCount: Number(r.nfc_views_count) || 0,
    qrViewsCount: Number(r.qr_views_count) || 0,
    pixKey: r.pix_key || '',
    pixMerchantName: r.pix_merchant_name || r.business_name || '',
    pixMerchantCity: r.pix_merchant_city || 'GOIANIA',
    pixGateway: r.pix_gateway || 'manual',
    hasGatewaySecret: Boolean(r.pix_gateway_secret_enc),
    hasWebhookSecret: Boolean(r.pix_webhook_secret_enc),
    pixGatewaySecretEnc: r.pix_gateway_secret_enc || '',
    pixWebhookSecretEnc: r.pix_webhook_secret_enc || '',
    tablesEnabled: Boolean(r.tables_enabled),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function requireDb() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase não configurado (defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY).');
  }
  return getSupabaseAdmin();
}

// ============================================================================
// NFC HUB CARDS
// ============================================================================

export async function listNfcCards() {
  const sb = requireDb();
  const { data, error } = await sb
    .from('nfc_cards')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapCardFromRow);
}

export async function findNfcCardById(id) {
  const sb = requireDb();
  const { data, error } = await sb.from('nfc_cards').select('*').eq('id', String(id)).maybeSingle();
  if (error) throw new Error(error.message);
  return mapCardFromRow(data);
}

export async function findNfcCardBySlugOrHistory(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return { card: null, redirectedFromHistory: false };
  const sb = requireDb();

  const { data: exact, error: err1 } = await sb
    .from('nfc_cards')
    .select('*')
    .eq('slug', clean)
    .maybeSingle();
  if (err1) throw new Error(err1.message);
  if (exact) return { card: mapCardFromRow(exact), redirectedFromHistory: false };

  const { data: hist, error: err2 } = await sb
    .from('nfc_cards')
    .select('*')
    .contains('previous_slugs', [clean])
    .maybeSingle();
  if (err2) throw new Error(err2.message);
  if (hist) return { card: mapCardFromRow(hist), redirectedFromHistory: true };

  return { card: null, redirectedFromHistory: false };
}

export async function upsertNfcCard(payload) {
  const sb = requireDb();
  const now = new Date().toISOString();
  const id = payload.id || crypto.randomUUID();
  const row = {
    id,
    slug: payload.slug,
    previous_slugs: Array.isArray(payload.previousSlugs) ? payload.previousSlugs : [],
    business_name: payload.businessName,
    subtitle: payload.subtitle ?? '',
    logo_url: payload.logoUrl ?? '',
    theme: payload.theme || 'dark',
    accent_color: payload.accentColor || '#2563EB',
    design: payload.design && typeof payload.design === 'object' ? payload.design : {},
    verified: Boolean(payload.verified),
    hide_branding: Boolean(payload.hideBranding),
    direct_redirect: Boolean(payload.directRedirect),
    meta_pixel_id: payload.metaPixelId ?? '',
    vcard: payload.vcard && typeof payload.vcard === 'object' ? payload.vcard : {},
    plan_name: payload.planName || 'SUT Tap Exclusive',
    monthly_price_cents: Math.max(0, Math.round(Number(payload.monthlyPriceCents) || 0)),
    valid_until: payload.validUntil || null,
    grace_period_days: Math.max(0, Math.min(30, Number(payload.gracePeriodDays ?? 5))),
    owner_phone: payload.ownerPhone ?? '',
    active: payload.active !== false,
    links: Array.isArray(payload.links) ? payload.links : [],
    versions: Array.isArray(payload.versions) ? payload.versions : [],
    pix_key: payload.pixKey ?? '',
    pix_merchant_name: payload.pixMerchantName ?? payload.businessName ?? '',
    pix_merchant_city: payload.pixMerchantCity || 'GOIANIA',
    pix_gateway: ['manual', 'mercadopago', 'asaas'].includes(payload.pixGateway)
      ? payload.pixGateway
      : 'manual',
    tables_enabled: Boolean(payload.tablesEnabled),
    updated_at: now,
  };
  if (typeof payload.pixGatewaySecretEnc === 'string') {
    row.pix_gateway_secret_enc = payload.pixGatewaySecretEnc;
  }
  if (typeof payload.pixWebhookSecretEnc === 'string') {
    row.pix_webhook_secret_enc = payload.pixWebhookSecretEnc;
  }

  const { data, error } = await sb
    .from('nfc_cards')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapCardFromRow(data);
}

export async function deleteNfcCard(id) {
  const sb = requireDb();
  const { error } = await sb.from('nfc_cards').delete().eq('id', String(id));
  if (error) throw new Error(error.message);
  return true;
}

export async function recordNfcView(slug, source = 'nfc') {
  const sb = requireDb();
  const { data } = await sb
    .from('nfc_cards')
    .select('id, views_count, nfc_views_count, qr_views_count')
    .eq('slug', String(slug))
    .maybeSingle();
  if (!data) return;
  const patch = {
    views_count: (Number(data.views_count) || 0) + 1,
  };
  if (source === 'qr') {
    patch.qr_views_count = (Number(data.qr_views_count) || 0) + 1;
  } else {
    patch.nfc_views_count = (Number(data.nfc_views_count) || 0) + 1;
  }
  await sb.from('nfc_cards').update(patch).eq('id', data.id);
}

export async function recordNfcClick(slug, linkId) {
  const sb = requireDb();
  const { data } = await sb
    .from('nfc_cards')
    .select('id, clicks_count, links')
    .eq('slug', String(slug))
    .maybeSingle();
  if (!data) return;
  const links = Array.isArray(data.links) ? data.links : [];
  const nextLinks = links.map((l) =>
    l.id === linkId ? { ...l, clicksCount: (Number(l.clicksCount) || 0) + 1 } : l,
  );
  await sb
    .from('nfc_cards')
    .update({
      clicks_count: (Number(data.clicks_count) || 0) + 1,
      links: nextLinks,
    })
    .eq('id', data.id);
}

// ============================================================================
// TABLES (SERIAL IDENTITY) & ISOLATED TABS (COMANDAS POR MESA)
// ============================================================================

export async function createTablesBatch({ cardId, slug, startNumber = 1, count = 10, labelPrefix = 'Mesa' }) {
  const sb = requireDb();
  const safeStart = Math.max(1, Math.min(9999, Math.floor(Number(startNumber) || 1)));
  const safeCount = Math.max(1, Math.min(100, Math.floor(Number(count) || 1)));
  const rows = [];
  for (let i = 0; i < safeCount; i++) {
    const num = safeStart + i;
    const padded = String(num).padStart(2, '0');
    rows.push({
      card_id: cardId,
      serial_number: generateTableSerial(slug, num),
      table_number: num,
      label: `${labelPrefix} ${padded}`.trim(),
      active: true,
    });
  }
  const { data, error } = await sb
    .from('suttap_tables')
    .upsert(rows, { onConflict: 'card_id,table_number', ignoreDuplicates: true })
    .select('*');
  if (error) throw new Error(error.message);
  return data || [];
}

export async function listTablesWithStatusByCard(cardId) {
  const sb = requireDb();
  const { data: tables, error: e1 } = await sb
    .from('suttap_tables')
    .select('*')
    .eq('card_id', String(cardId))
    .order('table_number', { ascending: true });
  if (e1) throw new Error(e1.message);

  const { data: openTabs, error: e2 } = await sb
    .from('suttap_tabs')
    .select('*')
    .eq('card_id', String(cardId))
    .in('status', ['open', 'awaiting_pix']);
  if (e2) throw new Error(e2.message);

  const tabByTableId = new Map();
  const openTabIds = [];
  for (const t of openTabs || []) {
    tabByTableId.set(t.table_id, t);
    openTabIds.push(t.id);
  }

  const itemsByTabId = new Map();
  if (openTabIds.length > 0) {
    const { data: items, error: e3 } = await sb
      .from('suttap_tab_items')
      .select('*')
      .in('tab_id', openTabIds)
      .order('created_at', { ascending: true });
    if (e3) throw new Error(e3.message);
    for (const it of items || []) {
      const list = itemsByTabId.get(it.tab_id) || [];
      list.push(it);
      itemsByTabId.set(it.tab_id, list);
    }
  }

  return (tables || []).map((tbl) => {
    const openTab = tabByTableId.get(tbl.id) || null;
    return {
      ...tbl,
      open_tab: openTab
        ? {
            ...openTab,
            items: itemsByTabId.get(openTab.id) || [],
          }
        : null,
    };
  });
}

/**
 * STRICT ISOLATION LOOKUP BY SERIAL NUMBER
 * Guarantees Mesa 30 ONLY reads Mesa 30's own table_id & open tab — zero cross-table leakage!
 */
export async function findTableWithOpenTabBySerial(serial, { incrementScan = false } = {}) {
  const cleanSerial = String(serial || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 48);
  if (!cleanSerial) return null;

  const sb = requireDb();
  const { data: table, error: e1 } = await sb
    .from('suttap_tables')
    .select('*')
    .eq('serial_number', cleanSerial)
    .maybeSingle();
  if (e1) throw new Error(e1.message);
  if (!table || !table.active) return null;

  const card = await findNfcCardById(table.card_id);
  if (!card) return null;

  if (incrementScan) {
    await sb
      .from('suttap_tables')
      .update({ scans_count: (Number(table.scans_count) || 0) + 1 })
      .eq('id', table.id);
  }

  const { data: openTab, error: e2 } = await sb
    .from('suttap_tabs')
    .select('*')
    .eq('table_id', table.id)
    .eq('card_id', card.id)
    .in('status', ['open', 'awaiting_pix'])
    .maybeSingle();
  if (e2) throw new Error(e2.message);

  let items = [];
  let pendingPix = null;
  if (openTab) {
    const { data: itemRows } = await sb
      .from('suttap_tab_items')
      .select('*')
      .eq('tab_id', openTab.id)
      .eq('table_id', table.id)
      .order('created_at', { ascending: true });
    items = itemRows || [];

    const { data: pixRow } = await sb
      .from('suttap_pix_payments')
      .select('*')
      .eq('tab_id', openTab.id)
      .eq('table_id', table.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (pixRow && Number(pixRow.amount_cents) === Number(openTab.total_cents)) {
      pendingPix = pixRow;
    }
  }

  return { card, table, openTab, items, pendingPix };
}

async function recalculateTabTotal(sb, tabId, tableId) {
  const { data: items, error } = await sb
    .from('suttap_tab_items')
    .select('subtotal_cents')
    .eq('tab_id', tabId)
    .eq('table_id', tableId);
  if (error) throw new Error(error.message);

  const totalCents = (items || []).reduce((acc, it) => acc + (Number(it.subtotal_cents) || 0), 0);

  // Invalidate any pending Pix payment whose amount no longer matches the new total!
  await sb
    .from('suttap_pix_payments')
    .update({ status: 'expired' })
    .eq('tab_id', tabId)
    .eq('status', 'pending')
    .neq('amount_cents', totalCents);

  const { data: updated, error: e2 } = await sb
    .from('suttap_tabs')
    .update({
      total_cents: totalCents,
      status: totalCents > 0 ? 'open' : 'open',
      updated_at: new Date().toISOString(),
    })
    .eq('id', tabId)
    .eq('table_id', tableId)
    .select('*')
    .single();
  if (e2) throw new Error(e2.message);
  return updated;
}

export async function addTabItem({
  cardId,
  tableId,
  description,
  quantity = 1,
  unitPriceCents,
  addedBy = 'operador',
  customerNote = '',
}) {
  const sb = requireDb();
  const cleanDesc = String(description || '').trim().slice(0, 120);
  const qty = Math.max(1, Math.min(999, Math.floor(Number(quantity) || 1)));
  const unitCents = Math.max(0, Math.round(Number(unitPriceCents) || 0));
  if (!cleanDesc) throw new Error('Informe a descrição do item.');

  // Verify table belongs strictly to cardId (prevents cross-tenant injection!)
  const { data: tbl, error: et } = await sb
    .from('suttap_tables')
    .select('id, card_id')
    .eq('id', tableId)
    .eq('card_id', cardId)
    .maybeSingle();
  if (et || !tbl) throw new Error('Mesa não encontrada neste estabelecimento.');

  let { data: tab } = await sb
    .from('suttap_tabs')
    .select('*')
    .eq('table_id', tableId)
    .eq('card_id', cardId)
    .in('status', ['open', 'awaiting_pix'])
    .maybeSingle();

  if (!tab) {
    const { data: created, error: ec } = await sb
      .from('suttap_tabs')
      .insert({
        card_id: cardId,
        table_id: tableId,
        status: 'open',
        customer_note: String(customerNote || '').trim().slice(0, 80),
        total_cents: 0,
      })
      .select('*')
      .single();
    if (ec) throw new Error(ec.message);
    tab = created;
  }

  const { error: ei } = await sb.from('suttap_tab_items').insert({
    tab_id: tab.id,
    card_id: cardId,
    table_id: tableId,
    description: cleanDesc,
    quantity: qty,
    unit_price_cents: unitCents,
    added_by: String(addedBy || 'operador').slice(0, 60),
  });
  if (ei) throw new Error(ei.message);

  return recalculateTabTotal(sb, tab.id, tableId);
}

export async function removeTabItem({ cardId, tableId, itemId }) {
  const sb = requireDb();
  const { data: item, error: ef } = await sb
    .from('suttap_tab_items')
    .select('id, tab_id, table_id, card_id')
    .eq('id', itemId)
    .eq('table_id', tableId)
    .eq('card_id', cardId)
    .maybeSingle();
  if (ef || !item) throw new Error('Item não encontrado nesta mesa.');

  const { error: ed } = await sb.from('suttap_tab_items').delete().eq('id', item.id);
  if (ed) throw new Error(ed.message);

  return recalculateTabTotal(sb, item.tab_id, tableId);
}

export async function closeTableTab({
  cardId,
  tableId,
  status = 'paid',
  paymentMethod = 'pix_manual',
}) {
  const sb = requireDb();
  const { data: tab, error: ef } = await sb
    .from('suttap_tabs')
    .select('*')
    .eq('table_id', tableId)
    .eq('card_id', cardId)
    .in('status', ['open', 'awaiting_pix'])
    .maybeSingle();
  if (ef) throw new Error(ef.message);
  if (!tab) return null;

  const finalStatus = status === 'cancelled' ? 'cancelled' : 'paid';
  const now = new Date().toISOString();

  await sb
    .from('suttap_pix_payments')
    .update({
      status: finalStatus === 'paid' ? 'paid' : 'cancelled',
      paid_at: finalStatus === 'paid' ? now : null,
    })
    .eq('tab_id', tab.id)
    .eq('status', 'pending');

  const { data: closed, error: eu } = await sb
    .from('suttap_tabs')
    .update({
      status: finalStatus,
      paid_cents: finalStatus === 'paid' ? tab.total_cents : 0,
      payment_method: finalStatus === 'paid' ? paymentMethod : '',
      closed_at: now,
      updated_at: now,
    })
    .eq('id', tab.id)
    .select('*')
    .single();
  if (eu) throw new Error(eu.message);
  return closed;
}

/**
 * Gera (ou reaproveita se o valor não mudou) a cobrança Pix EMV exata para a mesa/comanda.
 * Se o valor na mesa mudou (ex: R$ 180 -> R$ 230), expira a cobrança antiga e gera uma nova exata!
 */
export async function getOrCreateExactTablePix({ card, table, openTab }) {
  if (!openTab || Number(openTab.total_cents) <= 0) return null;
  const pixKey = String(card.pixKey || '').trim();
  if (!pixKey && !card.pixGatewaySecretEnc) return null;

  const sb = requireDb();
  const { data: existing } = await sb
    .from('suttap_pix_payments')
    .select('*')
    .eq('tab_id', openTab.id)
    .eq('table_id', table.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing && Number(existing.amount_cents) === Number(openTab.total_cents) && existing.brcode) {
    return existing;
  }

  // Expire stale pending charges if total changed
  if (existing) {
    await sb.from('suttap_pix_payments').update({ status: 'expired' }).eq('id', existing.id);
  }

  const txid = generatePixTxid(table.table_number);
  const amountCents = Number(openTab.total_cents);
  let provider = 'manual';
  let externalPaymentId = '';
  let brcode = '';

  // Tenta gerar cobrança dinâmica no gateway configurado (Mercado Pago ou Asaas) usando segredo AES-256-GCM
  if (card.pixGateway === 'mercadopago' && card.pixGatewaySecretEnc) {
    const mpToken = decryptSecret(card.pixGatewaySecretEnc);
    if (mpToken) {
      try {
        const resp = await fetch('https://api.mercadopago.com/v1/payments', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${mpToken}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': txid,
          },
          body: JSON.stringify({
            transaction_amount: Number((amountCents / 100).toFixed(2)),
            description: `${card.businessName} - ${table.label || `Mesa ${table.table_number}`} (${table.serial_number})`,
            payment_method_id: 'pix',
            external_reference: txid,
            notification_url: `https://suttap.com/api/webhooks/pix/mercadopago?cardId=${encodeURIComponent(card.id)}`,
            payer: {
              email: `mesa${table.table_number}@suttap.com`,
              first_name: table.label || `Mesa ${table.table_number}`,
            },
          }),
        });
        if (resp.ok) {
          const mpData = await resp.json();
          const qr = mpData?.point_of_interaction?.transaction_data?.qr_code;
          if (qr) {
            provider = 'mercadopago';
            externalPaymentId = String(mpData.id || '');
            brcode = String(qr);
          }
        }
      } catch (err) {
        console.warn('[suttap:pix:mp] fallback para EMV nativo:', err?.message || err);
      }
    }
  } else if (card.pixGateway === 'asaas' && card.pixGatewaySecretEnc) {
    const asaasToken = decryptSecret(card.pixGatewaySecretEnc);
    if (asaasToken) {
      try {
        const resp = await fetch('https://api.asaas.com/v3/pix/qrCodes/static', {
          method: 'POST',
          headers: {
            access_token: asaasToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            addressKey: pixKey || undefined,
            description: `${table.label || `Mesa ${table.table_number}`} (${table.serial_number})`,
            value: Number((amountCents / 100).toFixed(2)),
            format: 'PAYLOAD',
            expirationSeconds: 3600,
            allowsMultiplePayments: false,
            externalReference: txid,
          }),
        });
        if (resp.ok) {
          const asData = await resp.json();
          if (asData?.payload) {
            provider = 'asaas';
            externalPaymentId = String(asData.id || '');
            brcode = String(asData.payload);
          }
        }
      } catch (err) {
        console.warn('[suttap:pix:asaas] fallback para EMV nativo:', err?.message || err);
      }
    }
  }

  // Fallback / Modo nativo EMV BACEN (chave Pix do estabelecimento + valor exato da mesa)
  if (!brcode) {
    if (!pixKey) return null;
    brcode = buildPixEmvBrCode({
      pixKey,
      merchantName: card.pixMerchantName || card.businessName,
      merchantCity: card.pixMerchantCity || 'GOIANIA',
      amountCents,
      txid,
      description: `${table.label || `Mesa ${table.table_number}`}`,
    });
  }

  const { data: created, error } = await sb
    .from('suttap_pix_payments')
    .insert({
      card_id: card.id,
      table_id: table.id,
      tab_id: openTab.id,
      txid,
      provider,
      external_payment_id: externalPaymentId,
      amount_cents: amountCents,
      brcode,
      status: 'pending',
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return created;
}

export async function getCardSalesReport(cardId, days = 30) {
  const sb = requireDb();
  const since = new Date(Date.now() - Math.max(1, Math.min(365, days)) * 86400 * 1000).toISOString();
  const { data: tabs, error } = await sb
    .from('suttap_tabs')
    .select('id, table_id, status, customer_note, total_cents, paid_cents, payment_method, opened_at, closed_at')
    .eq('card_id', String(cardId))
    .gte('opened_at', since)
    .order('opened_at', { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);

  const { data: tables } = await sb
    .from('suttap_tables')
    .select('id, table_number, serial_number, label')
    .eq('card_id', String(cardId));

  const tblMap = new Map((tables || []).map((t) => [t.id, t]));
  const enriched = (tabs || []).map((tb) => {
    const t = tblMap.get(tb.table_id);
    return {
      ...tb,
      table_number: t?.table_number ?? null,
      serial_number: t?.serial_number ?? '',
      table_label: t?.label || (t ? `Mesa ${t.table_number}` : 'Mesa'),
    };
  });

  const paidTabs = enriched.filter((t) => t.status === 'paid');
  const openTabs = enriched.filter((t) => t.status === 'open' || t.status === 'awaiting_pix');
  const totalRevenueCents = paidTabs.reduce((s, t) => s + (Number(t.paid_cents) || 0), 0);
  const openAmountCents = openTabs.reduce((s, t) => s + (Number(t.total_cents) || 0), 0);

  return {
    days,
    totalPaidTabs: paidTabs.length,
    totalOpenTabs: openTabs.length,
    totalRevenueCents,
    openAmountCents,
    avgTicketCents: paidTabs.length > 0 ? Math.round(totalRevenueCents / paidTabs.length) : 0,
    tabs: enriched,
  };
}

export async function recordAuditLog({ actorType, actorId = '', cardId = '', action, details = {} }) {
  try {
    const sb = requireDb();
    await sb.from('suttap_audit_logs').insert({
      actor_type: actorType,
      actor_id: String(actorId || '').slice(0, 100),
      card_id: String(cardId || '').slice(0, 100),
      action: String(action || '').slice(0, 80),
      details,
    });
  } catch {
    // non-fatal audit write
  }
}

export async function listAuditLogs(limit = 80) {
  const sb = requireDb();
  const { data, error } = await sb
    .from('suttap_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(Math.max(1, Math.min(200, Number(limit) || 80)));
  if (error) throw new Error(error.message);
  return data || [];
}

// ============================================================================
// TABLE ADMIN HELPERS (SERIAL MANAGEMENT)
// ============================================================================

export async function updateTableRecord(tableId, { label, active }) {
  const sb = requireDb();
  const patch = { updated_at: new Date().toISOString() };
  if (typeof label === 'string') patch.label = label.trim().slice(0, 60);
  if (typeof active === 'boolean') patch.active = active;
  const { data, error } = await sb
    .from('suttap_tables')
    .update(patch)
    .eq('id', String(tableId))
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTableRecord(tableId) {
  const sb = requireDb();
  const { error } = await sb.from('suttap_tables').delete().eq('id', String(tableId));
  if (error) throw new Error(error.message);
  return true;
}

// ============================================================================
// MERCHANT USERS (PAINEL DO ESTABELECIMENTO - MULTI-TENANT ISOLADO)
// ============================================================================

export async function listMerchantUsers(cardId = '') {
  const sb = requireDb();
  let query = sb
    .from('suttap_merchant_users')
    .select('id, card_id, username, display_name, role, active, last_login_at, created_at')
    .order('created_at', { ascending: false });
  if (cardId) query = query.eq('card_id', String(cardId));
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function findMerchantUserByUsername(username) {
  const clean = String(username || '').trim().toLowerCase();
  if (!clean) return null;
  const sb = requireDb();
  const { data, error } = await sb
    .from('suttap_merchant_users')
    .select('*')
    .eq('username', clean)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createMerchantUser({ cardId, username, password, displayName = '', role = 'manager' }) {
  const sb = requireDb();
  const cleanUser = String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._@-]/g, '')
    .slice(0, 60);
  if (cleanUser.length < 3) throw new Error('Usuário deve ter ao menos 3 caracteres.');
  const passwordHash = hashPassword(password);
  const safeRole = ['owner', 'manager', 'waiter'].includes(role) ? role : 'manager';
  const { data, error } = await sb
    .from('suttap_merchant_users')
    .insert({
      card_id: String(cardId),
      username: cleanUser,
      display_name: String(displayName || cleanUser).trim().slice(0, 80),
      role: safeRole,
      password_hash: passwordHash,
      active: true,
    })
    .select('id, card_id, username, display_name, role, active, last_login_at, created_at')
    .single();
  if (error) {
    if (error.message.includes('duplicate') || error.code === '23505') {
      throw new Error('Já existe um usuário com esse login.');
    }
    throw new Error(error.message);
  }
  return data;
}

export async function updateMerchantUser(id, { password, displayName, role, active }) {
  const sb = requireDb();
  const patch = {};
  if (typeof displayName === 'string' && displayName.trim()) {
    patch.display_name = displayName.trim().slice(0, 80);
  }
  if (role && ['owner', 'manager', 'waiter'].includes(role)) {
    patch.role = role;
  }
  if (typeof active === 'boolean') {
    patch.active = active;
  }
  if (typeof password === 'string' && password.trim().length > 0) {
    patch.password_hash = hashPassword(password.trim());
  }
  const { data, error } = await sb
    .from('suttap_merchant_users')
    .update(patch)
    .eq('id', String(id))
    .select('id, card_id, username, display_name, role, active, last_login_at, created_at')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteMerchantUser(id) {
  const sb = requireDb();
  const { error } = await sb.from('suttap_merchant_users').delete().eq('id', String(id));
  if (error) throw new Error(error.message);
  return true;
}

export async function touchMerchantLastLogin(id) {
  try {
    const sb = requireDb();
    await sb
      .from('suttap_merchant_users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', String(id));
  } catch {
    // non-fatal
  }
}

// ============================================================================
// MEDIA STORAGE SIGNED UPLOAD (suttap-media bucket)
// ============================================================================

export async function createSignedMediaUpload({ cardSlug = 'geral', fileName = 'arquivo.bin' }) {
  const sb = requireDb();
  const cleanSlug = String(cardSlug || 'geral')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 40) || 'geral';
  const extMatch = String(fileName || '').toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const ext = extMatch ? extMatch[1] : 'bin';
  const allowedExt = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'mp4', 'webm', 'mp3', 'wav', 'm4a']);
  if (!allowedExt.has(ext)) {
    throw new Error('Extensão de arquivo não permitida.');
  }
  const objectPath = `${cleanSlug}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const { data, error } = await sb.storage.from(MEDIA_BUCKET).createSignedUploadUrl(objectPath);
  if (error) throw new Error(error.message);
  const { data: pub } = sb.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath);
  return {
    path: objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
    publicUrl: pub.publicUrl,
  };
}

// ============================================================================
// AUTOMATIC PIX WEBHOOK CONFIRMATION (MERCADO PAGO / ASAAS)
// ============================================================================

export async function confirmPixPaymentByWebhook({
  provider,
  cardId = '',
  txid = '',
  externalPaymentId = '',
  paidAmountCents = null,
  rawPayload = {},
}) {
  const sb = requireDb();
  let query = sb.from('suttap_pix_payments').select('*');
  if (cardId) query = query.eq('card_id', String(cardId));

  let payment = null;
  if (externalPaymentId) {
    const { data } = await query.eq('external_payment_id', String(externalPaymentId)).maybeSingle();
    payment = data;
  }
  if (!payment && txid) {
    let q2 = sb.from('suttap_pix_payments').select('*').eq('txid', String(txid));
    if (cardId) q2 = q2.eq('card_id', String(cardId));
    const { data } = await q2.maybeSingle();
    payment = data;
  }

  if (!payment) return { matched: false, alreadyPaid: false };
  if (payment.status === 'paid') {
    return { matched: true, alreadyPaid: true, payment };
  }

  // Verificação de segurança: valor pago precisa cobrir o valor da cobrança
  if (paidAmountCents !== null && Number(paidAmountCents) < Number(payment.amount_cents)) {
    return { matched: false, reason: 'amount_mismatch', payment };
  }

  const now = new Date().toISOString();
  const { data: updatedPayment, error: e1 } = await sb
    .from('suttap_pix_payments')
    .update({
      status: 'paid',
      paid_at: now,
      provider: provider || payment.provider,
      external_payment_id: externalPaymentId || payment.external_payment_id,
      webhook_payload: rawPayload,
    })
    .eq('id', payment.id)
    .select('*')
    .single();
  if (e1) throw new Error(e1.message);

  // Marca a comanda da mesa exata como paga e libera a mesa!
  await sb
    .from('suttap_tabs')
    .update({
      status: 'paid',
      paid_cents: Number(paidAmountCents ?? payment.amount_cents),
      payment_method: 'pix_auto',
      closed_at: now,
      updated_at: now,
    })
    .eq('id', payment.tab_id)
    .eq('table_id', payment.table_id)
    .in('status', ['open', 'awaiting_pix']);

  await recordAuditLog({
    actorType: 'webhook',
    actorId: String(provider || 'pix'),
    cardId: payment.card_id,
    action: 'pix_auto_paid',
    details: {
      tableId: payment.table_id,
      tabId: payment.tab_id,
      txid: payment.txid,
      amountCents: payment.amount_cents,
      externalPaymentId,
    },
  });

  return { matched: true, alreadyPaid: false, payment: updatedPayment };
}
