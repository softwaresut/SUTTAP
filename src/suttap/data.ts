import { buildWhatsAppUrl } from '../config/contact';

export type BaseSizeKey = 'P' | 'M' | 'G' | 'GG';

export interface BaseSizeOption {
  size: BaseSizeKey;
  dimensions: string;
  buyPrice: number;
  rentMonthly: number;
}

export interface ModularBaseFamily {
  id: string;
  name: string;
  line: 'altar' | 'charge';
  tagline: string;
  idealFor: string;
  hardwareTag: string;
  image: string;
  featured?: boolean;
  badge?: string;
  sizes: BaseSizeOption[];
}

export interface SutTapCombo {
  id: string;
  name: string;
  badge?: string;
  hardwarePrice: string;
  monthlyHub: string;
  annualHub: string;
  summary: string;
  includes: string[];
  featured?: boolean;
}

export interface SutTapHubPlan {
  id: 'starter' | 'exclusive' | 'salao';
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  monthlyValue: number;
  annualValue: number;
  annualSavings: string;
  updatesQuota: string;
  summary: string;
  featured?: boolean;
  badge?: string;
}

export type ChargePowerOptionId = 'outlet' | 'pb-essential' | 'pb-pro';

export interface ChargePowerOption {
  id: ChargePowerOptionId;
  name: string;
  shortLabel: string;
  detail: string;
  buyAddPerBase: number;
  rentAddPerBase: number;
}

export const CHARGE_POWER_OPTIONS: ChargePowerOption[] = [
  {
    id: 'outlet',
    name: 'Ligada na tomada',
    shortLabel: 'Tomada / Balcão (padrão)',
    detail: 'Os cabos de indução saem por baixo da base direto para uma fonte USB perto da parede ou balcão.',
    buyAddPerBase: 0,
    rentAddPerBase: 0,
  },
  {
    id: 'pb-essential',
    name: 'Kit Bateria Essencial (rodízio 2×)',
    shortLabel: '2× Power Bank Essencial + suporte sob a mesa',
    detail: '2 power banks por mesa (1 em uso + 1 carregando) + suporte fixado embaixo da mesa. Ideal para Charge Solo ou giro moderado (2 a 3 recargas/turno).',
    buyAddPerBase: 319.9,
    rentAddPerBase: 29.9,
  },
  {
    id: 'pb-pro',
    name: 'Kit Bateria Pro 65W ANATEL (rodízio 2×)',
    shortLabel: '2× Power Bank 65W homologada + suporte sob a mesa',
    detail: '2 power banks 20.000 mAh 65W homologadas ANATEL com 2 saídas rápidas independentes + suporte sob a mesa. Ideal para Charge Duo em salão movimentado (3 a 5 recargas/turno).',
    buyAddPerBase: 629.9,
    rentAddPerBase: 54.9,
  },
];

/**
 * Espaço pronto para a foto real e o vídeo real da bancada em Goiânia.
 * Quando gravar os arquivos, salve em:
 *   - public/suttap-media/real/bancada-real.jpg
 *   - public/suttap-media/real/teste-nfc-real.mp4
 * e preencha os caminhos abaixo ('/suttap-media/real/bancada-real.jpg' e '/suttap-media/real/teste-nfc-real.mp4').
 */
export const REAL_WORKBENCH_MEDIA = {
  photoUrl: '',
  photoTitle: 'Peça real impressa em PETG na mão',
  photoCaption:
    'Tamanho M (11 cm) visto de perto na bancada em Goiânia, com o acabamento real do filamento e o peso de mesa.',
  videoUrl: '',
  videoPosterUrl: '',
  videoTitle: 'Celular encostando na peça real e abrindo o Hub',
  videoCaption:
    'Gravação direta do celular aproximando da tag NFC e abrindo o Hub do estabelecimento na hora, sem aplicativo.',
};

export const MODULAR_BASE_FAMILIES: ModularBaseFamily[] = [
  {
    id: 'crown',
    name: 'SUT Crown',
    line: 'altar',
    tagline: 'Redonda com 3 degraus',
    idealFor: 'Eleva a logo ou o mascote no centro da mesa como uma peça de destaque.',
    hardwareTag: 'NFC NTAG213 interno e trava parafusada',
    image: '/suttap-media/bases/01_sut_crown.jpg',
    sizes: [
      { size: 'P', dimensions: '78 × 78 × 21 mm', buyPrice: 49.9, rentMonthly: 9.9 },
      { size: 'M', dimensions: '110 × 110 × 25 mm', buyPrice: 54.9, rentMonthly: 9.9 },
      { size: 'G', dimensions: '155 × 155 × 29 mm', buyPrice: 94.9, rentMonthly: 11.9 },
      { size: 'GG', dimensions: '200 × 200 × 33 mm', buyPrice: 154.9, rentMonthly: 19.9 },
    ],
  },
  {
    id: 'stage',
    name: 'SUT Stage',
    line: 'altar',
    tagline: 'Quadrada baixa com cantos suaves',
    idealFor: 'Encaixa bem logos mais largas, placas horizontais ou bandejas de produto.',
    hardwareTag: 'NFC NTAG213 interno e trava parafusada',
    image: '/suttap-media/bases/02_sut_stage.jpg',
    sizes: [
      { size: 'P', dimensions: '74 × 74 × 21 mm', buyPrice: 49.9, rentMonthly: 9.9 },
      { size: 'M', dimensions: '110 × 110 × 25 mm', buyPrice: 64.9, rentMonthly: 9.9 },
      { size: 'G', dimensions: '155 × 155 × 29 mm', buyPrice: 119.9, rentMonthly: 15.9 },
      { size: 'GG', dimensions: '200 × 200 × 33 mm', buyPrice: 194.9, rentMonthly: 23.9 },
    ],
  },
  {
    id: 'pillar',
    name: 'SUT Pillar',
    line: 'altar',
    tagline: 'Cilindro alto de 5 cm',
    idealFor: 'Mantém a marca visível acima de copos e cardápios em balcões movimentados.',
    hardwareTag: 'NFC NTAG213 interno e trava parafusada',
    image: '/suttap-media/bases/03_sut_pillar.jpg',
    sizes: [
      { size: 'P', dimensions: '70 × 70 × 51 mm', buyPrice: 49.9, rentMonthly: 9.9 },
      { size: 'M', dimensions: '110 × 110 × 51 mm', buyPrice: 89.9, rentMonthly: 11.9 },
      { size: 'G', dimensions: '155 × 155 × 51 mm', buyPrice: 154.9, rentMonthly: 19.9 },
      { size: 'GG', dimensions: '200 × 200 × 51 mm', buyPrice: 239.9, rentMonthly: 29.9 },
    ],
  },
  {
    id: 'monolith',
    name: 'SUT Monolith',
    line: 'altar',
    tagline: 'Bloco quadrado liso de 5 cm',
    idealFor: 'Visual limpo e firme para caixa, recepção e mesas maiores.',
    hardwareTag: 'NFC NTAG213 interno e trava parafusada',
    image: '/suttap-media/bases/04_sut_monolith.jpg',
    sizes: [
      { size: 'P', dimensions: '70 × 70 × 51 mm', buyPrice: 59.9, rentMonthly: 9.9 },
      { size: 'M', dimensions: '110 × 110 × 51 mm', buyPrice: 109.9, rentMonthly: 13.9 },
      { size: 'G', dimensions: '155 × 155 × 51 mm', buyPrice: 189.9, rentMonthly: 23.9 },
      { size: 'GG', dimensions: '200 × 200 × 51 mm', buyPrice: 294.9, rentMonthly: 35.9 },
    ],
  },
  {
    id: 'charge-solo',
    name: 'SUT Charge Solo',
    line: 'charge',
    tagline: 'Carregador sem fio MagSafe 15W (1 celular)',
    idealFor: 'Frente lisa com bobina oculta e apoio inferior para balcão, recepção ou mesa de dois lugares.',
    hardwareTag: '1 carregador MagSafe 15W e 1 chip NFC isolado',
    image: '/suttap-media/bases/05_sut_charge_solo.jpg',
    sizes: [
      { size: 'P', dimensions: '76 × 155 × 97 mm', buyPrice: 199.9, rentMonthly: 23.9 },
      { size: 'M', dimensions: '96 × 163 × 97 mm', buyPrice: 229.9, rentMonthly: 27.9 },
      { size: 'G', dimensions: '136 × 183 × 101 mm', buyPrice: 314.9, rentMonthly: 37.9 },
      { size: 'GG', dimensions: '180 × 205 × 105 mm', buyPrice: 434.9, rentMonthly: 53.9 },
    ],
  },
  {
    id: 'charge-duo',
    name: 'SUT Charge Duo',
    line: 'charge',
    tagline: 'Carregador dupla face MagSafe 15W (2 celulares)',
    idealFor: 'Carrega dois aparelhos ao mesmo tempo em mesas compartilhadas, com sua escultura 3D sempre visível no topo.',
    hardwareTag: '2 carregadores MagSafe 15W e 2 chips NFC laterais',
    image: '/suttap-media/bases/06_sut_charge_duo.jpg',
    featured: true,
    badge: '2 celulares ao mesmo tempo',
    sizes: [
      { size: 'P', dimensions: '77 × 215 × 116 mm', buyPrice: 334.9, rentMonthly: 41.9 },
      { size: 'M', dimensions: '101 × 221 × 116 mm', buyPrice: 379.9, rentMonthly: 45.9 },
      { size: 'G', dimensions: '141 × 231 × 116 mm', buyPrice: 474.9, rentMonthly: 57.9 },
      { size: 'GG', dimensions: '186 × 241 × 116 mm', buyPrice: 589.9, rentMonthly: 71.9 },
    ],
  },
];

export const SUT_KEY_SPECS = {
  name: 'SUT Key',
  subtitle: 'Chaveiro NFC com medalhão 3D encaixado sob pressão',
  image: '/suttap-media/bases/07_sut_key.jpg',
  variants: 'Tamanhos 38 mm e 45 mm em PETG, com chip NTAG213 selado por dentro.',
  tiers: [
    { label: 'Avulso', price: 'R$ 15 a R$ 20' },
    { label: '10+ un.', price: 'R$ 12,90 a R$ 17,90' },
    { label: '50+ un.', price: 'R$ 9 a R$ 12' },
  ],
};

export const SUTTAP_HUB_PLANS: SutTapHubPlan[] = [
  {
    id: 'starter',
    name: 'Hub Starter',
    monthlyPrice: 'R$ 19,90/mês',
    annualPrice: 'R$ 199,00/ano',
    monthlyValue: 19.9,
    annualValue: 199,
    annualSavings: '2 meses grátis',
    updatesQuota: 'Até 2 ajustes por mês feitos pela nossa equipe',
    summary:
      'Página limpa com sua logo, cores, WhatsApp, Instagram, Pix em 1 toque, Wi-Fi automático e link para avaliações no Google.',
  },
  {
    id: 'exclusive',
    name: 'Hub Exclusive',
    monthlyPrice: 'R$ 39,90/mês',
    annualPrice: 'R$ 399,00/ano',
    monthlyValue: 39.9,
    annualValue: 399,
    annualSavings: '2 meses grátis',
    updatesQuota: 'Até 6 ajustes por mês feitos pela nossa equipe',
    summary:
      'Vídeo em loop no fundo, música ambiente opcional, cartões translúcidos, banner com foto, horário "Aberto agora", salvar contato e página sem marca da SUT.',
    featured: true,
  },
  {
    id: 'salao',
    name: 'Salão & Mesas',
    badge: 'Restaurantes',
    monthlyPrice: 'R$ 89,90/mês',
    annualPrice: 'R$ 958,80/ano',
    monthlyValue: 89.9,
    annualValue: 958.8,
    annualSavings: 'R$ 79,90/mês no anual',
    updatesQuota: 'Até 40 mesas inclusas com painel isolado e relatórios CSV',
    summary:
      'Tudo do Exclusive + painel criptografado de gestão do salão, número de série único por mesa, Pix exato atualizado em tempo real no NFC e baixa automática via Mercado Pago ou Asaas.',
  },
];

export const SUTTAP_COMBOS: SutTapCombo[] = [
  {
    id: 'combo-balcao',
    name: 'Combo Balcão',
    hardwarePrice: 'R$ 389,00',
    monthlyHub: '+ R$ 39,90/mês no Hub Exclusive',
    annualHub: '+ R$ 399,00/ano (2 meses grátis)',
    summary: 'Para começar no caixa, na recepção e nas primeiras mesas de atendimento.',
    includes: [
      '4 bases em PETG com chip NFC NTAG213 selado por dentro',
      'Encaixe parafusado pronto para receber a escultura 3D da sua marca',
      'Hub Exclusive (suttap.com/nfc/suamarca) já montado pela SUT',
      'Contagem separada de acessos por NFC e QR Code (ou opção Starter por R$ 19,90/mês)',
    ],
  },
  {
    id: 'combo-salao-10',
    name: 'Combo 10 Mesas',
    badge: 'Mais pedido',
    featured: true,
    hardwarePrice: 'R$ 790,00',
    monthlyHub: '+ R$ 39,90/mês no Hub Exclusive',
    annualHub: '+ R$ 399,00/ano (2 meses grátis)',
    summary: 'Padroniza o salão inteiro com cardápio, Wi-Fi e avaliações no Google em todas as mesas.',
    includes: [
      '10 bases de mesa em PETG + 1 base extra de balcão inclusa',
      'Hub Exclusive completo com vídeo, som ambiente, Wi-Fi, Pix e salvar contato',
      'A mensalidade do Hub continua a mesma para o salão inteiro',
      'Prévia 3D enviada no WhatsApp para você aprovar antes da impressão',
    ],
  },
  {
    id: 'combo-salao-20',
    name: 'Combo 20 Mesas',
    hardwarePrice: 'R$ 1.490,00',
    monthlyHub: '+ R$ 39,90/mês no Hub Exclusive',
    annualHub: '+ R$ 399,00/ano (2 meses grátis)',
    summary: 'Para restaurantes, bares, clínicas e lojas com grande circulação diária.',
    includes: [
      '20 bases de mesa em PETG + 2 peças de caixa ou entrada',
      'Hub Exclusive completo com até 6 atualizações mensais feitas pela SUT',
      'Valor fixo único do Hub, sem cobrar por mesa adicional',
      'Prioridade na fila de produção e condição especial para reposição',
    ],
  },
];

export const CUSTOM_MODELING_TIERS = [
  {
    title: 'Logo em relevo multicor',
    price: 'R$ 180 a R$ 250',
    detail:
      'Adaptamos sua logo em vetor para impressão multicor com encaixe metálico de latão para parafusar na base.',
  },
  {
    title: 'Mascote ou produto em 3D completo',
    price: 'R$ 350 a R$ 590+',
    detail:
      'Modelagem sob medida de um item da sua marca (hambúrguer, sushi, carro, xícara, ferramenta ou mascote) junto com o nome da empresa.',
  },
];

export const MATERIAL_COMPARISON = [
  {
    property: 'Calor no balcão',
    petg: 'Aguenta até 75 °C sem entortar perto de estufas ou cozinha',
    asa: 'Aguenta até 100 °C mesmo sob sol direto na calçada',
    pla: 'Amolece a partir de 55 °C e empena fácil no calor',
  },
  {
    property: 'Sol e área externa',
    petg: 'Vai bem em salão interno, vitrine e áreas cobertas',
    asa: 'Não amarela nem resseca pegando sol o dia todo',
    pla: 'Desbota e fica quebradiço exposto ao sol',
  },
  {
    property: 'Quedas no dia a dia',
    petg: 'Aguenta queda da mesa e batida de bandeja sem rachar',
    asa: 'Firme, resistente a impacto e com acabamento fosco',
    pla: 'Quebra com facilidade em queda seca no piso',
  },
  {
    property: 'Limpeza com álcool 70%',
    petg: 'Pode limpar todo dia no fechamento sem manchar',
    asa: 'Resiste bem a gordura, umidade e limpeza frequente',
    pla: 'Absorve umidade e desgasta com limpeza constante',
  },
];

export const SUT3D_FRONTS = [
  {
    title: 'Letreiros e displays 3D de marca',
    detail:
      'Logos tridimensionais e mascotes impressos direto na cor do plástico, sem tinta que descasca com o tempo.',
  },
  {
    title: 'Troféus e medalhas com NFC',
    detail:
      'Peças para campeonatos e eventos onde o premiado encosta o celular e abre fotos, vídeo ou certificado.',
  },
  {
    title: 'Chaveiros SUT Key em lote',
    detail:
      'Pedidos de 10, 50 ou 500+ unidades com gravação NFC pronta para entregar no balcão ou em feiras.',
  },
  {
    title: 'Suportes e peças sob medida',
    detail:
      'Suportes de maquininha, caixas para automação e adaptadores desenhados e impressos em PETG ou ASA.',
  },
];

export const SUTTAP_FAQ = [
  {
    q: 'Se eu mudar o cardápio, o WhatsApp ou a senha do Wi-Fi, preciso trocar as peças?',
    a: 'Não. As peças apontam para um endereço fixo da sua empresa no SUT Tap. Você chama no WhatsApp, nós atualizamos links, vídeo, música, promoções ou senha do Wi-Fi remotamente e todas as mesas atualizam na hora.',
  },
  {
    q: 'O cliente precisa instalar algum aplicativo?',
    a: 'Não. Basta encostar a parte superior do celular (iPhone ou Android) na peça, ou apontar a câmera para o QR Code, que a página abre direto no navegador.',
  },
  {
    q: 'Como funciona para transformar minha logo em 3D?',
    a: 'Você manda sua logo em PDF, SVG ou PNG pelo WhatsApp. Nós modelamos a peça para encaixar na base escolhida e te enviamos a prévia 3D para aprovação antes de ligar a impressora, com até 2 rodadas de ajuste incluídas.',
  },
  {
    q: 'Qual a diferença entre comprar as bases e assinar por mês?',
    a: 'Na compra direta você paga uma vez pelas peças físicas (com 90 dias de garantia) e escolhe se quer manter o Hub mensal ou usar um link próprio. Na assinatura mensal, você paga a personalização da sua logo mais uma mensalidade acessível por base (permanência mínima de 6 meses nas bases e 12 meses nos kits com baterias portáteis), com troca rápida sem custo em caso de defeito no carregador, no NFC ou nas baterias durante a assinatura.',
  },
  {
    q: 'Como funciona a Linha Charge em mesas no meio do salão sem tomada?',
    a: 'A Linha Charge usa somente carregamento por indução vedado contra líquidos (sem entradas USB abertas sobre a mesa). Em mesas sem tomada, fornecemos o suporte discreto embaixo da mesa com rodízio de 2 power banks por mesa (uma em uso e uma carregando na retaguarda): no início do expediente a equipe encaixa a bateria e conecta os cabos em segundos, sem obra elétrica nem fio atravessando o salão.',
  },
  {
    q: 'Como funciona o plano Salão & Mesas com Pix por mesa?',
    a: 'Cada mesa recebe um número de série permanente gravado no chip NFC. O garçom ou caixa lança os pedidos da mesa no painel criptografado do salão e o Pix daquele totem atualiza na hora com o valor exato — sem nenhum risco de o valor da Mesa 30 aparecer na Mesa 20. Com Mercado Pago ou Asaas integrados, a mesa é liberada automaticamente assim que o cliente paga.',
  },
  {
    q: 'Vocês entregam fora de Goiânia?',
    a: 'Sim. Em Goiânia e região levamos peças prontas para você ver na mão antes de fechar. Para outras cidades, fazemos a aprovação da prévia 3D pelo WhatsApp e enviamos o kit montado e testado pelos Correios ou transportadora.',
  },
];

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function buildSutTapWhatsAppUrl(params: {
  interest: 'visita' | 'combo' | 'sut3d';
  company: string;
  segment: string;
  details: string;
  selectedOption?: string;
}): string {
  const interestLabel =
    params.interest === 'visita'
      ? 'Agendar visita ou demonstração SUT Tap'
      : params.interest === 'combo'
        ? `Orçamento SUT Tap${params.selectedOption ? ` (${params.selectedOption})` : ''}`
        : 'Projeto sob medida SUT.3D';

  const lines = [
    'Olá, equipe SUT! Vim pelo site *SUT Tap + SUT.3D*:',
    `• Interesse: ${interestLabel}`,
    `• Empresa / Nome: ${params.company || 'Não informado'}`,
    `• Segmento: ${params.segment || 'Comércio'}`,
  ];
  if (params.details.trim()) {
    lines.push(`• Detalhes: ${params.details.trim()}`);
  }
  return buildWhatsAppUrl(lines.join('\n'));
}

export function buildSimulatorWhatsAppUrl(params: {
  baseName: string;
  size: BaseSizeKey;
  dimensions: string;
  qty: number;
  mode: 'rent' | 'buy';
  hubLabel: string;
  powerLabel?: string;
  estimateSummary: string;
}): string {
  const modeText =
    params.mode === 'rent' ? 'Assinatura Mensal (Locação)' : 'Compra Direta';
  const lines = [
    'Olá, equipe SUT! Fiz uma simulação no site *SUT Tap + SUT.3D*:',
    `• Modalidade: ${modeText}`,
    `• Modelo: ${params.baseName} tamanho ${params.size} (${params.dimensions})`,
    `• Quantidade: ${params.qty} unidade(s)`,
  ];
  if (params.powerLabel) {
    lines.push(`• Alimentação: ${params.powerLabel}`);
  }
  lines.push(
    `• Hub Digital: ${params.hubLabel}`,
    `• Estimativa: ${params.estimateSummary}`,
    '• Quero enviar minha logo para ver a prévia 3D.',
  );
  return buildWhatsAppUrl(lines.join('\n'));
}
