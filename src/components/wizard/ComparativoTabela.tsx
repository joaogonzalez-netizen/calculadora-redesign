import type { Canal, LinhaComparativo, GrupoLinha, Moeda } from '../../types';
import { fmtMoeda } from '../../lib/format';
import { useI18n } from '../../context/I18nContext';

const GRUPOS: { id: GrupoLinha; labelKey: string }[] = [
  { id: 'marketplace', labelKey: 'wiz.grupoMarketplaces' },
  { id: 'direta', labelKey: 'wiz.grupoDireta' },
  { id: 'outro', labelKey: 'wiz.grupoOutros' },
];

const pct = (v: number) => v.toFixed(1).replace('.', ',') + '%';

interface Props {
  linhas: LinhaComparativo[];
  moeda: Moeda;
  /** Quando informado, a comissão do Mercado Livre vira um campo editável na própria tabela. */
  onEditarComissaoMl?: (canal: Canal, pct: number) => void;
}

export default function ComparativoTabela({ linhas, moeda, onEditarComissaoMl }: Props) {
  const { t } = useI18n();
  const fmt = (v: number) => fmtMoeda(v, moeda);
  const melhor = linhas.reduce<LinhaComparativo | null>((m, l) => (l.lucro > 0 && (!m || l.lucro > m.lucro) ? l : m), null);

  const rotulo = (l: LinhaComparativo) => {
    const base = l.labelKey ? t(l.labelKey) : l.nome ?? '';
    return l.parcelas ? `${base} ${l.parcelas}x` : base;
  };

  const dica = (l: LinhaComparativo) =>
    l.canal?.startsWith('Mercado Livre')
      ? t('wiz.tipMl').replace('{p}', l.comissaoPct.toFixed(1).replace('.', ','))
      : t('wiz.tipGeral');

  return (
    <div className="wiz-tabela-wrap">
      <table className="wiz-tabela">
        <thead>
          <tr>
            <th scope="col">{t('calc.thCanal')}</th>
            <th scope="col" className="num">{t('wiz.colPreco')}</th>
            <th scope="col" className="num">{t('wiz.colComissao')}</th>
            <th scope="col" className="num">{t('wiz.colFixos')}</th>
            <th scope="col" className="num">{t('wiz.colImposto')}</th>
            <th scope="col" className="num">{t('wiz.colCusto')}</th>
            <th scope="col" className="num">{t('wiz.colLucro')}</th>
            <th scope="col" className="num">{t('wiz.colMargem')}</th>
          </tr>
        </thead>
        {GRUPOS.map((g) => {
          const doGrupo = linhas.filter((l) => l.grupo === g.id);
          if (!doGrupo.length) return null;
          return (
            <tbody key={g.id}>
              <tr className="wiz-tabela-grupo"><th scope="rowgroup" colSpan={8}>{t(g.labelKey)}</th></tr>
              {doGrupo.map((l) => (
                <tr key={l.id} className={(l.lucro < 0 ? 'neg ' : '') + (melhor?.id === l.id ? 'melhor' : '')}>
                  <th scope="row">
                    {rotulo(l)}
                    {melhor?.id === l.id && <span className="wiz-melhor">{t('wiz.melhor')}</span>}
                  </th>
                  <td className="num">{fmt(l.preco)}</td>
                  <td className="num wiz-comissao"><span className="wiz-comissao-in">
                    {onEditarComissaoMl && l.canal?.startsWith('Mercado Livre') ? (
                      <span className="wiz-comissao-edit">
                        <input type="number" step="0.1" min="0" value={Number(l.comissaoPct.toFixed(2))} aria-label={`${t('wiz.editarTaxa')} ${rotulo(l)}`}
                          onChange={(e) => onEditarComissaoMl(l.canal as Canal, parseFloat(e.target.value) || 0)} /><span>%</span>
                      </span>
                    ) : pct(l.comissaoPct)}
                    {l.taxaEstimada && (
                      <span className="info-dot wiz-est" tabIndex={0} role="note" aria-label={dica(l)}>
                        ~<span className="tt">{dica(l)}</span>
                      </span>
                    )}
                  </span></td>
                  <td className="num">{fmt(l.fixos)}</td>
                  <td className="num">{fmt(l.imposto)}</td>
                  <td className="num">{fmt(l.custo)}</td>
                  <td className="num wiz-lucro">{fmt(l.lucro)}</td>
                  <td className="num">{pct(l.margem)}</td>
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
