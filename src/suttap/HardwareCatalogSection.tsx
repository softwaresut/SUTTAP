import { useEffect, useRef } from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';
import { formatBRL, MODULAR_BASE_FAMILIES, SUT_KEY_SPECS } from './data';

interface HardwareCatalogSectionProps {
  onSimulateBase: (familyId: string) => void;
  onQuoteKeychain: () => void;
}

const DEMO_VIDEOS = [
  {
    id: 'nfc-tap',
    title: 'Aproximou o celular, abriu o Hub na hora',
    caption:
      'Animação 3D feita no arquivo real da base SUT Monolith: mostra a leitura NFC e a abertura direta da página de links, Wi-Fi e Pix sem baixar aplicativo.',
    src: '/suttap-media/videos/suttap-nfc-tap-demo.mp4',
    poster: '/suttap-media/bases/04_sut_monolith.jpg',
  },
  {
    id: 'magsafe-charge',
    title: 'Carregamento MagSafe 15W deitado na horizontal',
    caption:
      'Animação 3D da base SUT Charge Solo: o aparelho apoia na rampa lisa, desliza até travar no gancho inferior e deixa sua escultura 3D sempre visível acima.',
    src: '/suttap-media/videos/suttap-magsafe-demo.mp4',
    poster: '/suttap-media/bases/05_sut_charge_solo.jpg',
  },
];

function AutoPlayDemoVideo({ src, poster, title }: { src: string; poster: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const vid = ref.current;
    if (!vid) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(vid);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={title}
      muted
      loop
      playsInline
      preload="metadata"
      className="w-full h-full object-cover"
    />
  );
}

export function HardwareCatalogSection({
  onSimulateBase,
  onQuoteKeychain,
}: HardwareCatalogSectionProps) {
  const altars = MODULAR_BASE_FAMILIES.filter((f) => f.line === 'altar');
  const chargers = MODULAR_BASE_FAMILIES.filter((f) => f.line === 'charge');

  return (
    <section
      id="catalogo-bases"
      className="py-16 sm:py-20 lg:py-24 bg-[#0E0F12] text-[#F4F2ED] border-t border-white/[0.08]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header */}
        <div className="max-w-2xl space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.025em] text-[#F4F2ED]">
            Seis formatos de base, quatro tamanhos e a sua marca em 3D no topo.
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Você escolhe o modelo e o tamanho (P, M, G ou GG) que combinam com a sua mesa ou balcão.
            No topo de cada peça parafusamos por dentro a logo ou o mascote da sua empresa em 3D,
            sem cola aparente e sem adesivo.
          </p>
        </div>

        {/* Linha 1: Bases de Mesa e Balcão */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
              Bases de mesa e balcão com NFC
            </h3>
            <span className="text-xs text-zinc-400">
              Tamanhos P, M, G e GG em PETG com chip NTAG213 selado
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {altars.map((item) => {
              const minBuy = item.sizes[0].buyPrice;
              const minRent = item.sizes[0].rentMonthly;
              return (
                <article
                  key={item.id}
                  className="rounded-xl bg-[#15171C] border border-white/[0.08] hover:border-white/20 transition-colors overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-[#0E0F12] overflow-hidden">
                      <img
                        src={item.image}
                        alt={`${item.name}: ${item.tagline}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-[#F4F2ED]">
                          {item.name}
                        </h4>
                        <span className="text-[11px] font-mono text-zinc-400">P a GG</span>
                      </div>
                      <p className="text-xs text-zinc-200 font-medium">{item.tagline}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{item.idealFor}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-white/[0.08] space-y-3">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-zinc-400">Compra única</span>
                        <span className="font-semibold text-[#F4F2ED] tabular-nums">
                          desde {formatBRL(minBuy)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-zinc-400">Assinatura</span>
                        <span className="font-semibold text-[#93C5FD] tabular-nums">
                          desde {formatBRL(minRent)}/mês
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSimulateBase(item.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-md bg-white/[0.06] hover:bg-[#2563EB] active:translate-y-px text-[#F4F2ED] text-xs font-semibold transition-all"
                    >
                      <span>Simular {item.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Linha 2: Carregadores MagSafe 15W */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
              Linha Charge: carregamento sem fio MagSafe 15W + NFC
            </h3>
            <span className="text-xs text-zinc-400">
              Somente indução vedada contra líquidos — liga na tomada ou em kit power bank sob a mesa
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {chargers.map((item) => {
              const minBuy = item.sizes[0].buyPrice;
              const minRent = item.sizes[0].rentMonthly;
              return (
                <article
                  key={item.id}
                  className={`rounded-xl overflow-hidden border grid grid-cols-1 sm:grid-cols-12 transition-colors ${
                    item.featured
                      ? 'bg-[#171B24] border-[#3B82F6]/45'
                      : 'bg-[#15171C] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="sm:col-span-5 relative bg-[#0E0F12] min-h-[210px]">
                    <img
                      src={item.image}
                      alt={`${item.name}: ${item.tagline}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-xl font-bold text-[#F4F2ED]">
                          {item.name}
                        </h4>
                        {item.badge && (
                          <span className="text-[11px] font-semibold text-[#93C5FD]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-zinc-200">{item.tagline}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{item.idealFor}</p>
                      <p className="text-[11px] text-zinc-400 pt-1">{item.hardwareTag}</p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                      <div className="flex items-baseline justify-between gap-4 text-xs">
                        <div>
                          <span className="block text-zinc-400">Compra única (tomada)</span>
                          <strong className="font-display text-base font-bold text-[#F4F2ED] tabular-nums">
                            {formatBRL(minBuy)}
                          </strong>
                        </div>
                        <div className="text-right">
                          <span className="block text-zinc-400">Assinatura (tomada)</span>
                          <strong className="font-display text-base font-bold text-[#93C5FD] tabular-nums">
                            {formatBRL(minRent)}/mês
                          </strong>
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Para mesas sem tomada, adicione o Kit Bateria Portátil (rodízio 2× power banks) no simulador abaixo.
                      </p>

                      <button
                        type="button"
                        onClick={() => onSimulateBase(item.id)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md font-display text-xs font-semibold tracking-tight active:translate-y-px transition-all ${
                          item.featured
                            ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                            : 'bg-white/[0.08] hover:bg-[#2563EB] text-white'
                        }`}
                      >
                        <span>Simular {item.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* SUT Key + Nota Honesta sobre Simulações */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2">
          <div className="lg:col-span-7 rounded-xl bg-[#15171C] border border-white/[0.08] p-5 flex flex-col sm:flex-row items-center gap-5">
            <img
              src={SUT_KEY_SPECS.image}
              alt="Chaveiro NFC SUT Key"
              loading="lazy"
              decoding="async"
              className="w-28 h-24 rounded-lg object-cover bg-[#0E0F12] border border-white/10 shrink-0"
            />
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#F4F2ED]">
                <KeyRound className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>{SUT_KEY_SPECS.name}</span>
              </div>
              <p className="text-xs text-zinc-400">{SUT_KEY_SPECS.variants}</p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 pt-0.5 text-[11px] text-zinc-300 tabular-nums">
                {SUT_KEY_SPECS.tiers.map((t) => (
                  <span key={t.label}>
                    <strong className="text-white">{t.label}:</strong> {t.price}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={onQuoteKeychain}
              className="px-4 py-2.5 rounded-md bg-white/[0.08] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors shrink-0"
            >
              Orçar lote
            </button>
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-center">
            <p className="text-xs text-zinc-300 leading-relaxed">
              <strong className="text-[#F4F2ED]">Sobre as imagens acima:</strong> as bases seguem a
              geometria real dos nossos moldes em PETG, com logos fictícias aplicadas para mostrar
              como cada formato fica no balcão. No seu pedido, modelamos a sua marca e enviamos a
              prévia 3D no WhatsApp antes de imprimir.
            </p>
          </div>
        </div>

        {/* Animações 3D de Funcionamento (NFC + MagSafe 15W) */}
        <div className="space-y-6 pt-8 border-t border-white/[0.08]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
              Como funciona o toque NFC e o encaixe no carregador
            </h3>
            <span className="text-xs text-zinc-400">
              Animações 3D feitas sobre os arquivos reais das bases
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {DEMO_VIDEOS.map(({ id, title, caption, src, poster }) => (
              <article
                key={id}
                className="rounded-xl overflow-hidden bg-[#15171C] border border-white/[0.08] flex flex-col"
              >
                <div className="relative aspect-video bg-[#0E0F12] overflow-hidden">
                  <AutoPlayDemoVideo src={src} poster={poster} title={title} />
                </div>
                <div className="p-5 space-y-1.5">
                  <h4 className="font-display text-base font-bold text-[#F4F2ED]">{title}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{caption}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
