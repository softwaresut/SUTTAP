import { type FormEvent, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { CONTACT_CONFIG, trackEvent } from '../config/contact';
import { buildSutTapWhatsAppUrl } from './data';

export type QuoteInterest = 'visita' | 'combo' | 'sut3d';

interface ContactQuoteSectionProps {
  interest: QuoteInterest;
  onChangeInterest: (next: QuoteInterest) => void;
  selectedOption: string;
  onChangeSelectedOption: (next: string) => void;
}

export function ContactQuoteSection({
  interest,
  onChangeInterest,
  selectedOption,
  onChangeSelectedOption,
}: ContactQuoteSectionProps) {
  const [company, setCompany] = useState('');
  const [segment, setSegment] = useState('Hamburgueria / Restaurante');
  const [details, setDetails] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    trackEvent('suttap_quote_whatsapp', {
      interest,
      segment,
      selected_option: selectedOption,
    });
    const url = buildSutTapWhatsAppUrl({
      interest,
      company,
      segment,
      details,
      selectedOption,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <>
      <section
        id="contato"
        className="py-16 sm:py-20 lg:py-24 bg-[#121419] text-[#F4F2ED] border-t border-white/[0.08]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Pitch */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F4F2ED]">
                  Chame no WhatsApp ou peça uma visita no seu balcão.
                </h2>
                <p className="mt-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
                  Preencha rapidinho para abrir nosso WhatsApp ({CONTACT_CONFIG.whatsappDisplay}) já
                  com os dados do seu comércio organizados.
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/[0.08] text-xs text-zinc-300 leading-relaxed">
                <p>
                  <strong className="text-[#F4F2ED]">Em Goiânia e região:</strong> levamos peças
                  impressas em PETG e ASA para você pegar na mão e testar o NFC no seu celular.
                </p>
                <p>
                  <strong className="text-[#F4F2ED]">Para todo o Brasil:</strong> você aprova a
                  prévia 3D da sua logo e o Hub no WhatsApp antes de imprimirmos e enviarmos o lote.
                </p>
              </div>
            </div>

            {/* Right Clean Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                className="rounded-xl bg-[#0E0F12] border border-white/[0.09] p-6 sm:p-8 space-y-5"
              >
                <div>
                  <span className="block text-xs font-semibold text-zinc-300 mb-2">
                    1. Como prefere começar?
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'visita' as const, label: 'Agendar visita' },
                      { id: 'combo' as const, label: 'Orçar bases e Hub' },
                      { id: 'sut3d' as const, label: 'Projeto SUT.3D' },
                    ].map((opt) => {
                      const active = interest === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeInterest(opt.id)}
                          className={`px-3 py-2.5 rounded-md border text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[#2563EB] border-[#3B82F6] text-white'
                              : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {interest === 'combo' && (
                  <div className="rounded-lg bg-[#2563EB]/10 border border-[#3B82F6]/30 p-3.5">
                    <label
                      htmlFor="suttap-combo-opt"
                      className="block text-xs font-semibold text-[#93C5FD] mb-1.5"
                    >
                      Opção ou simulação selecionada
                    </label>
                    <textarea
                      id="suttap-combo-opt"
                      rows={2}
                      value={selectedOption}
                      onChange={(e) => onChangeSelectedOption(e.target.value)}
                      placeholder="Ex: 10× SUT Charge Duo ou Combo 10 Mesas"
                      className="w-full px-3.5 py-2.5 rounded-md border border-white/15 bg-[#0E0F12] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#3B82F6] resize-none leading-snug"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="suttap-company"
                      className="block text-xs font-semibold text-zinc-300 mb-1.5"
                    >
                      Nome ou empresa *
                    </label>
                    <input
                      id="suttap-company"
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Ex: Hamburgueria do João"
                      className="w-full px-3.5 py-2.5 rounded-md border border-white/15 bg-white/[0.04] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="suttap-segment"
                      className="block text-xs font-semibold text-zinc-300 mb-1.5"
                    >
                      Ramo de atividade
                    </label>
                    <select
                      id="suttap-segment"
                      value={segment}
                      onChange={(e) => setSegment(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-white/15 bg-[#121419] text-sm text-white focus:outline-none focus:border-[#3B82F6]"
                    >
                      <option>Hamburgueria / Restaurante</option>
                      <option>Clínica / Estética / Saúde</option>
                      <option>Barbearia / Salão</option>
                      <option>Loja / Varejo / Distribuidora</option>
                      <option>Eventos / Troféus / Brindes</option>
                      <option>Peça sob medida (SUT.3D)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="suttap-details"
                    className="block text-xs font-semibold text-zinc-300 mb-1.5"
                  >
                    Quantas mesas ou qual melhor horário para conversarmos
                  </label>
                  <textarea
                    id="suttap-details"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Ex: Tenho 10 mesas no salão e queria ver as peças amanhã à tarde..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-white/15 bg-white/[0.04] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-px text-white font-display text-sm font-semibold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
                >
                  <span>Abrir conversa no WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#0E0F12] border-t border-white/[0.08] py-10 text-zinc-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-[#F4F2ED]">
              <span>SUT Tap</span>
              <span className="text-zinc-600">/</span>
              <span className="text-[#3B82F6]">SUT.3D</span>
            </div>
            <p className="text-xs text-zinc-400">{CONTACT_CONFIG.companySignature}</p>
            <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
              <MapPin className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
              <span>
                {CONTACT_CONFIG.locationLabel} • WhatsApp {CONTACT_CONFIG.whatsappDisplay}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <a href="#catalogo-bases" className="hover:text-white transition-colors">
              Bases 3D
            </a>
            <a href="#bancada-real" className="hover:text-white transition-colors">
              Bancada Real
            </a>
            <a href="#hub-digital" className="hover:text-white transition-colors">
              Hub Digital
            </a>
            <a href="#simulador" className="hover:text-white transition-colors">
              Simulador
            </a>
            <a href="#duvidas" className="hover:text-white transition-colors">
              Dúvidas
            </a>
            <a href="/painel" className="hover:text-white transition-colors">
              Painel de Mesas
            </a>
            <a
              href="https://www.gestcomp.app/"
              className="text-[#93C5FD] hover:text-white font-semibold transition-colors"
            >
              GESTCOMP PDV
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
