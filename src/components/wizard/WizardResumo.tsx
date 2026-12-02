import { useMemo } from 'react';
import { useCalculadora } from '../../context/CalculadoraContext';
import { useI18n } from '../../context/I18nContext';
import { useMoeda } from '../../context/MoedaContext';
import { calcular, precoParaLojaEfetivo } from '../../lib/calc';
import { fmtMoeda } from '../../lib/format';
import { CANAL_LABEL_KEYS } from '../../lib/canal';
import type { CustoCategoria, LinhaComparativo } from '../../types';

interface Camada { key: string; label: string; valor: number; cor: string }

const CAT_KEYS: Record<CustoCategoria, string> = {
  'Embalagem': 'calc.catEmbalagem', 'Mão de obra': 'calc.catMaoDeObra', 'Acabamento': 'calc.catAcabamento',
  'Outro': 'calc.catOutro', 'Outras': 'calc.catOutras',
};
const pct1 = (v: number) => v.toFixed(1).replace('.', ',') + '%';

interface Props {
  melhor: LinhaComparativo | null;
  salvo: boolean;
  onSalvar: () => void;
  onGerarAnuncio: () => void;
  onVerCanais: () => void;
}

// Resumo ao vivo em uma tela só. A peça é desenhada como uma impressão 3D: cada componente
// do preço vira um bloco de camadas empilhadas sobre a mesa, e o bico marca o preço de venda.
export default function WizardResumo({ melhor, salvo, onSalvar, onGerarAnuncio, onVerCanais }: Props) {
  const { state, resultado, faltando } = useCalculadora();
  const { t } = useI18n();
  const { moeda } = useMoeda();
  const fmt = (v: number) => fmtMoeda(v, moeda);
  const r = useMemo(() => calcular(state), [state]);
  const pronto = resultado !== null;

  const minimo = useMemo(() => (pronto ? calcular({ ...state, modoPrec: 'margem', margemDesejada: 0, comPromo: false }).precoConsumidor : 0), [state, pronto]);

  const porCategoria = new Map<CustoCategoria, number>();
  for (const a of state.accItems) porCategoria.set(a.categoria, (porCategoria.get(a.categoria) ?? 0) + (a.valor || 0));
  const somaExtras = [...porCategoria.values()].reduce((s, v) => s + v, 0);
  const freteDireto = Math.max(0, r.cAcc - somaExtras);
  const imposto = pronto ? r.precoConsumidor * (state.imposto / 100) : 0;
  const taxa = pronto ? r.taxaValor : 0;
  const lucro = pronto ? r.lucroLiquido : 0;

  // De baixo para cima, na ordem em que a peça "é construída".
  const camadas: Camada[] = [
    { key: 'material', label: t('wiz.rMaterial'), valor: r.cMaterial, cor: 'var(--wiz-material)' },
    { key: 'energia', label: t('wiz.rEnergia'), valor: r.cEnergia, cor: 'var(--wiz-energia)' },
    { key: 'falha', label: t('wiz.rFalha'), valor: r.cFalha, cor: 'var(--wiz-falha)' },
    ...[...porCategoria.entries()].filter(([, v]) => v > 0).map(([c, v]) => ({ key: 'cat' + c, label: t(CAT_KEYS[c]), valor: v, cor: 'var(--wiz-extras)' })),
    ...(freteDireto > 0 ? [{ key: 'frete', label: t('calc.frete'), valor: freteDireto, cor: 'var(--wiz-frete)' }] : []),
    ...(pronto ? [
      ...(imposto > 0 ? [{ key: 'imposto', label: t('wiz.rImposto'), valor: imposto, cor: 'var(--wiz-imposto)' }] : []),
      { key: 'taxa', label: t('wiz.rTaxas') + ' ~', valor: taxa, cor: 'var(--wiz-taxa)' },
      { key: 'sobra', label: t('wiz.sobra'), valor: Math.max(0, lucro), cor: 'var(--wiz-sobra)' },
    ] : []),
  ];
  const total = camadas.reduce((s, c) => s + c.valor, 0) || 1;
  const precoRef = pronto ? r.precoConsumidor : r.custoUnit;
  const horasPeca = state.horasImpressao + state.minutosImpressao / 60;
  const lucroHora = pronto && horasPeca > 0 ? (lucro * Math.max(1, state.quantidade)) / horasPeca : 0;
  const precoLoja = precoParaLojaEfetivo(state, r);

  return (
    <aside className="card wiz-resumo" aria-label={t('wiz.resumoTitulo')}>
      <div className="wiz-res-topo">
        <span className="wiz-res-rotulo">{pronto ? t('wiz.sobraPorPeca') : t('wiz.custoParaProduzir')}</span>
        <div className={'wiz-res-grande' + (pronto && lucro < 0 ? ' neg' : '')}>{fmt(pronto ? lucro : r.custoUnit)}</div>
        {pronto ? (
          <div className="wiz-res-sub">
            {t('wiz.rMargem')} {pct1(r.margem)}{lucroHora > 0 && <> · {fmt(lucroHora)} {t('wiz.porHoraMaquina')}</>}
          </div>
        ) : (
          <div className="wiz-res-sub">{(faltando.length === 1 ? t('calc.vazioFaltaUm') : t('calc.vazioFaltam').replace('{n}', String(faltando.length)))}</div>
        )}
      </div>

      <div className="wiz-res-meio">
        <div className="wiz-pilha" role="img" aria-label={t('wiz.pilhaAlt')}>
          <div className="wiz-bico" aria-hidden="true">
            <svg width="26" height="22" viewBox="0 0 26 22"><rect x="3" y="0" width="20" height="9" rx="3" fill="currentColor" opacity=".9" /><path d="M8 9h10l-3 9h-4z" fill="currentColor" /><circle cx="13" cy="20.5" r="1.5" fill="var(--wiz-sobra)" /></svg>
            <span className="wiz-bico-preco">{fmt(precoRef)}</span>
          </div>
          <div className="wiz-coluna">
            {[...camadas].reverse().map((c) => (
              <div key={c.key} className="wiz-camada" style={{ height: Math.max(2, (c.valor / total) * 100) + '%', background: c.cor, opacity: c.valor > 0 ? 1 : 0 }} />
            ))}
          </div>
          <div className="wiz-mesa" aria-hidden="true" />
        </div>

        <ul className="wiz-legenda">
          {[...camadas].reverse().map((c) => (
            <li key={c.key} className={c.valor <= 0 ? 'zero' : ''}>
              <i style={{ background: c.cor }} />
              <span>{c.label}</span>
              <b>{fmt(c.valor)}<small>{pronto ? pct1((c.valor / precoRef) * 100) : ''}</small></b>
            </li>
          ))}
        </ul>
      </div>

      <div className="wiz-res-faixa">
        <div>
          <span className="wiz-res-rotulo">{t('wiz.anuncioPor')}</span>
          <b className="wiz-res-medio">{pronto ? fmt(r.precoConsumidor) : '—'}</b>
          {pronto && state.comPromo && <small className="hint">{t('calc.precoComDescontoAplicado')}: {fmt(r.precoComPromo)}</small>}
        </div>
        <div>
          <span className="wiz-res-rotulo">{t('wiz.precoMinimo')}</span>
          <b className="wiz-res-medio">{pronto ? fmt(minimo) : '—'}</b>
        </div>
        <div>
          <span className="wiz-res-rotulo">{t('wiz.custoParaProduzir')}</span>
          <b className="wiz-res-medio">{fmt(r.custoUnit)}</b>
        </div>
      </div>

      {pronto && (
        <div className="wiz-res-extra">
          <span>{t('wiz.rCanalDe')} {t(CANAL_LABEL_KEYS[state.canalAtivo])} · {t('calc.markup')} {(r.custoUnit > 0 ? r.precoConsumidor / r.custoUnit : 0).toFixed(2).replace('.', ',')}×</span>
          <span>{t('calc.potencialDiario')} {fmt(r.potDiario)} · {t('calc.potencialMensal')} {fmt(r.potMensal)}</span>
          {r.taxas.pct > 0 && <span>{t('calc.comissaoPrefix')} {pct1(r.taxas.pct * 100)} ({t('wiz.estimadaCurto')}){r.taxas.fixo > 0 ? ` + ${fmt(r.taxas.fixo)} ${t('wiz.fixosCurto')}` : ''}</span>}
          {precoLoja > 0 && <span>{t('calc.lucroNaVendaParaLoja')} {fmt(precoLoja * (1 - state.imposto / 100) - r.custoUnit)}</span>}
          {melhor && <button type="button" className="link-btn" onClick={onVerCanais}>{t('wiz.melhorLugar')}: {melhor.labelKey ? t(melhor.labelKey) + (melhor.parcelas ? ` ${melhor.parcelas}x` : '') : melhor.nome} · {fmt(melhor.lucro)}</button>}
        </div>
      )}

      <div className="wiz-res-acoes">
        <button type="button" className="btn-calc" disabled={!pronto} onClick={onSalvar}>{salvo ? t('wiz.salvoNoHistorico') : t('wiz.salvarTodosCanais')}</button>
        <button type="button" className="btn-outline" disabled={!pronto} onClick={onGerarAnuncio}>{t('calc.gerarAnuncio')}</button>
      </div>
    </aside>
  );
}
