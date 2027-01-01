import { useState } from 'react';
import { ArrowRight, MoveHorizontal } from 'lucide-react';
import { OrbitCanvasPlayer } from './OrbitCanvasPlayer';

type PieceId = 'burger' | 'logo';

export function SutTapHero({ onSelectVisit }: { onSelectVisit: () => void }) {
  const [pieceId, setPieceId] = useState<PieceId>('burger');

  return (
    <section
      id="inicio"
      className="relative pt-24 pb-16 sm:pt-28 sm:pb-20 lg:pt-32 lg:pb-24 bg-[#0E0F12] text-[#F4F2ED] overflow-hidden"
    >
      {/* Subtle overhead workbench spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 52% 48% at 70% 48%, rgba(37,99,235,0.12), transparent 72%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-6">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.03em] text-[#F4F2ED] leading-[1.08]">
              Sua marca em 3D na mesa do cliente, com NFC e carregamento MagSafe.
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-[46ch]">
              Chega de plaquinha acrílica com adesivo descolando. Imprimimos sua logo ou mascote em
              3D sobre bases firmes de PETG. O cliente encosta o celular e abre cardápio, Wi-Fi, Pix
              e avaliações direto no navegador.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#simulador"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-px text-white font-display text-sm font-semibold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
              >
                <span>Calcular para minhas mesas</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#contato"
                onClick={onSelectVisit}
                className="inline-flex items-center justify-center px-5 py-3.5 rounded-md text-zinc-200 hover:text-white border border-white/15 hover:border-white/30 text-sm font-medium transition-colors"
              >
                Ver peças em Goiânia
              </a>
            </div>

            <p className="pt-3 border-t border-white/[0.08] text-xs text-zinc-400 leading-relaxed">
              Produção própria em Goiânia/GO com envio para todo o Brasil. Opção de compra única ou
              assinatura mensal a partir de <strong className="text-zinc-200 tabular-nums">R$ 9,90/mês</strong> por base.
            </p>
          </div>

          {/* Right Seamless 60fps Ping-Pong Orbit */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="w-full aspect-[16/10] flex items-center justify-center">
              <OrbitCanvasPlayer
                folder={pieceId}
                frameCount={60}
                sweepSeconds={4.6}
                interactive
                className="w-full h-full"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-between w-full max-w-md gap-4">
              <div className="inline-flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => setPieceId('burger')}
                  className={`pb-1 text-xs font-medium border-b-2 transition-colors ${
                    pieceId === 'burger'
                      ? 'border-[#3B82F6] text-[#F4F2ED]'
                      : 'border-transparent text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  Hambúrguer 3D
                </button>
                <button
                  type="button"
                  onClick={() => setPieceId('logo')}
                  className={`pb-1 text-xs font-medium border-b-2 transition-colors ${
                    pieceId === 'logo'
                      ? 'border-[#3B82F6] text-[#F4F2ED]'
                      : 'border-transparent text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  Logo 3D
                </button>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                <MoveHorizontal className="w-3.5 h-3.5 text-[#3B82F6]" />
                Arraste para girar a peça
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
