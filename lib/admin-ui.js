import { escapeHtml } from './http.js';

export function renderAdminHtml({
  authenticated = false,
  adminUser = '',
  configured = true,
  portalKey = '',
  merchantPortalUrl = '',
} = {}) {
  const safePortalKeyJson = JSON.stringify(String(portalKey || ''));
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex,nofollow" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <title>SUT Tap — Painel Mestre</title>
  <style>
    :root {
      --bg: #0E0F12;
      --surface: #151820;
      --surface-2: #1C202B;
      --border: #272C38;
      --ink: #F4F2ED;
      --muted: #98A1B3;
      --accent: #2563EB;
      --accent-hover: #1D4ED8;
      --green: #10B981;
      --amber: #F59E0B;
      --red: #EF4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      min-height: 100vh;
      line-height: 1.45;
      -webkit-font-smoothing: antialiased;
    }
    a { color: #60A5FA; text-decoration: none; }
    a:hover { text-decoration: underline; }
    button, input, select, textarea { font-family: inherit; }

    /* LOGIN */
    .login-wrap {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .login-card {
      width: 100%;
      max-width: 410px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 32px;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    .brand-mark {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--accent);
      display: grid;
      place-items: center;
      font-weight: 800;
      font-size: 14px;
      color: #fff;
    }
    .login-card h1 { font-size: 20px; font-weight: 700; margin-bottom: 6px; }
    .login-card p { font-size: 13px; color: var(--muted); margin-bottom: 22px; }

    /* APP SHELL */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: rgba(14, 15, 18, 0.92);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .topbar-left { display: flex; align-items: center; gap: 14px; }
    .topbar-title { font-size: 15px; font-weight: 700; letter-spacing: -0.01em; }
    .pill-sec {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(16, 185, 129, 0.14);
      color: #6EE7B7;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    .nav-tabs {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .nav-tab {
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      font-size: 13px;
      font-weight: 600;
      padding: 8px 14px;
      border-radius: 10px;
      cursor: pointer;
    }
    .nav-tab:hover { color: var(--ink); background: var(--surface); }
    .nav-tab.active {
      background: var(--surface-2);
      border-color: var(--border);
      color: var(--ink);
    }
    .container {
      max-width: 1220px;
      margin: 0 auto;
      padding: 24px;
    }
    .section { display: none; }
    .section.active { display: block; }

    /* CONTROLS */
    .row-between {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    @media (max-width: 820px) {
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 18px;
    }
    .kpi-label { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    .kpi-val { font-size: 24px; font-weight: 700; }

    .field { margin-bottom: 14px; }
    .field label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .input, .select, .textarea {
      width: 100%;
      background: #0B0C10;
      border: 1px solid var(--border);
      color: var(--ink);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 13.5px;
      outline: none;
    }
    .input:focus, .select:focus, .textarea:focus { border-color: var(--accent); }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border-radius: 10px;
      padding: 9px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--ink);
      transition: background 0.15s;
    }
    .btn:hover { background: #262C3B; }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-danger { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.35); color: #FCA5A5; }
    .btn-danger:hover { background: rgba(239, 68, 68, 0.25); }
    .btn-sm { padding: 6px 10px; font-size: 12px; border-radius: 8px; }

    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
    }
    .badge-ok { background: rgba(16, 185, 129, 0.15); color: #6EE7B7; border-color: rgba(16, 185, 129, 0.3); }
    .badge-warn { background: rgba(245, 158, 11, 0.15); color: #FCD34D; border-color: rgba(245, 158, 11, 0.3); }
    .badge-off { background: rgba(239, 68, 68, 0.15); color: #FCA5A5; border-color: rgba(239, 68, 68, 0.3); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }

    .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 11px 13px; text-align: left; border-bottom: 1px solid var(--border); vertical-align: middle; }
    th { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); background: var(--surface-2); }
    tr:last-child td { border-bottom: none; }

    /* MODAL */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.72);
      display: none;
      align-items: flex-start;
      justify-content: center;
      overflow-y: auto;
      padding: 28px 16px;
      z-index: 60;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      width: 100%;
      max-width: 820px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
    }
    .link-item {
      display: grid;
      grid-template-columns: 155px 1fr 1.4fr auto auto;
      gap: 8px;
      align-items: center;
      margin-bottom: 8px;
      background: #0B0C10;
      padding: 8px;
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    @media (max-width: 720px) {
      .link-item { grid-template-columns: 1fr; }
    }
    .toast {
      position: fixed;
      bottom: 22px;
      right: 22px;
      background: #18202C;
      border: 1px solid #334155;
      color: #F8FAFC;
      padding: 11px 16px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s;
      z-index: 90;
    }
    .toast.show { opacity: 1; }
    .err-box {
      background: rgba(239, 68, 68, 0.14);
      border: 1px solid rgba(239, 68, 68, 0.35);
      color: #FCA5A5;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 13px;
      margin-bottom: 14px;
    }
    .check-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      margin: 8px 0;
      cursor: pointer;
    }
  </style>
</head>
<body>
${
  !authenticated
    ? `<div class="login-wrap">
    <div class="login-card">
      <div class="brand-row">
        <div class="brand-mark">ST</div>
        <div>
          <div style="font-weight:700;font-size:15px;">SUT Tap Admin</div>
          <div style="font-size:11.5px;color:var(--muted);">Console Criptografado • suttap.com</div>
        </div>
      </div>
      <h1>Acesso Administrativo</h1>
      <p>Gerencie Hubs Linktree, números de série das mesas, credenciais Pix AES-256-GCM e contas dos estabelecimentos.</p>
      ${
        !configured
          ? `<div class="err-box">Variáveis <code>SUTTAP_ADMIN_USER</code> e <code>SUTTAP_ADMIN_PASSWORD</code> ainda não foram configuradas no projeto Vercel.</div>`
          : ''
      }
      <div id="login-err" class="err-box" style="display:none;"></div>
      <form id="login-form">
        <div class="field">
          <label for="u">Usuário mestre</label>
          <input id="u" class="input" type="text" autocomplete="username" required />
        </div>
        <div class="field">
          <label for="p">Senha</label>
          <input id="p" class="input" type="password" autocomplete="current-password" required />
        </div>
        <button class="btn btn-primary" style="width:100%;padding:11px;" type="submit">Entrar no Console</button>
      </form>
    </div>
  </div>
  <script>
    const PORTAL_KEY = ${safePortalKeyJson};
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-err');
      errBox.style.display = 'none';
      const username = document.getElementById('u').value.trim();
      const password = document.getElementById('p').value;
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-suttap-portal-key': PORTAL_KEY },
        body: JSON.stringify({ username, password }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        errBox.textContent = data.error || 'Falha no login.';
        errBox.style.display = 'block';
        return;
      }
      window.location.reload();
    });
  </script>`
    : `<header class="topbar">
    <div class="topbar-left">
      <div class="brand-mark">ST</div>
      <div>
        <div class="topbar-title">SUT Tap — Painel Mestre</div>
        <div style="font-size:11.5px;color:var(--muted);">Conectado como ${escapeHtml(adminUser)}</div>
      </div>
      <span class="pill-sec">AES-256-GCM + HMAC</span>
    </div>
    <nav class="nav-tabs">
      <button class="nav-tab active" data-tab="hubs">Hubs Linktree</button>
      <button class="nav-tab" data-tab="tables">Mesas &amp; Seriais</button>
      <button class="nav-tab" data-tab="merchants">Contas Comerciantes</button>
      <button class="nav-tab" data-tab="audit">Auditoria</button>
    </nav>
    <div style="display:flex;gap:8px;align-items:center;">
      ${merchantPortalUrl ? `<a href="${escapeHtml(merchantPortalUrl)}" target="_blank" rel="noreferrer" class="btn btn-sm">Link dos Comerciantes</a>` : ''}
      <a href="/" target="_blank" rel="noreferrer" class="btn btn-sm">Site suttap.com</a>
      <button id="btn-logout" class="btn btn-sm btn-danger">Sair</button>
    </div>
  </header>

  <main class="container">
    <!-- TAB 1: HUBS -->
    <section id="tab-hubs" class="section active">
      <div class="grid-4" style="margin-bottom:20px;">
        <div class="card"><div class="kpi-label">Hubs Ativos</div><div id="kpi-hubs" class="kpi-val">-</div></div>
        <div class="card"><div class="kpi-label">Acessos Totais (NFC + QR)</div><div id="kpi-views" class="kpi-val">-</div></div>
        <div class="card"><div class="kpi-label">Cliques em Links</div><div id="kpi-clicks" class="kpi-val">-</div></div>
        <div class="card"><div class="kpi-label">Contas de Estabelecimentos</div><div id="kpi-merchants" class="kpi-val">-</div></div>
      </div>

      <div class="row-between">
        <div>
          <h2 style="font-size:18px;">Hubs Linktree dos Clientes</h2>
          <p style="font-size:13px;color:var(--muted);">Crie Hubs Starter ou Exclusive, configure vídeo/áudio e integre Pix por mesa.</p>
        </div>
        <button id="btn-new-card" class="btn btn-primary">+ Novo Hub Linktree</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Estabelecimento</th>
              <th>Plano</th>
              <th>Pix / Mesas</th>
              <th>Tráfego</th>
              <th>Status</th>
              <th style="text-align:right;">Ações</th>
            </tr>
          </thead>
          <tbody id="cards-tbody"><tr><td colspan="6" style="color:var(--muted);">Carregando...</td></tr></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 2: MESAS & SERIAIS -->
    <section id="tab-tables" class="section">
      <div class="row-between">
        <div>
          <h2 style="font-size:18px;">Mesas &amp; Números de Série Imutáveis</h2>
          <p style="font-size:13px;color:var(--muted);">Cada mesa recebe um serial permanente gravado no chip NFC (<code>https://suttap.com/t/SERIAL</code>). O valor da Mesa 30 nunca cruza com a Mesa 20.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <select id="tables-card-select" class="select" style="width:240px;"></select>
          <button id="btn-export-csv" class="btn">Exportar CSV NFC</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <h3 style="font-size:14px;margin-bottom:12px;">Gerar Lote de Mesas</h3>
        <div class="grid-4" style="align-items:end;">
          <div class="field" style="margin:0;">
            <label>Número inicial</label>
            <input id="batch-start" type="number" class="input" value="1" min="1" max="9999" />
          </div>
          <div class="field" style="margin:0;">
            <label>Quantidade de mesas</label>
            <input id="batch-count" type="number" class="input" value="10" min="1" max="100" />
          </div>
          <div class="field" style="margin:0;">
            <label>Prefixo do rótulo</label>
            <input id="batch-prefix" type="text" class="input" value="Mesa" />
          </div>
          <button id="btn-batch-tables" class="btn btn-primary" style="height:40px;">Gerar Seriais em Lote</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mesa</th>
              <th>Número de Série (Imutável)</th>
              <th>Link NFC do Chip</th>
              <th>Comanda Atual</th>
              <th>Leituras</th>
              <th>Status</th>
              <th style="text-align:right;">Ações</th>
            </tr>
          </thead>
          <tbody id="tables-tbody"><tr><td colspan="7" style="color:var(--muted);">Selecione um estabelecimento acima.</td></tr></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 3: CONTAS DOS COMERCIANTES -->
    <section id="tab-merchants" class="section">
      <div class="row-between">
        <div>
          <h2 style="font-size:18px;">Contas dos Comerciantes (Acesso Criptografado)</h2>
          <p style="font-size:13px;color:var(--muted);">Cada estabelecimento acessa apenas as próprias mesas e relatórios (isolamento estrito por <code>card_id</code>).</p>
        </div>
        ${
          merchantPortalUrl
            ? `<button type="button" class="btn btn-sm" onclick="copyStr('${escapeHtml(merchantPortalUrl)}')">Copiar Link Secreto do Comerciante</button>`
            : `<span class="badge badge-warn">Defina SUTTAP_MERCHANT_SECRET_PATH na Vercel</span>`
        }
      </div>

      <div class="card" style="margin-bottom:18px;">
        <h3 style="font-size:14px;margin-bottom:12px;">Criar Acesso para Estabelecimento</h3>
        <form id="merchant-form" class="grid-4" style="align-items:end;">
          <div class="field" style="margin:0;">
            <label>Estabelecimento (Hub)</label>
            <select id="m-card" class="select" required></select>
          </div>
          <div class="field" style="margin:0;">
            <label>Login (usuário)</label>
            <input id="m-user" class="input" placeholder="ex: restaurante.joao" required />
          </div>
          <div class="field" style="margin:0;">
            <label>Nome exibido</label>
            <input id="m-name" class="input" placeholder="ex: Gerência Salão" />
          </div>
          <div class="field" style="margin:0;">
            <label>Senha inicial (mín. 6)</label>
            <input id="m-pass" type="password" class="input" minlength="6" required />
          </div>
          <div class="field" style="margin:0;">
            <label>Perfil</label>
            <select id="m-role" class="select">
              <option value="owner">Proprietário (owner)</option>
              <option value="manager" selected>Gerente (manager)</option>
              <option value="waiter">Garçom / Caixa (waiter)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="height:40px;">Criar Acesso do Estabelecimento</button>
        </form>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Login</th>
              <th>Nome</th>
              <th>Estabelecimento</th>
              <th>Perfil</th>
              <th>Último Acesso</th>
              <th>Status</th>
              <th style="text-align:right;">Ações</th>
            </tr>
          </thead>
          <tbody id="merchants-tbody"><tr><td colspan="7" style="color:var(--muted);">Carregando...</td></tr></tbody>
        </table>
      </div>
    </section>

    <!-- TAB 4: AUDITORIA -->
    <section id="tab-audit" class="section">
      <div class="row-between">
        <div>
          <h2 style="font-size:18px;">Auditoria &amp; Eventos de Segurança</h2>
          <p style="font-size:13px;color:var(--muted);">Histórico dos últimos acessos, edições de Hubs, criação de seriais e baixas automáticas de Pix.</p>
        </div>
        <button id="btn-refresh-audit" class="btn btn-sm">Atualizar</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data/Hora</th>
              <th>Ator</th>
              <th>Ação</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody id="audit-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <!-- MODAL EDITOR DE HUB -->
  <div id="card-modal" class="modal-backdrop">
    <div class="modal">
      <div class="row-between" style="margin-bottom:14px;">
        <h3 id="modal-title" style="font-size:17px;">Editar Hub Linktree</h3>
        <button id="modal-close" class="btn btn-sm">Fechar</button>
      </div>
      <form id="card-form">
        <input type="hidden" id="f-id" />
        <div class="grid-2">
          <div class="field">
            <label>Nome do Estabelecimento *</label>
            <input id="f-name" class="input" required />
          </div>
          <div class="field">
            <label>Slug da URL (suttap.com/nfc/slug) *</label>
            <input id="f-slug" class="input mono" required />
          </div>
        </div>
        <div class="field">
          <label>Subtítulo / Bio curta</label>
          <input id="f-sub" class="input" />
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Plano</label>
            <select id="f-plan" class="select">
              <option value="SUT Tap Starter">SUT Tap Starter (R$ 19,90)</option>
              <option value="SUT Tap Exclusive">SUT Tap Exclusive (R$ 49,90)</option>
            </select>
          </div>
          <div class="field">
            <label>Tema</label>
            <select id="f-theme" class="select">
              <option value="dark">Escuro (Dark)</option>
              <option value="light">Claro (Light)</option>
            </select>
          </div>
          <div class="field">
            <label>Cor Destaque</label>
            <input id="f-accent" type="color" class="input" style="height:40px;padding:4px;" value="#2563EB" />
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>URL da Logo (ou enviar arquivo)</label>
            <div style="display:flex;gap:6px;">
              <input id="f-logo" class="input" placeholder="https://..." />
              <label class="btn btn-sm" style="white-space:nowrap;">Upload<input type="file" data-upload-target="f-logo" accept="image/*" hidden /></label>
            </div>
          </div>
          <div class="field">
            <label>Estilo dos Botões</label>
            <select id="f-btn-style" class="select">
              <option value="glass">Glass (Vidro Translúcido)</option>
              <option value="solid">Sólido</option>
              <option value="outline">Contorno (Outline)</option>
              <option value="soft">Suave (Soft)</option>
            </select>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Vídeo de Fundo (Exclusive MP4/WebM)</label>
            <div style="display:flex;gap:6px;">
              <input id="f-video" class="input" placeholder="/suttap-media/..." />
              <label class="btn btn-sm" style="white-space:nowrap;">Upload<input type="file" data-upload-target="f-video" accept="video/mp4,video/webm" hidden /></label>
            </div>
          </div>
          <div class="field">
            <label>Música Ambiente (Exclusive MP3/WAV)</label>
            <div style="display:flex;gap:6px;">
              <input id="f-audio" class="input" placeholder="/suttap-media/..." />
              <label class="btn btn-sm" style="white-space:nowrap;">Upload<input type="file" data-upload-target="f-audio" accept="audio/*" hidden /></label>
            </div>
          </div>
        </div>

        <div class="card" style="background:#0B0C10;margin:14px 0;">
          <h4 style="font-size:13.5px;margin-bottom:10px;color:#93C5FD;">Pix por Mesa &amp; Reconhecimento Automático (AES-256-GCM)</h4>
          <label class="check-row"><input id="f-tables-enabled" type="checkbox" /> Ativar modo Mesas com Número de Série &amp; Pix Exato</label>
          <div class="grid-3" style="margin-top:8px;">
            <div class="field">
              <label>Chave Pix (CPF/CNPJ/Email/+55/Aleatória)</label>
              <input id="f-pix-key" class="input mono" placeholder="pix@restaurante.com.br" />
            </div>
            <div class="field">
              <label>Nome Recebedor Pix (até 25 chars)</label>
              <input id="f-pix-name" class="input" maxlength="25" />
            </div>
            <div class="field">
              <label>Cidade Recebedor (até 15 chars)</label>
              <input id="f-pix-city" class="input" maxlength="15" value="GOIANIA" />
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label>Gateway de Baixa Automática</label>
              <select id="f-pix-gateway" class="select">
                <option value="manual">EMV Nativo (confirmação no /painel)</option>
                <option value="mercadopago">Mercado Pago (baixa automática)</option>
                <option value="asaas">Asaas (baixa automática)</option>
              </select>
            </div>
            <div class="field">
              <label>Token API Gateway <span id="gw-status" class="badge"></span></label>
              <input id="f-gw-secret" type="password" class="input mono" placeholder="Deixe vazio para manter atual" autocomplete="new-password" />
            </div>
            <div class="field">
              <label>Segredo Webhook <span id="wh-status" class="badge"></span></label>
              <input id="f-wh-secret" type="password" class="input mono" placeholder="Deixe vazio para manter atual" autocomplete="new-password" />
            </div>
          </div>
          <div id="webhook-url-hint" style="font-size:11.5px;color:var(--muted);"></div>
        </div>

        <div style="margin:14px 0;">
          <div class="row-between" style="margin-bottom:8px;">
            <h4 style="font-size:13.5px;">Links do Hub</h4>
            <button type="button" id="btn-add-link" class="btn btn-sm">+ Adicionar Link</button>
          </div>
          <div id="links-editor"></div>
        </div>

        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:14px;">
          <label class="check-row"><input id="f-active" type="checkbox" checked /> Hub Ativo</label>
          <label class="check-row"><input id="f-verified" type="checkbox" /> Selo Verificado</label>
          <label class="check-row"><input id="f-hide-brand" type="checkbox" /> Ocultar rodapé SUT Tap</label>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" id="modal-cancel" class="btn">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar Hub</button>
        </div>
      </form>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <script>
    const PORTAL_KEY = ${safePortalKeyJson};
    const STATE = { cards: [], merchantUsers: [], auditLogs: [], catalog: [], tables: [], selectedCardId: '' };

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(window.__t);
      window.__t = setTimeout(() => el.classList.remove('show'), 2800);
    }

    function fmtBrl(cents) {
      return ((Number(cents) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function esc(s) {
      return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    }

    async function api(path, opts = {}) {
      const resp = await fetch('/api/admin/' + path, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          'x-suttap-portal-key': PORTAL_KEY,
          ...(opts.headers || {}),
        },
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.status === 401) {
        window.location.reload();
        throw new Error('Sessão expirada');
      }
      if (!resp.ok) throw new Error(data.error || 'Erro na operação');
      return data;
    }

    // Tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });

    document.getElementById('btn-logout').addEventListener('click', async () => {
      await fetch('/api/admin/logout', { method: 'POST', headers: { 'x-suttap-portal-key': PORTAL_KEY } });
      window.location.reload();
    });

    async function loadBootstrap() {
      const data = await api('bootstrap');
      STATE.cards = data.cards || [];
      STATE.merchantUsers = data.merchantUsers || [];
      STATE.auditLogs = data.auditLogs || [];
      STATE.catalog = data.catalog || [];
      if (!STATE.selectedCardId && STATE.cards.length) STATE.selectedCardId = STATE.cards[0].id;
      renderAll();
      if (STATE.selectedCardId) await loadTables(STATE.selectedCardId);
    }

    function renderAll() {
      const activeHubs = STATE.cards.filter((c) => c.active).length;
      const views = STATE.cards.reduce((s, c) => s + (c.viewsCount || 0), 0);
      const clicks = STATE.cards.reduce((s, c) => s + (c.clicksCount || 0), 0);
      document.getElementById('kpi-hubs').textContent = activeHubs + ' / ' + STATE.cards.length;
      document.getElementById('kpi-views').textContent = views.toLocaleString('pt-BR');
      document.getElementById('kpi-clicks').textContent = clicks.toLocaleString('pt-BR');
      document.getElementById('kpi-merchants').textContent = String(STATE.merchantUsers.length);

      // Cards table
      const tb = document.getElementById('cards-tbody');
      if (!STATE.cards.length) {
        tb.innerHTML = '<tr><td colspan="6" style="color:var(--muted);">Nenhum Hub cadastrado ainda.</td></tr>';
      } else {
        tb.innerHTML = STATE.cards.map((c) => \`
          <tr>
            <td>
              <div style="font-weight:600;">\${esc(c.businessName)}</div>
              <div class="mono" style="color:var(--muted);"><a href="/nfc/\${esc(c.slug)}" target="_blank">/nfc/\${esc(c.slug)}</a></div>
            </td>
            <td><span class="badge">\${esc(c.planName)}</span></td>
            <td>
              \${c.tablesEnabled ? '<span class="badge badge-ok">Mesas Ativas</span>' : '<span class="badge">Linktree Padrão</span>'}
              <div style="font-size:11.5px;color:var(--muted);margin-top:3px;">Gateway: \${esc(c.pixGateway || 'manual')}</div>
            </td>
            <td>\${c.viewsCount || 0} views • \${c.clicksCount || 0} cliques</td>
            <td>\${c.active ? '<span class="badge badge-ok">Ativo</span>' : '<span class="badge badge-off">Pausado</span>'}</td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="btn btn-sm" onclick="openCardModal('\${esc(c.id)}')">Editar</button>
              <button class="btn btn-sm" onclick="jumpToTables('\${esc(c.id)}')">Mesas</button>
              <button class="btn btn-sm btn-danger" onclick="deleteCard('\${esc(c.id)}','\${esc(c.businessName)}')">Excluir</button>
            </td>
          </tr>
        \`).join('');
      }

      // Selectors
      const opts = STATE.cards.map((c) => \`<option value="\${esc(c.id)}">\${esc(c.businessName)} (/\${esc(c.slug)})</option>\`).join('');
      const selT = document.getElementById('tables-card-select');
      const selM = document.getElementById('m-card');
      selT.innerHTML = opts;
      selM.innerHTML = opts;
      if (STATE.selectedCardId) selT.value = STATE.selectedCardId;

      // Merchants table
      const cardMap = new Map(STATE.cards.map((c) => [c.id, c]));
      const mtb = document.getElementById('merchants-tbody');
      if (!STATE.merchantUsers.length) {
        mtb.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">Nenhum acesso de comerciante criado ainda.</td></tr>';
      } else {
        mtb.innerHTML = STATE.merchantUsers.map((u) => {
          const card = cardMap.get(u.card_id);
          return \`
            <tr>
              <td class="mono">\${esc(u.username)}</td>
              <td>\${esc(u.display_name || '-')}</td>
              <td>\${esc(card ? card.businessName : u.card_id)}</td>
              <td><span class="badge">\${esc(u.role)}</span></td>
              <td style="font-size:12px;color:var(--muted);">\${u.last_login_at ? new Date(u.last_login_at).toLocaleString('pt-BR') : 'Nunca'}</td>
              <td>\${u.active ? '<span class="badge badge-ok">Ativo</span>' : '<span class="badge badge-off">Bloqueado</span>'}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button class="btn btn-sm" onclick="resetMerchantPass('\${esc(u.id)}','\${esc(u.username)}')">Nova Senha</button>
                <button class="btn btn-sm" onclick="toggleMerchant('\${esc(u.id)}',\${!u.active})">\${u.active ? 'Pausar' : 'Ativar'}</button>
                <button class="btn btn-sm btn-danger" onclick="removeMerchant('\${esc(u.id)}','\${esc(u.username)}')">Excluir</button>
              </td>
            </tr>
          \`;
        }).join('');
      }

      // Audit table
      document.getElementById('audit-tbody').innerHTML = (STATE.auditLogs || []).map((l) => \`
        <tr>
          <td style="white-space:nowrap;font-size:12px;color:var(--muted);">\${new Date(l.created_at).toLocaleString('pt-BR')}</td>
          <td><span class="badge">\${esc(l.actor_type)}</span> <span class="mono">\${esc(l.actor_id)}</span></td>
          <td class="mono">\${esc(l.action)}</td>
          <td class="mono" style="font-size:11.5px;color:var(--muted);max-width:380px;word-break:break-all;">\${esc(JSON.stringify(l.details || {}))}</td>
        </tr>
      \`).join('') || '<tr><td colspan="4" style="color:var(--muted);">Sem eventos.</td></tr>';
    }

    async function loadTables(cardId) {
      STATE.selectedCardId = cardId;
      const data = await api('tables?cardId=' + encodeURIComponent(cardId));
      STATE.tables = data.tables || [];
      const tb = document.getElementById('tables-tbody');
      if (!STATE.tables.length) {
        tb.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">Nenhuma mesa gerada para este Hub ainda. Use o gerador em lote acima.</td></tr>';
        return;
      }
      tb.innerHTML = STATE.tables.map((t) => {
        const nfcUrl = 'https://suttap.com/t/' + t.serial_number;
        const tab = t.open_tab;
        return \`
          <tr>
            <td style="font-weight:600;">\${esc(t.label || ('Mesa ' + t.table_number))}</td>
            <td class="mono" style="color:#93C5FD;">\${esc(t.serial_number)}</td>
            <td class="mono"><a href="/t/\${esc(t.serial_number)}" target="_blank">\${esc(nfcUrl)}</a></td>
            <td>\${tab ? '<span class="badge badge-warn">Aberta • ' + fmtBrl(tab.total_cents) + '</span>' : '<span class="badge">Livre</span>'}</td>
            <td>\${t.scans_count || 0}</td>
            <td>\${t.active ? '<span class="badge badge-ok">Ativa</span>' : '<span class="badge badge-off">Inativa</span>'}</td>
            <td style="text-align:right;white-space:nowrap;">
              <button class="btn btn-sm" onclick="copyStr('\${esc(nfcUrl)}')">Copiar Link NFC</button>
              <button class="btn btn-sm" onclick="toggleTable('\${esc(t.id)}',\${!t.active})">\${t.active ? 'Desativar' : 'Ativar'}</button>
              <button class="btn btn-sm btn-danger" onclick="removeTable('\${esc(t.id)}','\${esc(t.serial_number)}')">Excluir</button>
            </td>
          </tr>
        \`;
      }).join('');
    }

    window.jumpToTables = async (cardId) => {
      STATE.selectedCardId = cardId;
      document.getElementById('tables-card-select').value = cardId;
      document.querySelector('[data-tab="tables"]').click();
      await loadTables(cardId);
    };

    window.copyStr = async (str) => {
      await navigator.clipboard.writeText(str);
      showToast('Copiado: ' + str);
    };

    document.getElementById('tables-card-select').addEventListener('change', (e) => loadTables(e.target.value));

    document.getElementById('btn-batch-tables').addEventListener('click', async () => {
      const cardId = document.getElementById('tables-card-select').value;
      if (!cardId) return showToast('Selecione um estabelecimento primeiro.');
      try {
        const res = await api('tables/batch', {
          method: 'POST',
          body: JSON.stringify({
            cardId,
            startNumber: Number(document.getElementById('batch-start').value),
            count: Number(document.getElementById('batch-count').value),
            labelPrefix: document.getElementById('batch-prefix').value.trim() || 'Mesa',
          }),
        });
        showToast(res.createdCount + ' mesa(s) gerada(s) com serial permanente!');
        await loadTables(cardId);
      } catch (e) { showToast(e.message); }
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      if (!STATE.tables.length) return showToast('Nenhuma mesa para exportar.');
      const header = 'mesa,numero,serial_imutavel,link_nfc_chip,ativa\\n';
      const rows = STATE.tables.map((t) =>
        \`"\${(t.label || '').replace(/"/g,'""')}",\${t.table_number},\${t.serial_number},https://suttap.com/t/\${t.serial_number},\${t.active ? 'sim' : 'nao'}\`
      ).join('\\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'suttap-seriais-nfc.csv';
      a.click();
    });

    window.toggleTable = async (id, active) => {
      await api('tables', { method: 'PATCH', body: JSON.stringify({ id, active }) });
      showToast('Mesa atualizada.');
      await loadTables(STATE.selectedCardId);
    };

    window.removeTable = async (id, serial) => {
      if (!confirm('Excluir permanentemente o serial ' + serial + '?')) return;
      await api('tables?id=' + encodeURIComponent(id), { method: 'DELETE' });
      showToast('Serial removido.');
      await loadTables(STATE.selectedCardId);
    };

    // Merchants CRUD
    document.getElementById('merchant-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('merchants', {
          method: 'POST',
          body: JSON.stringify({
            cardId: document.getElementById('m-card').value,
            username: document.getElementById('m-user').value.trim(),
            displayName: document.getElementById('m-name').value.trim(),
            password: document.getElementById('m-pass').value,
            role: document.getElementById('m-role').value,
          }),
        });
        e.target.reset();
        showToast('Acesso /painel criado com senha criptografada!');
        await loadBootstrap();
      } catch (err) { showToast(err.message); }
    });

    window.resetMerchantPass = async (id, username) => {
      const pw = prompt('Digite a nova senha para ' + username + ' (mín. 6 caracteres):');
      if (!pw || pw.length < 6) return;
      await api('merchants', { method: 'PATCH', body: JSON.stringify({ id, password: pw }) });
      showToast('Senha atualizada para ' + username);
    };

    window.toggleMerchant = async (id, active) => {
      await api('merchants', { method: 'PATCH', body: JSON.stringify({ id, active }) });
      showToast('Status atualizado.');
      await loadBootstrap();
    };

    window.removeMerchant = async (id, username) => {
      if (!confirm('Excluir acesso de ' + username + '?')) return;
      await api('merchants?id=' + encodeURIComponent(id), { method: 'DELETE' });
      showToast('Acesso removido.');
      await loadBootstrap();
    };

    // Card Editor Modal
    let modalLinks = [];
    function renderLinksEditor() {
      const wrap = document.getElementById('links-editor');
      const catOpts = (val) => STATE.catalog.map((it) => \`<option value="\${esc(it.value)}" \${it.value === val ? 'selected' : ''}>\${esc(it.label)}</option>\`).join('');
      wrap.innerHTML = modalLinks.map((l, idx) => \`
        <div class="link-item">
          <select class="select" onchange="updLink(\${idx},'type',this.value)">\${catOpts(l.type)}</select>
          <input class="input" value="\${esc(l.label)}" placeholder="Texto do botão" onchange="updLink(\${idx},'label',this.value)" />
          <input class="input mono" value="\${esc(l.url)}" placeholder="https://... ou wifi:SSID|SENHA" onchange="updLink(\${idx},'url',this.value)" />
          <label style="font-size:11.5px;white-space:nowrap;"><input type="checkbox" \${l.highlight ? 'checked' : ''} onchange="updLink(\${idx},'highlight',this.checked)" /> Destaque</label>
          <button type="button" class="btn btn-sm btn-danger" onclick="delLink(\${idx})">✕</button>
        </div>
      \`).join('') || '<div style="font-size:12.5px;color:var(--muted);">Nenhum link adicionado.</div>';
    }
    window.updLink = (i, k, v) => { modalLinks[i][k] = v; };
    window.delLink = (i) => { modalLinks.splice(i, 1); renderLinksEditor(); };
    document.getElementById('btn-add-link').addEventListener('click', () => {
      modalLinks.push({ id: crypto.randomUUID(), type: 'whatsapp', label: 'WhatsApp', url: '', highlight: false });
      renderLinksEditor();
    });

    window.openCardModal = (id) => {
      const c = STATE.cards.find((x) => x.id === id) || null;
      document.getElementById('modal-title').textContent = c ? 'Editar Hub: ' + c.businessName : 'Novo Hub Linktree';
      document.getElementById('f-id').value = c?.id || '';
      document.getElementById('f-name').value = c?.businessName || '';
      document.getElementById('f-slug').value = c?.slug || '';
      document.getElementById('f-sub').value = c?.subtitle || '';
      document.getElementById('f-plan').value = c?.planName || 'SUT Tap Exclusive';
      document.getElementById('f-theme').value = c?.theme || 'dark';
      document.getElementById('f-accent').value = c?.accentColor || '#2563EB';
      document.getElementById('f-logo').value = c?.logoUrl || '';
      document.getElementById('f-btn-style').value = c?.design?.buttonStyle || 'glass';
      document.getElementById('f-video').value = c?.design?.bgVideoUrl || '';
      document.getElementById('f-audio').value = c?.design?.ambientAudioUrl || '';
      document.getElementById('f-tables-enabled').checked = Boolean(c?.tablesEnabled);
      document.getElementById('f-pix-key').value = c?.pixKey || '';
      document.getElementById('f-pix-name').value = c?.pixMerchantName || '';
      document.getElementById('f-pix-city').value = c?.pixMerchantCity || 'GOIANIA';
      document.getElementById('f-pix-gateway').value = c?.pixGateway || 'manual';
      document.getElementById('f-gw-secret').value = '';
      document.getElementById('f-wh-secret').value = '';
      document.getElementById('gw-status').textContent = c?.hasGatewaySecret ? 'Salvo (AES-256)' : 'Vazio';
      document.getElementById('wh-status').textContent = c?.hasWebhookSecret ? 'Salvo (AES-256)' : 'Vazio';
      document.getElementById('webhook-url-hint').innerHTML = c
        ? 'Webhook Mercado Pago: <code>https://suttap.com/api/webhooks/pix/mercadopago?cardId=' + esc(c.id) + '</code> • Asaas: <code>https://suttap.com/api/webhooks/pix/asaas?cardId=' + esc(c.id) + '</code>'
        : 'Salve o Hub primeiro para gerar a URL exclusiva do webhook.';
      document.getElementById('f-active').checked = c ? c.active !== false : true;
      document.getElementById('f-verified').checked = Boolean(c?.verified);
      document.getElementById('f-hide-brand').checked = Boolean(c?.hideBranding);
      modalLinks = (c?.links || []).map((l) => ({ ...l }));
      renderLinksEditor();
      document.getElementById('card-modal').classList.add('open');
    };

    document.getElementById('btn-new-card').addEventListener('click', () => openCardModal(null));
    document.getElementById('modal-close').addEventListener('click', () => document.getElementById('card-modal').classList.remove('open'));
    document.getElementById('modal-cancel').addEventListener('click', () => document.getElementById('card-modal').classList.remove('open'));

    // Direct signed upload to Supabase Storage suttap-media
    document.querySelectorAll('input[data-upload-target]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files?.[0];
        if (!file) return;
        const targetId = inp.dataset.uploadTarget;
        try {
          showToast('Enviando arquivo...');
          const slug = document.getElementById('f-slug').value.trim() || 'geral';
          const { upload } = await api('media/sign', {
            method: 'POST',
            body: JSON.stringify({ cardSlug: slug, fileName: file.name }),
          });
          const putRes = await fetch(upload.signedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          });
          if (!putRes.ok) throw new Error('Falha no upload para o Storage.');
          document.getElementById(targetId).value = upload.publicUrl;
          showToast('Upload concluído!');
        } catch (err) {
          showToast(err.message);
        } finally {
          inp.value = '';
        }
      });
    });

    document.getElementById('card-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const videoUrl = document.getElementById('f-video').value.trim();
      const planName = document.getElementById('f-plan').value;
      try {
        await api('cards', {
          method: 'POST',
          body: JSON.stringify({
            id: document.getElementById('f-id').value || undefined,
            businessName: document.getElementById('f-name').value.trim(),
            slug: document.getElementById('f-slug').value.trim(),
            subtitle: document.getElementById('f-sub').value.trim(),
            planName,
            monthlyPriceCents: planName.includes('Starter') ? 1990 : 4990,
            theme: document.getElementById('f-theme').value,
            accentColor: document.getElementById('f-accent').value,
            logoUrl: document.getElementById('f-logo').value.trim(),
            design: {
              bgMode: videoUrl ? 'video' : 'solid',
              bgColor: document.getElementById('f-theme').value === 'light' ? '#F8FAFC' : '#0E0F12',
              bgVideoUrl: videoUrl,
              ambientAudioUrl: document.getElementById('f-audio').value.trim(),
              buttonStyle: document.getElementById('f-btn-style').value,
              buttonRadius: 'rounded',
            },
            tablesEnabled: document.getElementById('f-tables-enabled').checked,
            pixKey: document.getElementById('f-pix-key').value.trim(),
            pixMerchantName: document.getElementById('f-pix-name').value.trim(),
            pixMerchantCity: document.getElementById('f-pix-city').value.trim(),
            pixGateway: document.getElementById('f-pix-gateway').value,
            pixGatewaySecret: document.getElementById('f-gw-secret').value.trim(),
            pixWebhookSecret: document.getElementById('f-wh-secret').value.trim(),
            active: document.getElementById('f-active').checked,
            verified: document.getElementById('f-verified').checked,
            hideBranding: document.getElementById('f-hide-brand').checked,
            links: modalLinks,
          }),
        });
        document.getElementById('card-modal').classList.remove('open');
        showToast('Hub salvo com sucesso!');
        await loadBootstrap();
      } catch (err) { showToast(err.message); }
    });

    window.deleteCard = async (id, name) => {
      if (!confirm('Excluir permanentemente o Hub "' + name + '" e todas as suas mesas?')) return;
      await api('cards?id=' + encodeURIComponent(id), { method: 'DELETE' });
      showToast('Hub excluído.');
      await loadBootstrap();
    };

    document.getElementById('btn-refresh-audit').addEventListener('click', loadBootstrap);
    loadBootstrap().catch((err) => showToast(err.message));
  </script>`
}
</body>
</html>`;
}
