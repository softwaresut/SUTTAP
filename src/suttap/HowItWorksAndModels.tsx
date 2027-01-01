import { useEffect, useRef, useState } from 'react';
import { Cpu, Layers, PenTool, Printer, QrCode, ShieldCheck } from 'lucide-react';

const PIPELINE_STAGES = [
  {
    idx: 0,
    step: '01',
    label: 'Desenho 2D da sua logo',
    caption: 'Você envia o arquivo da marca e nós ajustamos os traços para impressão multicor.',
    jumpRatio: 0.02,
    icon: PenTool,
  },
  {
    idx: 1,
    step: '02',
    label: 'Modelagem 3D com chip interno',
    caption: 'Desenhamos o relevo 3D, o QR Code físico e o espaço interno do chip NTAG213.',
    jumpRatio: 0.4,
    icon: Layers,
  },
  {
    idx: 2,
    step: '03',
    label: 'Impressão 3D em PETG',
    caption: 'Imprimimos camada por camada com acabamento firme para aguentar o uso diário.',
    jumpRatio: 0.72,
    icon: Printer,
  },
];

const ENGINEERING_PILLARS = [
  {
    icon: Cpu,
    title: 'Chip NTAG213 selado por dentro',
    detail: 'O chip entra numa pausa da impressão e fica protegido dentro do plástico, sem adesivo.',
  },
  {
    icon: QrCode,
    title: 'QR Code impresso em alto-relevo',
    detail: 'Feito no próprio filamento contrastante para qualquer câmera ler rápido na mesa.',
  },
  {
    icon: ShieldCheck,
    title: 'PETG de engenharia em vez de PLA comum',
    detail: 'Não entorta no calor do balcão e aguenta limpeza diária com álcool 70%.',
  },
];

export function HowItWorksAndModels() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const loadIo = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoadVideo(true);
          loadIo.disconnect();
        }
      },
      { rootMargin: '320px 0px' },
    );
    loadIo.observe(el);
    return () => loadIo.disconnect();
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    const vid = videoRef.current;
    if (!el || !vid || !shouldLoadVideo) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoadVideo]);

  function handleTimeUpdate() {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    const ratio = vid.currentTime / vid.duration;
    setActiveStage(ratio < 0.34 ? 0 : ratio < 0.67 ? 1 : 2);
  }

  function jumpToStage(ratio: number, idx: number) {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    vid.currentTime = ratio * vid.duration;
    setActiveStage(idx);
    void vid.play().catch(() => {});
  }

  return (
    <section
      id="sut-tap"
      className="py-16 sm:py-20 lg:py-24 bg-[#0E0F12] text-[#F4F2ED] border-t border-white/[0.08]"
    >
      <div id="como-funciona" ref={wrapRef} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F4F2ED]">
            Do desenho 2D da sua marca até a peça pronta na mesa.
          </h2>
        </div>

        <div className="space-y-6">
          <div className="relative rounded-xl overflow-hidden bg-black aspect-video max-h-[520px] w-full">
            <video
              ref={videoRef}
              src={shouldLoadVideo ? '/suttap-media/etapas-sushi.mp4' : undefined}
              poster="/suttap-media/frames/burger/00.webp"
              muted
              loop
              playsInline
              preload={shouldLoadVideo ? 'metadata' : 'none'}
              onTimeUpdate={handleTimeUpdate}
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0E0F12] to-transparent"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {PIPELINE_STAGES.map(({ idx, step, label, caption, jumpRatio, icon: Icon }) => {
              const active = activeStage === idx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => jumpToStage(jumpRatio, idx)}
                  className="text-left pt-4 border-t-2 transition-colors group"
                  style={{ borderColor: active ? '#3B82F6' : 'rgba(255, 255, 255, 0.10)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-mono font-bold ${
                        active ? 'text-[#3B82F6]' : 'text-zinc-500'
                      }`}
                    >
                      ETAPA {step}
                    </span>
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-[#3B82F6]' : 'text-zinc-600 group-hover:text-zinc-400'
                      }`}
                    />
                  </div>
                  <h3
                    className={`mt-2 font-display text-base font-bold transition-colors ${
                      active ? 'text-[#F4F2ED]' : 'text-zinc-300 group-hover:text-white'
                    }`}
                  >
                    {label}
                  </h3>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{caption}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-10 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-8">
          {ENGINEERING_PILLARS.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-start gap-3.5">
              <Icon className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-display text-sm font-bold text-[#F4F2ED]">{title}</h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
