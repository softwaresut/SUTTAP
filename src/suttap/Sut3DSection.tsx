import { useState } from 'react';
import { Award, Box, ChevronDown, Layers, Wrench } from 'lucide-react';
import { MATERIAL_COMPARISON, SUT3D_FRONTS, SUTTAP_FAQ } from './data';
import { OrbitCanvasPlayer } from './OrbitCanvasPlayer';

const FRONT_ICONS = [Box, Award, Layers, Wrench];

export function Sut3DSection({
  onSelectSut3D,
}: {
  onSelectSut3D: () => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="sut-3d"
      className="py-16 sm:py-20 lg:py-24 bg-[#0E0F12] text-[#F4F2ED] border-t border-white/[0.08]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header + 3D Logo Orbit */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-bold tracking-[-0.025em] text-[#F4F2ED] leading-tight">
              SUT.3D: letreiros, troféus NFC, chaveiros em lote e peças sob medida.
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Imprimimos sob encomenda em <strong className="text-white">PETG</strong> e{' '}
              <strong className="text-white">ASA</strong> (plásticos que suportam calor e sol), com
              o mesmo acabamento da primeira à última peça do lote. Atendimento presencial em
              Goiânia e envio para todo o Brasil.
            </p>

            <div className="pt-1">
              <a
                href="#contato"
                onClick={onSelectSut3D}
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-px text-white font-display text-sm font-semibold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
              >
                Orçar projeto SUT.3D
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full flex items-center justify-center">
              <OrbitCanvasPlayer
                folder="logo"
                frameCount={60}
                sweepSeconds={4.4}
                interactive
                className="w-full h-full"
              />
            </div>
          </div>
        </div>

        {/* 2x2 Hairline Fronts */}
        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-white/[0.08] md:gap-x-10">
          {SUT3D_FRONTS.map((front, idx) => {
            const Icon = FRONT_ICONS[idx % FRONT_ICONS.length];
            return (
              <div
                key={front.title}
                className="py-6 border-b border-white/[0.08] flex items-start gap-4"
              >
                <Icon className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F2ED]">
                    {front.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{front.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Material Comparison */}
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F2ED] mb-4">
            Por que usamos PETG e ASA no lugar de PLA comum
          </h3>

          <div className="grid grid-cols-1 gap-3 md:hidden">
            {MATERIAL_COMPARISON.map((row) => (
              <div
                key={row.property}
                className="rounded-xl bg-[#15171C] border border-white/[0.08] p-4 space-y-2.5 text-xs"
              >
                <div className="font-display font-bold text-[#F4F2ED]">{row.property}</div>
                <div className="space-y-1.5">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-[#93C5FD]">PETG (Padrão SUT)</span>
                    <span className="text-zinc-200">{row.petg}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-[#60A5FA]">ASA (Sol e área externa)</span>
                    <span className="text-zinc-200">{row.asa}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-zinc-500">PLA comum</span>
                    <span className="text-zinc-400">{row.pla}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block border-y border-white/[0.08]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-zinc-400 uppercase tracking-wider text-[10px] border-b border-white/[0.08]">
                  <th className="py-3.5 pr-4 font-bold">No dia a dia</th>
                  <th className="py-3.5 px-4 font-bold text-[#93C5FD]">PETG (Padrão SUT)</th>
                  <th className="py-3.5 px-4 font-bold text-[#60A5FA]">ASA (Sol e área externa)</th>
                  <th className="py-3.5 pl-4 font-bold text-zinc-500">PLA comum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {MATERIAL_COMPARISON.map((row) => (
                  <tr key={row.property}>
                    <td className="py-3.5 pr-4 font-semibold text-[#F4F2ED]">{row.property}</td>
                    <td className="py-3.5 px-4 text-zinc-200">{row.petg}</td>
                    <td className="py-3.5 px-4 text-zinc-200">{row.asa}</td>
                    <td className="py-3.5 pl-4 text-zinc-500">{row.pla}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div id="duvidas" className="pt-4 border-t border-white/[0.08]">
          <div className="max-w-2xl mb-6">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED]">
              Perguntas comuns antes de fechar o pedido
            </h3>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {SUTTAP_FAQ.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#F4F2ED]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#3B82F6]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 pr-8 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
