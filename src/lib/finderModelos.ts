// Faixas de modelos das abas "Modelos STLFLIX" (já calculados) e "Personalizáveis" (STLIA) do Finder.
// Protótipo sem backend: dados de exemplo; "histórico" grava na mesma chave da Calculadora.
import type { HistoricoEntry } from '../types';
import { getHistorico, saveHistoricoArr } from './storage';

/** Objetivo do seller que organiza as camadas do Finder (mesmas categorias da STLFLIX). */
export type Objetivo = 'online' | 'local';

export interface PerfilImpressao {
  /** Texto exibido. */
  tempo?: string;
  tempoH?: number;
  gramas?: number;
}

export interface ModeloFlix {
  id: string;
  /** Slug do produto: platform.stlflix.com/pt-BR/product/<slug>. Valores do mock são ilustrativos. */
  slug: string;
  objetivo: Objetivo;
  nome: string;
  /** Número do modelo na STLFLIX (exibido como "STL #92"). */
  codigo: string;
  emoji: string;
  /** Tempo e filamento por perfil de impressão. O Finder mostra o multicolor e cai no monocolor quando não há. */
  multicolor?: PerfilImpressao;
  monocolor?: PerfilImpressao;
  tamanhoCm?: number;
  tamanhoRotulo?: 'altura' | 'comprimento';
}

/** Medidos numa Bambu Lab A1, bico 0,4 mm (perfil STLFLIX). Exemplos do mock de design; os valores multicolor são ilustrativos. */
export const MODELOS_FLIX: ModeloFlix[] = [
  { id: 'octo', slug: 'bordeaux-the-octopus-wine-holder', objetivo: 'online', nome: 'Bordeaux, The Octopus Wine Holder', codigo: '92', emoji: '🐙', multicolor: { tempo: '80h', tempoH: 80, gramas: 390 }, monocolor: { tempo: '72h', tempoH: 72, gramas: 350 }, tamanhoCm: 21, tamanhoRotulo: 'altura' },
  { id: 'trex', slug: 'skeleton-t-rex', objetivo: 'local', nome: 'Skeleton T-Rex', codigo: '3443', emoji: '🦖', monocolor: { tempo: '1h26', tempoH: 1.43, gramas: 17 }, tamanhoCm: 4, tamanhoRotulo: 'altura' },
  { id: 'ray', slug: 'ray-the-manta-ray', objetivo: 'online', nome: 'Ray, the Manta Ray', codigo: '1514', emoji: '🐟', multicolor: { tempo: '31h10', tempoH: 31.17, gramas: 365 }, monocolor: { tempo: '28h34', tempoH: 28.57, gramas: 330 }, tamanhoCm: 16, tamanhoRotulo: 'comprimento' },
  { id: 'owl', slug: 'night-owl-wall-light', objetivo: 'online', nome: 'Night Owl Wall Light', codigo: '828', emoji: '🦉', multicolor: { tempo: '26h05', tempoH: 26.08, gramas: 300 }, monocolor: { tempo: '23h37', tempoH: 23.62, gramas: 270 }, tamanhoCm: 12.3, tamanhoRotulo: 'altura' },
  { id: 'jesus', slug: 'mini-jesus-companheiro-de-monitor', objetivo: 'local', nome: 'Mini Jesus - Companheiro de Monitor', codigo: '4638', emoji: '🕊️', monocolor: { tempo: '39 min', tempoH: 0.65, gramas: 4 }, tamanhoCm: 3, tamanhoRotulo: 'altura' },
];

export interface ModeloIa {
  id: string;
  /** Slug do modelo: ai.stlflix.com/model/<slug>. Valores do mock são ilustrativos. */
  slug: string;
  objetivo: Objetivo;
  nome: string;
  emoji: string;
  /** Chave i18n do que o seller envia para personalizar. */
  entradaKey: string;
  /** Tempo médio de geração, em minutos. */
  minutos: number;
  creditos: number;
  /** Vendas no nicho, já formatado. */
  vendas: string;
}

export const MODELOS_IA: ModeloIa[] = [
  { id: 'ia1', slug: 'enfeites-da-familia', objetivo: 'local', nome: 'Enfeites da Família', emoji: '🎄', entradaKey: 'modelos.entrada.foto', minutos: 3, creditos: 5, vendas: '1,1 mil' },
  { id: 'ia2', slug: 'chaveiro-com-nome', objetivo: 'local', nome: 'Chaveiro com Nome', emoji: '🔑', entradaKey: 'modelos.entrada.nome', minutos: 1, creditos: 3, vendas: '3,2 mil' },
  { id: 'ia3', slug: 'luminaria-com-foto', objetivo: 'online', nome: 'Luminária com Foto', emoji: '💡', entradaKey: 'modelos.entrada.foto', minutos: 4, creditos: 6, vendas: '860' },
  { id: 'ia4', slug: 'topo-de-bolo-personalizado', objetivo: 'local', nome: 'Topo de Bolo Personalizado', emoji: '🎂', entradaKey: 'modelos.entrada.texto', minutos: 2, creditos: 4, vendas: '540' },
  { id: 'ia5', slug: 'placa-de-porta-com-nome', objetivo: 'online', nome: 'Placa de Porta com Nome', emoji: '🚪', entradaKey: 'modelos.entrada.nome', minutos: 1, creditos: 3, vendas: '720' },
];

const MARCA_FLIX = 'stlflix:';

export function modelosFlixNoHistorico(): Set<string> {
  const ids = new Set<string>();
  for (const h of getHistorico()) if (h.stlLink.startsWith(MARCA_FLIX)) ids.add(h.stlLink.slice(MARCA_FLIX.length));
  return ids;
}

/** Perfil exibido no card: multicolor quando existe, senão monocolor. */
export function perfilDoModelo(m: ModeloFlix): { tipo: 'multicolor' | 'monocolor'; perfil: PerfilImpressao } | null {
  if (m.multicolor) return { tipo: 'multicolor', perfil: m.multicolor };
  if (m.monocolor) return { tipo: 'monocolor', perfil: m.monocolor };
  return null;
}

/** Cria o cálculo no histórico com tempo, peso e tamanho do perfil STLFLIX. O seller ajusta o preço depois. */
export function alternarModeloFlixNoHistorico(m: ModeloFlix): boolean {
  const marca = MARCA_FLIX + m.id;
  const atual = getHistorico();
  if (atual.some((h) => h.stlLink === marca)) {
    saveHistoricoArr(atual.filter((h) => h.stlLink !== marca));
    return false;
  }
  const precoKg = 75;
  const custoKwh = 0.22;
  const perfil = perfilDoModelo(m)?.perfil;
  const gramas = perfil?.gramas ?? 0;
  const tempoH = perfil?.tempoH ?? 0;
  const custoUnit = Math.round((gramas * (precoKg / 1000) + tempoH * 0.12 * custoKwh * 10) * 100) / 100;
  const preco = Math.round((custoUnit / 0.6) * 100) / 100;
  const entrada: HistoricoEntry = {
    id: Date.now(), nome: `${m.nome} (STL #${m.codigo})`, marketplace: 'Mercado Livre',
    custoUnit, precoConsumidor: preco, precoVarejo: custoUnit, lucroBruto: Math.round((preco - custoUnit) * 100) / 100,
    lucroLiquido: Math.round((preco - custoUnit) * 100) / 100, margem: 40, potMensal: 0, taxaFalha: 2, custoKwh, peso: gramas,
    filamentoItems: [{ id: 'flix_' + m.id, nome: 'STLFlix PLA', cor: '', precoKg, pesoG: gramas }],
    tempoH, qtd: 1, imposto: 0, modoPrec: 'margem', margemDesejada: 40, precoVenda: preco,
    stlLink: marca, concorrenteLink: '', anuncioLink: '', comPromo: false, descontoPromo: 10,
  };
  saveHistoricoArr([entrada, ...atual]);
  return true;
}
