import { useCalculadora } from '../../../context/CalculadoraContext';
import { useI18n } from '../../../context/I18nContext';
import { useMoeda } from '../../../context/MoedaContext';
import { moedaSimbolo } from '../../../lib/format';

// Passo 4: a decisão de preço. Margem alvo vem do padrão do usuário (Preferências) e é o
// modo inicial do wizard; o imposto também vem das Preferências e fica num bloco de ajustes
// (ele é um padrão da conta, não uma decisão por peça).
export default function PrecoStep() {
  const { state, set, errorIds } = useCalculadora();
  const { t, idioma } = useI18n();
  const { moeda } = useMoeda();
  const erroPreco = errorIds.has('precoVenda');

  return (
    <div className="card"><div className="card-body wiz-form">
      <div className="toggle-cards cols-2" role="group" aria-label={t('calc.comoPreferePrecificar')}>
        <button type="button" className={'toggle-card' + (state.modoPrec === 'margem' ? ' active' : '')} aria-pressed={state.modoPrec === 'margem'} onClick={() => set('modoPrec', 'margem')}>
          <b>{t('wiz.precoPorMargem')}</b><span>{t('wiz.precoPorMargemDesc')}</span>
        </button>
        <button type="button" className={'toggle-card' + (state.modoPrec === 'preco' ? ' active' : '')} aria-pressed={state.modoPrec === 'preco'} onClick={() => set('modoPrec', 'preco')}>
          <b>{t('wiz.precoPorValor')}</b><span>{t('wiz.precoPorValorDesc')}</span>
        </button>
      </div>

      {state.modoPrec === 'margem' ? (
        <div className="field">
          <label htmlFor="margemDesejada">{t('calc.margemDesejada')}</label>
          <div className="suffix-wrap"><input id="margemDesejada" type="number" min={0} max={95} value={state.margemDesejada} onChange={(e) => set('margemDesejada', parseFloat(e.target.value) || 0)} /><span className="sfx">%</span></div>
          <span className="hint">{t('wiz.margemDica')}</span>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="precoVenda">{t('calc.precoDeVenda')}</label>
          <div className="prefix-wrap"><span className="pfx">{moedaSimbolo(moeda)}</span>
            <input id="precoVenda" type="number" step="0.01" min={0} placeholder={t('calc.placeholderPrecoVenda')} value={state.precoVenda || ''}
              aria-invalid={erroPreco} className={erroPreco ? 'input-error' : ''} onChange={(e) => set('precoVenda', parseFloat(e.target.value) || 0)} /></div>
          {erroPreco && <span className="wiz-erro" role="alert">{t('wiz.erroPreco')}</span>}
        </div>
      )}

      <details className="wiz-mais">
        <summary>{t('wiz.ajustesPreco')} <span className="hint">· {t('calc.impostoPct')} {state.imposto}%{state.comPromo ? ` · ${t('wiz.promo')} ${state.descontoPromo}%` : ''}</span></summary>
        <div className="wiz-row">
          <div className="field">
            <label htmlFor="imposto">{t('calc.impostoPct')}</label>
            <div className="suffix-wrap"><input id="imposto" type="number" step="0.1" min={0} value={state.imposto} onChange={(e) => set('imposto', parseFloat(e.target.value) || 0)} /><span className="sfx">%</span></div>
            <span className="hint">{idioma === 'es' ? t('calc.impostoIvaInfo') : t('wiz.impostoDica')}</span>
          </div>
          <div className="field">
            <label className="wiz-check"><input type="checkbox" checked={state.comPromo} onChange={(e) => set('comPromo', e.target.checked)} /> {t('calc.calcularComPromocao')}</label>
            {state.comPromo && (
              <>
                <div className="suffix-wrap"><input type="number" step="0.1" min={0} aria-label={t('calc.descontoDaPromocao')} value={state.descontoPromo} onChange={(e) => set('descontoPromo', parseFloat(e.target.value) || 0)} /><span className="sfx">%</span></div>
                <span className="hint">{t('calc.exCupomPromocaoHint')}</span>
              </>
            )}
          </div>
        </div>
      </details>
    </div></div>
  );
}
