import QRCode from 'qrcode';

/**
 * Gerador Oficial de BR Code Pix (Padrão EMV QRCPS-MPM / Banco Central do Brasil)
 * - Trava o valor exato da mesa no campo 54 (Transaction Amount)
 * - Grava o txid exclusivo da mesa/comanda no campo 62.05
 * - Calcula CRC-16/CCITT-FALSE (polinômio 0x1021, inicial 0xFFFF) no campo 6304
 */

function stripAccentsAndClean(text, maxLen) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .-]/g, '')
    .trim()
    .slice(0, maxLen);
}

function tlv(id, value) {
  const str = String(value ?? '');
  const len = String(Buffer.byteLength(str, 'utf8')).padStart(2, '0');
  return `${id}${len}${str}`;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) exigido pelo Manual Pix BACEN */
export function crc16CcittFalse(payload) {
  let crc = 0xffff;
  const buf = Buffer.from(payload, 'utf8');
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Normaliza chave Pix (telefone BR sem +55 ganha +55 se tiver 11 dígitos DDD+9) */
export function normalizePixKey(rawKey) {
  const clean = String(rawKey || '').trim();
  if (!clean) return '';
  if (clean.includes('@') || clean.includes('-') || clean.startsWith('+')) return clean;
  const digits = clean.replace(/\D/g, '');
  // Se for celular BR (11 dígitos com 9 no terceiro dígito e não for CPF explícito — preferir manter se já formatado)
  if (digits.length === 11 && clean.startsWith('(')) {
    return `+55${digits}`;
  }
  return clean;
}

/**
 * Gera string BR Code Pix EMV válida para leitura em qualquer banco brasileiro.
 * @param {object} params
 * @param {string} params.pixKey - Chave Pix (CPF, CNPJ, E-mail, +55Telefone ou Aleatória)
 * @param {string} params.merchantName - Nome do recebedor (até 25 chars ASCII)
 * @param {string} params.merchantCity - Cidade (até 15 chars ASCII, padrão GOIANIA)
 * @param {number} params.amountCents - Valor exato em centavos (ex: 23000 -> "230.00")
 * @param {string} params.txid - Identificador exclusivo da mesa/comanda (A-Z0-9, até 25 chars)
 * @param {string} [params.description] - Descrição opcional (ex: "Mesa 30")
 */
export function buildPixEmvBrCode({
  pixKey,
  merchantName = 'SUT TAP',
  merchantCity = 'GOIANIA',
  amountCents = 0,
  txid = '***',
  description = '',
}) {
  const key = normalizePixKey(pixKey);
  if (!key) return '';

  const safeName = stripAccentsAndClean(merchantName || 'ESTABELECIMENTO', 25).toUpperCase() || 'ESTABELECIMENTO';
  const safeCity = stripAccentsAndClean(merchantCity || 'GOIANIA', 15).toUpperCase() || 'GOIANIA';
  const safeDesc = stripAccentsAndClean(description, 40);
  const safeTxid =
    String(txid || '***')
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 25) || '***';

  // 26: Merchant Account Information (GUI br.gov.bcb.pix + Chave + Descrição opcional)
  let mai = tlv('00', 'br.gov.bcb.pix') + tlv('01', key);
  if (safeDesc) {
    // Respeitar limite total de 99 bytes do campo 26
    const remaining = 99 - Buffer.byteLength(mai, 'utf8') - 4;
    if (remaining >= 4) {
      mai += tlv('02', safeDesc.slice(0, remaining));
    }
  }

  let payload = '';
  payload += tlv('00', '01'); // Payload Format Indicator
  payload += tlv('26', mai); // Merchant Account Information
  payload += tlv('52', '0000'); // Merchant Category Code
  payload += tlv('53', '986'); // Currency BRL

  const cents = Math.round(Number(amountCents) || 0);
  if (cents > 0) {
    payload += tlv('54', (cents / 100).toFixed(2));
  }

  payload += tlv('58', 'BR'); // Country Code
  payload += tlv('59', safeName); // Merchant Name
  payload += tlv('60', safeCity); // Merchant City
  payload += tlv('62', tlv('05', safeTxid)); // Additional Data Field -> Reference Label (txid)
  payload += '6304'; // CRC16 tag + length

  return `${payload}${crc16CcittFalse(payload)}`;
}

export async function generatePixQrDataUrl(brCode) {
  if (!brCode) return '';
  return QRCode.toDataURL(brCode, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 280,
    color: { dark: '#0E0F12', light: '#FFFFFF' },
  });
}

export function formatBrlFromCents(cents) {
  const val = (Number(cents) || 0) / 100;
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
