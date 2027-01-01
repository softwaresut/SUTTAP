import { useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';

interface LiveHubTier {
  id: 'starter' | 'exclusive';
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  updatesQuota: string;
  summary: string;
  slug: string;
  displayUrl: string;
  highlights: string[];
  featured?: boolean;
}

const LIVE_TIERS: LiveHubTier[] = [
  {
    id: 'starter',
    name: 'Modelo Starter',
    monthlyPrice: 'R$ 19,90/mês',
    annualPrice: 'R$ 199,00/ano',
    updatesQuota: 'Até 2 ajustes por mês feitos pela nossa equipe',
    summary: 'Visual limpo e direto com os links essenciais do dia a dia.',
    slug: 'sut-starter',
    displayUrl: 'suttap.com/nfc/sut-starter',
    highlights: [
      'Logo, cores da marca e fundo claro ou escuro',
      'WhatsApp, Instagram, Google Avaliações e Pix em 1 toque',
      'Tela de Wi-Fi com QR Code e arquivo de conexão rápida para iPhone',
      'Contagem separada de acessos via NFC e QR Code',
    ],
  },
  {
    id: 'exclusive',
    name: 'Modelo Exclusive',
    monthlyPrice: 'R$ 39,90/mês',
    annualPrice: 'R$ 399,00/ano',
    updatesQuota: 'Até 6 ajustes por mês feitos pela nossa equipe',
    summary:
      'Vídeo em loop no fundo, música ambiente opcional, cartões translúcidos e página sem marca da SUT.',
    slug: 'sut-exclusive',
    displayUrl: 'suttap.com/nfc/sut-exclusive',
    featured: true,
    highlights: [
      'Vídeo em loop no fundo com leitura confortável no celular',
      'Trilha ou som ambiente opcional com botão Ouvir e Pausar',
      'Atalhos rápidos no topo, banner com foto e miniaturas nos botões',
      'Selo Verificado, horário "Aberto agora", salvar contato e marca própria',
    ],
  },
];

function RealisticPhoneFrame({
  tier,
  billingCycle,
}: {
  tier: LiveHubTier;
  billingCycle: 'monthly' | 'annual';
}) {
  const embedSrc = `/nfc/${tier.slug}?embed=1`;
  const fullUrl = `https://suttap.com/nfc/${tier.slug}`;
  const displayPrice = billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full max-w-[384px] mb-5 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-between gap-2">
          <span className="font-display text-lg font-bold text-[#F4F2ED]">{tier.name}</span>
          <span
            className={`font-display text-sm font-bold tabular-nums ${
              tier.featured ? 'text-[#60A5FA]' : 'text-zinc-300'
            }`}
          >
            {displayPrice}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-zinc-300 leading-relaxed">{tier.summary}</p>
        <p className="mt-1 text-[11px] text-zinc-400">{tier.updatesQuota}</p>
      </div>

      {/* iPhone Proportions Chassis */}
      <div
        className={`relative w-full max-w-[384px] rounded-[50px] p-[6px] ${
          tier.featured
            ? 'bg-gradient-to-b from-zinc-400 via-zinc-700 to-zinc-800 shadow-[0_32px_80px_-24px_rgba(37,99,235,0.35)]'
            : 'bg-gradient-to-b from-zinc-600 via-zinc-700 to-zinc-800 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.85)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute -left-[2px] top-24 w-[2.5px] h-7 rounded-l bg-zinc-500/80"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[2px] top-36 w-[2.5px] h-11 rounded-l bg-zinc-500/80"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[2px] top-52 w-[2.5px] h-11 rounded-l bg-zinc-500/80"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[2px] top-36 w-[2.5px] h-16 rounded-r bg-zinc-500/80"
        />

        <div className="relative rounded-[44px] bg-[#08090C] border border-black overflow-hidden flex flex-col">
          <div className="px-6 pt-2.5 pb-1.5 bg-[#0E0F12] flex items-center justify-between shrink-0">
            <span className="text-[11px] font-bold text-zinc-300 tabular-nums">9:41</span>
            <div className="w-[96px] h-[22px] rounded-full bg-black border border-zinc-800 flex items-center justify-end pr-2">
              <span className="w-2 h-2 rounded-full bg-zinc-700" />
            </div>
            <span className="text-[11px] font-bold text-zinc-300">5G</span>
          </div>

          <div className="px-5 pb-1.5 bg-[#0E0F12] border-b border-white/[0.08] shrink-0">
            <div className="px-3 py-0.5 rounded-full bg-white/[0.06] text-center">
              <span className="text-[10px] font-mono text-zinc-300 truncate block">
                {tier.displayUrl}
              </span>
            </div>
          </div>

          <div className="relative w-full h-[580px] sm:h-[640px] bg-[#0E0F12]">
            <iframe
              src={embedSrc}
              title={`Demonstração ao vivo: ${tier.name}`}
              loading="lazy"
              className="w-full h-full border-0 block"
            />
          </div>

          <div className="py-2 bg-[#0E0F12] flex justify-center shrink-0">
            <span className="w-32 h-1 rounded-full bg-white/30" />
          </div>
        </div>
      </div>

      <div className="w-full max-w-[384px] mt-5 space-y-2.5">
        <ul className="space-y-1.5 text-xs text-zinc-300">
          {tier.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#3B82F6] shrink-0 mt-0.5" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:text-white transition-colors"
          >
            <span>Abrir {tier.name} em tela cheia</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}

export function HubInteractiveSection() {
  const [mobileTier, setMobileTier] = useState<'starter' | 'exclusive'>('exclusive');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  return (
    <section
      id="hub-digital"
      className="py-16 sm:py-20 lg:py-24 bg-[#121419] text-[#F4F2ED] border-t border-white/[0.08]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl mx-auto text-center space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#F4F2ED]">
            Teste os dois modelos do Hub direto aqui na tela.
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Clique nos botões dentro dos celulares abaixo: teste o botão{' '}
            <strong className="text-white">Ouvir</strong> no Exclusive, abra o modal de{' '}
            <strong className="text-white">Wi-Fi</strong> e veja na prática. Você paga uma única
            mensalidade de Hub para a loja inteira, mesmo que tenha 20 mesas.
          </p>

          <div className="inline-flex p-1 rounded-lg bg-white/[0.05] border border-white/10">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-[#F4F2ED] text-[#111317]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Mensal (sem fidelidade)
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                billingCycle === 'annual'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Anual (2 meses grátis)
            </button>
          </div>
        </div>

        {/* Mobile Switcher */}
        <div className="flex lg:hidden justify-center">
          <div className="inline-flex p-1 rounded-lg bg-white/[0.05] border border-white/10">
            {LIVE_TIERS.map((t) => {
              const active = mobileTier === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMobileTier(t.id)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                    active ? 'bg-[#2563EB] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.id === 'exclusive' ? 'Exclusive' : 'Starter'} (
                  {(billingCycle === 'annual' ? t.annualPrice : t.monthlyPrice).replace('/mês', '')})
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-10 items-start justify-items-center">
          {LIVE_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`w-full ${mobileTier === tier.id ? 'block' : 'hidden lg:block'}`}
            >
              <RealisticPhoneFrame tier={tier} billingCycle={billingCycle} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
