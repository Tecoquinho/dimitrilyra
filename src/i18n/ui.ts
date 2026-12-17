import config from '../data/config.json';
import overrides from '../data/texts.json';

export type Lang = 'pt' | 'en';
export type Page = 'home' | 'portfolio' | 'about' | 'contact';
export type Text = { pt: string; en?: string | undefined };

export const langs: Lang[] = ['pt', 'en'];
export const pages: Page[] = ['home', 'portfolio', 'about', 'contact'];

const slugs: Record<Lang, Record<Page, string>> = {
  pt: { home: '', portfolio: 'portfolio', about: 'sobre', contact: 'contato' },
  en: { home: 'en', portfolio: 'en/work', about: 'en/about', contact: 'en/contact' },
};

// '' na raiz do domínio; '/nome-do-repositorio' num endereço do tipo usuario.github.io/nome-do-repositorio
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Caminho da página dentro do site, sem a subpasta de hospedagem. */
export function pathOf(lang: Lang, page: Page, slug?: string): string {
  const parts = [slugs[lang][page], slug].filter(Boolean).join('/');
  return parts ? `/${parts}/` : '/';
}

/** Endereço para usar em links. */
export const route = (lang: Lang, page: Page, slug?: string) => base + pathOf(lang, page, slug);

/** Endereço de um arquivo da pasta public/, ex.: asset('/videos/reel.mp4'). */
export const asset = (path: string) => base + path;

export const tx = (value: Text, lang: Lang) => value[lang] || value.pt;

/** Textos originais. As mudanças feitas no painel ficam em src/data/texts.json. */
export const defaults = {
  pt: {
    nav: { portfolio: 'Portfólio', about: 'Sobre', contact: 'Contato' },
    menu: 'Menu',
    close: 'Fechar',
    tv: { home: 'Início', sound: 'Som da TV' },
    skip: 'Ir para o conteúdo',
    description: 'Dimitri Lyra, artista de IA generativa no Rio de Janeiro. Imagens e vídeos com IA para publicidade e cinema.',
    role: 'Artista de IA Generativa',
    tagline: 'Artista de IA',
    focus: 'Imagens e vídeos com IA para publicidade e cinema',
    demo: 'Conteúdo demonstrativo',
    soon: 'em breve',
    slate: {
      label: 'Claquete',
      hint: 'Clique para bater a claquete',
      skip: 'Pular abertura',
      enter: 'Clique na claquete para entrar com som',
      channel: 'CANAL 03',
      production: 'Produção',
      role: 'Função',
      roll: 'Rolo',
      scene: 'Cena',
      take: 'Tomada',
      format: 'Formato',
      formatValue: 'Publicidade & Cinema',
      place: 'Locação',
      placeValue: 'Rio de Janeiro',
    },
    reel: {
      watch: 'Assistir ao showreel',
      pause: 'Pausar',
      play: 'Continuar',
      frame: 'Quadro',
      lens: 'Passe o cursor para ver a estrutura da cena',
      empty: 'O showreel chega em breve.',
      noticeTitle: 'Aviso',
      notice: 'Material protegido por direitos autorais. Todos os direitos reservados ao autor. É proibida a venda, a cópia, a reprodução e o uso comercial deste vídeo sem autorização por escrito.',
      noticeOk: 'Entendi, assistir',
    },
    home: {
      statement: 'Transformo roteiros, briefings e referências em cenas com linguagem de cinema.',
      where: 'Do Rio de Janeiro para marcas, agências e produtoras, no Brasil e fora dele.',
      selected: 'Trabalhos selecionados',
      all: 'Ver portfólio completo',
    },
    process: {
      title: 'Do roteiro ao quadro',
      heading: 'EXT. ORLA — FIM DE TARDE',
      line: 'Uma pessoa sozinha sobre as pedras espera o sol tocar o mar.',
      step: 'passo',
      stages: [
        ['Roteiro', 'Entendo a intenção: quem está em cena, o que sente e o que a marca precisa dizer.'],
        ['Composição', 'Enquadramento, lente e posição de cada elemento antes de qualquer detalhe.'],
        ['Luz', 'Direção, contraste e atmosfera. É aqui que a imagem ganha tempo e lugar.'],
        ['Quadro', 'Cor, textura e acabamento, com personagem e cenário consistentes para o próximo plano.'],
      ],
    },
    portfolio: {
      title: 'Portfólio',
      intro: 'Campanhas, filmes, estudos de imagem e projetos autorais.',
      all: 'Tudo',
      grid: 'Grade',
      index: 'Índice',
      empty: 'Nada nesta categoria ainda.',
    },
    project: {
      client: 'Cliente',
      year: 'Ano',
      category: 'Categoria',
      role: 'Minha participação',
      tools: 'Ferramentas',
      format: 'Formato',
      about: 'O projeto',
      video: 'Filme',
      playVideo: 'Reproduzir',
      compare: 'Da referência ao resultado',
      before: 'Referência',
      after: 'Resultado',
      compareLabel: 'Comparar referência e resultado',
      gallery: 'Quadros',
      credits: 'Créditos',
      next: 'Próximo projeto',
      open: 'Ampliar imagem',
      prev: 'Anterior',
      forward: 'Próxima',
    },
    about: {
      title: 'Sobre',
      lead: 'A inteligência artificial é a câmera. A direção continua sendo humana.',
      body: [
        'Sou Dimitri Lyra, do Rio de Janeiro, e trabalho com inteligência artificial generativa aplicada ao audiovisual e à publicidade.',
        'Crio imagens e vídeos a partir de roteiros, briefings e referências visuais, para campanhas publicitárias, produtoras e agências.',
        'Meu cuidado está no que faz uma imagem parecer filmada: realismo, composição, iluminação, movimento de câmera e a continuidade de personagens e cenários entre um plano e outro.',
      ],
      craft: 'Especialidades',
      skills: [
        ['Realismo', 'Pele, matéria e física que não denunciam a ferramenta.'],
        ['Composição', 'Cada quadro tem um ponto de vista.'],
        ['Iluminação', 'Luz motivada, coerente com hora e lugar.'],
        ['Câmera', 'Movimentos com intenção narrativa.'],
        ['Consistência', 'Uma direção de arte que se mantém do primeiro ao último quadro.'],
        ['Continuidade', 'A mesma personagem e o mesmo cenário, plano após plano.'],
      ],
      path: 'Trajetória',
      timeline: [
        ['Ano', 'Função e empresa', 'Espaço para sua experiência mais recente.'],
        ['Ano', 'Função e empresa', 'Espaço para uma experiência anterior.'],
        ['Ano', 'Formação ou marco', 'Espaço para cursos, prêmios ou o começo com IA.'],
      ],
      tools: 'Ferramentas',
      toolsNote: 'Lista provisória.',
      portraitAlt: 'Retrato de Dimitri Lyra (imagem provisória)',
    },
    contact: {
      title: 'Contato',
      lead: 'Tem um roteiro, um briefing ou só uma imagem na cabeça?',
      hello: 'Olá, Dimitri. Meu nome é',
      namePh: 'seu nome',
      from: 'da',
      companyPh: 'empresa (opcional)',
      need: 'Preciso de',
      types: ['um filme publicitário', 'imagens de campanha', 'cenas para uma produção', 'um projeto em parceria', 'outra coisa'],
      when: 'para',
      deadlines: ['este mês', 'os próximos 3 meses', 'mais adiante', 'uma data a combinar'],
      scene: 'A cena que imagino:',
      scenePh: 'Descreva em poucas linhas…',
      whatsapp: 'Enviar por WhatsApp',
      email: 'Enviar por e-mail',
      copy: 'Copiar briefing',
      copied: 'Briefing copiado.',
      copyFail: 'Não foi possível copiar. Selecione o texto e copie manualmente.',
      need_name: 'Escreva seu nome para enviar.',
      subject: 'Proposta de projeto',
      chat: 'Falar no WhatsApp',
      chatText: 'O jeito mais rápido de falar comigo: abre uma conversa direto no WhatsApp.',
      chatMsg: 'Olá, Dimitri! Vi seu portfólio e gostaria de conversar sobre um projeto.',
      quoteTitle: 'Pedir um orçamento',
      quoteText: 'Prefere mandar os detalhes já organizados? Preencha abaixo e envie.',
      nameLabel: 'Seu nome',
      companyLabel: 'Empresa (opcional)',
      typeLabel: 'Preciso de',
      whenLabel: 'Para quando',
      direct: 'Contato direto',
      pending: 'Os canais de envio ainda não foram configurados. Você já pode copiar o briefing.',
    },
    footer: { cta: 'Tem uma cena para criar?', talk: 'Vamos conversar', based: 'Rio de Janeiro, Brasil' },
    notFound: { title: 'Cena cortada', text: 'Esta página não existe ou mudou de lugar.', back: 'Voltar ao início' },
  },
  en: {
    nav: { portfolio: 'Work', about: 'About', contact: 'Contact' },
    menu: 'Menu',
    close: 'Close',
    tv: { home: 'Home', sound: 'TV sound' },
    skip: 'Skip to content',
    description: 'Dimitri Lyra, Generative AI Artist from Rio de Janeiro. AI imagery and video for advertising and film.',
    role: 'Generative AI Artist',
    tagline: 'Gen AI Artist',
    focus: 'AI Imagery & Video for Advertising and Film',
    demo: 'Demo content',
    soon: 'coming soon',
    slate: {
      label: 'Clapperboard',
      hint: 'Click to clap',
      skip: 'Skip intro',
      enter: 'Click the clapperboard to enter with sound',
      channel: 'CH 03',
      production: 'Production',
      role: 'Role',
      roll: 'Roll',
      scene: 'Scene',
      take: 'Take',
      format: 'Format',
      formatValue: 'Advertising & Film',
      place: 'Location',
      placeValue: 'Rio de Janeiro',
    },
    reel: {
      watch: 'Watch showreel',
      pause: 'Pause',
      play: 'Play',
      frame: 'Frame',
      lens: 'Move your cursor to see the structure of the scene',
      empty: 'The showreel is coming soon.',
      noticeTitle: 'Notice',
      notice: 'Protected by copyright. All rights reserved to the author. Selling, copying, reproducing or using this video commercially without written permission is prohibited.',
      noticeOk: 'I understand, watch',
    },
    home: {
      statement: 'I turn scripts, briefs and references into scenes that speak the language of cinema.',
      where: 'From Rio de Janeiro, for brands, agencies and production companies in Brazil and abroad.',
      selected: 'Selected work',
      all: 'See all work',
    },
    process: {
      title: 'From script to frame',
      heading: 'EXT. SHORELINE — LATE AFTERNOON',
      line: 'A lone figure on the rocks waits for the sun to touch the sea.',
      step: 'step',
      stages: [
        ['Script', 'I start with intent: who is in the scene, what they feel and what the brand needs to say.'],
        ['Composition', 'Framing, lens and the place of every element, before any detail.'],
        ['Light', 'Direction, contrast and atmosphere. This is where an image gets a time and a place.'],
        ['Frame', 'Color, texture and finish, with character and set consistent for the next shot.'],
      ],
    },
    portfolio: {
      title: 'Work',
      intro: 'Campaigns, films, image studies and personal projects.',
      all: 'All',
      grid: 'Grid',
      index: 'Index',
      empty: 'Nothing in this category yet.',
    },
    project: {
      client: 'Client',
      year: 'Year',
      category: 'Category',
      role: 'My role',
      tools: 'Tools',
      format: 'Format',
      about: 'The project',
      video: 'Film',
      playVideo: 'Play',
      compare: 'From reference to result',
      before: 'Reference',
      after: 'Result',
      compareLabel: 'Compare reference and result',
      gallery: 'Frames',
      credits: 'Credits',
      next: 'Next project',
      open: 'Enlarge image',
      prev: 'Previous',
      forward: 'Next',
    },
    about: {
      title: 'About',
      lead: 'Artificial intelligence is the camera. The direction is still human.',
      body: [
        'I am Dimitri Lyra, based in Rio de Janeiro, working with generative AI for film and advertising.',
        'I create images and video from scripts, briefs and visual references, for advertising campaigns, production companies and agencies.',
        'I care about what makes an image feel filmed: realism, composition, lighting, camera movement and the continuity of characters and sets from one shot to the next.',
      ],
      craft: 'Craft',
      skills: [
        ['Realism', 'Skin, matter and physics that do not give the tool away.'],
        ['Composition', 'Every frame has a point of view.'],
        ['Lighting', 'Motivated light, true to time and place.'],
        ['Camera', 'Movement with narrative intent.'],
        ['Consistency', 'An art direction that holds from the first frame to the last.'],
        ['Continuity', 'The same character and the same set, shot after shot.'],
      ],
      path: 'Path',
      timeline: [
        ['Year', 'Role and company', 'Space for your most recent experience.'],
        ['Year', 'Role and company', 'Space for an earlier experience.'],
        ['Year', 'Education or milestone', 'Space for courses, awards or your first steps with AI.'],
      ],
      tools: 'Tools',
      toolsNote: 'Provisional list.',
      portraitAlt: 'Portrait of Dimitri Lyra (placeholder image)',
    },
    contact: {
      title: 'Contact',
      lead: 'Got a script, a brief or just an image in your head?',
      hello: 'Hi Dimitri. My name is',
      namePh: 'your name',
      from: 'from',
      companyPh: 'company (optional)',
      need: 'I need',
      types: ['an advertising film', 'campaign imagery', 'scenes for a production', 'a creative partnership', 'something else'],
      when: 'for',
      deadlines: ['this month', 'the next 3 months', 'a later date', 'a date to be decided'],
      scene: 'The scene I have in mind:',
      scenePh: 'Describe it in a few lines…',
      whatsapp: 'Send via WhatsApp',
      email: 'Send by email',
      copy: 'Copy brief',
      copied: 'Brief copied.',
      copyFail: 'Could not copy. Select the text and copy it manually.',
      need_name: 'Add your name to send.',
      subject: 'Project inquiry',
      chat: 'Chat on WhatsApp',
      chatText: 'The fastest way to reach me: it opens a conversation straight on WhatsApp.',
      chatMsg: 'Hi Dimitri! I saw your portfolio and I would like to talk about a project.',
      quoteTitle: 'Request a quote',
      quoteText: 'Prefer to send the details already organised? Fill in the form below and send it.',
      nameLabel: 'Your name',
      companyLabel: 'Company (optional)',
      typeLabel: 'I need',
      whenLabel: 'For when',
      direct: 'Direct contact',
      pending: 'Sending channels are not set up yet. You can already copy the brief.',
    },
    footer: { cta: 'Got a scene to create?', talk: 'Let’s talk', based: 'Rio de Janeiro, Brazil' },
    notFound: { title: 'Scene cut', text: 'This page does not exist or has moved.', back: 'Back to home' },
  },
};

export type Dict = typeof defaults.pt & { categories: Record<string, string> };
type Overrides = Record<string, unknown>;

/** Aplica as mudanças do painel ("about.lead": "…") sobre os originais; o que não encaixar é ignorado. */
function build(lang: Lang): Dict {
  const copy: any = structuredClone(defaults[lang]);
  for (const [path, value] of Object.entries((overrides as Record<Lang, Overrides>)[lang] ?? {})) {
    const keys = path.split('.');
    const last = keys.pop()!;
    const node = keys.reduce((n: any, key) => n?.[key], copy);
    if (node && typeof node[last] === typeof value && Array.isArray(node[last]) === Array.isArray(value)) node[last] = value;
  }
  copy.categories = Object.fromEntries(config.categories.map((c) => [c.id, c[lang] || c.pt]));
  return copy;
}

const dict: Record<Lang, Dict> = { pt: build('pt'), en: build('en') };

export const t = (lang: Lang) => dict[lang];
