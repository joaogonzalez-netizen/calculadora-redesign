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

export const FLAGS_DROP_PADRAO: FlagsDrop = { posicao: 'C', acao: 'painel', acesso: 'degustacao', temFlix: false, temIa: false };
export const FLAGS_DROP_KEY = 'stlseller_finder_drop_flags_v3';

const POSICOES: PosicaoDrop[] = ['A', 'A2', 'B', 'C'];
const ACOES: AcaoDrop[] = ['botoes', 'painel'];
const ACESSOS: AcessoDrop[] = ['degustacao', 'produto'];

export function lerFlagsDrop(): FlagsDrop {
  const salvo = readJson<Partial<FlagsDrop>>(FLAGS_DROP_KEY, {});
  return {
    posicao: POSICOES.includes(salvo.posicao as PosicaoDrop) ? (salvo.posicao as PosicaoDrop) : FLAGS_DROP_PADRAO.posicao,
    acao: ACOES.includes(salvo.acao as AcaoDrop) ? (salvo.acao as AcaoDrop) : FLAGS_DROP_PADRAO.acao,
    acesso: ACESSOS.includes(salvo.acesso as AcessoDrop) ? (salvo.acesso as AcessoDrop) : FLAGS_DROP_PADRAO.acesso,
    temFlix: salvo.temFlix === true,
    temIa: salvo.temIa === true,
  };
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
  /** Posição no drop (1 = mais vendido). */
  posicao: number;
  nome: string;
  emoji: string;
  /** Vendas acumuladas recentes nos marketplaces. */
  vendas: CampoDrop;
  /** Custo médio de produção (R$). `estimado` = vem de estimativa, não de custo real. */
  custo: CampoDrop & { estimado: boolean };
  /** Margem estimada (%). */
  margem: CampoDrop;
  /** Preço médio praticado no marketplace (R$). */
  preco: CampoDrop;
}

const FONTE = 'Marketplaces (mock)';
const DATA = '2026-11-30';
const c = (valor: number | null): CampoDrop => ({ valor, fonte: FONTE, atualizadoEm: DATA });
const custo = (valor: number | null, estimado = true) => ({ ...c(valor), estimado });

/** Números de exemplo. O 6º modelo tem custo indisponível para exercitar o "—". */
export const DROP_ATUAL: ModeloDrop[] = [
  { id: 'dp1', posicao: 1, nome: 'Porta-ampola organizador', emoji: '🧴', vendas: c(52000), custo: custo(6.4), margem: c(58), preco: c(29.9) },
  { id: 'dp2', posicao: 2, nome: 'Suporte de fone articulado', emoji: '🎧', vendas: c(41000), custo: custo(8.1), margem: c(54), preco: c(34.9) },
  { id: 'dp3', posicao: 3, nome: 'Organizador de cabos modular', emoji: '🔌', vendas: c(33500), custo: custo(4.2), margem: c(61), preco: c(19.9) },
  { id: 'dp4', posicao: 4, nome: 'Vaso geométrico autoirrigável', emoji: '🪴', vendas: c(27800), custo: custo(11.5), margem: c(47), preco: c(54.9) },
  { id: 'dp5', posicao: 5, nome: 'Porta-escovas minimalista', emoji: '🪥', vendas: c(19200), custo: custo(5.7), margem: c(52), preco: c(24.9) },
  { id: 'dp6', posicao: 6, nome: 'Suporte de tablet dobrável', emoji: '📱', vendas: c(14600), custo: custo(null), margem: c(null), preco: c(44.9) },
];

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
