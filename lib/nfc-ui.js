import { NFC_CHANNEL_STYLES, NFC_ICONS } from './nfc-icons.js';
import { parseWifiLink } from './wifi-profile.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sanitizeColor(hex, fallback = '#1D4ED8') {
  const clean = String(hex || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

/** WCAG relative luminance contrast chooser: returns #0F172A on light colors, #FFFFFF on dark colors */
export function getContrastTextColor(hexColor) {
  const hex = sanitizeColor(hexColor, '#1D4ED8').slice(1);
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.48 ? '#0F172A' : '#FFFFFF';
}

export function hexToRgba(hexColor, alpha = 0.25) {
  const hex = sanitizeColor(hexColor, '#1D4ED8').slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const NICHE_PRESETS = {
  default: {
    label: 'Corporativo Limpo',
    theme: 'light',
    accentColor: '#1D4ED8',
    buttonRadius: 'rounded',
    buttonStyle: 'solid',
    avatarShape: 'circle',
    bgType: 'solid',
    bgColor: '#F4F6F9',
    bgGradientFrom: '#EFF6FF',
    bgGradientTo: '#DBEAFE',
    bgGradientAngle: 160,
    bgOverlayOpacity: 35,
  },
  restaurant: {
    label: 'Restaurante / Hamburgueria',
    theme: 'dark',
    accentColor: '#EA580C',
    buttonRadius: 'pill',
    buttonStyle: 'glass',
    avatarShape: 'circle',
    bgType: 'gradient',
    bgColor: '#18100C',
    bgGradientFrom: '#1C110C',
    bgGradientTo: '#431407',
    bgGradientAngle: 155,
    bgOverlayOpacity: 45,
  },
  beauty: {
    label: 'Salão / Estética',
    theme: 'light',
    accentColor: '#BE185D',
    buttonRadius: 'pill',
    buttonStyle: 'soft',
    avatarShape: 'circle',
    bgType: 'gradient',
    bgColor: '#FDF2F8',
    bgGradientFrom: '#FFF1F2',
    bgGradientTo: '#FCE7F3',
    bgGradientAngle: 145,
    bgOverlayOpacity: 25,
  },
  barber: {
    label: 'Barbearia',
    theme: 'dark',
    accentColor: '#D97706',
    buttonRadius: 'square',
    buttonStyle: 'outline',
    avatarShape: 'square',
    bgType: 'gradient',
    bgColor: '#09090B',
    bgGradientFrom: '#09090B',
    bgGradientTo: '#27272A',
    bgGradientAngle: 170,
    bgOverlayOpacity: 50,
  },
  clinic: {
    label: 'Clínica / Saúde',
    theme: 'light',
    accentColor: '#0284C7',
    buttonRadius: 'soft',
    buttonStyle: 'solid',
    avatarShape: 'rounded',
    bgType: 'gradient',
    bgColor: '#F0F9FF',
    bgGradientFrom: '#F0F9FF',
    bgGradientTo: '#E0F2FE',
    bgGradientAngle: 160,
    bgOverlayOpacity: 20,
  },
  retail: {
    label: 'Loja / Varejo',
    theme: 'dark',
    accentColor: '#2563EB',
    buttonRadius: 'rounded',
    buttonStyle: 'glass',
    avatarShape: 'rounded',
    bgType: 'gradient',
    bgColor: '#0F172A',
    bgGradientFrom: '#0F172A',
    bgGradientTo: '#1E3A8A',
    bgGradientAngle: 150,
    bgOverlayOpacity: 40,
  },
};

const ICONS = NFC_ICONS;
const CHANNEL_STYLES = NFC_CHANNEL_STYLES;

export function evaluateNfcCardStatus(card) {
  if (card.active === false) {
    return { status: 'PAUSED', isAvailable: false, daysRemaining: 0 };
  }
  if (!card.validUntil) {
    return { status: 'ACTIVE', isAvailable: true, daysRemaining: null };
  }
  const nowMs = Date.now();
  const validMs = new Date(card.validUntil).getTime();
  if (Number.isNaN(validMs)) {
    return { status: 'ACTIVE', isAvailable: true, daysRemaining: null };
  }
  const daysRemaining = Math.ceil((validMs - nowMs) / 86400000);
  const graceDays = Math.max(0, Number(card.gracePeriodDays ?? 5));
  if (daysRemaining > 5) return { status: 'ACTIVE', isAvailable: true, daysRemaining };
  if (daysRemaining >= -graceDays) return { status: 'WARNING', isAvailable: true, daysRemaining };
  return { status: 'EXPIRED', isAvailable: false, daysRemaining };
}

export function isLinkScheduledNow(link, nowMs = Date.now()) {
  if (link.startsAt) {
    const startMs = new Date(link.startsAt).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (link.endsAt) {
    const endMs = new Date(link.endsAt).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

/** Evaluates simple business hours string in Brasília (UTC-3), e.g. "08:00-18:00" or "18:00-23:30" */
export function isOpenNowBr(hoursStr) {
  const match = String(hoursStr || '')
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*[-aà]\s*(\d{1,2}):(\d{2})$/i);
  if (!match) return null;
  const openMin = Number(match[1]) * 60 + Number(match[2]);
  const closeMin = Number(match[3]) * 60 + Number(match[4]);
  const brDate = new Date(Date.now() - 3 * 3600 * 1000);
  const curMin = brDate.getUTCHours() * 60 + brDate.getUTCMinutes();
  if (closeMin >= openMin) return curMin >= openMin && curMin <= closeMin;
  // Crosses midnight (e.g. 18:00-02:00)
  return curMin >= openMin || curMin <= closeMin;
}

export function buildNfcHref(link) {
  const val = String(link?.value || '').trim();
  if (!val) return '';
  if (link.type === 'whatsapp') {
    if (/^https?:\/\//i.test(val)) return val;
    const digits = val.replace(/\D/g, '');
    const full = digits.startsWith('55') ? digits : `55${digits}`;
    return `https://wa.me/${full}`;
  }
  if (link.type === 'phone') {
    if (val.startsWith('tel:')) return val;
    return `tel:${val.replace(/[^\d+]/g, '')}`;
  }
  if (link.type === 'email') {
    if (/^mailto:/i.test(val)) return val;
    return `mailto:${val}`;
  }
  if (link.type === 'instagram' && !/^https?:\/\//i.test(val)) {
    return `https://instagram.com/${val.replace(/^@/, '')}`;
  }
  if (link.type === 'tiktok' && !/^https?:\/\//i.test(val)) {
    const clean = val.startsWith('@') ? val : `@${val}`;
    return `https://tiktok.com/${clean}`;
  }
  if (link.type === 'threads' && !/^https?:\/\//i.test(val)) {
    const clean = val.startsWith('@') ? val : `@${val}`;
    return `https://threads.net/${clean}`;
  }
  if (link.type === 'x' && !/^https?:\/\//i.test(val)) {
    return `https://x.com/${val.replace(/^@/, '')}`;
  }
  if (link.type === 'telegram' && !/^https?:\/\//i.test(val)) {
    return `https://t.me/${val.replace(/^@/, '')}`;
  }
  if (link.type === 'youtube' && !/^https?:\/\//i.test(val)) {
    const clean = val.startsWith('@') ? val : `@${val}`;
    return `https://youtube.com/${clean}`;
  }
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

export function buildVcardText(card) {
  const vc = card.vcard || {};
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${String(card.businessName || 'Contato').replace(/[\r\n]/g, ' ')}`,
    `ORG:${String(card.businessName || 'Contato').replace(/[\r\n]/g, ' ')}`,
  ];
  const tel = String(vc.phone || card.ownerPhone || '').trim();
  if (tel) lines.push(`TEL;TYPE=CELL,VOICE:${tel}`);
  if (vc.email) lines.push(`EMAIL:${String(vc.email).trim()}`);
  if (vc.address) lines.push(`ADR;TYPE=WORK:;;${String(vc.address).replace(/[\r\n;]/g, ' ')};;;;`);
  lines.push(`URL:https://suttap.com/nfc/${card.slug}`);
  if (card.subtitle) lines.push(`NOTE:${String(card.subtitle).replace(/[\r\n]/g, ' ')}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

function formatBrlCents(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function renderNfcCardHtml(card, options = {}) {
  const isPreview = Boolean(options.preview || options.isPreview);
  const tableContext = options.tableContext || null;
  const design = card.design && typeof card.design === 'object' ? card.design : {};
  const isDark = card.theme === 'dark';
  const accent = sanitizeColor(card.accentColor, '#1D4ED8');
  const accentText = getContrastTextColor(accent);
  const accentGlow = hexToRgba(accent, 0.32);
  const accentSoftBg = hexToRgba(accent, isDark ? 0.18 : 0.1);

  const radiusMap = { square: '4px', soft: '9px', rounded: '14px', pill: '999px' };
  const btnRadius = radiusMap[design.buttonRadius] || '14px';
  const avatarRadiusMap = { circle: '999px', rounded: '20px', square: '6px' };
  const avatarRadius = avatarRadiusMap[design.avatarShape] || '999px';
  const btnStyle = ['solid', 'outline', 'glass', 'soft'].includes(design.buttonStyle)
    ? design.buttonStyle
    : 'solid';

  const bgType = ['solid', 'gradient', 'image', 'video'].includes(design.bgType)
    ? design.bgType
    : 'solid';
  const bgSolid = sanitizeColor(design.bgColor, isDark ? '#0B1120' : '#F4F6F9');
  const gradFrom = sanitizeColor(design.bgGradientFrom, isDark ? '#0B1120' : '#EFF6FF');
  const gradTo = sanitizeColor(design.bgGradientTo, isDark ? '#1E293B' : '#DBEAFE');
  const gradAngle = Math.min(360, Math.max(0, Number(design.bgGradientAngle ?? 155)));
  const bgMediaUrl = String(design.bgMediaUrl || '').trim();
  const bgPosterUrl = String(design.bgPosterUrl || '').trim();
  const bgAudioUrl = String(design.bgAudioUrl || '').trim();
  const bgAudioLabel = String(design.bgAudioLabel || '').trim() || 'Som ambiente';
  const overlayAlpha = Math.min(0.85, Math.max(0, (Number(design.bgOverlayOpacity ?? 40)) / 100));
  const hasRichMediaBg = (bgType === 'image' || bgType === 'video') && bgMediaUrl;
  const hasAudio = Boolean(
    bgAudioUrl && (/^https:\/\//i.test(bgAudioUrl) || bgAudioUrl.startsWith('/suttap-media/')),
  );

  const bodyBgCss =
    bgType === 'gradient'
      ? `linear-gradient(${gradAngle}deg, ${gradFrom}, ${gradTo})`
      : bgSolid;

  const safeSlugJson = JSON.stringify(String(card.slug || ''));
  const safeSerialJson = JSON.stringify(String(tableContext?.serialNumber || ''));
  const tablePanelHtml = tableContext
    ? tableContext.totalCents > 0
      ? `<section class="table-bill-card" aria-label="Conta da ${escapeHtml(tableContext.tableLabel)}">
          <div class="table-bill-top">
            <div>
              <span class="table-pill">${escapeHtml(tableContext.tableLabel)}</span>
              <span class="table-serial">${escapeHtml(tableContext.serialNumber)}</span>
            </div>
            <button type="button" id="table-refresh-btn" class="table-refresh-btn" title="Atualizar valor da mesa">Atualizar</button>
          </div>
          <div class="table-bill-total-row">
            <span class="table-bill-lbl">Consumo em aberto</span>
            <strong id="table-total-val" class="table-bill-val">${escapeHtml(formatBrlCents(tableContext.totalCents))}</strong>
          </div>
          ${
            Array.isArray(tableContext.items) && tableContext.items.length > 0
              ? `<details class="table-items-details">
                  <summary>Ver itens lançados (${tableContext.items.length})</summary>
                  <ul id="table-items-list" class="table-items-list">
                    ${tableContext.items
                      .map(
                        (it) =>
                          `<li><span>${Number(it.quantity) || 1}× ${escapeHtml(it.description)}</span><strong>${escapeHtml(formatBrlCents(it.subtotalCents))}</strong></li>`,
                      )
                      .join('')}
                  </ul>
                </details>`
              : ''
          }
          ${
            tableContext.hasPixKey
              ? `<button type="button" id="table-pix-pay-btn" class="table-pix-btn" data-serial="${escapeHtml(tableContext.serialNumber)}" data-brcode="${escapeHtml(tableContext.pixBrcode || '')}" data-txid="${escapeHtml(tableContext.pixTxid || '')}">
                  <span class="table-pix-ico">${ICONS.pix}</span>
                  <span>Pagar ${escapeHtml(tableContext.tableLabel)} no Pix (${escapeHtml(formatBrlCents(tableContext.totalCents))})</span>
                </button>`
              : `<p class="table-bill-hint">Peça o fechamento no caixa informando ${escapeHtml(tableContext.tableLabel)}.</p>`
          }
        </section>`
      : `<div class="table-free-pill">
          <span>${escapeHtml(tableContext.tableLabel)}</span>
          <span class="table-serial">${escapeHtml(tableContext.serialNumber)}</span>
          <span>• Sem consumo em aberto</span>
        </div>`
    : '';
  const pixelId =
    !isPreview && /^\d{5,20}$/.test(String(card.metaPixelId || '').trim())
      ? String(card.metaPixelId).trim()
      : '';

  const initials = String(card.businessName || 'G')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const avatarHtml = card.logoUrl
    ? `<img src="${escapeHtml(card.logoUrl)}" alt="${escapeHtml(card.businessName)}" class="avatar-img" loading="eager" />`
    : `<div class="avatar-fallback" style="background:${accent};color:${accentText}">${escapeHtml(initials || 'G')}</div>`;

  const verifiedHtml = card.verified
    ? `<span class="verified-badge" title="Verificado" aria-label="Verificado"><svg viewBox="0 0 24 24" width="17" height="17" fill="${accent}"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4" fill="none" stroke="${accentText}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
    : '';

  const openState = design.showOpenBadge && design.businessHours ? isOpenNowBr(design.businessHours) : null;
  const openBadgeHtml =
    openState !== null
      ? `<div class="open-pill ${openState ? 'is-open' : 'is-closed'}"><span class="dot"></span>${openState ? 'Aberto agora' : 'Fechado agora'} • ${escapeHtml(design.businessHours)}</div>`
      : '';

  const activeLinks = (card.links || []).filter((l) => isLinkScheduledNow(l));
  const iconLinks = activeLinks.filter((l) => l.placement === 'icon');
  const mainLinks = activeLinks.filter((l) => l.placement !== 'icon');

  const iconRowHtml = iconLinks.length
    ? `<div class="icon-row">${iconLinks
        .map((link) => {
          const type = ICONS[link.type] ? link.type : 'website';
          const icon = ICONS[type];
          const chStyle = CHANNEL_STYLES[type] || { bg: accent, fg: '#FFFFFF' };
          const pillStyle = `background:${chStyle.bg};color:${chStyle.fg}`;
          const label = escapeHtml(link.label || type);
          const linkIdAttr = escapeHtml(link.id || '');
          if (type === 'wifi') {
            const wifi = parseWifiLink(link);
            if (wifi.ssid) {
              return `<button type="button" class="icon-pill" title="${label}" aria-label="${label}" style="${pillStyle}" data-wifi-open="1" data-wifi-ssid="${escapeHtml(wifi.ssid)}" data-wifi-pass="${escapeHtml(wifi.password)}" data-wifi-sec="${escapeHtml(wifi.security)}" data-wifi-hidden="${wifi.hidden ? '1' : '0'}" data-link-id="${linkIdAttr}">${icon}</button>`;
            }
            return `<button type="button" class="icon-pill" title="${label}" aria-label="${label}" style="${pillStyle}" data-copy="${escapeHtml(wifi.password)}" data-toast="Senha do Wi-Fi copiada!" data-link-id="${linkIdAttr}">${icon}</button>`;
          }
          if (type === 'pix') {
            return `<button type="button" class="icon-pill" title="${label}" aria-label="${label}" style="${pillStyle}" data-copy="${escapeHtml(link.value || '')}" data-toast="Chave Pix copiada!" data-link-id="${linkIdAttr}">${icon}</button>`;
          }
          const href = escapeHtml(buildNfcHref(link) || '#');
          return `<a class="icon-pill" href="${href}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label}" style="${pillStyle}" data-track="1" data-link-id="${linkIdAttr}">${icon}</a>`;
        })
        .join('')}</div>`
    : '';

  const mainButtonsHtml = mainLinks
    .map((link) => {
      const type = ICONS[link.type] ? link.type : 'website';
      const icon = ICONS[type];
      const chStyle = CHANNEL_STYLES[type] || { bg: accent, fg: '#FFFFFF' };
      const label = escapeHtml(link.label || 'Acessar');
      const featuredClass = link.featured ? ' featured' : '';
      const linkIdAttr = escapeHtml(link.id || '');
      const thumbUrl = String(link.thumbnailUrl || '').trim();

      if (link.imageOnly && thumbUrl) {
        const href = escapeHtml(buildNfcHref(link) || '#');
        return `<a class="link-btn image-only${featuredClass}" href="${href}" target="_blank" rel="noopener noreferrer" data-track="1" data-link-id="${linkIdAttr}" aria-label="${label}">
          <img src="${escapeHtml(thumbUrl)}" alt="${label}" class="banner-img" loading="lazy" />
          <span class="banner-caption">${label}</span>
        </a>`;
      }

      const iconBoxStyle = link.featured
        ? `background:rgba(255,255,255,0.22);color:${accentText}`
        : `background:${chStyle.bg};color:${chStyle.fg}`;
      const leadingVisual = thumbUrl
        ? `<img src="${escapeHtml(thumbUrl)}" alt="" class="thumb-box" loading="lazy" />`
        : `<span class="icon-box" style="${iconBoxStyle}">${icon}</span>`;

      if (type === 'wifi') {
        const wifi = parseWifiLink(link);
        if (wifi.ssid) {
          return `<button type="button" class="link-btn${featuredClass}" data-wifi-open="1" data-wifi-ssid="${escapeHtml(wifi.ssid)}" data-wifi-pass="${escapeHtml(wifi.password)}" data-wifi-sec="${escapeHtml(wifi.security)}" data-wifi-hidden="${wifi.hidden ? '1' : '0'}" data-link-id="${linkIdAttr}">
          ${leadingVisual}
          <span class="btn-text">
            <strong>${label}</strong>
            <small>Rede: ${escapeHtml(wifi.ssid)}</small>
          </span>
          <span class="arrow wifi-cta">Conectar</span>
        </button>`;
        }
        return `<button type="button" class="link-btn${featuredClass}" data-copy="${escapeHtml(wifi.password)}" data-toast="Senha do Wi-Fi copiada!" data-link-id="${linkIdAttr}">
          ${leadingVisual}
          <span class="btn-text">
            <strong>${label}</strong>
          </span>
          <span class="arrow">Copiar</span>
        </button>`;
      }

      if (type === 'pix') {
        return `<button type="button" class="link-btn${featuredClass}" data-copy="${escapeHtml(link.value || '')}" data-toast="Chave Pix copiada!" data-link-id="${linkIdAttr}">
          ${leadingVisual}
          <span class="btn-text">
            <strong>${label}</strong>
          </span>
          <span class="arrow action-pill">Copiar</span>
        </button>`;
      }

      const href = escapeHtml(buildNfcHref(link) || '#');
      return `<a class="link-btn${featuredClass}" href="${href}" target="_blank" rel="noopener noreferrer" data-track="1" data-link-id="${linkIdAttr}">
        ${leadingVisual}
        <span class="btn-text">
          <strong>${label}</strong>
        </span>
        <span class="arrow chevron" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></span>
      </a>`;
    })
    .join('');

  const contactBg = CHANNEL_STYLES.contact.bg;
  const vcardBtnHtml =
    card.vcard?.enabled && !isPreview
      ? `<a class="link-btn vcard-btn" href="/api/v1/nfc/vcard?slug=${encodeURIComponent(card.slug)}" data-track="1" data-link-id="vcard">
          <span class="icon-box" style="background:${contactBg};color:#FFFFFF">${ICONS.contact}</span>
          <span class="btn-text">
            <strong>Salvar Contato na Agenda</strong>
            <small>Adicionar telefone e dados no celular</small>
          </span>
          <span class="arrow action-pill">Salvar</span>
        </a>`
      : card.vcard?.enabled
        ? `<div class="link-btn vcard-btn"><span class="icon-box" style="background:${contactBg};color:#FFFFFF">${ICONS.contact}</span><span class="btn-text"><strong>Salvar Contato na Agenda</strong><small>Adicionar telefone e dados no celular</small></span><span class="arrow action-pill">Salvar</span></div>`
        : '';

  const audioBarHtml = hasAudio
    ? `<div class="audio-row">
        <button type="button" id="audio-toggle" class="audio-pill" aria-pressed="false" aria-label="Tocar ou pausar ${escapeHtml(bgAudioLabel)}">
          <span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="audio-label">${escapeHtml(bgAudioLabel)}</span>
          <span id="audio-state" class="audio-state">Ouvir</span>
        </button>
        <audio id="bg-audio" loop preload="none" playsinline src="${escapeHtml(bgAudioUrl)}"></audio>
      </div>`
    : '';

  const bgLayerHtml =
    bgType === 'video' && bgMediaUrl
      ? `<div class="bg-media-wrap" aria-hidden="true">
          ${bgPosterUrl ? `<img src="${escapeHtml(bgPosterUrl)}" alt="" class="bg-media-el bg-poster" />` : ''}
          <video id="bg-vid" class="bg-media-el bg-video" autoplay muted loop playsinline preload="metadata" ${bgPosterUrl ? `poster="${escapeHtml(bgPosterUrl)}"` : ''} data-src="${escapeHtml(bgMediaUrl)}"></video>
          <div class="bg-overlay" style="background:linear-gradient(180deg, rgba(6,10,20,${Math.max(0.14, overlayAlpha * 0.65).toFixed(2)}) 0%, rgba(6,10,20,${overlayAlpha.toFixed(2)}) 55%, rgba(6,10,20,${Math.min(0.88, overlayAlpha + 0.14).toFixed(2)}) 100%)"></div>
        </div>`
      : bgType === 'image' && bgMediaUrl
        ? `<div class="bg-media-wrap" aria-hidden="true">
            <img src="${escapeHtml(bgMediaUrl)}" alt="" class="bg-media-el" />
            <div class="bg-overlay" style="background:rgba(10,15,28,${overlayAlpha})"></div>
          </div>`
        : '';

  const ogImage =
    card.logoUrl && card.logoUrl.startsWith('https://')
      ? card.logoUrl
      : 'https://suttap.com/og-suttap.jpg';
  const ogDesc = card.subtitle || `Acesse os links oficiais de ${card.businessName}`;

  const pixelHtml = pixelId
    ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');</script>`
    : '';

  const footerHtml = card.hideBranding
    ? ''
    : `<div class="footer"><a href="https://suttap.com" target="_blank" rel="noopener">Hub NFC por SUT Tap</a></div>`;

  // Shell & button style tokens (calibrated so looping video clearly breathes through glass on mobile 390px)
  const shellBg = hasRichMediaBg
    ? isDark
      ? 'rgba(10, 15, 28, 0.46)'
      : 'rgba(255, 255, 255, 0.76)'
    : isDark
      ? '#111827'
      : '#FFFFFF';

  let btnBgCss = isDark ? '#1E293B' : '#FFFFFF';
  let btnBorderCss = isDark ? '#273549' : '#E2E8F0';
  let btnBackdrop = 'none';
  if (btnStyle === 'outline') {
    btnBgCss = 'transparent';
    btnBorderCss = accent;
  } else if (btnStyle === 'glass') {
    btnBgCss = isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.68)';
    btnBorderCss = isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(15, 23, 42, 0.12)';
    btnBackdrop = 'blur(12px) saturate(135%)';
  } else if (btnStyle === 'soft') {
    btnBgCss = accentSoftBg;
    btnBorderCss = hexToRgba(accent, 0.22);
  }

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" type="image/png" sizes="192x192" href="/brand/suttap-icon-192.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <title>${escapeHtml(card.businessName)} — Links Oficiais</title>
    <meta name="description" content="${escapeHtml(ogDesc)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(card.businessName)}" />
    <meta property="og:description" content="${escapeHtml(ogDesc)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:url" content="${tableContext?.serialNumber || tableContext?.serial ? `https://suttap.com/t/${escapeHtml(tableContext.serialNumber || tableContext.serial)}` : `https://suttap.com/nfc/${escapeHtml(card.slug)}`}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${pixelHtml}
    <style>
      :root {
        --surface: ${shellBg};
        --btn-bg: ${btnBgCss};
        --btn-border: ${btnBorderCss};
        --border: ${isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0'};
        --ink: ${isDark ? '#F8FAFC' : '#0F172A'};
        --muted: ${isDark ? '#CBD5E1' : '#64748B'};
        --accent: ${accent};
        --accent-text: ${accentText};
        --btn-radius: ${btnRadius};
        --avatar-radius: ${avatarRadius};
      }
      * { box-sizing: border-box; }
      ::selection { background: ${hexToRgba(accent, 0.28)}; color: var(--ink); }
      :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-feature-settings: "cv02", "cv03", "cv04", "cv11";
        -webkit-font-smoothing: antialiased;
        background: ${bodyBgCss};
        color: var(--ink);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: ${hasRichMediaBg ? '20px 14px 32px' : '24px 16px 36px'};
        position: relative;
        overflow-x: hidden;
      }
      .bg-media-wrap {
        position: fixed;
        inset: 0;
        z-index: 0;
        overflow: hidden;
        pointer-events: none;
      }
      .bg-media-el {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .bg-video {
        opacity: 0;
        transition: opacity 0.65s ease;
      }
      .bg-video.is-ready { opacity: 1; }
      .bg-overlay {
        position: absolute;
        inset: 0;
      }
      .shell {
        position: relative;
        z-index: 1;
        width: 100%;
        max-width: 440px;
        background: var(--surface);
        border: 1px solid ${hasRichMediaBg && isDark ? 'rgba(255,255,255,0.16)' : 'var(--border)'};
        border-radius: 24px;
        padding: 26px 18px 22px;
        backdrop-filter: ${hasRichMediaBg ? 'blur(9px) saturate(145%)' : 'none'};
        -webkit-backdrop-filter: ${hasRichMediaBg ? 'blur(9px) saturate(145%)' : 'none'};
        box-shadow: ${hasRichMediaBg
          ? isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 24px 60px rgba(0, 0, 0, 0.5)'
            : 'inset 0 1px 0 rgba(255,255,255,0.7), 0 20px 50px rgba(15, 23, 42, 0.16)'
          : `0 16px 40px rgba(15, 23, 42, ${isDark ? '0.42' : '0.08'})`};
        animation: sutShellIn 0.42s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @keyframes sutShellIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .audio-row {
        display: flex;
        justify-content: center;
        margin: -4px 0 16px;
      }
      .audio-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px 6px 10px;
        border-radius: 999px;
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.12)'};
        background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.05)'};
        backdrop-filter: blur(10px);
        color: var(--ink);
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.18s ease, border-color 0.18s ease, transform 0.12s ease;
      }
      .audio-pill:hover {
        border-color: var(--accent);
        background: ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)'};
      }
      .audio-pill:active { transform: scale(0.98); }
      .audio-pill.is-playing {
        border-color: ${hexToRgba(accent, 0.7)};
        background: ${hexToRgba(accent, isDark ? 0.24 : 0.12)};
      }
      .eq-bars {
        display: inline-flex;
        align-items: flex-end;
        gap: 2px;
        height: 12px;
        width: 12px;
      }
      .eq-bars i {
        display: block;
        width: 2.5px;
        border-radius: 2px;
        background: var(--accent);
        height: 5px;
        transition: height 0.2s ease;
      }
      .eq-bars i:nth-child(2) { height: 10px; }
      .eq-bars i:nth-child(3) { height: 7px; }
      .audio-pill.is-playing .eq-bars i {
        animation: sutEq 0.9s ease-in-out infinite alternate;
      }
      .audio-pill.is-playing .eq-bars i:nth-child(2) { animation-delay: 0.2s; }
      .audio-pill.is-playing .eq-bars i:nth-child(3) { animation-delay: 0.4s; }
      @keyframes sutEq {
        0% { height: 3px; }
        100% { height: 12px; }
      }
      .audio-label {
        max-width: 180px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .audio-state {
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 700;
        background: var(--accent);
        color: var(--accent-text);
      }
      .profile { text-align: center; margin-bottom: 18px; }
      .avatar-wrap {
        width: 88px; height: 88px; margin: 0 auto 12px; border-radius: var(--avatar-radius);
        padding: 3px; border: 2px solid var(--accent); background: var(--surface);
        display: flex; align-items: center; justify-content: center; overflow: hidden;
        box-shadow: 0 8px 20px rgba(0, 0, 0, ${isDark ? '0.35' : '0.08'});
      }
      .avatar-img { width: 100%; height: 100%; border-radius: calc(var(--avatar-radius) - 3px); object-fit: cover; }
      .avatar-fallback {
        width: 100%; height: 100%; border-radius: calc(var(--avatar-radius) - 3px);
        font-size: 30px; font-weight: 800; display: flex; align-items: center; justify-content: center;
      }
      h1 {
        margin: 0; font-size: 21px; font-weight: 800; letter-spacing: -0.025em;
        text-wrap: balance;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      }
      .verified-badge { display: inline-flex; align-items: center; flex-shrink: 0; }
      .subtitle { margin: 6px auto 0; max-width: 34ch; font-size: 13.5px; color: var(--muted); line-height: 1.45; }
      .open-pill {
        display: inline-flex; align-items: center; gap: 6px; margin-top: 10px;
        padding: 4px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .open-pill .dot { width: 7px; height: 7px; border-radius: 999px; background: currentColor; }
      .open-pill.is-open { background: rgba(22, 163, 74, 0.18); color: ${isDark ? '#4ADE80' : '#15803D'}; }
      .open-pill.is-closed { background: rgba(220, 38, 38, 0.18); color: ${isDark ? '#F87171' : '#B91C1C'}; }
      .icon-row {
        display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 0 0 18px;
      }
      .icon-pill {
        width: 46px; height: 46px; border-radius: min(var(--btn-radius), 15px); border: none; color: #fff;
        display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
        text-decoration: none; box-shadow: 0 6px 14px rgba(15, 23, 42, 0.22);
        transition: transform 0.16s cubic-bezier(0.16, 1, 0.3, 1), filter 0.16s ease;
      }
      .icon-pill:hover { transform: translateY(-2px); filter: brightness(1.08); }
      .icon-pill:active { transform: scale(0.96); }
      .links { display: flex; flex-direction: column; gap: 10px; }
      .link-btn {
        width: 100%; min-height: 60px; display: flex; align-items: center; gap: 12px;
        padding: 10px 14px; border-radius: var(--btn-radius);
        border: ${btnStyle === 'outline' ? '2px' : '1px'} solid var(--btn-border);
        background: var(--btn-bg); backdrop-filter: ${btnBackdrop};
        -webkit-backdrop-filter: ${btnBackdrop};
        color: var(--ink); text-decoration: none; font-family: inherit; cursor: pointer;
        text-align: left; transition: transform 0.14s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.14s ease, background 0.14s ease;
      }
      .link-btn:hover {
        border-color: var(--accent);
        transform: translateY(-1px);
        ${btnStyle === 'glass' && isDark ? 'background: rgba(255, 255, 255, 0.16);' : ''}
      }
      .link-btn:active { transform: scale(0.99); }
      .link-btn.featured {
        background: var(--accent); border-color: var(--accent); color: var(--accent-text);
        box-shadow: 0 10px 24px ${accentGlow};
        animation: sutPulse 2.8s ease-in-out infinite;
      }
      .link-btn.featured:hover { filter: brightness(1.06); background: var(--accent); }
      .link-btn.featured small, .link-btn.featured .arrow { color: var(--accent-text); opacity: 0.9; }
      .link-btn.image-only {
        padding: 0; min-height: 0; overflow: hidden; flex-direction: column; gap: 0; position: relative;
        border-radius: 18px;
      }
      .banner-img {
        width: 100%; height: 138px; object-fit: cover; display: block;
        transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .link-btn.image-only:hover .banner-img { transform: scale(1.03); }
      .banner-caption {
        position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 16px 12px;
        background: linear-gradient(180deg, rgba(6,10,20,0) 0%, rgba(6,10,20,0.86) 100%);
        color: #fff; font-size: 14px; font-weight: 700; line-height: 1.3;
        text-shadow: 0 1px 4px rgba(0,0,0,0.45);
      }
      @keyframes sutPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.014); }
      }
      @media (prefers-reduced-motion: reduce) {
        .shell, .link-btn.featured, .audio-pill.is-playing .eq-bars i { animation: none; }
        .link-btn, .icon-pill, .banner-img, .bg-video { transition: none; }
      }
      .icon-box {
        width: 40px; height: 40px; border-radius: min(var(--btn-radius), 12px); color: #fff;
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .thumb-box {
        width: 42px; height: 42px; border-radius: min(var(--btn-radius), 10px);
        object-fit: cover; flex-shrink: 0;
      }
      .btn-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .btn-text strong {
        font-size: 14.5px; font-weight: 700; line-height: 1.28;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
        overflow: hidden; word-break: break-word;
      }
      .btn-text small { font-size: 12px; color: var(--muted); line-height: 1.3; }
      .arrow { font-size: 13px; font-weight: 700; color: var(--muted); flex-shrink: 0; display: inline-flex; align-items: center; }
      .chevron { opacity: 0.72; }
      .action-pill, .wifi-cta {
        font-size: 11.5px; font-weight: 700; padding: 5px 10px; border-radius: 999px;
        background: ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)'};
        color: ${isDark ? '#E2E8F0' : '#334155'};
      }
      .wifi-cta {
        background: rgba(2, 132, 199, ${isDark ? '0.24' : '0.12'});
        color: ${isDark ? '#7DD3FC' : '#0369A1'};
      }
      .link-btn.featured .action-pill, .link-btn.featured .wifi-cta {
        background: rgba(255,255,255,0.22); color: var(--accent-text);
      }
      .wifi-backdrop {
        position: fixed; inset: 0; z-index: 40;
        background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(6px);
        display: none; align-items: flex-end; justify-content: center; padding: 14px;
      }
      @media (min-width: 480px) { .wifi-backdrop { align-items: center; } }
      .wifi-backdrop.open { display: flex; }
      .wifi-modal {
        width: 100%; max-width: 390px; border-radius: 20px; padding: 20px;
        background: ${isDark ? '#0F172A' : '#FFFFFF'};
        color: ${isDark ? '#F8FAFC' : '#0F172A'};
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.14)' : '#E2E8F0'};
        box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      }
      .wifi-hdr { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
      .wifi-hdr-left { display: flex; align-items: center; gap: 10px; }
      .wifi-close {
        width: 32px; height: 32px; border-radius: 999px; border: 1px solid var(--border);
        background: transparent; color: inherit; font-size: 18px; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .wifi-field {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 12px; border-radius: 12px; margin-bottom: 8px;
        background: ${isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFC'};
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0'};
      }
      .wifi-field small { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
      .wifi-field strong { display: block; font-size: 14px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all; }
      .wifi-mini-btn {
        border: none; border-radius: 8px; padding: 7px 10px; font-size: 11.5px; font-weight: 700;
        background: #0284C7; color: #fff; cursor: pointer; flex-shrink: 0;
      }
      .wifi-ios-btn {
        display: flex; align-items: center; justify-content: center; gap: 8px;
        width: 100%; padding: 12px 14px; border-radius: 12px; margin-top: 10px;
        background: #0284C7; color: #fff; text-decoration: none; font-size: 13.5px; font-weight: 700;
      }
      .wifi-qr-wrap {
        margin-top: 12px; text-align: center; padding: 12px; border-radius: 14px;
        background: ${isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'};
        border: 1px dashed ${isDark ? 'rgba(255,255,255,0.16)' : '#CBD5E1'};
      }
      .wifi-qr-wrap img { width: 168px; height: 168px; border-radius: 10px; background: #fff; padding: 6px; display: block; margin: 0 auto 6px; }
      .wifi-note { font-size: 11px; color: var(--muted); line-height: 1.45; margin: 8px 0 0; text-align: center; }
      .wifi-copied-pill {
        display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 700;
        padding: 4px 10px; border-radius: 999px; margin-bottom: 10px;
        background: rgba(22, 163, 74, 0.16); color: ${isDark ? '#4ADE80' : '#15803D'};
      }
      .toast {
        position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%);
        background: #0F172A; color: #fff; padding: 10px 18px; border-radius: 999px;
        font-size: 13px; font-weight: 700; opacity: 0; pointer-events: none; transition: opacity 0.2s ease; z-index: 20;
      }
      .toast.show { opacity: 1; }
      .table-bill-card {
        margin: 0 0 18px; padding: 15px 16px; border-radius: 18px;
        background: ${isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5'};
        border: 1px solid ${isDark ? 'rgba(52, 211, 153, 0.38)' : '#6EE7B7'};
      }
      .table-bill-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .table-pill {
        display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
        background: ${isDark ? 'rgba(16,185,129,0.22)' : '#059669'}; color: ${isDark ? '#6EE7B7' : '#FFFFFF'};
      }
      .table-serial {
        margin-left: 6px; font-size: 10.5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        color: var(--muted);
      }
      .table-refresh-btn {
        border: 1px solid var(--border); background: transparent; color: var(--ink);
        border-radius: 8px; padding: 4px 9px; font-size: 11px; font-weight: 700; cursor: pointer;
      }
      .table-bill-total-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .table-bill-lbl { font-size: 12.5px; color: var(--muted); font-weight: 600; }
      .table-bill-val { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
      .table-items-details { margin-top: 10px; border-top: 1px solid var(--border); padding-top: 8px; }
      .table-items-details summary { font-size: 12px; font-weight: 700; cursor: pointer; color: var(--ink); }
      .table-items-list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
      .table-items-list li { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--muted); }
      .table-items-list strong { color: var(--ink); font-variant-numeric: tabular-nums; }
      .table-pix-btn {
        width: 100%; margin-top: 12px; padding: 13px 14px; border: none; border-radius: 12px;
        background: #059669; color: #FFFFFF; font-family: inherit; font-size: 13.5px; font-weight: 800;
        display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;
        box-shadow: 0 8px 20px rgba(5, 150, 105, 0.30);
      }
      .table-pix-btn:hover { background: #047857; }
      .table-pix-ico { display: inline-flex; width: 18px; height: 18px; }
      .table-bill-hint { margin: 10px 0 0; font-size: 11.5px; color: var(--muted); }
      .table-free-pill {
        margin: 0 0 16px; padding: 8px 12px; border-radius: 12px; text-align: center;
        font-size: 11.5px; font-weight: 600; color: var(--muted);
        background: ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)'};
        border: 1px solid var(--border);
      }
      .footer { margin-top: 22px; text-align: center; font-size: 11px; color: var(--muted); }
      .footer a { color: inherit; text-decoration: none; font-weight: 600; }
    </style>
  </head>
  <body>
    ${bgLayerHtml}
    <main class="shell${hasRichMediaBg ? ' has-media' : ''}">
      ${audioBarHtml}
      <div class="profile">
        <div class="avatar-wrap">${avatarHtml}</div>
        <h1>${escapeHtml(card.businessName)}${verifiedHtml}</h1>
        ${card.subtitle ? `<p class="subtitle">${escapeHtml(card.subtitle)}</p>` : ''}
        ${openBadgeHtml}
      </div>
      ${tablePanelHtml}
      ${iconRowHtml}
      <div class="links">
        ${mainButtonsHtml}
        ${vcardBtnHtml}
        ${!mainButtonsHtml && !vcardBtnHtml && !iconRowHtml ? '<p class="subtitle" style="text-align:center">Nenhum link configurado.</p>' : ''}
      </div>
      ${footerHtml}
    </main>
    <div id="wifi-backdrop" class="wifi-backdrop" role="dialog" aria-modal="true" aria-labelledby="wifi-modal-title">
      <div class="wifi-modal">
        <div class="wifi-hdr">
          <div class="wifi-hdr-left">
            <span class="icon-box" style="width:36px;height:36px;background:#0284C7;color:#fff">${ICONS.wifi}</span>
            <div>
              <strong id="wifi-modal-title" style="font-size:15px;display:block">Conectar ao Wi-Fi</strong>
              <span id="wifi-sec-label" style="font-size:11.5px;color:var(--muted)">Rede WPA/WPA2</span>
            </div>
          </div>
          <button type="button" id="wifi-close" class="wifi-close" aria-label="Fechar">×</button>
        </div>
        <div id="wifi-copied-pill" class="wifi-copied-pill" style="display:none">✓ Senha copiada! Basta colar no Wi-Fi.</div>
        <div class="wifi-field">
          <div style="min-width:0"><small>Nome da rede (SSID)</small><strong id="wifi-ssid-txt"></strong></div>
          <button type="button" id="wifi-copy-ssid" class="wifi-mini-btn">Copiar</button>
        </div>
        <div id="wifi-pass-row" class="wifi-field">
          <div style="min-width:0"><small>Senha</small><strong id="wifi-pass-txt"></strong></div>
          <button type="button" id="wifi-copy-pass" class="wifi-mini-btn">Copiar</button>
        </div>
        <a id="wifi-ios-btn" class="wifi-ios-btn" href="#" style="display:none">Adicionar rede no iPhone / iPad (.mobileconfig)</a>
        <p id="wifi-ios-tip" class="wifi-note" style="display:none">No iPhone: toque em <strong>Permitir</strong> e confirme em <em>Ajustes → Perfil Baixado → Instalar</em>.</p>
        <div id="wifi-qr-wrap" class="wifi-qr-wrap" style="display:none">
          <img id="wifi-qr-img" alt="QR Code Wi-Fi" />
          <div style="font-size:11.5px;font-weight:700">Conectar em 1 toque pela câmera</div>
          <div style="font-size:10.5px;color:var(--muted)">Outro celular na mesa pode apontar a câmera aqui</div>
        </div>
        <p class="wifi-note">Por segurança, Safari e Chrome não trocam o Wi-Fi sem sua confirmação. Abra os Ajustes de Wi-Fi, toque na rede acima e cole a senha.</p>
      </div>
    </div>
    <div id="pix-backdrop" class="wifi-backdrop" role="dialog" aria-modal="true" aria-labelledby="pix-modal-title">
      <div class="wifi-modal">
        <div class="wifi-hdr">
          <div class="wifi-hdr-left">
            <span class="icon-box" style="width:36px;height:36px;background:#059669;color:#fff">${ICONS.pix}</span>
            <div>
              <strong id="pix-modal-title" style="font-size:15px;display:block">Pix Exato da Mesa</strong>
              <span id="pix-table-meta" style="font-size:11.5px;color:var(--muted)">Carregando valor atualizado...</span>
            </div>
          </div>
          <button type="button" id="pix-close" class="wifi-close" aria-label="Fechar">×</button>
        </div>
        <div style="text-align:center;margin:8px 0 12px">
          <div style="font-size:11.5px;color:var(--muted)">Valor exato desta mesa</div>
          <strong id="pix-amount-big" style="font-size:28px;font-variant-numeric:tabular-nums"></strong>
        </div>
        <div id="pix-qr-wrap" class="wifi-qr-wrap" style="display:none;margin-top:0">
          <img id="pix-qr-img" alt="QR Code Pix da Mesa" />
          <div style="font-size:11.5px;font-weight:700">Escaneie no app do seu banco</div>
        </div>
        <div class="wifi-field" style="margin-top:12px">
          <div style="min-width:0"><small>Pix Copia e Cola (valor já preenchido)</small><strong id="pix-brcode-preview" style="font-size:11.5px"></strong></div>
          <button type="button" id="pix-copy-brcode" class="wifi-mini-btn" style="background:#059669">Copiar</button>
        </div>
        <p class="wifi-note">Código vinculado exclusivamente ao número de série desta mesa. Após pagar, apresente ou aguarde confirmação no painel do estabelecimento.</p>
      </div>
    </div>
    <div id="toast" class="toast">Copiado!</div>
    <script>
      const SLUG = ${safeSlugJson};
      const TABLE_SERIAL = ${safeSerialJson};
      const IS_PREVIEW = ${isPreview ? 'true' : 'false'};
      const vid = document.getElementById('bg-vid');
      if (vid) {
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const saveData = navigator.connection && navigator.connection.saveData;
        if (reduced || saveData) {
          vid.remove();
        } else {
          vid.addEventListener('playing', () => vid.classList.add('is-ready'), { once: true });
          vid.addEventListener('canplay', () => vid.classList.add('is-ready'), { once: true });
          vid.src = vid.getAttribute('data-src');
          vid.play().catch(() => {});
        }
      }
      const audioEl = document.getElementById('bg-audio');
      const audioToggle = document.getElementById('audio-toggle');
      const audioState = document.getElementById('audio-state');
      if (audioEl && audioToggle && audioState) {
        let fadeTimer = null;
        const setAudioUi = (playing) => {
          audioToggle.classList.toggle('is-playing', playing);
          audioToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
          audioState.textContent = playing ? 'Pausar' : 'Ouvir';
        };
        audioToggle.addEventListener('click', async () => {
          clearInterval(fadeTimer);
          if (audioEl.paused) {
            try {
              audioEl.volume = 0.05;
              await audioEl.play();
              setAudioUi(true);
              let vol = 0.05;
              fadeTimer = setInterval(() => {
                vol = Math.min(0.42, vol + 0.04);
                audioEl.volume = vol;
                if (vol >= 0.42) clearInterval(fadeTimer);
              }, 50);
            } catch {
              setAudioUi(false);
              showToast('Toque novamente para liberar o áudio.');
            }
          } else {
            audioEl.pause();
            setAudioUi(false);
          }
        });
        audioEl.addEventListener('ended', () => setAudioUi(false));
      }
      function trackClick(linkId) {
        if (IS_PREVIEW) return;
        try {
          const payload = JSON.stringify({ slug: SLUG, linkId: linkId || '' });
          if (navigator.sendBeacon) {
            navigator.sendBeacon('/api/v1/nfc/click', new Blob([payload], { type: 'application/json' }));
          } else {
            fetch('/api/v1/nfc/click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
          }
        } catch {}
      }
      document.querySelectorAll('[data-track]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (IS_PREVIEW) { e.preventDefault(); return; }
          trackClick(el.getAttribute('data-link-id'));
        });
      });
      async function copyText(val) {
        try {
          await navigator.clipboard.writeText(val);
          return true;
        } catch {
          try {
            const ta = document.createElement('textarea');
            ta.value = val;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
          } catch {
            return false;
          }
        }
      }
      function showToast(msg) {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2200);
      }
      document.querySelectorAll('[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          trackClick(btn.getAttribute('data-link-id'));
          const val = btn.getAttribute('data-copy') || '';
          const msg = btn.getAttribute('data-toast') || 'Copiado!';
          await copyText(val);
          showToast(msg);
        });
      });

      // Modal inteligente de Wi-Fi (SSID + senha + .mobileconfig Apple + QR WIFI:)
      const wifiBackdrop = document.getElementById('wifi-backdrop');
      const wifiClose = document.getElementById('wifi-close');
      let curWifi = { ssid: '', pass: '' };
      if (wifiClose) wifiClose.addEventListener('click', () => wifiBackdrop.classList.remove('open'));
      if (wifiBackdrop) {
        wifiBackdrop.addEventListener('click', (e) => {
          if (e.target === wifiBackdrop) wifiBackdrop.classList.remove('open');
        });
      }
      const btnCopySsid = document.getElementById('wifi-copy-ssid');
      const btnCopyPass = document.getElementById('wifi-copy-pass');
      if (btnCopySsid) btnCopySsid.addEventListener('click', async () => { await copyText(curWifi.ssid); showToast('Nome da rede copiado!'); });
      if (btnCopyPass) btnCopyPass.addEventListener('click', async () => { await copyText(curWifi.pass); showToast('Senha do Wi-Fi copiada!'); });

      document.querySelectorAll('[data-wifi-open]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const linkId = btn.getAttribute('data-link-id') || '';
          trackClick(linkId);
          const ssid = btn.getAttribute('data-wifi-ssid') || '';
          const pass = btn.getAttribute('data-wifi-pass') || '';
          const sec = btn.getAttribute('data-wifi-sec') || 'WPA';
          const hidden = btn.getAttribute('data-wifi-hidden') === '1';
          curWifi = { ssid, pass };

          document.getElementById('wifi-ssid-txt').textContent = ssid;
          document.getElementById('wifi-sec-label').textContent =
            (sec === 'nopass' ? 'Rede aberta (sem senha)' : sec === 'WEP' ? 'Segurança WEP' : 'Segurança WPA / WPA2') +
            (hidden ? ' • Oculta' : '');

          const passRow = document.getElementById('wifi-pass-row');
          const copiedPill = document.getElementById('wifi-copied-pill');
          if (sec === 'nopass' || !pass) {
            passRow.style.display = 'none';
            copiedPill.style.display = 'none';
          } else {
            passRow.style.display = 'flex';
            document.getElementById('wifi-pass-txt').textContent = pass;
            const copied = await copyText(pass);
            copiedPill.style.display = copied ? 'inline-flex' : 'none';
          }

          const iosBtn = document.getElementById('wifi-ios-btn');
          const iosTip = document.getElementById('wifi-ios-tip');
          const qrWrap = document.getElementById('wifi-qr-wrap');
          const qrImg = document.getElementById('wifi-qr-img');
          const isApple = /iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent || '');

          if (!IS_PREVIEW && SLUG && linkId) {
            iosBtn.href = '/api/v1/nfc/wifi-profile?slug=' + encodeURIComponent(SLUG) + '&linkId=' + encodeURIComponent(linkId);
            iosBtn.style.display = isApple ? 'flex' : 'none';
            iosTip.style.display = isApple ? 'block' : 'none';
            qrWrap.style.display = 'none';
            fetch('/api/v1/nfc/wifi-qr?slug=' + encodeURIComponent(SLUG) + '&linkId=' + encodeURIComponent(linkId))
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (d && d.qrDataUrl) {
                  qrImg.src = d.qrDataUrl;
                  qrWrap.style.display = 'block';
                }
              })
              .catch(() => {});
          } else {
            iosBtn.style.display = 'none';
            iosTip.style.display = 'none';
            qrWrap.style.display = 'none';
          }

          wifiBackdrop.classList.add('open');
        });
      });

      // Modal de Pix Exato por Número de Série da Mesa (tempo real, zero cache)
      const pixBackdrop = document.getElementById('pix-backdrop');
      const pixClose = document.getElementById('pix-close');
      const pixPayBtn = document.getElementById('table-pix-pay-btn');
      const tableRefreshBtn = document.getElementById('table-refresh-btn');
      const pixCopyBtn = document.getElementById('pix-copy-brcode');
      let currentBrcode = pixPayBtn ? (pixPayBtn.getAttribute('data-brcode') || '') : '';
      if (pixClose) pixClose.addEventListener('click', () => pixBackdrop.classList.remove('open'));
      if (pixBackdrop) {
        pixBackdrop.addEventListener('click', (e) => {
          if (e.target === pixBackdrop) pixBackdrop.classList.remove('open');
        });
      }
      if (tableRefreshBtn) {
        tableRefreshBtn.addEventListener('click', () => window.location.reload());
      }
      if (pixCopyBtn) {
        pixCopyBtn.addEventListener('click', async () => {
          if (!currentBrcode) return;
          await copyText(currentBrcode);
          showToast('Código Pix da mesa copiado!');
        });
      }
      if (pixPayBtn && TABLE_SERIAL) {
        pixPayBtn.addEventListener('click', async () => {
          pixBackdrop.classList.add('open');
          document.getElementById('pix-table-meta').textContent = 'Buscando valor exato (' + TABLE_SERIAL + ')...';
          document.getElementById('pix-qr-wrap').style.display = 'none';
          try {
            const resp = await fetch('/api/v1/table/pix?serial=' + encodeURIComponent(TABLE_SERIAL) + '&_t=' + Date.now(), { cache: 'no-store' });
            const data = await resp.json();
            if (!resp.ok || !data.hasOpenTab || !data.brcode) {
              document.getElementById('pix-table-meta').textContent = 'Nenhum consumo aberto nesta mesa.';
              document.getElementById('pix-amount-big').textContent = 'R$ 0,00';
              return;
            }
            currentBrcode = data.brcode;
            const brl = (Number(data.totalCents) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            document.getElementById('pix-table-meta').textContent = data.tableLabel + ' • Série ' + data.serial + (data.txid ? ' • ' + data.txid : '');
            document.getElementById('pix-amount-big').textContent = brl;
            document.getElementById('pix-brcode-preview').textContent = data.brcode.slice(0, 38) + '...';
            if (data.qrDataUrl) {
              document.getElementById('pix-qr-img').src = data.qrDataUrl;
              document.getElementById('pix-qr-wrap').style.display = 'block';
            }
            const tv = document.getElementById('table-total-val');
            if (tv) tv.textContent = brl;
          } catch {
            document.getElementById('pix-table-meta').textContent = 'Erro ao atualizar. Recarregue a página.';
          }
        });
      }
    </script>
  </body>
</html>`;
}
