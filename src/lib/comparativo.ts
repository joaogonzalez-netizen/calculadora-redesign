// Comparativo multicanal da Calculadora em passo a passo (ver docs/spec-calculadora-wizard.md).
// Não tem fórmula própria de canal: troca o canal do estado e chama calcular().
// Só os "outros marketplaces" (Amazon, Shein...) usam a fórmula direta, porque o
// app não tem tabela oficial deles: comissão e tarifa fixa vêm do usuário.

import type { Canal, CalculoState, LinhaComparativo, ModoComparativo, ParcelasCredito } from '../types';
import { calcular } from './calc';
import { readJson, writeJson } from './storage';
import { CANAIS, CANAL_LABEL_KEYS } from './canal';
import { canaisVisiveis } from './versoes';
import type { Idioma, RegiaoEs } from './i18n';

export const PREMISSAS_KEY = 'stlseller_comparativo_premissas';


export interface OutroMarketplace {
  id: string;
  nome: string;
  pct: number;
  fixo: number;
}

export interface PremissasComparativo {
  mlBrComissao: number;
  mlArComissao: number;
  mlMxComissao: number;
  /** Comissão digitada pelo usuário na tabela: vale mais que a da categoria do passo 1. */
  mlBrManual?: number;
  mlArManual?: number;
  mlMxManual?: number;
  freteShopee: number;
  freteTiktok: number;
  freteEtsy: number;
  freteDireto: number;
  taxaDebito: number;
  taxaPix: number;
  taxaCredito: Record<ParcelasCredito, number>;
  outros: OutroMarketplace[];
}

// Estimativas editáveis (sem tabela oficial no app): a UI avisa.
export function premissasPadrao(taxaDebito: number, taxaPix: number, taxaCredito1x: number): PremissasComparativo {
  return {
    mlBrComissao: 14, mlArComissao: 14, mlMxComissao: 14,
    freteShopee: 0, freteTiktok: 0, freteEtsy: 0, freteDireto: 0,
    taxaDebito, taxaPix,
    taxaCredito: { 1: taxaCredito1x },
    outros: [
      { id: 'outro_amazon', nome: 'Amazon', pct: 0, fixo: 0 },
      { id: 'outro_shein', nome: 'Shein', pct: 0, fixo: 0 },
    ],
  };
}

export function lerPremissas(padrao: PremissasComparativo): PremissasComparativo {
  const salvo = readJson<Partial<PremissasComparativo>>(PREMISSAS_KEY, {});
  return {
    ...padrao,
    ...salvo,
    taxaCredito: { ...padrao.taxaCredito, ...(salvo.taxaCredito ?? {}) },
    outros: salvo.outros ?? padrao.outros,
  };
}

export function salvarPremissas(p: PremissasComparativo): void {
  writeJson(PREMISSAS_KEY, p);
}

function linhaDeCalculo(
  base: Omit<LinhaComparativo, 'preco' | 'comissaoPct' | 'fixos' | 'imposto' | 'custo' | 'lucro' | 'margem'>,
  s: CalculoState,
): LinhaComparativo {
  const r = calcular(s);
  return {
    ...base,
    preco: r.precoConsumidor,
    comissaoPct: r.taxas.pct * 100,
    taxaEstimada: true,
    fixos: r.taxaValor - r.precoConsumidor * r.taxas.pct,
    imposto: r.precoConsumidor * (s.imposto / 100),
    custo: r.custoUnit,
    lucro: r.lucroLiquido,
    margem: r.margem,
  };
}

function linhaOutro(o: OutroMarketplace, s: CalculoState, custo: number, precoRef: number): LinhaComparativo {
  const impostoPct = s.imposto / 100;
  const pct = o.pct / 100;
  let preco = precoRef;
  if (s.modoPrec === 'margem') {
    const den = 1 - s.margemDesejada / 100 - impostoPct - pct;
    preco = den > 0.01 ? (custo + o.fixo) / den : 0;
  }
  const lucro = preco - custo - preco * impostoPct - preco * pct - o.fixo;
  return {
    id: o.id, grupo: 'outro', nome: o.nome,
    preco, comissaoPct: o.pct, taxaEstimada: true, fixos: o.fixo, imposto: preco * impostoPct, custo, lucro,
    margem: preco > 0 ? (lucro / preco) * 100 : 0,
  };
}

export function canaisDoComparativo(idioma: Idioma, regiao: RegiaoEs, todosMercados: boolean): Canal[] {
  const lista = todosMercados ? CANAIS : canaisVisiveis(idioma, regiao);
  return CANAIS.filter((c) => c !== 'Venda direta' && lista.includes(c));
}

export function calcularComparativo(
  state: CalculoState,
  modo: ModoComparativo,
  premissas: PremissasComparativo,
  canais: Canal[],
  /** Modo "mesmo preço": preço único digitado no comparativo (vale mais que o do passo 4). */
  precoUnico?: number,
): LinhaComparativo[] {
  // Preço de referência do modo "mesmo preço": o digitado, ou o do canal principal.
  const precoRef = precoUnico && precoUnico > 0
    ? precoUnico
    : state.modoPrec === 'preco' && state.precoVenda > 0 ? state.precoVenda : calcular(state).precoConsumidor;
  const base: CalculoState = {
    ...state,
    modoPrec: modo,
    precoVenda: modo === 'preco' ? precoRef : state.precoVenda,
    // a revenda para loja é um cenário da calculadora de canal único, não entra no comparativo
    revendaAtiva: false,
  };
  const linhas: LinhaComparativo[] = [];

  for (const canal of canais) {
    const s: CalculoState = { ...base, canalAtivo: canal };
    // categoria/tipo escolhidos no step 1 valem para o canal ML correspondente
    if (canal === 'Mercado Livre') s.mlComissao = premissas.mlBrManual ?? (state.canalAtivo === 'Mercado Livre' && state.mlComissao > 0 ? state.mlComissao : premissas.mlBrComissao);
    if (canal === 'Mercado Livre Argentina') s.mlArComissao = premissas.mlArManual ?? (state.canalAtivo === canal && state.mlArComissao > 0 ? state.mlArComissao : premissas.mlArComissao);
    if (canal === 'Mercado Livre México') s.mlMxComissao = premissas.mlMxManual ?? (state.canalAtivo === canal && state.mlMxComissao > 0 ? state.mlMxComissao : premissas.mlMxComissao);
    if (canal === 'Shopee') s.shopeeFrete = premissas.freteShopee;
    if (canal === 'TikTok Shop') s.tiktokFrete = premissas.freteTiktok;
    if (canal === 'Etsy') s.etsyFrete = premissas.freteEtsy;
    linhas.push(linhaDeCalculo({ id: canal, grupo: 'marketplace', canal, labelKey: CANAL_LABEL_KEYS[canal] }, s));
  }

  const direta = (id: string, labelKey: string, taxa: number) =>
    linhaDeCalculo(
      { id, grupo: 'direta', labelKey },
      { ...base, canalAtivo: 'Venda direta', taxaCartaoPct: taxa, freteDiretoCusto: premissas.freteDireto },
    );
  linhas.push(direta('direta_pix', 'calc.pix', premissas.taxaPix));
  linhas.push(direta('direta_debito', 'calc.debito', premissas.taxaDebito));
  linhas.push(direta('direta_credito', 'calc.credito', premissas.taxaCredito[1]));

  const custoOutros = calcular({ ...base, canalAtivo: 'Shopee' }).custoUnit;
  for (const o of premissas.outros) {
    if (o.pct > 0 || o.fixo > 0) linhas.push(linhaOutro(o, base, custoOutros, precoRef));
  }
  return linhas;
}
