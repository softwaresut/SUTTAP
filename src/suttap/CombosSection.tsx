import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ShieldCheck } from 'lucide-react';
import { trackEvent } from '../config/contact';
import {
  type BaseSizeKey,
  buildSimulatorWhatsAppUrl,
  CHARGE_POWER_OPTIONS,
  type ChargePowerOptionId,
  CUSTOM_MODELING_TIERS,
  formatBRL,
  MODULAR_BASE_FAMILIES,
  SUTTAP_COMBOS,
  SUTTAP_HUB_PLANS,
} from './data';

interface CombosSectionProps {
  selectedBaseId: string;
  onSelectCombo: (comboName: string) => void;
}

const PRESET_QTYS = [1, 5, 10, 20];

export function CombosSection({ selectedBaseId, onSelectCombo }: CombosSectionProps) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  const [simFamilyId, setSimFamilyId] = useState<string>(selectedBaseId || 'crown');
  const [simSize, setSimSize] = useState<BaseSizeKey>('M');
  const [simQty, setSimQty] = useState<number>(10);
  const [simHub, setSimHub] = useState<'salao' | 'exclusive' | 'starter' | 'none'>('exclusive');
  const [simPower, setSimPower] = useState<ChargePowerOptionId>('outlet');
  const [simMode, setSimMode] = useState<'rent' | 'buy'>('rent');

  useEffect(() => {
    if (selectedBaseId) {
      setSimFamilyId(selectedBaseId);
    }
  }, [selectedBaseId]);

  const activeFamily =
    MODULAR_BASE_FAMILIES.find((f) => f.id === simFamilyId) || MODULAR_BASE_FAMILIES[0];
  const activeSizeObj =
    activeFamily.sizes.find((s) => s.size === simSize) || activeFamily.sizes[1];
  const isChargeLine = activeFamily.line === 'charge';
  const activePowerObj =
    (isChargeLine
      ? CHARGE_POWER_OPTIONS.find((p) => p.id === simPower)
      : CHARGE_POWER_OPTIONS[0]) || CHARGE_POWER_OPTIONS[0];

  const hubMonthly =
    simHub === 'salao'
      ? 89.9
      : simHub === 'exclusive'
        ? 39.9
        : simHub === 'starter'
          ? 19.9
          : 0;
  const hubLabel =
    simHub === 'salao'
      ? 'Salão & Mesas com Pix (R$ 89,90/mês)'
      : simHub === 'exclusive'
        ? 'Hub Exclusive (R$ 39,90/mês)'
        : simHub === 'starter'
          ? 'Hub Starter (R$ 19,90/mês)'
          : 'Sem Hub (link próprio do cliente)';

  const unitRentTotal = activeSizeObj.rentMonthly + activePowerObj.rentAddPerBase;
  const unitBuyTotal = activeSizeObj.buyPrice + activePowerObj.buyAddPerBase;
  const totalRentBases = unitRentTotal * simQty;
  const totalRentAll = totalRentBases + hubMonthly;
  const totalBuyBases = unitBuyTotal * simQty;

  const estimateSummary =
    simMode === 'rent'
      ? `${formatBRL(totalRentAll)}/mês (${simQty}× ${formatBRL(unitRentTotal)} + ${hubLabel})`
      : `${formatBRL(totalBuyBases)} no hardware${hubMonthly > 0 ? ` + ${hubLabel}` : ''}`;

  function handleSendSimulatorWhatsApp() {
    trackEvent('suttap_simulator_whatsapp', {
      family: activeFamily.id,
      size: simSize,
      qty: simQty,
      mode: simMode,
      hub: simHub,
      power: activePowerObj.id,
    });
    const url = buildSimulatorWhatsAppUrl({
      baseName: activeFamily.name,
      size: simSize,
      dimensions: activeSizeObj.dimensions,
      qty: simQty,
      mode: simMode,
      hubLabel,
      powerLabel: isChargeLine ? activePowerObj.name : undefined,
      estimateSummary,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleSendSimulatorToForm() {
    const label = `${simQty}× ${activeFamily.name} (${simSize}): ${
      simMode === 'rent' ? `Assinatura ${formatBRL(totalRentAll)}/mês` : `Compra ${formatBRL(totalBuyBases)}`
    }`;
    onSelectCombo(label);
    const el = document.getElementById('contato');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section id="simulador" className="py-16 sm:py-20 lg:py-24 bg-[#F4F2ED] text-[#111317]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Part 1: Compra Direta vs Assinatura Mensal (flat editorial columns, no pill bloat) */}
        <div className="space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#111317]">
              Você pode comprar as peças ou assinar por mês.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-zinc-600 leading-relaxed">
              Escolha o formato que pesa menos no caixa para equipar 1 balcão ou o salão inteiro.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#1D4ED8]/35 bg-[#FFFFFF] p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E7E3DA]">
                <h3 className="font-display text-xl font-bold text-[#111317]">
                  Assinatura Mensal (Locação)
                </h3>
                <span className="font-display text-sm font-bold text-[#1D4ED8] tabular-nums">
                  desde R$ 9,90/mês por base
                </span>
              </div>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Para restaurantes, bares e salões que querem colocar em todas as mesas sem travar
                capital de giro.
              </p>
              <ul className="space-y-2.5 text-sm text-zinc-700">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    Entrada baixa: você paga a personalização da sua escultura 3D mais a mensalidade
                    de cada base.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    Troca sem custo em caso de defeito técnico no carregador, no chip NFC ou nas
                    power banks do kit portátil enquanto durar a assinatura.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    Se mudar a logo da loja, trocamos apenas a peça parafusada no topo sem trocar as
                    bases.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    Permanência mínima de 6 meses nas bases (12 meses quando incluir kit de baterias
                    portáteis em rodízio).
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E7E3DA]">
                <h3 className="font-display text-xl font-bold text-[#111317]">Compra Direta</h3>
                <span className="font-display text-sm font-bold text-zinc-700 tabular-nums">
                  desde R$ 49,90 por base
                </span>
              </div>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Para quem prefere pagar uma única vez e ficar com as peças como patrimônio da loja.
              </p>
              <ul className="space-y-2.5 text-sm text-zinc-700">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                  <span>
                    Bases, carregadores MagSafe e esculturas 3D são 100% seus, sem aluguel mensal.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                  <span>Descontos progressivos em pedidos a partir de 6 unidades.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                  <span>
                    Você decide se assina o Hub SUT Tap (Starter R$ 19,90, Exclusive R$ 39,90 ou
                    Salão &amp; Mesas com Pix R$ 89,90/mês) ou aponta direto para um link seu.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                  <span>Garantia legal de 90 dias. Sinal de 50% na aprovação 3D e 50% na entrega.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Part 2: Simulador Aberto (Zero nested card-in-card!) */}
        <div className="pt-12 border-t border-[#DCD8CE] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl">
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#111317]">
                Simulador rápido para suas mesas
              </h3>
              <p className="mt-1.5 text-sm text-zinc-600">
                Monte sua combinação, veja o valor na hora e mande o resumo pronto no WhatsApp.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-[#E7E3DA] self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setSimMode('rent')}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  simMode === 'rent'
                    ? 'bg-[#111317] text-white'
                    : 'text-zinc-700 hover:text-[#111317]'
                }`}
              >
                Assinatura Mensal
              </button>
              <button
                type="button"
                onClick={() => setSimMode('buy')}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  simMode === 'buy'
                    ? 'bg-white text-[#111317]'
                    : 'text-zinc-700 hover:text-[#111317]'
                }`}
              >
                Compra Direta
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Controls — Open directly on stone ground */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="block text-xs font-semibold text-zinc-700 mb-2.5">
                  1. Modelo da base
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {MODULAR_BASE_FAMILIES.map((f) => {
                    const active = simFamilyId === f.id;
                    const price =
                      simMode === 'rent'
                        ? `${formatBRL(f.sizes.find((s) => s.size === simSize)?.rentMonthly ?? f.sizes[0].rentMonthly)}/mês`
                        : formatBRL(f.sizes.find((s) => s.size === simSize)?.buyPrice ?? f.sizes[0].buyPrice);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSimFamilyId(f.id)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#1D4ED8] bg-white text-[#111317]'
                            : 'border-[#DCD8CE] bg-transparent text-zinc-700 hover:bg-white/60'
                        }`}
                      >
                        <div className="font-display text-xs font-bold">{f.name}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">{price}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <span className="block text-xs font-semibold text-zinc-700 mb-2.5">
                    2. Tamanho ({activeSizeObj.dimensions})
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {activeFamily.sizes.map((s) => {
                      const active = simSize === s.size;
                      return (
                        <button
                          key={s.size}
                          type="button"
                          onClick={() => setSimSize(s.size)}
                          className={`py-2.5 rounded-md border text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#111317] bg-[#111317] text-white'
                              : 'border-[#DCD8CE] bg-white/70 text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          {s.size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sim-qty-input"
                    className="block text-xs font-semibold text-zinc-700 mb-2.5"
                  >
                    3. Quantidade de mesas ou peças
                  </label>
                  <div className="flex items-center gap-2">
                    {PRESET_QTYS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setSimQty(q)}
                        className={`px-3 py-2.5 rounded-md border text-xs font-bold tabular-nums transition-colors ${
                          simQty === q
                            ? 'border-[#111317] bg-[#111317] text-white'
                            : 'border-[#DCD8CE] bg-white/70 text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                    <input
                      id="sim-qty-input"
                      type="number"
                      min={1}
                      max={200}
                      value={simQty}
                      onChange={(e) => setSimQty(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                      aria-label="Quantidade personalizada"
                      className="w-16 px-2.5 py-2 rounded-md border border-[#C9C4B8] bg-white text-xs font-bold text-center tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-zinc-700 mb-2.5">
                  4. Plano do Hub Digital (valor único para o salão inteiro)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'salao' as const, title: 'Salão & Mesas (Pix)', sub: 'R$ 89,90/mês • Painel + até 40 mesas' },
                    { id: 'exclusive' as const, title: 'Exclusive', sub: 'R$ 39,90/mês • Vídeo + Som' },
                    { id: 'starter' as const, title: 'Starter', sub: 'R$ 19,90/mês • Essencial' },
                    { id: 'none' as const, title: 'Sem Hub', sub: 'Link próprio da loja' },
                  ].map((opt) => {
                    const active = simHub === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSimHub(opt.id)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#1D4ED8] bg-white text-[#111317]'
                            : 'border-[#DCD8CE] bg-transparent text-zinc-700 hover:bg-white/60'
                        }`}
                      >
                        <div className="font-display text-xs font-bold">{opt.title}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isChargeLine && (
                <div>
                  <span className="block text-xs font-semibold text-zinc-700 mb-2.5">
                    5. Alimentação da Linha Charge (tomada ou kit bateria sem fio sob a mesa)
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {CHARGE_POWER_OPTIONS.map((opt) => {
                      const active = simPower === opt.id;
                      const addLabel =
                        opt.id === 'outlet'
                          ? 'Incluso (usa tomada)'
                          : simMode === 'rent'
                            ? `+ ${formatBRL(opt.rentAddPerBase)}/mês por mesa`
                            : `+ ${formatBRL(opt.buyAddPerBase)} por mesa`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSimPower(opt.id)}
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            active
                              ? 'border-[#1D4ED8] bg-white text-[#111317]'
                              : 'border-[#DCD8CE] bg-transparent text-zinc-700 hover:bg-white/60'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-display text-xs font-bold">{opt.name}</span>
                            <span className="text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                              {addLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                            {opt.detail}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Result Panel — Single clean dark slate receipt */}
            <div className="lg:col-span-5 rounded-xl bg-[#111317] text-[#F4F2ED] p-6 sm:p-7 space-y-6">
              <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
                <img
                  src={activeFamily.image}
                  alt={activeFamily.name}
                  className="w-16 h-12 rounded-md object-cover bg-[#0E0F12] shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-[#F4F2ED] truncate">
                    {simQty}× {activeFamily.name} ({simSize})
                  </div>
                  <div className="text-xs text-zinc-400">{activeSizeObj.dimensions}</div>
                </div>
              </div>

              {simMode === 'rent' ? (
                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-zinc-400">Estimativa mensal (bases + Hub)</span>
                    <div className="font-display text-3xl font-bold text-[#F4F2ED] tabular-nums mt-1">
                      {formatBRL(totalRentAll)}
                      <span className="text-sm font-normal text-zinc-400">/mês</span>
                    </div>
                  </div>
                  <dl className="text-xs text-zinc-300 space-y-1.5 pt-3 border-t border-white/10">
                    <div className="flex justify-between gap-2">
                      <dt>{simQty}× base ({formatBRL(activeSizeObj.rentMonthly)}/mês)</dt>
                      <dd className="font-semibold tabular-nums">
                        {formatBRL(activeSizeObj.rentMonthly * simQty)}/mês
                      </dd>
                    </div>
                    {isChargeLine && activePowerObj.rentAddPerBase > 0 && (
                      <div className="flex justify-between gap-2">
                        <dt>
                          {simQty}× {activePowerObj.name.split(' (')[0]}
                        </dt>
                        <dd className="font-semibold tabular-nums">
                          + {formatBRL(activePowerObj.rentAddPerBase * simQty)}/mês
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt>{hubLabel.split(' (')[0]}</dt>
                      <dd className="font-semibold tabular-nums">{formatBRL(hubMonthly)}/mês</dd>
                    </div>
                  </dl>
                  <p className="text-[11px] text-zinc-400">
                    Na compra direta estas bases sairiam por{' '}
                    <strong className="text-zinc-200 tabular-nums">{formatBRL(totalBuyBases)}</strong> à vista.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-zinc-400">Compra única das bases</span>
                    <div className="font-display text-3xl font-bold text-[#F4F2ED] tabular-nums mt-1">
                      {formatBRL(totalBuyBases)}
                    </div>
                  </div>
                  <dl className="text-xs text-zinc-300 space-y-1.5 pt-3 border-t border-white/10">
                    <div className="flex justify-between gap-2">
                      <dt>{simQty}× base ({formatBRL(activeSizeObj.buyPrice)} un.)</dt>
                      <dd className="font-semibold tabular-nums">
                        {formatBRL(activeSizeObj.buyPrice * simQty)}
                      </dd>
                    </div>
                    {isChargeLine && activePowerObj.buyAddPerBase > 0 && (
                      <div className="flex justify-between gap-2">
                        <dt>
                          {simQty}× {activePowerObj.name.split(' (')[0]}
                        </dt>
                        <dd className="font-semibold tabular-nums">
                          + {formatBRL(activePowerObj.buyAddPerBase * simQty)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt>{hubLabel.split(' (')[0]}</dt>
                      <dd className="font-semibold tabular-nums">
                        {hubMonthly > 0 ? `+ ${formatBRL(hubMonthly)}/mês` : 'R$ 0,00'}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-[11px] text-zinc-400">
                    Na assinatura mensal este mesmo kit fica em{' '}
                    <strong className="text-[#93C5FD] tabular-nums">{formatBRL(totalRentAll)}/mês</strong>.
                  </p>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSendSimulatorWhatsApp}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-px text-white font-display text-sm font-semibold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
                >
                  <span>Mandar simulação no WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSendSimulatorToForm}
                  className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md border border-white/15 hover:border-white/30 text-zinc-300 hover:text-white text-xs font-medium transition-colors"
                >
                  Usar no formulário abaixo
                </button>
              </div>

              <p className="text-[11px] text-zinc-400 leading-relaxed flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <span>
                  A modelagem 3D da sua logo ou mascote é orçada à parte conforme complexidade e
                  aprovada no WhatsApp antes da impressão.
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Part 3: Combos Prontos */}
        <div id="combos" className="pt-12 border-t border-[#DCD8CE] space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111317]">
                Combos fechados para balcão e salão
              </h3>
              <p className="mt-1.5 text-sm text-zinc-600">
                Compra única das peças físicas somada à assinatura fixa do Hub para toda a loja.
              </p>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-[#E7E3DA] self-start md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-[#111317]'
                    : 'text-zinc-700 hover:text-[#111317]'
                }`}
              >
                Hub Mensal
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  billingCycle === 'annual'
                    ? 'bg-[#111317] text-white'
                    : 'text-zinc-700 hover:text-[#111317]'
                }`}
              >
                Hub Anual (2 meses grátis)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 rounded-xl border border-[#DFDBD2] divide-y lg:divide-y-0 lg:divide-x divide-[#DFDBD2] overflow-hidden bg-white">
            {SUTTAP_COMBOS.map((combo) => (
              <div
                key={combo.id}
                className={`p-6 sm:p-8 flex flex-col justify-between ${
                  combo.featured ? 'bg-[#FAF9F6]' : 'bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 min-h-[24px]">
                    <span className="font-display text-sm font-bold text-[#111317]">
                      {combo.name}
                    </span>
                    {combo.badge && (
                      <span className="px-2.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px] font-bold whitespace-nowrap">
                        {combo.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 pb-4 border-b border-[#E7E3DA]">
                    <div className="font-display text-3xl font-bold text-[#111317] tabular-nums">
                      {combo.hardwarePrice}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#1D4ED8]">
                      {billingCycle === 'annual' ? combo.annualHub : combo.monthlyHub}
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-zinc-600 leading-relaxed">{combo.summary}</p>

                  <ul className="mt-5 space-y-2.5 text-sm text-zinc-800">
                    {combo.includes.map((inc) => (
                      <li key={inc} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-5 border-t border-[#E7E3DA]">
                  <a
                    href="#contato"
                    onClick={() =>
                      onSelectCombo(
                        `${combo.name} (${combo.hardwarePrice} ${
                          billingCycle === 'annual' ? combo.annualHub : combo.monthlyHub
                        })`,
                      )
                    }
                    className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md font-display text-sm font-semibold active:translate-y-px transition-all whitespace-nowrap ${
                      combo.featured
                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                        : 'bg-[#111317] hover:bg-[#2563EB] text-white'
                    }`}
                  >
                    <span>Pedir {combo.name}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Hub Plans (3 tiers: Starter, Exclusive, Salão & Mesas) */}
          <div className="space-y-4 pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[#111317]">
                Planos do SUT Tap Hub (valor fixo para o estabelecimento)
              </h4>
              <span className="text-xs text-zinc-500">
                {billingCycle === 'annual' ? 'Valores com desconto no plano anual' : 'Valores no plano mensal'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SUTTAP_HUB_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-lg border p-5 flex flex-col justify-between gap-3 ${
                    plan.id === 'salao'
                      ? 'border-[#1D4ED8]/45 bg-[#FAF9F6]'
                      : 'border-[#DFDBD2] bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#111317]">
                          {plan.name}
                        </span>
                        {plan.badge && (
                          <span className="px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[10px] font-bold">
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <span className="font-display text-sm font-bold text-[#1D4ED8] tabular-nums shrink-0">
                        {billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{plan.summary}</p>
                  </div>
                  <div className="pt-2 border-t border-[#E7E3DA] flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-zinc-700">{plan.updatesQuota}</span>
                    {billingCycle === 'annual' && (
                      <span className="text-[#1D4ED8] font-semibold shrink-0">
                        {plan.annualSavings}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Modelagem 3D + Kits de Energia Portátil */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            <div className="lg:col-span-5 space-y-3">
              <h4 className="font-display text-sm font-bold text-[#111317]">
                Modelagem 3D da logo (taxa única)
              </h4>
              <div className="rounded-lg border border-[#DFDBD2] divide-y divide-[#E7E3DA] bg-white">
                {CUSTOM_MODELING_TIERS.map((tier) => (
                  <div key={tier.title} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#111317]">
                        {tier.title}
                      </span>
                      <span className="font-display text-xs font-bold text-[#1D4ED8] tabular-nums shrink-0">
                        {tier.price}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{tier.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h4 className="font-display text-sm font-bold text-[#111317]">
                Kits de Energia Portátil para mesas sem tomada (opcional na Linha Charge)
              </h4>
              <div className="rounded-lg border border-[#DFDBD2] divide-y divide-[#E7E3DA] bg-white">
                {CHARGE_POWER_OPTIONS.filter((o) => o.id !== 'outlet').map((opt) => (
                  <div key={opt.id} className="p-4 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#111317]">
                        {opt.name}
                      </span>
                      <span className="font-display text-xs font-bold text-[#1D4ED8] tabular-nums">
                        +{formatBRL(opt.rentAddPerBase)}/mês ou +{formatBRL(opt.buyAddPerBase)} compra
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-relaxed">{opt.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[#DCD8CE] pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-zinc-700">
              <strong className="text-[#111317]">Quem já usa o Kit PDV GESTCOMP:</strong>{' '}
              integramos o catálogo online da sua loja direto no botão principal do display NFC com
              condição de balcão.
            </p>
            <a
              href="https://www.gestcomp.app/#kit-completo"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-[#111317] shrink-0"
            >
              <span>Ver Kit PDV</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
