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
export const urlDrop = (slug: string) => `https://platform.stlflix.com/pt-BR/drops/${slug}`;
export const PREFIXO_URL_IA = 'https://ai.stlflix.com/model/';

/** O bloco reserva sempre até 6 posições; o backend (ou o backoffice) preenche as que existirem. */
export const DROP_SLOTS = 6;

/** Registro de um drop como o backoffice o cadastra. Contrato de backend: docs/contrato-backend-drop-finder.md */
export interface CadastroDrop {
  /** Slug do drop na plataforma STLFLIX (também é o id). */
  slug: string;
  nome: string;
  /** Fotos do drop (https), na ordem do carrossel. */
  imagens: string[];
  /** Página do modelo no STLIA; opcional: sem ela o modal mostra só o download. */
  urlIa?: string;
  modelosQtd: number;
  /** AAAA-MM-DD */
  lancadoEm: string;
  ativo: boolean;
}

export const DROPS_KEY = 'stlseller_finder_drops_v1';

/** Drops desta semana (sementes do protótipo), na ordem de exibição. Fotos e dados vêm das páginas públicas dos drops (sem a arte de capa). */
export const DROPS_PADRAO: CadastroDrop[] = [
  {
    slug: 'community-drop-35', nome: 'Santinhos do Monitor', urlIa: PREFIXO_URL_IA + 'screen-companion', modelosQtd: 15, lancadoEm: '2026-11-27', ativo: true,
    imagens: ['Little_Savior_Monitor_Buddy_thumb_PT_BR_0a9f8e165b.png', 'Heart_Wink_Monitor_Buddy_thumb_PT_BR_59ff4d030e.png', 'Good_Shepherd_Monitor_Buddy_thumb_PT_BR_cf17d4774f.png', 'Sacred_Heart_Monitor_Buddy_thumb_PT_BR_e59a0562a0.png', 'Holy_Prayer_Monitor_Buddy_thumb_PT_BR_b47d59af59.png'].map(foto),
  },
  {
    slug: 'drop-390', nome: 'Vial Guard', urlIa: PREFIXO_URL_IA + 'vial-guard', modelosQtd: 11, lancadoEm: '2026-12-04', ativo: true,
    imagens: ['Rose_Bloom_Vial_Casethumb_PT_BR_9b453376cd.png', 'Wicker_Jar_Vial_Casethumb_PT_BR_58bd9d0336.png', 'Cobblestone_Vial_Case_thumb_PT_BR_e2f8816ba5.png', 'Tin_Can_Vial_Casethumb_PT_BR_266f0b3513.png', 'Trail_Flask_Vial_Casethumb_PT_BR_b28b9fb315.png'].map(foto),
  },
  {
    slug: 'extra-drop-108', nome: 'Fragrância Intensa', modelosQtd: 7, lancadoEm: '2025-07-28', ativo: true,
    imagens: ['Crumpled_Calm_Incense_Holderthumb_cd3c2cc5a5.jpg', 'Zen_Balance_Incense_Holder_thumb_c34c16e752.png', 'Misty_Peak_Backflow_Burnerthumb_3342309bd3.jpg', 'Still_Waters_Incense_Holderthumb_397500ceb5.jpg', 'Slow_Burn_Incense_Holderthumb_c8570208b5.jpg'].map(foto),
  },
  {
    slug: 'drop-379', nome: 'Surpresas Natalinas de Tricô', modelosQtd: 7, lancadoEm: '2026-10-28', ativo: true,
    imagens: ['Cozy_Reindeer_thumb_PT_BR_ec3d658fce.png', 'Scarfed_Penguinthumb_PT_BR_418e134e77.png', 'Little_Workshop_Elfthumb_PT_BR_4d32852f58.png', 'Gingerbread_Buddy_thumb_PT_BR_3abf1b3aa6.png', 'Jolly_Santa_thumb_PT_BR_3583532034.png'].map(foto),
  },
  {
    slug: 'drop-388', nome: 'Histórias Santas na Parede', modelosQtd: 6, lancadoEm: '2026-11-30', ativo: true,
    imagens: ['Walking_on_Water_Wall_Panelthumb_PT_BR_186052e9b4.png', 'Reach_of_Faith_Wall_Panelthumb_PT_BR_4460f4f01f.png', 'The_Crucifixion_Wall_Panel_thumb_PT_BR_2828dfc570.png', 'The_Good_Shepherd_Wall_Panelthumb_PT_BR_c8ec36ad8a.png', 'Holy_Family_Wall_Panel_thumb_PT_BR_bd3fdbf735.png'].map(foto),
  },
];

const ehHttps = (v: unknown): v is string => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v);

/** Valida um registro vindo de fora (localStorage hoje, API amanhã). Devolve a lista de erros em português. */
export function validarCadastroDrop(d: Partial<CadastroDrop>, outros: CadastroDrop[]): string[] {
  const erros: string[] = [];
  if (!d.slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) erros.push('Slug inválido: use letras minúsculas, números e hífen (ex.: drop-390).');
  else if (outros.some((o) => o.slug === d.slug)) erros.push('Já existe um drop com esse slug.');
  if (!d.nome || d.nome.trim().length === 0 || d.nome.length > 80) erros.push('Informe o nome (até 80 caracteres).');
  if (!Array.isArray(d.imagens) || d.imagens.length === 0 || !d.imagens.every(ehHttps)) erros.push('Informe ao menos uma foto e use só links https.');
  if (d.urlIa && !(ehHttps(d.urlIa) && d.urlIa.startsWith(PREFIXO_URL_IA) && d.urlIa.length > PREFIXO_URL_IA.length)) erros.push(`O link do STLIA deve começar com ${PREFIXO_URL_IA}`);
  if (typeof d.modelosQtd !== 'number' || !Number.isInteger(d.modelosQtd) || d.modelosQtd < 0) erros.push('Quantidade de modelos deve ser um número inteiro, zero ou mais.');
  if (!d.lancadoEm || !/^\d{4}-\d{2}-\d{2}$/.test(d.lancadoEm) || Number.isNaN(Date.parse(d.lancadoEm))) erros.push('Data de lançamento inválida (AAAA-MM-DD).');
  return erros;
}

/** Lê o cadastro completo (ativos e inativos, na ordem). Entradas inválidas do armazenamento são ignoradas. */
export function lerCadastroDrops(): CadastroDrop[] {
  const salvo = readJson<unknown>(DROPS_KEY, null);
  if (!Array.isArray(salvo)) return DROPS_PADRAO;
  const validos: CadastroDrop[] = [];
  for (const item of salvo as Partial<CadastroDrop>[]) {
    const e = validarCadastroDrop(item, validos);
    if (e.length === 0) validos.push({ ...(item as CadastroDrop), ativo: item.ativo !== false });
  }
  return validos;
}

export function salvarCadastroDrops(lista: CadastroDrop[]) {
  writeJson(DROPS_KEY, lista);
}

export function restaurarDropsPadrao() {
  writeJson(DROPS_KEY, null);
}

/** Drops que o bloco mostra: só os ativos, no máximo 6, na ordem do cadastro. Menos de 6 não deixa posição vazia. */
export function lerDrops(): ModeloDrop[] {
  return lerCadastroDrops()
    .filter((d) => d.ativo)
    .slice(0, DROP_SLOTS)
    .map((d, i) => ({
      id: d.slug, posicao: i + 1, nome: d.nome, emoji: '🧩', slug: d.slug,
      urlFlix: urlDrop(d.slug), urlIa: d.urlIa, imagens: d.imagens, modelosQtd: d.modelosQtd, lancadoEm: d.lancadoEm,
      ...pendente(),
    }));
}

/** Métricas de mercado ainda sem fonte (o time de desenvolvimento define): a UI mostra "—". */
function pendente() {
  const sem = { fonte: 'Pendente (backend)', atualizadoEm: DATA };
  return { vendas: { valor: null, ...sem }, custo: { valor: null, ...sem, estimado: true }, margem: { valor: null, ...sem }, preco: { valor: null, ...sem } };
}

export const DROP_ATUALIZADO_DIA = 'monday'; // TODO(conteúdo): confirmar o dia real (ponto em aberto 1).

/** Mock da política de créditos do STLIA (ponto em aberto 4) e do limite de prévias grátis (ponto em aberto 3). */
export const CREDITOS_POR_GERACAO = 5;
export const PREVIAS_GRATIS_POR_DIA = 3;
export const PREVIAS_KEY = 'stlseller_finder_drop_previas';

/** Home de cada plataforma ("Ver mais modelos"). */
export const URL_PRODUTO: Record<ProdutoDrop, string> = {
  flix: 'https://platform.stlflix.com/pt-BR',
  ia: 'https://ai.stlflix.com/',
};

/** Página de produto de um modelo, pelo slug do produto. */
export const urlModeloFlix = (slug: string) => `https://platform.stlflix.com/pt-BR/product/${slug}`;
export const urlModeloIa = (slug: string) => PREFIXO_URL_IA + slug;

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
