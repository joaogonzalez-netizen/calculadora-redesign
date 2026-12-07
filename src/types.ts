// Schemas per PRD seção 5/6, preservar nomes de campos exatamente.

export type Canal = 'Venda direta' | 'Mercado Livre' | 'Mercado Livre Argentina' | 'Mercado Livre México' | 'Shopee' | 'Etsy' | 'TikTok Shop';
export type ModoPrec = 'preco' | 'margem';
export type Moeda = 'BRL' | 'USD' | 'EUR' | 'ARS' | 'MXN' | 'GBP' | 'AUD';
export type CustoCategoria = 'Embalagem' | 'Mão de obra' | 'Acabamento' | 'Outro' | 'Outras';
export type PgtoId = 'debito' | 'credito' | 'pix' | 'custom';
export type MlTipo = 'classico' | 'premium';
export type ShopeeTipo = 'cnpj' | 'cpf';

export interface Impressora {
  nome: string;
  kwh: number;
}

export interface Filamento {
  nome: string;
  tipo: string;
  cor: string;
  preco: number; // R$/kg
}

export interface CustoExtra {
  nome: string;
  valor: number;
  categoria: CustoCategoria;
  ativo: boolean;
}

export interface FilamentoItem {
  id: string;
  nome: string;
  cor: string;
  precoKg: number;
  pesoG: number;
}

export interface AccItem {
  id: string;
  nome: string;
  valor: number;
  categoria: CustoCategoria;
}

export interface Preferencias {
  impressora: string; // index as string, '' = nenhuma
  kwh: number;
  filamento: string; // index as string, '' = nenhum
  imposto: number;
  margem: number;
  descontoPix: number;
  moeda: Moeda;
  taxaDebito: number;
  taxaCredito: number;
  taxaPix: number;
  impostoEs?: number; // só versão ES, ausente = IVA 21%
  moedaEs?: Moeda; // só versão ES, ausente = ARS
  impostoEn?: number; // só versão EN, ausente = 0% (sem imposto padrão)
  moedaEn?: Moeda; // só versão EN, ausente = USD
}

export type ParcelasCredito = 1;
export type GrupoLinha = 'marketplace' | 'direta' | 'outro';
export type ModoComparativo = 'margem' | 'preco';

/** Custo e resultado de vender a peça em um canal/forma de pagamento (comparativo do wizard). */
export interface LinhaComparativo {
  id: string;
  grupo: GrupoLinha;
  /** Chave i18n do rótulo; ausente nos "outros" (usam `nome`). */
  labelKey?: string;
  nome?: string;
  parcelas?: ParcelasCredito;
  canal?: Canal;
  preco: number;
  comissaoPct: number;
  /** Toda taxa do comparativo é estimada; no Mercado Livre depende da categoria. */
  taxaEstimada?: boolean;
  fixos: number;
  imposto: number;
  custo: number;
  lucro: number;
  margem: number;
}

// Anúncio vindo da extensão: o cálculo master é o produto; kits e cores são filhos dele.
// O kit herda os custos base do master (impressora, kWh, imposto, taxas do canal) e ajusta
// só o que muda; a cor só troca o filamento (cor e, se informado, o preço/kg).
export interface CorKit {
  id: string;
  nome: string;
  hex: string;
  precoKg: number; // 0 = usa o preço/kg do filamento base
  precoAnuncio: number; // 0 = usa o preço do kit
  estoque: number;
}

export interface KitAnuncio {
  id: string;
  nome: string;
  pecas: number; // quantas peças base o kit leva (multiplica peso e tempo)
  extras: number; // custo extra só deste kit (ex.: embalagem maior)
  precoAnuncio: number;
  vendidos: number;
  cores: CorKit[];
}

// Que variações o anúncio tem: só cores, só kits, ou kits com cores dentro.
export type TipoVariacao = 'cores' | 'kits' | 'kits-cores';

export interface AnuncioMaster {
  tipo?: TipoVariacao; // ausente = 'kits-cores' (cálculos salvos antes do seletor)
  titulo: string;
  foto: string;
  canal: Canal;
  link: string;
  vendidos: number;
  kits: KitAnuncio[];
}

// Resultado de cada kit × cor, guardado no histórico para a linha expansível.
export interface VarianteResumo {
  kit: string;
  cor: string;
  hex: string;
  custo: number;
  preco: number;
  lucro: number;
  margem: number;
}

export interface HistoricoEntry {
  // Anúncio do Seller (Anúncios marketplace) vinculado a este cálculo, quando não há link público.
  anuncioProdutoId?: string;
  anuncioProdutoNome?: string;
  anuncioMaster?: AnuncioMaster;
  variantes?: VarianteResumo[];
  id: number; // Date.now()
  // Guardados para que copiar o cálculo para outro canal mantenha os extras e o preço do kWh.
  accItems?: AccItem[];
  precoKwh?: number;
  nome: string;
  marketplace: Canal;
  custoUnit: number;
  precoConsumidor: number;
  precoVarejo: number;
  lucroBruto: number;
  lucroLiquido: number;
  margem: number;
  potMensal: number;
  taxaFalha: number;
  custoKwh: number;
  peso: number;
  filamentoItems: FilamentoItem[];
  tempoH: number;
  qtd: number;
  imposto: number;
  modoPrec: ModoPrec;
  margemDesejada: number;
  precoVenda: number;
  stlLink: string;
  concorrenteLink: string;
  anuncioLink: string;
  comPromo: boolean;
  descontoPromo: number;
  precoParaLoja?: number;
  precoVendaLoja?: number;
  // Cálculo cadastrado pelo catálogo de Venda direta (só estes entram no catálogo).
  origemCatalogo?: boolean;
  // Salvos pelo wizard: custo e margem em todos os canais no momento do salvamento.
  canais?: LinhaComparativo[];
  canaisModo?: ModoComparativo;
  canaisMoeda?: Moeda;
  // formato antigo, mantido só pra leitura de exemplos semeados
  custoFilamento?: number;
}

export interface MlFreteInfo {
  faixaPesoLabel: string;
  faixaPrecoLabel: string;
  custo: number;
}

export interface CanalTaxas {
  pct: number;
  fixo: number;
  freteInfo?: MlFreteInfo;
}

export interface CalculoState {
  nomePeca: string;
  stlLink: string;
  concorrenteLink: string;
  anuncioLink: string;

  impressoraIdx: string; // '' | 'custom' | index
  custoKwh: number;
  precoKwh: number;
  quantidade: number;
  horasImpressao: number;
  minutosImpressao: number;
  taxaFalha: number;

  filamentoItems: FilamentoItem[];

  modoPrec: ModoPrec;
  precoVenda: number;
  margemDesejada: number;
  imposto: number;
  comPromo: boolean;
  descontoPromo: number;

  canalAtivo: Canal;

  // Venda direta
  pgtoSelecionado: PgtoId;
  taxaCartaoPct: number;
  pgtoPixTaxa: number;
  pgtoPixDesconto: number;
  outraParcelas: number;
  pgtoCustom: number;
  freteDiretoCusto: number;
  revendaAtiva: boolean; // habilita o bloco de revenda para loja
  precoParaLoja: number; // quanto a loja parceira paga por peça (0 = não informado)
  precoVendaLoja: number; // quanto a loja vende ao consumidor final (0 = não informado)

  // Mercado Livre
  mlTipo: MlTipo;
  mlCategoria: string;
  mlComissaoManual: boolean;
  mlComissao: number;
  mlPesoEmbalagem: number;
  mlImposto: number;
  mlAds: number;
  mlExtras: number;

  // Mercado Livre Argentina (canal próprio, separado de 'Mercado Livre')
  mlArCategoria: string;
  mlArTipo: MlTipo;
  mlArComissaoManual: boolean;
  mlArComissao: number;
  mlArPesoEmbalagem: number;

  // Mercado Livre México (canal próprio, mesma estrutura do Brasil/Argentina)
  mlMxCategoria: string;
  mlMxTipo: MlTipo;
  mlMxComissaoManual: boolean;
  mlMxComissao: number;
  mlMxPesoEmbalagem: number;
  mlMxFreteGratis: boolean; // opcional abaixo de $299

  // Shopee
  shopeeTipo: ShopeeTipo;
  shopeeCpfAlto: boolean;
  shopeeFrete: number;
  shopeeCampanhaDestaque: boolean;
  shopeeComissaoExtra: number;
  shopeeCupomProprio: boolean;
  shopeeCupomValor: number;

  // Etsy
  etsyFrete: number;

  // TikTok Shop
  tiktokFrete: number;
  tiktokNovoVendedor: boolean;

  accItems: AccItem[];

  adsAtivo: boolean;

}

export interface CalculoResultado {
  custoUnit: number;
  cMaterial: number;
  cEnergia: number;
  cFalha: number;
  cAcc: number;
  precoConsumidor: number;
  precoVarejo: number;
  precoComPromo: number;
  lucroBruto: number;
  lucroLiquido: number;
  margem: number;
  taxaValor: number;
  taxas: CanalTaxas;
  pecasDia: number;
  ciclosDia: number;
  potDiario: number;
  potMensal: number;
}
