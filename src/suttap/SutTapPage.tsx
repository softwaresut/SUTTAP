import { useEffect, useState } from 'react';
import { CombosSection } from './CombosSection';
import { ContactQuoteSection, type QuoteInterest } from './ContactQuoteSection';
import { HardwareCatalogSection } from './HardwareCatalogSection';
import { HowItWorksAndModels } from './HowItWorksAndModels';
import { HubInteractiveSection } from './HubInteractiveSection';
import { RealProofSection } from './RealProofSection';
import { Sut3DSection } from './Sut3DSection';
import { SutTapHeader } from './SutTapHeader';
import { SutTapHero } from './SutTapHero';

export default function SutTapPage() {
  const [interest, setInterest] = useState<QuoteInterest>('visita');
  const [selectedOption, setSelectedOption] = useState('Combo 10 Mesas');
  const [selectedBaseId, setSelectedBaseId] = useState('crown');

  useEffect(() => {
    document.title = 'SUT Tap + SUT.3D | Bases 3D com NFC, MagSafe 15W e Hub Digital';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Sua marca em 3D sobre bases firmes de PETG com chip NFC NTAG213, carregamento MagSafe 15W e Hub Digital a partir de R$ 19,90/mês. Produção própria em Goiânia/GO com envio para todo o Brasil.',
      );
    }
  }, []);

  function handleSelectVisit() {
    setInterest('visita');
  }

  function handleSelectComboOrModel(label: string) {
    setInterest('combo');
    setSelectedOption(label);
  }

  function handleSimulateBase(familyId: string) {
    setSelectedBaseId(familyId);
    const el = document.getElementById('simulador');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function handleQuoteKeychain() {
    setInterest('combo');
    setSelectedOption('SUT Key: lote de chaveiros NFC (38 mm ou 45 mm)');
    const el = document.getElementById('contato');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function handleSelectSut3D() {
    setInterest('sut3d');
  }

  return (
    <div className="min-h-screen bg-[#0E0F12] text-[#F4F2ED]">
      <SutTapHeader onSelectVisit={handleSelectVisit} />
      <main>
        <SutTapHero onSelectVisit={handleSelectVisit} />
        <HardwareCatalogSection
          onSimulateBase={handleSimulateBase}
          onQuoteKeychain={handleQuoteKeychain}
        />
        <RealProofSection />
        <HowItWorksAndModels />
        <HubInteractiveSection />
        <CombosSection
          selectedBaseId={selectedBaseId}
          onSelectCombo={handleSelectComboOrModel}
        />
        <Sut3DSection onSelectSut3D={handleSelectSut3D} />
        <ContactQuoteSection
          interest={interest}
          onChangeInterest={setInterest}
          selectedOption={selectedOption}
          onChangeSelectedOption={setSelectedOption}
        />
      </main>
    </div>
  );
}
