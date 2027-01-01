import { decryptSecret, safeEqualString } from '../lib/crypto.js';
import { readJsonBody, sendJson, verifyMercadoPagoSignature } from '../lib/http.js';
import { confirmPixPaymentByWebhook, findNfcCardById } from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  const url = new URL(req.url || '/', `https://${req.headers?.host || 'suttap.com'}`);
  const provider = String(
    req.query?.provider ?? url.pathname.split('/').filter(Boolean).pop() ?? '',
  )
    .trim()
    .toLowerCase();
  const cardId = String(req.query?.cardId ?? url.searchParams.get('cardId') ?? '').trim();

  if (!cardId) {
    return sendJson(res, 400, { error: 'Parâmetro cardId obrigatório na URL do webhook.' });
  }

  try {
    const card = await findNfcCardById(cardId);
    if (!card) {
      return sendJson(res, 404, { error: 'Estabelecimento não encontrado.' });
    }

    const body = await readJsonBody(req).catch(() => ({}));

    // =========================================================================
    // 1. MERCADO PAGO WEBHOOK (x-signature HMAC-SHA256 + consulta API oficial)
    // =========================================================================
    if (provider === 'mercadopago') {
      const dataId = String(
        body?.data?.id ?? url.searchParams.get('data.id') ?? url.searchParams.get('id') ?? '',
      ).trim();

      if (!dataId) {
        return sendJson(res, 200, { ok: true, ignored: true, reason: 'no_data_id' });
      }

      // Validação obrigatória da assinatura x-signature se segredo webhook estiver salvo
      const webhookSecret = decryptSecret(card.pixWebhookSecretEnc);
      if (webhookSecret) {
        const validSig = verifyMercadoPagoSignature({
          xSignature: req.headers?.['x-signature'],
          xRequestId: req.headers?.['x-request-id'],
          dataId,
          webhookSecret,
        });
        if (!validSig) {
          return sendJson(res, 401, { error: 'Assinatura Mercado Pago inválida.' });
        }
      }

      const mpToken = decryptSecret(card.pixGatewaySecretEnc);
      if (!mpToken) {
        return sendJson(res, 503, { error: 'Token Mercado Pago não configurado neste Hub.' });
      }

      // Confirma o status real diretamente na API do Mercado Pago (nunca confia apenas no POST)
      const mpResp = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
        headers: { Authorization: `Bearer ${mpToken}` },
      });
      if (!mpResp.ok) {
        return sendJson(res, 502, { error: 'Não foi possível consultar pagamento no Mercado Pago.' });
      }
      const payment = await mpResp.json();
      if (String(payment?.status || '').toLowerCase() !== 'approved') {
        return sendJson(res, 200, { ok: true, ignored: true, status: payment?.status || 'pending' });
      }

      const paidAmountCents = Math.round(Number(payment.transaction_amount || 0) * 100);
      const result = await confirmPixPaymentByWebhook({
        provider: 'mercadopago',
        cardId: card.id,
        txid: String(payment.external_reference || '').trim(),
        externalPaymentId: String(payment.id || dataId),
        paidAmountCents,
        rawPayload: {
          id: payment.id,
          status: payment.status,
          external_reference: payment.external_reference,
          transaction_amount: payment.transaction_amount,
          date_approved: payment.date_approved,
        },
      });

      return sendJson(res, 200, { ok: true, ...result });
    }

    // =========================================================================
    // 2. ASAAS WEBHOOK (asaas-access-token timing-safe + eventos de recebimento)
    // =========================================================================
    if (provider === 'asaas') {
      const webhookSecret = decryptSecret(card.pixWebhookSecretEnc);
      const receivedToken = String(req.headers?.['asaas-access-token'] || '').trim();
      if (!webhookSecret || !safeEqualString(receivedToken, webhookSecret)) {
        return sendJson(res, 401, { error: 'Token de webhook Asaas inválido.' });
      }

      const event = String(body?.event || '').toUpperCase();
      if (event !== 'PAYMENT_RECEIVED' && event !== 'PAYMENT_CONFIRMED') {
        return sendJson(res, 200, { ok: true, ignored: true, event });
      }

      const pay = body?.payment || {};
      const paidAmountCents = Math.round(Number(pay.value || 0) * 100);
      const result = await confirmPixPaymentByWebhook({
        provider: 'asaas',
        cardId: card.id,
        txid: String(pay.externalReference || '').trim(),
        externalPaymentId: String(pay.id || ''),
        paidAmountCents,
        rawPayload: {
          event,
          id: pay.id,
          value: pay.value,
          externalReference: pay.externalReference,
          confirmedDate: pay.confirmedDate,
        },
      });

      return sendJson(res, 200, { ok: true, ...result });
    }

    return sendJson(res, 404, { error: 'Provedor de webhook Pix não suportado.' });
  } catch (err) {
    console.error('[suttap:webhook:pix] error:', err);
    return sendJson(res, 500, { error: 'Erro interno ao processar webhook Pix.' });
  }
}
