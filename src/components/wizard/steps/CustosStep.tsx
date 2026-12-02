import { useState } from 'react';
import { useCalculadora, novoAccItem } from '../../../context/CalculadoraContext';
import { useI18n } from '../../../context/I18nContext';
import { useMoeda } from '../../../context/MoedaContext';
import { moedaSimbolo } from '../../../lib/format';
import CustoExtraDrawer from '../../drawers/CustoExtraDrawer';
import type { AccItem, CustoCategoria, CustoExtra } from '../../../types';

const PRESETS: { nome: string; labelKey: string; valor: number; categoria: CustoCategoria }[] = [
  { nome: 'Caixa de papelão', labelKey: 'calc.presetCaixaPapelao', valor: 1.20, categoria: 'Embalagem' },
  { nome: 'Plástico bolha', labelKey: 'calc.presetPlasticoBolha', valor: 0.60, categoria: 'Embalagem' },
  { nome: 'Etiqueta', labelKey: 'calc.presetEtiqueta', valor: 0.15, categoria: 'Embalagem' },
  { nome: 'Fita adesiva', labelKey: 'calc.presetFitaAdesiva', valor: 0.30, categoria: 'Embalagem' },
  { nome: 'Mão de obra', labelKey: 'calc.catMaoDeObra', valor: 3.00, categoria: 'Mão de obra' },
];

// Passo 3: o que entra no custo além do filamento. Embalagem já vem pré-marcada dos custos
// padrão; falha, energia e peças por mesa são padrões que quase ninguém muda, então ficam
// recolhidos num bloco "Seus padrões" com os valores à mostra.
export default function CustosStep() {
  const { state, set } = useCalculadora();
  const { t } = useI18n();
  const { moeda } = useMoeda();
  const simbolo = moedaSimbolo(moeda);
  const [drawer, setDrawer] = useState(false);

  const add = (nome: string, valor: number, categoria: CustoCategoria) => set('accItems', [...state.accItems, novoAccItem(nome, valor, categoria)]);
  const upd = (id: string, patch: Partial<AccItem>) => set('accItems', state.accItems.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const jaTem = (nome: string) => state.accItems.some((a) => a.nome === nome);
  const total = state.accItems.reduce((s, a) => s + (a.valor || 0), 0);

  return (
    <div className="card"><div className="card-body wiz-form">
      <div>
        <h3 className="wiz-h">{t('wiz.extrasTitulo')}</h3>
        <p className="hint">{t('wiz.extrasDesc')}</p>
      </div>
      <div className="preset-row">
        {PRESETS.map((p) => (
          <button key={p.nome} type="button" className="preset-chip" disabled={jaTem(p.nome)} onClick={() => add(p.nome, p.valor, p.categoria)}>+ {t(p.labelKey)}</button>
        ))}
        <button type="button" className="preset-chip" onClick={() => setDrawer(true)}>{t('wiz.daBiblioteca')}</button>
      </div>

      {state.accItems.length === 0 && <p className="hint">{t('wiz.extrasVazio')}</p>}
      {state.accItems.map((a) => (
        <div className="wiz-extra" key={a.id}>
          <input type="text" aria-label={t('calc.nomeDoExtra')} placeholder={t('calc.nomeDoExtra')} value={a.nome} onChange={(e) => upd(a.id, { nome: e.target.value })} />
          <div className="prefix-wrap"><span className="pfx">{simbolo}</span><input type="number" step="0.01" min={0} aria-label={t('wiz.valor')} value={a.valor || ''} onChange={(e) => upd(a.id, { valor: parseFloat(e.target.value) || 0 })} /></div>
          <button type="button" className="acc-remove" aria-label={t('wiz.remover')} onClick={() => set('accItems', state.accItems.filter((x) => x.id !== a.id))}>✕</button>
        </div>
      ))}
      <button type="button" className="link-btn" onClick={() => add('', 0, 'Embalagem')}>+ {t('calc.adicionarItem')}</button>
      {state.accItems.length > 0 && <p className="hint">{t('wiz.extrasTotal')}: <b>{simbolo} {total.toFixed(2).replace('.', ',')}</b></p>}

      <details className="wiz-mais">
        <summary>{t('wiz.padroes')} <span className="hint">· {t('calc.taxaDeFalha')} {state.taxaFalha}% · {simbolo} {state.precoKwh.toFixed(2).replace('.', ',')}/kWh · {state.quantidade} {t('wiz.pecasMesa')}</span></summary>
        <p className="hint">{t('wiz.padroesDesc')}</p>
        <div className="wiz-row wiz-row3">
          <div className="field"><label htmlFor="taxaFalha">{t('calc.taxaDeFalha')}</label>
            <div className="suffix-wrap"><input id="taxaFalha" type="number" step="0.1" min={0} value={state.taxaFalha} onChange={(e) => set('taxaFalha', parseFloat(e.target.value) || 0)} /><span className="sfx">%</span></div></div>
          <div className="field"><label htmlFor="precoKwh">{t('calc.energiaPrecoKwh')}</label>
            <div className="prefix-wrap"><span className="pfx">{simbolo}</span><input id="precoKwh" type="number" step="0.01" min={0} value={state.precoKwh} onChange={(e) => set('precoKwh', parseFloat(e.target.value) || 0)} /></div></div>
          <div className="field"><label htmlFor="custoKwh">{t('calc.consumoKwh')}</label>
            <input id="custoKwh" type="number" step="0.01" min={0} value={state.custoKwh || ''} onChange={(e) => set('custoKwh', parseFloat(e.target.value) || 0)} /></div>
          <div className="field"><label htmlFor="qtdMesa">{t('calc.pecasPorMesa')}</label>
            <input id="qtdMesa" type="number" min={1} value={state.quantidade} onChange={(e) => set('quantidade', parseInt(e.target.value, 10) || 1)} /></div>
        </div>
      </details>

      <CustoExtraDrawer open={drawer} onClose={() => setDrawer(false)} onUse={(c: CustoExtra) => add(c.nome, c.valor, c.categoria || 'Embalagem')} />
    </div></div>
  );
}
