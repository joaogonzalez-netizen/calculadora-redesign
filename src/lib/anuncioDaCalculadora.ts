// Passagem de dados da Calculadora para o Gerador de anúncios ("Gerar anúncio" no resumo).
// Fica em sessionStorage: vale só até fechar a aba, e o Gerador a descarta ao abrir pelo menu.

import type { Canal } from '../types';
import { readSession, writeSession, removeSession } from './sessionJson';

const KEY = 'stlseller_anuncio_da_calculadora';

export interface AnuncioDaCalculadora {
  calculoId: number | null;
  nome: string;
  canal: Canal;
  pesoG: number;
  preco: number;
}

export function guardarAnuncioDaCalculadora(d: AnuncioDaCalculadora): void {
  writeSession(KEY, d);
}
export function lerAnuncioDaCalculadora(): AnuncioDaCalculadora | null {
  return readSession<AnuncioDaCalculadora | null>(KEY, null);
}
export function limparAnuncioDaCalculadora(): void {
  removeSession(KEY);
}

/** Marketplace do Gerador que corresponde ao canal da Calculadora (ids de GERADOR_MARKETPLACES_VISIVEIS). */
export function marketplaceDoCanal(canal: Canal): string | null {
  if (canal.startsWith('Mercado Livre')) return 'ml';
  if (canal === 'Shopee') return 'shopee';
  if (canal === 'Etsy') return 'etsy';
  return null;
}
