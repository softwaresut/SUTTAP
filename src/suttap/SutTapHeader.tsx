import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Bases 3D', href: '#catalogo-bases' },
  { label: 'Bancada Real', href: '#bancada-real' },
  { label: 'Hub Digital', href: '#hub-digital' },
  { label: 'Simulador', href: '#simulador' },
  { label: 'SUT.3D', href: '#sut-3d' },
];

export function SutTapHeader({ onSelectVisit }: { onSelectVisit: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#0E0F12]/90 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a href="#inicio" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/brand/suttap-mark-dark.svg"
            alt="SUT.Tap"
            width={28}
            height={28}
            className="w-7 h-7 shrink-0"
          />
          <span className="flex items-center gap-2">
            <span className="font-display text-base font-bold tracking-[-0.02em] inline-flex items-baseline">
              <span className="text-[#F4F2ED]">SUT</span>
              <span
                aria-hidden="true"
                className="inline-block w-[4px] h-[4px] bg-[#3B82F6] mx-[2px]"
              />
              <span className="sr-only">.</span>
              <span className="text-[#3B82F6]">Tap</span>
            </span>
            <span className="text-zinc-600 text-xs" aria-hidden="true">
              /
            </span>
            <span className="font-display text-base font-bold tracking-[-0.02em] text-zinc-400 inline-flex items-baseline">
              <span>SUT</span>
              <span
                aria-hidden="true"
                className="inline-block w-[4px] h-[4px] bg-[#3B82F6] mx-[2px]"
              />
              <span className="sr-only">.</span>
              <span>3D</span>
            </span>
          </span>
        </a>

        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-medium text-zinc-400 hover:text-[#F4F2ED] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <a
            href="#contato"
            onClick={onSelectVisit}
            className="text-xs font-medium text-zinc-300 hover:text-white transition-colors"
          >
            Agendar visita
          </a>
          <a
            href="#simulador"
            className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-px text-white font-display text-xs font-semibold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
          >
            Simular preços
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-white/15 text-zinc-200 hover:bg-white/5"
        >
          {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-[#0E0F12] border-b border-white/[0.08] px-4 pt-2 pb-5 space-y-1">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2.5 rounded-md text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/5"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3 grid grid-cols-2 gap-2">
            <a
              href="#contato"
              onClick={() => {
                onSelectVisit();
                setOpen(false);
              }}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-md border border-white/15 text-zinc-200 text-xs font-semibold"
            >
              Agendar visita
            </a>
            <a
              href="#simulador"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-md bg-[#2563EB] text-white font-display text-xs font-semibold"
            >
              Simular preços
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
