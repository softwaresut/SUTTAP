import { escapeHtml } from './http.js';

export function renderMerchantHtml({
  authenticated = false,
  displayName = '',
  businessName = '',
  portalKey = '',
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
  <title>SUT Tap — Painel de Mesas</title>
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
    button, input, select { font-family: inherit; }
    a { color: #60A5FA; text-decoration: none; }

    .login-wrap {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .login-card {
      width: 100%;
      max-width: 400px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 30px;
    }
    .brand-mark {
      width: 36px; height: 36px; border-radius: 10px;
      background: var(--accent); display: grid; place-items: center;
      font-weight: 800; font-size: 14px; color: #fff;
    }
    .topbar {
      position: sticky; top: 0; z-index: 30;
      background: rgba(14, 15, 18, 0.94);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      padding: 12px 20px;
      display: flex; align-items: center; justify-content: space-between;
      gap: 12px; flex-wrap: wrap;
    }
    .container { max-width: 1220px; margin: 0 auto; padding: 20px; }
    .nav-tabs { display: flex; gap: 6px; }
    .nav-tab {
      background: transparent; border: 1px solid transparent; color: var(--muted);
      font-size: 13px; font-weight: 600; padding: 8px 14px; border-radius: 10px; cursor: pointer;
    }
    .nav-tab.active { background: var(--surface-2); border-color: var(--border); color: var(--ink); }
    .section { display: none; }
    .section.active { display: block; }

    .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
    .tables-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    @media (max-width: 760px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
    }
    .tbl-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px;
      cursor: pointer;
      transition: transform 0.14s, border-color 0.14s;
      display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
    }
    .tbl-card:hover { transform: translateY(-2px); border-color: #3E485E; }
    .tbl-card.open { border-color: rgba(245, 158, 11, 0.55); background: linear-gradient(180deg, rgba(245,158,11,0.08), var(--surface)); }
    .tbl-card.free { border-color: rgba(16, 185, 129, 0.35); }
    .tbl-title { font-size: 16px; font-weight: 700; }
    .tbl-serial { font-family: ui-monospace, monospace; font-size: 11px; color: var(--muted); }
    .tbl-amount { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }

    .badge {
      display: inline-block; font-size: 11px; font-weight: 700;
      padding: 3px 9px; border-radius: 999px; border: 1px solid var(--border);
    }
    .badge-free { background: rgba(16, 185, 129, 0.14); color: #6EE7B7; border-color: rgba(16, 185, 129, 0.3); }
    .badge-open { background: rgba(245, 158, 11, 0.16); color: #FCD34D; border-color: rgba(245, 158, 11, 0.35); }
    .badge-paid { background: rgba(37, 99, 235, 0.18); color: #93C5FD; border-color: rgba(37, 99, 235, 0.4); }

    .field { margin-bottom: 12px; }
    .field label { display: block; font-size: 12px; font-weight: 600; color: var(--muted); margin-bottom: 5px; }
    .input, .select {
      width: 100%; background: #0B0C10; border: 1px solid var(--border); color: var(--ink);
      border-radius: 10px; padding: 10px 12px; font-size: 14px; outline: none;
    }
    .input:focus, .select:focus { border-color: var(--accent); }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      border-radius: 10px; padding: 9px 14px; font-size: 13px; font-weight: 600;
      cursor: pointer; border: 1px solid var(--border); background: var(--surface-2); color: var(--ink);
    }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-success { background: var(--green); border-color: var(--green); color: #052E1C; font-weight: 700; }
    .btn-danger { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.35); color: #FCA5A5; }
    .btn-sm { padding: 6px 10px; font-size: 12px; border-radius: 8px; }

    /* MODAL */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0, 0, 0, 0.74);
      display: none; align-items: flex-start; justify-content: center;
      overflow-y: auto; padding: 24px 14px; z-index: 60;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      width: 100%; max-width: 640px; background: var(--surface);
      border: 1px solid var(--border); border-radius: 16px; padding: 22px;
    }
    .item-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 13.5px;
    }
    .item-row:last-child { border-bottom: none; }
    .table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--border); }
    th { font-size: 11.5px; text-transform: uppercase; color: var(--muted); background: var(--surface-2); }
    .err-box {
      background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.35);
      color: #FCA5A5; padding: 10px 12px; border-radius: 10px; font-size: 13px; margin-bottom: 14px;
    }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: #18202C;
      border: 1px solid #334155; color: #F8FAFC; padding: 10px 16px; border-radius: 10px;
      font-size: 13px; font-weight: 600; opacity: 0; pointer-events: none; transition: opacity 0.2s; z-index: 90;
    }
    .toast.show { opacity: 1; }
  </style>
</head>
<body>
${
  !authenticated
    ? `<div class="login-wrap">
    <div class="login-card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
        <div class="brand-mark">ST</div>
        <div>
          <div style="font-weight:700;font-size:15px;">SUT Tap — Painel do Salão</div>
          <div style="font-size:11.5px;color:var(--muted);">Gestão de Mesas &amp; Pix Integrado</div>
        </div>
      </div>
      <h1 style="font-size:20px;margin-bottom:6px;">Entrar no seu Painel</h1>
      <p style="font-size:13px;color:var(--muted);margin-bottom:20px;">Lance os consumos de cada mesa. O Pix do totem NFC daquela mesa atualiza na hora com o valor exato.</p>
      <div id="login-err" class="err-box" style="display:none;"></div>
      <form id="login-form">
        <div class="field">
          <label for="u">Usuário</label>
          <input id="u" class="input" type="text" autocomplete="username" required />
        </div>
        <div class="field">
          <label for="p">Senha</label>
          <input id="p" class="input" type="password" autocomplete="current-password" required />
        </div>
        <button class="btn btn-primary" style="width:100%;padding:11px;" type="submit">Acessar Mesas</button>
      </form>
    </div>
  </div>
  <script>
    const PORTAL_KEY = ${safePortalKeyJson};
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-err');
      errBox.style.display = 'none';
      const resp = await fetch('/api/merchant/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-suttap-portal-key': PORTAL_KEY },
        body: JSON.stringify({
          username: document.getElementById('u').value.trim(),
          password: document.getElementById('p').value,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        errBox.textContent = data.error || 'Falha no acesso.';
        errBox.style.display = 'block';
        return;
      }
      window.location.reload();
    });
  </script>`
    : `<header class="topbar">
    <div style="display:flex;align-items:center;gap:12px;">
      <div class="brand-mark">ST</div>
      <div>
        <div id="hdr-biz" style="font-size:15px;font-weight:700;">${escapeHtml(businessName || 'Painel de Mesas')}</div>
        <div style="font-size:11.5px;color:var(--muted);">Operador: ${escapeHtml(displayName)} • Atualização automática</div>
      </div>
    </div>
    <nav class="nav-tabs">
      <button class="nav-tab active" data-tab="salao">Mapa de Mesas</button>
      <button class="nav-tab" data-tab="relatorio">Relatórios</button>
    </nav>
    <div style="display:flex;gap:8px;">
      <button id="btn-refresh" class="btn btn-sm">Atualizar</button>
      <button id="btn-logout" class="btn btn-sm btn-danger">Sair</button>
    </div>
  </header>

  <main class="container">
    <!-- TAB 1: MAPA DE MESAS -->
    <section id="tab-salao" class="section active">
      <div class="kpi-grid">
        <div class="card"><div style="font-size:12px;color:var(--muted);">Mesas Ativas</div><div id="k-total" style="font-size:24px;font-weight:700;">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Mesas em Consumo</div><div id="k-open" style="font-size:24px;font-weight:700;color:var(--amber);">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Total Aberto no Salão</div><div id="k-open-val" style="font-size:24px;font-weight:700;">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Gateway Pix</div><div id="k-gw" style="font-size:18px;font-weight:700;margin-top:4px;">-</div></div>
      </div>

      <div id="pix-warning" class="err-box" style="display:none;">
        Chave Pix ainda não configurada para este estabelecimento. Peça ao suporte SUT Tap para cadastrar sua chave Pix ou token de gateway no painel mestre.
      </div>

      <div id="tables-grid" class="tables-grid"></div>
    </section>

    <!-- TAB 2: RELATÓRIOS -->
    <section id="tab-relatorio" class="section">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
        <div>
          <h2 style="font-size:18px;">Relatório de Vendas por Mesa</h2>
          <p style="font-size:13px;color:var(--muted);">Acompanhe faturamento, ticket médio e histórico de comandas pagas (Pix automático e manual).</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <select id="rep-days" class="select" style="width:160px;">
            <option value="1">Últimas 24h (Hoje)</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30" selected>Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
          </select>
          <button id="btn-export-rep" class="btn">Exportar CSV</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="card"><div style="font-size:12px;color:var(--muted);">Faturamento Pago</div><div id="r-rev" style="font-size:24px;font-weight:700;color:var(--green);">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Comandas Pagas</div><div id="r-count" style="font-size:24px;font-weight:700;">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Ticket Médio</div><div id="r-avg" style="font-size:24px;font-weight:700;">-</div></div>
        <div class="card"><div style="font-size:12px;color:var(--muted);">Em Aberto Agora</div><div id="r-open" style="font-size:24px;font-weight:700;color:var(--amber);">-</div></div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Mesa</th>
              <th>Série NFC</th>
              <th>Status</th>
              <th>Forma</th>
              <th>Valor</th>
              <th>Abertura</th>
              <th>Fechamento</th>
            </tr>
          </thead>
          <tbody id="rep-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <!-- MODAL COMANDA DA MESA -->
  <div id="table-modal" class="modal-backdrop">
    <div class="modal">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <div>
          <h3 id="tm-title" style="font-size:19px;">Mesa</h3>
          <div id="tm-serial" style="font-family:ui-monospace,monospace;font-size:12px;color:var(--muted);"></div>
        </div>
        <button id="tm-close" class="btn btn-sm">Fechar</button>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;background:#0B0C10;border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
        <div>
          <div style="font-size:11.5px;color:var(--muted);">Total vinculado ao Pix NFC desta mesa</div>
          <div id="tm-total" style="font-size:28px;font-weight:800;color:var(--green);">R$ 0,00</div>
        </div>
        <a id="tm-nfc-link" href="#" target="_blank" class="btn btn-sm">Ver Linktree + Pix da Mesa</a>
      </div>

      <form id="add-item-form" style="background:#0B0C10;border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:16px;">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:10px;color:#93C5FD;">+ Lançar Consumo nesta Mesa</div>
        <div style="display:grid;grid-template-columns:1.6fr 0.6fr 0.9fr;gap:8px;margin-bottom:10px;">
          <input id="it-desc" class="input" placeholder="Ex: Picanha na Chapa / Chopp" required />
          <input id="it-qty" type="number" class="input" value="1" min="1" max="99" required />
          <input id="it-price" type="text" class="input" placeholder="Valor (ex: 49,90)" required />
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Adicionar Item e Atualizar Pix da Mesa</button>
      </form>

      <div style="margin-bottom:16px;">
        <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px;text-transform:uppercase;">Itens Lançados</div>
        <div id="tm-items"></div>
      </div>

      <div id="tm-actions" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;border-top:1px solid var(--border);padding-top:14px;">
        <button id="btn-cancel-tab" class="btn btn-danger btn-sm">Cancelar Comanda</button>
        <button id="btn-close-cash" class="btn btn-sm">Recebido Dinheiro/Cartão</button>
        <button id="btn-close-pix" class="btn btn-success">Confirmar Pix Pago &amp; Zerar Mesa</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <script>
    const PORTAL_KEY = ${safePortalKeyJson};
    const STATE = { tables: [], selectedTableId: '', report: null };

    function fmtBrl(cents) {
      return ((Number(cents) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }
    function esc(s) {
      return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    }
    function parsePriceToCents(raw) {
      const clean = String(raw || '').replace(/[R$\\s.]/g, '').replace(',', '.');
      const num = Number(clean);
      if (!Number.isFinite(num) || num <= 0) return 0;
      return Math.round(num * 100);
    }
    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(window.__t);
      window.__t = setTimeout(() => el.classList.remove('show'), 2800);
    }
    async function api(path, opts = {}) {
      const resp = await fetch('/api/merchant/' + path, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          'x-suttap-portal-key': PORTAL_KEY,
          ...(opts.headers || {}),
        },
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.status === 401) { window.location.reload(); throw new Error('Sessão expirada'); }
      if (!resp.ok) throw new Error(data.error || 'Erro na operação');
      return data;
    }

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'relatorio') loadReport();
      });
    });

    document.getElementById('btn-logout').addEventListener('click', async () => {
      await fetch('/api/merchant/logout', { method: 'POST', headers: { 'x-suttap-portal-key': PORTAL_KEY } });
      window.location.reload();
    });
    document.getElementById('btn-refresh').addEventListener('click', () => loadOverview());

    async function loadOverview() {
      const data = await api('overview');
      STATE.tables = data.tables || [];
      document.getElementById('hdr-biz').textContent = data.businessName || 'Painel de Mesas';
      document.getElementById('pix-warning').style.display = data.hasPixKey ? 'none' : 'block';

      const activeTables = STATE.tables.filter((t) => t.active);
      const openTables = activeTables.filter((t) => t.open_tab && Number(t.open_tab.total_cents) > 0);
      const openVal = openTables.reduce((s, t) => s + Number(t.open_tab.total_cents || 0), 0);

      document.getElementById('k-total').textContent = String(activeTables.length);
      document.getElementById('k-open').textContent = String(openTables.length);
      document.getElementById('k-open-val').textContent = fmtBrl(openVal);
      document.getElementById('k-gw').textContent =
        data.pixGateway === 'mercadopago' ? 'Mercado Pago Auto' :
        data.pixGateway === 'asaas' ? 'Asaas Auto' : 'EMV Pix Nativo';

      const grid = document.getElementById('tables-grid');
      if (!activeTables.length) {
        grid.innerHTML = '<div class="card" style="grid-column:1/-1;color:var(--muted);">Nenhuma mesa cadastrada ainda para este estabelecimento.</div>';
      } else {
        grid.innerHTML = activeTables.map((t) => {
          const hasOpen = t.open_tab && Number(t.open_tab.total_cents) > 0;
          const total = hasOpen ? Number(t.open_tab.total_cents) : 0;
          const itemCount = t.open_tab?.items?.length || 0;
          return \`
            <div class="tbl-card \${hasOpen ? 'open' : 'free'}" onclick="openTable('\${esc(t.id)}')">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <div class="tbl-title">\${esc(t.label || ('Mesa ' + t.table_number))}</div>
                <span class="badge \${hasOpen ? 'badge-open' : 'badge-free'}">\${hasOpen ? 'Em Consumo' : 'Livre'}</span>
              </div>
              <div class="tbl-serial">Série: \${esc(t.serial_number)}</div>
              <div class="tbl-amount">\${fmtBrl(total)}</div>
              <div style="font-size:12px;color:var(--muted);">\${hasOpen ? itemCount + ' item(ns) • Pix NFC sincronizado' : 'Toque para abrir consumo'}</div>
            </div>
          \`;
        }).join('');
      }

      if (STATE.selectedTableId && document.getElementById('table-modal').classList.contains('open')) {
        renderSelectedTableModal();
      }
    }

    function renderSelectedTableModal() {
      const t = STATE.tables.find((x) => x.id === STATE.selectedTableId);
      if (!t) return;
      document.getElementById('tm-title').textContent = t.label || ('Mesa ' + t.table_number);
      document.getElementById('tm-serial').textContent = 'Número de Série Imutável: ' + t.serial_number;
      document.getElementById('tm-nfc-link').href = '/t/' + encodeURIComponent(t.serial_number);
      const total = Number(t.open_tab?.total_cents || 0);
      document.getElementById('tm-total').textContent = fmtBrl(total);
      document.getElementById('tm-actions').style.display = t.open_tab ? 'flex' : 'none';

      const items = t.open_tab?.items || [];
      document.getElementById('tm-items').innerHTML = items.length
        ? items.map((it) => \`
            <div class="item-row">
              <div>
                <div style="font-weight:600;">\${it.quantity}× \${esc(it.description)}</div>
                <div style="font-size:11.5px;color:var(--muted);">\${fmtBrl(it.unit_price_cents)} cada • por \${esc(it.added_by || 'operador')}</div>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                <strong>\${fmtBrl(it.subtotal_cents)}</strong>
                <button class="btn btn-sm btn-danger" onclick="removeItem('\${esc(it.id)}')">✕</button>
              </div>
            </div>
          \`).join('')
        : '<div style="font-size:13px;color:var(--muted);padding:10px 0;">Nenhum item lançado nesta mesa.</div>';
    }

    window.openTable = (tableId) => {
      STATE.selectedTableId = tableId;
      renderSelectedTableModal();
      document.getElementById('table-modal').classList.add('open');
      document.getElementById('it-desc').focus();
    };
    document.getElementById('tm-close').addEventListener('click', () => {
      document.getElementById('table-modal').classList.remove('open');
    });

    document.getElementById('add-item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cents = parsePriceToCents(document.getElementById('it-price').value);
      if (cents <= 0) return showToast('Informe um valor válido (ex: 45,00).');
      try {
        await api('tabs/item', {
          method: 'POST',
          body: JSON.stringify({
            tableId: STATE.selectedTableId,
            description: document.getElementById('it-desc').value.trim(),
            quantity: Number(document.getElementById('it-qty').value) || 1,
            unitPriceCents: cents,
          }),
        });
        document.getElementById('it-desc').value = '';
        document.getElementById('it-qty').value = '1';
        document.getElementById('it-price').value = '';
        showToast('Item lançado! Pix NFC desta mesa atualizado.');
        await loadOverview();
      } catch (err) { showToast(err.message); }
    });

    window.removeItem = async (itemId) => {
      try {
        await api('tabs/item', {
          method: 'DELETE',
          body: JSON.stringify({ tableId: STATE.selectedTableId, itemId }),
        });
        showToast('Item removido e Pix atualizado.');
        await loadOverview();
      } catch (err) { showToast(err.message); }
    };

    async function closeSelected(status, paymentMethod) {
      const msg = status === 'cancelled' ? 'Cancelar toda a comanda desta mesa?' : 'Confirmar recebimento e zerar a mesa?';
      if (!confirm(msg)) return;
      try {
        await api('tabs/close', {
          method: 'POST',
          body: JSON.stringify({ tableId: STATE.selectedTableId, status, paymentMethod }),
        });
        document.getElementById('table-modal').classList.remove('open');
        showToast(status === 'paid' ? 'Mesa encerrada e liberada!' : 'Comanda cancelada.');
        await loadOverview();
      } catch (err) { showToast(err.message); }
    }
    document.getElementById('btn-close-pix').addEventListener('click', () => closeSelected('paid', 'pix_manual'));
    document.getElementById('btn-close-cash').addEventListener('click', () => closeSelected('paid', 'card'));
    document.getElementById('btn-cancel-tab').addEventListener('click', () => closeSelected('cancelled', ''));

    // Reports
    async function loadReport() {
      const days = document.getElementById('rep-days').value;
      const { report } = await api('report?days=' + encodeURIComponent(days));
      STATE.report = report;
      document.getElementById('r-rev').textContent = fmtBrl(report.totalRevenueCents);
      document.getElementById('r-count').textContent = String(report.totalPaidTabs);
      document.getElementById('r-avg').textContent = fmtBrl(report.avgTicketCents);
      document.getElementById('r-open').textContent = fmtBrl(report.openAmountCents);

      const mapMethod = { pix_auto: 'Pix Automático', pix_manual: 'Pix Confirmado', card: 'Cartão/Dinheiro', cash: 'Dinheiro' };
      document.getElementById('rep-tbody').innerHTML = (report.tabs || []).map((t) => \`
        <tr>
          <td style="font-weight:600;">\${esc(t.table_label)}</td>
          <td style="font-family:ui-monospace,monospace;font-size:11.5px;">\${esc(t.serial_number)}</td>
          <td><span class="badge \${t.status === 'paid' ? 'badge-paid' : t.status === 'open' ? 'badge-open' : ''}">\${esc(t.status)}</span></td>
          <td>\${esc(mapMethod[t.payment_method] || t.payment_method || '-')}</td>
          <td style="font-weight:600;">\${fmtBrl(t.status === 'paid' ? t.paid_cents : t.total_cents)}</td>
          <td style="font-size:12px;color:var(--muted);">\${t.opened_at ? new Date(t.opened_at).toLocaleString('pt-BR') : '-'}</td>
          <td style="font-size:12px;color:var(--muted);">\${t.closed_at ? new Date(t.closed_at).toLocaleString('pt-BR') : '-'}</td>
        </tr>
      \`).join('') || '<tr><td colspan="7" style="color:var(--muted);">Nenhuma movimentação neste período.</td></tr>';
    }

    document.getElementById('rep-days').addEventListener('change', loadReport);
    document.getElementById('btn-export-rep').addEventListener('click', () => {
      const tabs = STATE.report?.tabs || [];
      if (!tabs.length) return showToast('Sem registros para exportar.');
      const header = 'mesa,serial,status,metodo,valor_brl,abertura,fechamento\\n';
      const rows = tabs.map((t) =>
        \`"\${(t.table_label || '').replace(/"/g,'""')}",\${t.serial_number},\${t.status},\${t.payment_method || ''},\${((t.status === 'paid' ? t.paid_cents : t.total_cents) / 100).toFixed(2)},\${t.opened_at || ''},\${t.closed_at || ''}\`
      ).join('\\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'relatorio-mesas-suttap.csv';
      a.click();
    });

    loadOverview().catch((err) => showToast(err.message));
    setInterval(() => {
      if (document.visibilityState === 'visible') loadOverview().catch(() => {});
    }, 10000);
  </script>`
}
</body>
</html>`;
}
