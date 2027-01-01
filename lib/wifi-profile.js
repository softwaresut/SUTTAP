import crypto from 'node:crypto';

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeWifiField(str) {
  return String(str ?? '').replace(/([\\;,:"])/g, '\\$1');
}

export function normalizeWifiSecurity(raw) {
  const up = String(raw || 'WPA').trim().toUpperCase();
  if (up === 'NOPASS' || up === 'NONE' || up === 'OPEN' || up === 'ABERTA') return 'nopass';
  if (up === 'WEP') return 'WEP';
  return 'WPA';
}

export function parseWifiLink(link) {
  const rawSsid = String(link?.wifiSsid || '').trim().slice(0, 64);
  const rawVal = String(link?.value || '').trim().slice(0, 128);
  const hidden = Boolean(link?.wifiHidden);
  let security = normalizeWifiSecurity(link?.wifiSecurity);

  let ssid = rawSsid;
  let password = rawVal;

  if (!ssid && rawVal.includes('|')) {
    const idx = rawVal.indexOf('|');
    ssid = rawVal.slice(0, idx).trim().slice(0, 64);
    password = rawVal.slice(idx + 1).trim().slice(0, 128);
  }

  if (security === 'nopass') {
    password = '';
  } else if (ssid && !password && link?.wifiSecurity === undefined) {
    security = 'nopass';
  }

  return { ssid, password, security, hidden };
}

export function buildWifiQrString({ ssid, password, security = 'WPA', hidden = false }) {
  const cleanSsid = String(ssid || '').trim();
  if (!cleanSsid) return '';
  const sec = normalizeWifiSecurity(security);
  const parts = [`T:${sec}`, `S:${escapeWifiField(cleanSsid)}`];
  if (sec !== 'nopass' && password) parts.push(`P:${escapeWifiField(password)}`);
  if (hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

export function buildAppleWifiMobileConfig({
  slug = 'loja',
  businessName = 'Wi-Fi',
  ssid,
  password = '',
  security = 'WPA',
  hidden = false,
}) {
  const cleanSsid = String(ssid || '').trim();
  if (!cleanSsid) return '';

  const sec = normalizeWifiSecurity(security);
  const encType = sec === 'nopass' ? 'None' : sec === 'WEP' ? 'WEP' : 'WPA2';
  const safeSlug = String(slug || 'loja').replace(/[^a-z0-9-]/gi, '').slice(0, 32) || 'loja';
  const rootUuid = crypto.randomUUID().toUpperCase();
  const wifiUuid = crypto.randomUUID().toUpperCase();
  const displayName = `Wi-Fi ${String(businessName || cleanSsid).trim().slice(0, 60)}`;

  const passwordXml =
    sec !== 'nopass' && password
      ? `\n        <key>Password</key>\n        <string>${escapeXml(password)}</string>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>PayloadContent</key>
    <array>
      <dict>
        <key>AutoJoin</key>
        <true/>
        <key>CaptiveBypass</key>
        <false/>
        <key>DisableAssociationMACRandomization</key>
        <false/>
        <key>EncryptionType</key>
        <string>${encType}</string>
        <key>HIDDEN_NETWORK</key>
        <${hidden ? 'true' : 'false'}/>
        <key>IsHotspot</key>
        <false/>${passwordXml}
        <key>PayloadDescription</key>
        <string>Configura a rede Wi-Fi ${escapeXml(cleanSsid)}</string>
        <key>PayloadDisplayName</key>
        <string>Wi-Fi (${escapeXml(cleanSsid)})</string>
        <key>PayloadIdentifier</key>
        <string>com.suttap.${safeSlug}.wifi</string>
        <key>PayloadType</key>
        <string>com.apple.wifi.managed</string>
        <key>PayloadUUID</key>
        <string>${wifiUuid}</string>
        <key>PayloadVersion</key>
        <integer>1</integer>
        <key>ProxyType</key>
        <string>None</string>
        <key>SSID_STR</key>
        <string>${escapeXml(cleanSsid)}</string>
      </dict>
    </array>
    <key>PayloadDescription</key>
    <string>Acesso rápido à rede Wi-Fi de ${escapeXml(businessName || cleanSsid)}.</string>
    <key>PayloadDisplayName</key>
    <string>${escapeXml(displayName)}</string>
    <key>PayloadIdentifier</key>
    <string>com.suttap.${safeSlug}</string>
    <key>PayloadOrganization</key>
    <string>${escapeXml(businessName || 'SUT Tap')}</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>${rootUuid}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
  </dict>
</plist>
`;
}
