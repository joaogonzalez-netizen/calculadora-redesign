import type { AnuncioMaster, CalculoState, Canal, CorKit, KitAnuncio, TipoVariacao, VarianteResumo } from '../types';
import { calcular } from './calc';
import { getHistorico, saveHistoricoArr } from './storage';
import { precoProdutoNumero, type Produto } from './produtosMock';
import fotoEstrela from '../assets/gerador-produto-mock.jpg';

let seq = 0;
export function novoId(prefixo: string): string {
  return `${prefixo}_${Date.now().toString(36)}_${seq++}`;
}

export function novaCor(nome = '', hex = '#c9a227'): CorKit {
  return { id: novoId('cor'), nome, hex, precoKg: 0, precoAnuncio: 0, estoque: 0 };
}

export function novoKit(nome = '', precoAnuncio = 0): KitAnuncio {
  return { id: novoId('kit'), nome, pecas: 1, extras: 0, precoAnuncio, vendidos: 0, cores: [novaCor('Cor 1')] };
}

// Simula o que a extensão entrega ao copiar um anúncio da Shopee/ML: título, foto,
// canal, kits, cores e o preço praticado em cada variação. O mock usa o anúncio
// "Estrela Ponteira JESUS" (2 kits × 3 cores).
export function anuncioExemploShopee(): AnuncioMaster {
  const cores = (preco: number): CorKit[] => [
    { ...novaCor('Dourado', '#c9a227'), precoAnuncio: preco, estoque: 120 },
    { ...novaCor('Vermelho', '#c0392b'), precoAnuncio: preco, estoque: 85 },
    { ...novaCor('Branco', '#e8e8e8'), precoAnuncio: preco, estoque: 60 },
  ];
  return {
    titulo: 'Estrela Ponteira JESUS para Topo de Árvore de Natal Enfeite Natalino 17,5 cm',
    foto: fotoEstrela,
    canal: 'Shopee',
    link: 'https://shopee.com.br/Estrela-Ponteira-JESUS-i.1684889299.23599909318',
    tipo: 'kits-cores',
    vendidos: 0,
    kits: [
      { id: novoId('kit'), nome: 'Estrela JESUS', pecas: 1, extras: 0, precoAnuncio: 29.9, vendidos: 0, cores: cores(29.9) },
      { id: novoId('kit'), nome: 'Kit 2 (presente)', pecas: 2, extras: 1.5, precoAnuncio: 54.9, vendidos: 0, cores: cores(54.9) },
    ],
  };
}

export const tipoDe = (m: AnuncioMaster): TipoVariacao => m.tipo ?? 'kits-cores';

// Cadastro manual: cria o master já na estrutura certa para o tipo escolhido.
export function criarMasterManual(tipo: TipoVariacao, titulo: string, canal: Canal, precoBase: number): AnuncioMaster {
  const kit = novoKit(tipo === 'cores' ? 'Padrão' : 'Kit 1', precoBase);
  if (tipo === 'kits') kit.cores = [{ ...novaCor('', '#9aa09c'), precoAnuncio: 0 }];
  if (tipo === 'cores') kit.cores = [novaCor('Cor 1', '#222222'), novaCor('Cor 2', '#e8e8e8')];
  return { titulo, foto: '', canal, link: '', tipo, vendidos: 0, kits: [kit] };
}

// Anúncio do próprio usuário (Anúncios marketplace): as variações cadastradas viram as
// cores do master, com o preço, o estoque e as vendas que o anúncio já tem.
export function anuncioDoProduto(p: Produto): AnuncioMaster {
  const preco = (v: string) => { const n = precoProdutoNumero(v); return isNaN(n) ? 0 : n; };
  const cores: CorKit[] = p.variacoes.length
    ? p.variacoes.map((v) => ({ ...novaCor(v.nome, v.cor), precoAnuncio: preco(v.preco), estoque: v.estoque }))
    : [novaCor('Cor 1', '#222222')];
  const precoKit = p.variacoes.length ? preco(p.variacoes[0].preco) : preco(p.preco);
  return {
    titulo: p.nome,
    foto: fotoEstrela,
    canal: p.marketplace,
    link: '',
    tipo: 'cores',
    vendidos: p.vendidos,
    kits: [{ id: novoId('kit'), nome: 'Padrão', pecas: 1, extras: 0, precoAnuncio: precoKit, vendidos: p.vendidos, cores }],
  };
}

export interface VarianteCalculada extends VarianteResumo {
  kitId: string;
  corId: string;
}

// Cada kit × cor vira um cálculo derivado do master: peso e tempo multiplicados pelas
// peças do kit, filamento na cor escolhida, extras do kit somados e preço do anúncio.
export function calcularVariantes(state: CalculoState): VarianteCalculada[] {
  const master = state.anuncioMaster;
  if (!master) return [];
  const tempoMin = state.horasImpressao * 60 + state.minutosImpressao;
  const tipo = tipoDe(master);
  // Só cores = um kit só; só kits = uma cor só (a "cor" é o próprio kit).
  const kits = tipo === 'cores' ? master.kits.slice(0, 1) : master.kits;
  return kits.flatMap((kit) =>
    (tipo === 'kits' ? kit.cores.slice(0, 1) : kit.cores).map((cor) => {
      const pecas = Math.max(1, kit.pecas || 1);
      const totalMin = tempoMin * pecas;
      const preco = cor.precoAnuncio || kit.precoAnuncio;
      const r = calcular({
        ...state,
        filamentoItems: state.filamentoItems.map((f) => ({
          ...f,
          pesoG: (f.pesoG || 0) * pecas,
          cor: cor.nome || f.cor,
          precoKg: cor.precoKg > 0 ? cor.precoKg : f.precoKg,
        })),
        horasImpressao: Math.floor(totalMin / 60),
        minutosImpressao: totalMin % 60,
        accItems: [...state.accItems, { id: 'kit_extra', nome: 'Extras do kit', valor: kit.extras || 0, categoria: 'Outro' }],
        modoPrec: 'preco',
        precoVenda: preco,
        comPromo: false,
      });
      return {
        kitId: kit.id, corId: cor.id,
        kit: kit.nome, cor: cor.nome, hex: cor.hex,
        custo: r.custoUnit, preco, lucro: r.lucroLiquido, margem: r.margem,
      };
    }),
  );
}

const HIST_MASTER_SEEDED_KEY = 'stlseller_history_master_seeded';

// Exemplo pronto no Histórico: um cálculo master (2 kits × 3 cores) para mostrar a linha
// expansível sem precisar copiar um anúncio. Semeia uma vez só, mesmo em quem já tinha histórico.
export function seedHistoricoMasterExemplo(nowMs: number): void {
  if (localStorage.getItem(HIST_MASTER_SEEDED_KEY)) return;
  localStorage.setItem(HIST_MASTER_SEEDED_KEY, '1');
  const master = anuncioExemploShopee();
  const PESO_G = 42;
  const PRECO_KG = 75;
  const variantes: VarianteResumo[] = master.kits.flatMap((kit) =>
    kit.cores.map((cor, i) => {
      const custo = kit.pecas * (PESO_G * PRECO_KG / 1000 + 1.1) + kit.extras + 1.2 + i * 0.15;
      const preco = cor.precoAnuncio || kit.precoAnuncio;
      const lucro = preco * (1 - 0.2) - 4 - custo;
      return { kit: kit.nome, cor: cor.nome, hex: cor.hex, custo, preco, lucro, margem: (lucro / preco) * 100 };
    }),
  );
  const media = (f: (v: VarianteResumo) => number) => variantes.reduce((s, v) => s + f(v), 0) / variantes.length;
  const precoMin = Math.min(...variantes.map((v) => v.preco));
  const hist = getHistorico();
  hist.unshift({
    id: nowMs - 3600000, nome: master.titulo, marketplace: 'Shopee',
    custoUnit: media((v) => v.custo), precoConsumidor: precoMin, precoVarejo: precoMin / 2,
    lucroBruto: precoMin - media((v) => v.custo), lucroLiquido: media((v) => v.lucro), margem: media((v) => v.margem),
    potMensal: precoMin * 420, taxaFalha: 2, custoKwh: 0.22, peso: PESO_G,
    filamentoItems: [{ id: 'seed_master_pla', nome: 'STLFlix PLA', cor: 'Dourado', precoKg: PRECO_KG, pesoG: PESO_G }],
    tempoH: 2.2, qtd: 1, imposto: 0, modoPrec: 'preco', margemDesejada: 40, precoVenda: precoMin,
    stlLink: '', concorrenteLink: '', anuncioLink: master.link, comPromo: false, descontoPromo: 10,
    anuncioMaster: master, variantes,
  });
  saveHistoricoArr(hist);
}
