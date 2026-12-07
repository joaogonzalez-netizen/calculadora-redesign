// Finder · Drop STLFLIX (cross-sell STLFLIX + STLIA dentro do STLSeller).
// Protótipo sem backend: o drop é um mock estático, as flags de teste A/B e o
// acesso simulado do seller vivem em localStorage. Em produção:
//  - o drop vem da curadoria do time (6 modelos, semanal) + dados de mercado;
//  - cada campo numérico carrega fonte e data (ver CampoDrop) e nunca é hardcoded;
//  - flags e acesso vêm do serviço de feature flags / plano do seller.
import { readJson, writeJson } from './storage';

export type PosicaoDrop = 'A' | 'A2' | 'B' | 'C';
export type AcaoDrop = 'botoes' | 'painel';
export type AcessoDrop = 'degustacao' | 'produto';
export type ProdutoDrop = 'flix' | 'ia';

export interface FlagsDrop {
  posicao: PosicaoDrop;
  acao: AcaoDrop;
  acesso: AcessoDrop;
  /** Acesso simulado do seller (em produção: plano real). */
  temFlix: boolean;
  temIa: boolean;
}

export const FLAGS_DROP_PADRAO: FlagsDrop = { posicao: 'B', acao: 'painel', acesso: 'produto', temFlix: false, temIa: false };
export const FLAGS_DROP_KEY = 'stlseller_finder_drop_flags_v3';


/** Posição (faixa lateral) e acesso (página de produto) são fixos; só o acesso simulado do seller varia. */
export function lerFlagsDrop(): FlagsDrop {
  const salvo = readJson<Partial<FlagsDrop>>(FLAGS_DROP_KEY, {});
  return { ...FLAGS_DROP_PADRAO, temFlix: salvo.temFlix === true, temIa: salvo.temIa === true };
}

export function salvarFlagsDrop(f: FlagsDrop) {
  writeJson(FLAGS_DROP_KEY, f);
}

/** Valor com rastreabilidade: `valor` null = indisponível (a UI mostra "—", nunca zero). */
export interface CampoDrop {
  valor: number | null;
  fonte: string;
  atualizadoEm: string;
}

export interface ModeloDrop {
  id: string;
  /** Ordem no bloco (1 = primeiro). Só ordena: não é exibida como ranking. */
  posicao: number;
  nome: string;
  /** Fallback visual (prévia 3D e gerador) quando não há foto. */
  emoji: string;
  /** Slug do drop na plataforma STLFLIX. */
  slug: string;
  /** Página do drop na STLFLIX (destino do "Baixar pronto"). */
  urlFlix: string;
  /** Página do modelo no STLIA; só existe nos drops que têm versão gerável. Sem ela o modal mostra só o download. */
  urlIa?: string;
  /** Fotos do drop, a primeira é a capa. Alimenta o carrossel. */
  imagens: string[];
  /** Quantidade de modelos dentro do drop. */
  modelosQtd: number;
  /** Data de lançamento do drop (AAAA-MM-DD). */
  lancadoEm: string;
  /** Vendas acumuladas recentes nos marketplaces. */
  vendas: CampoDrop;
  /** Custo médio de produção (R$). `estimado` = vem de estimativa, não de custo real. */
  custo: CampoDrop & { estimado: boolean };
  /** Margem estimada (%). */
  margem: CampoDrop;
  /** Preço médio praticado no marketplace (R$). */
  preco: CampoDrop;
}

const DATA = '2026-11-30';

const CDN = 'https://stlflix.b-cdn.net/';
const foto = (arquivo: string) => `${CDN}${arquivo}?width=600&format=webp`;
const URL_DROP = (slug: string) => `https://platform.stlflix.com/pt-BR/drops/${slug}`;
const URL_IA = (slug: string) => `https://ai.stlflix.com/model/${slug}`;
/** Métricas de mercado ainda sem fonte (o time de desenvolvimento define): a UI mostra "—". */
const SEM_DADO = { fonte: 'Pendente (backend)', atualizadoEm: DATA };
const pendente = () => ({ vendas: { valor: null, ...SEM_DADO }, custo: { valor: null, ...SEM_DADO, estimado: true }, margem: { valor: null, ...SEM_DADO }, preco: { valor: null, ...SEM_DADO } });

/** Os drops desta semana, na ordem de exibição. Fotos e dados vêm das páginas públicas dos drops (sem a arte de capa). Contrato de backend: docs/contrato-backend-drop-finder.md */
export const DROP_ATUAL: ModeloDrop[] = [
  {
    id: 'community-drop-35', posicao: 1, nome: 'Santinhos do Monitor', emoji: '🖥️', slug: 'community-drop-35',
    urlFlix: URL_DROP('community-drop-35'), urlIa: URL_IA('screen-companion'), modelosQtd: 15, lancadoEm: '2026-11-27',
    imagens: ['Little_Savior_Monitor_Buddy_thumb_PT_BR_0a9f8e165b.png', 'Heart_Wink_Monitor_Buddy_thumb_PT_BR_59ff4d030e.png', 'Good_Shepherd_Monitor_Buddy_thumb_PT_BR_cf17d4774f.png', 'Sacred_Heart_Monitor_Buddy_thumb_PT_BR_e59a0562a0.png', 'Holy_Prayer_Monitor_Buddy_thumb_PT_BR_b47d59af59.png'].map(foto),
    ...pendente(),
  },
  {
    id: 'drop-390', posicao: 2, nome: 'Vial Guard', emoji: '🧴', slug: 'drop-390',
    urlFlix: URL_DROP('drop-390'), urlIa: URL_IA('vial-guard'), modelosQtd: 11, lancadoEm: '2026-12-04',
    imagens: ['Rose_Bloom_Vial_Casethumb_PT_BR_9b453376cd.png', 'Wicker_Jar_Vial_Casethumb_PT_BR_58bd9d0336.png', 'Cobblestone_Vial_Case_thumb_PT_BR_e2f8816ba5.png', 'Tin_Can_Vial_Casethumb_PT_BR_266f0b3513.png', 'Trail_Flask_Vial_Casethumb_PT_BR_b28b9fb315.png'].map(foto),
    ...pendente(),
  },
  {
    id: 'extra-drop-108', posicao: 3, nome: 'Fragrância Intensa', emoji: '🕯️', slug: 'extra-drop-108',
    urlFlix: URL_DROP('extra-drop-108'), modelosQtd: 7, lancadoEm: '2025-07-28',
    imagens: ['Crumpled_Calm_Incense_Holderthumb_cd3c2cc5a5.jpg', 'Zen_Balance_Incense_Holder_thumb_c34c16e752.png', 'Misty_Peak_Backflow_Burnerthumb_3342309bd3.jpg', 'Still_Waters_Incense_Holderthumb_397500ceb5.jpg', 'Slow_Burn_Incense_Holderthumb_c8570208b5.jpg'].map(foto),
    ...pendente(),
  },
  {
    id: 'drop-379', posicao: 4, nome: 'Surpresas Natalinas de Tricô', emoji: '🎄', slug: 'drop-379',
    urlFlix: URL_DROP('drop-379'), modelosQtd: 7, lancadoEm: '2026-10-28',
    imagens: ['Cozy_Reindeer_thumb_PT_BR_ec3d658fce.png', 'Scarfed_Penguinthumb_PT_BR_418e134e77.png', 'Little_Workshop_Elfthumb_PT_BR_4d32852f58.png', 'Gingerbread_Buddy_thumb_PT_BR_3abf1b3aa6.png', 'Jolly_Santa_thumb_PT_BR_3583532034.png'].map(foto),
    ...pendente(),
  },
  {
    id: 'drop-388', posicao: 5, nome: 'Histórias Santas na Parede', emoji: '🖼️', slug: 'drop-388',
    urlFlix: URL_DROP('drop-388'), modelosQtd: 6, lancadoEm: '2026-11-30',
    imagens: ['Walking_on_Water_Wall_Panelthumb_PT_BR_186052e9b4.png', 'Reach_of_Faith_Wall_Panelthumb_PT_BR_4460f4f01f.png', 'The_Crucifixion_Wall_Panel_thumb_PT_BR_2828dfc570.png', 'The_Good_Shepherd_Wall_Panelthumb_PT_BR_c8ec36ad8a.png', 'Holy_Family_Wall_Panel_thumb_PT_BR_bd3fdbf735.png'].map(foto),
    ...pendente(),
  },
];

/** O bloco reserva sempre 6 posições; o backend completa as que faltarem (regra no contrato). */
export const DROP_SLOTS = 6;

export const DROP_ATUALIZADO_DIA = 'monday'; // TODO(conteúdo): confirmar o dia real (ponto em aberto 1).

/** Mock da política de créditos do STLIA (ponto em aberto 4) e do limite de prévias grátis (ponto em aberto 3). */
export const CREDITOS_POR_GERACAO = 5;
export const PREVIAS_GRATIS_POR_DIA = 3;
export const PREVIAS_KEY = 'stlseller_finder_drop_previas';

/** Páginas de produto (versão "página de produto"). TODO: confirmar URLs oficiais. */
export const URL_PRODUTO: Record<ProdutoDrop, string> = {
  flix: 'https://stlflix.com',
  ia: 'https://stlia.com',
};

export const TEXTURAS = ['liso', 'madeira', 'marmore', 'metal'] as const;
export const FORMAS = ['original', 'redondo', 'hexagonal'] as const;
export type Textura = (typeof TEXTURAS)[number];
export type Forma = (typeof FORMAS)[number];

export function previasUsadasHoje(): number {
  const salvo = readJson<{ dia: string; n: number }>(PREVIAS_KEY, { dia: '', n: 0 });
  return salvo.dia === new Date().toISOString().slice(0, 10) ? salvo.n : 0;
}

export function registrarPrevia() {
  writeJson(PREVIAS_KEY, { dia: new Date().toISOString().slice(0, 10), n: previasUsadasHoje() + 1 });
}

// --- Analytics (Amplitude) ------------------------------------------------
// A camada real ainda é dependência do produto. Este stub centraliza os nomes e
// as propriedades comuns; trocar o corpo por amplitude.track() quando existir.
export type EventoDrop =
  | 'finder_drop_viewed'
  | 'finder_drop_card_clicked'
  | 'finder_drop_download_clicked'
  | 'finder_drop_generate_clicked'
  | 'finder_drop_preview_opened'
  | 'finder_drop_preview_generated'
  | 'finder_drop_paywall_viewed'
  | 'finder_drop_paywall_cta_clicked'
  | 'finder_drop_myads_clicked';

export interface EventoDropRegistro {
  evento: EventoDrop;
  props: Record<string, string | number | boolean>;
}

declare global {
  interface Window {
    __finderDropEventos?: EventoDropRegistro[];
  }
}

export function rastrearDrop(evento: EventoDrop, flags: FlagsDrop, extra: Record<string, string | number | boolean> = {}) {
  const props = {
    seller_id: 'mock-seller',
    plano: 'mock',
    tem_acesso_stlflix: flags.temFlix,
    tem_acesso_stlia: flags.temIa,
    variacao_posicao: flags.posicao,
    variacao_acao: flags.acao,
    variacao_acesso: flags.acesso,
    ...extra,
  };
  (window.__finderDropEventos ??= []).push({ evento, props });
  if (import.meta.env.DEV) console.info('[finder-drop]', evento, props);
}

/** O bloco aparece em todas as abas de marketplace (mesmo conteúdo), menos nas vitrines Personalizáveis e Modelos STLFLIX. */
export const abaTemDrop = (aba: string) => ['todos', 'shopee', 'ml', 'mlar', 'etsy'].includes(aba);
