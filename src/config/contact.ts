export const CONTACT_CONFIG = {
  whatsappNumber: '5562994342034',
  whatsappDisplay: '(62) 99434-2034',
  phoneHref: 'tel:+5562994342034',
  locationLabel: 'Goiânia e Região Metropolitana, GO. Envio para todo o Brasil',
  cityUf: 'Goiânia - GO',
  companySignature: 'SUT Tap + SUT.3D por SUT. Soluções em Segurança, Automações e Sistemas',
  legalEntityName: 'SUT. Soluções em Segurança, Automações e Sistemas',
  suttapUrl: 'https://suttap.com/',
};

export interface UtmParams {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

const UTM_STORAGE_KEY = 'suttap_utm_v1';

export function captureAndReadUtmParams(): UtmParams {
  if (typeof window === 'undefined') return {};
  try {
    const sp = new URLSearchParams(window.location.search);
    const fresh: UtmParams = {
      utmSource: sp.get('utm_source')?.trim() || undefined,
      utmMedium: sp.get('utm_medium')?.trim() || undefined,
      utmCampaign: sp.get('utm_campaign')?.trim() || undefined,
    };
    if (fresh.utmSource || fresh.utmMedium || fresh.utmCampaign) {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const stored = sessionStorage.getItem(UTM_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as UtmParams) : {};
  } catch {
    return {};
  }
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackEvent(eventName: string, params?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, params || {});
    if (typeof window.fbq === 'function') window.fbq('trackCustom', eventName, params || {});
  } catch {
    // ignore analytics errors
  }
}

export function buildWhatsAppUrl(message: string): string {
  const utm = captureAndReadUtmParams();
  const suffix =
    utm.utmSource || utm.utmCampaign
      ? `\n[Origem: ${[utm.utmSource, utm.utmMedium, utm.utmCampaign].filter(Boolean).join(' / ')}]`
      : '';
  return `https://wa.me/${CONTACT_CONFIG.whatsappNumber}?text=${encodeURIComponent(`${message}${suffix}`)}`;
}
