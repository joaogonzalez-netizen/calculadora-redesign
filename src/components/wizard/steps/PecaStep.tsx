import { useState, type ChangeEvent } from 'react';
import { useCalculadora, novoFilamentoItem } from '../../../context/CalculadoraContext';
import { useLibrarias } from '../../../context/LibrariasContext';
import { useI18n } from '../../../context/I18nContext';
import { useMoeda } from '../../../context/MoedaContext';
import { moedaSimbolo } from '../../../lib/format';
import ImpressoraDrawer from '../../drawers/ImpressoraDrawer';
import FilamentoDrawer from '../../drawers/FilamentoDrawer';
import type { FilamentoItem, Impressora } from '../../../types';

type GcodeStatus = 'idle' | 'lendo' | 'ok' | 'vazio' | 'erro';

// Passo 2: tudo o que descreve a peça e a impressão, na ordem em que o maker sabe a resposta.
// Nome, tempo, peso e preço do filamento são os campos que mais travam o cálculo (Amplitude,
// sel_calc_validation_failed), então ficam à vista e com erro ao lado do campo.
export default function PecaStep() {
  const { state, set, errorIds } = useCalculadora();
  const { impressoras } = useLibrarias();
  const { t } = useI18n();
  const { moeda } = useMoeda();
  const [impDrawer, setImpDrawer] = useState(false);
  const [filDrawer, setFilDrawer] = useState(false);
  const [gcode, setGcode] = useState<GcodeStatus>('idle');
  const simbolo = moedaSimbolo(moeda);

  function lerGcode(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setGcode('lendo');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const tempo = text.match(/;\s*estimated printing time.*?(\d+)h\s*(\d+)m/i) || text.match(/;\s*estimated printing time.*?(\d+)m/i);
      const peso = text.match(/;\s*filament used\s*\[g\]\s*=\s*([\d.]+)/i) || text.match(/;\s*filament used.*?=\s*([\d.]+)\s*g/i);
      if (tempo) {
        const comHoras = tempo.length === 3;
        set('horasImpressao', comHoras ? parseInt(tempo[1], 10) : 0);
        set('minutosImpressao', parseInt(comHoras ? tempo[2] : tempo[1], 10));
      }
      if (peso) {
        const g = parseFloat(peso[1]);
        const [primeiro, ...resto] = state.filamentoItems;
        set('filamentoItems', primeiro ? [{ ...primeiro, pesoG: g }, ...resto] : [novoFilamentoItem('', '', 0, g)]);
      }
      setGcode(tempo || peso ? 'ok' : 'vazio');
    };
    reader.onerror = () => setGcode('erro');
    reader.readAsText(file);
  }

  function escolherImpressora(v: string) {
    set('impressoraIdx', v);
    if (v === 'custom') { set('custoKwh', 0); setImpDrawer(true); return; }
    const imp = impressoras[parseInt(v, 10)];
    if (imp) set('custoKwh', imp.kwh);
  }
  function usarImpressora(idx: number, imp: Impressora) {
    set('impressoraIdx', String(idx));
    set('custoKwh', imp.kwh);
  }

  const atualizar = (id: string, patch: Partial<FilamentoItem>) =>
    set('filamentoItems', state.filamentoItems.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const erroFil = errorIds.has('filamentoList');
  const erroNome = errorIds.has('nomePeca');
  const erroTempo = errorIds.has('horasImpressao') || errorIds.has('minutosImpressao');
  const total = state.horasImpressao + state.minutosImpressao / 60;

  return (
    <div className="card"><div className="card-body wiz-form">
      <div className="field">
        <label htmlFor="nomePeca">{t('wiz.pecaNome')}</label>
        <input id="nomePeca" type="text" placeholder={t('calc.placeholderNomeStl')} value={state.nomePeca}
          aria-invalid={erroNome} className={erroNome ? 'input-error' : ''} onChange={(e) => set('nomePeca', e.target.value)} />
        {erroNome && <span className="wiz-erro" role="alert">{t('wiz.erroNome')}</span>}
      </div>

      <div className="wiz-gcode">
        <div><b>{t('wiz.gcodeTitulo')}</b><span className="hint">{gcode === 'ok' ? t('calc.statusTempoPesoExtraidos') : gcode === 'vazio' ? t('calc.statusDadosNaoEncontrados') : gcode === 'erro' ? t('calc.statusErroLerArquivo') : gcode === 'lendo' ? t('calc.statusLendoArquivo') : t('wiz.gcodeDesc')}</span></div>
        <button type="button" className="btn-outline" onClick={() => document.getElementById('gcodeInput')?.click()}>{t('calc.escolherArquivo')}</button>
        <input type="file" id="gcodeInput" accept=".gcode,.bgcode,.gco,.nc" className="hidden" onChange={lerGcode} />
      </div>

      <div className="wiz-row">
        <div className="field">
          <label htmlFor="impressora">{t('calc.modeloImpressora')}</label>
          <select id="impressora" value={state.impressoraIdx} onChange={(e) => escolherImpressora(e.target.value)}>
            <option value="">{t('calc.selecioneImpressora')}</option>
            {impressoras.map((i, idx) => <option key={idx} value={idx}>{i.nome}</option>)}
            <option value="custom">{t('calc.outraImpressora')}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="horasImpressao">{t('calc.tempoImpressao')}</label>
          <div className="wiz-tempo">
            <div className="suffix-wrap"><input id="horasImpressao" type="number" min={0} value={state.horasImpressao || ''} aria-invalid={erroTempo}
              className={erroTempo ? 'input-error' : ''} onChange={(e) => set('horasImpressao', parseFloat(e.target.value) || 0)} /><span className="sfx">h</span></div>
            <div className="suffix-wrap"><input id="minutosImpressao" type="number" min={0} max={59} value={state.minutosImpressao || ''} aria-label={t('calc.minutos')}
              className={erroTempo ? 'input-error' : ''} onChange={(e) => set('minutosImpressao', parseFloat(e.target.value) || 0)} /><span className="sfx">min</span></div>
          </div>
          {erroTempo ? <span className="wiz-erro" role="alert">{t('wiz.erroTempo')}</span> : <span className="hint">{t('calc.total')}: {total.toFixed(2).replace('.', ',')}h</span>}
        </div>
      </div>

      <div id="filamentoList" className={'wiz-fils' + (erroFil ? ' input-error' : '')}>
        <div className="wiz-fils-head"><b>{t('wiz.material')}</b><button type="button" className="link-btn" onClick={() => setFilDrawer(true)}>{t('wiz.daBiblioteca')}</button></div>
        {state.filamentoItems.map((f, i) => (
          <div className="wiz-fil" key={f.id}>
            <div className="field"><label htmlFor={'fn' + f.id}>{i === 0 ? t('wiz.filNome') : `${t('wiz.filNome')} ${i + 1}`}</label>
              <input id={'fn' + f.id} type="text" placeholder="PLA preto" value={f.nome} onChange={(e) => atualizar(f.id, { nome: e.target.value })} /></div>
            <div className="field"><label htmlFor={'fp' + f.id}>{t('calc.pesoG')}</label>
              <div className="suffix-wrap"><input id={'fp' + f.id} type="number" min={0} value={f.pesoG || ''} onChange={(e) => atualizar(f.id, { pesoG: parseFloat(e.target.value) || 0 })} /><span className="sfx">g</span></div></div>
            <div className="field"><label htmlFor={'fk' + f.id}>{t('calc.precoPorKg')}</label>
              <div className="prefix-wrap"><span className="pfx">{simbolo}</span><input id={'fk' + f.id} type="number" step="0.01" min={0} value={f.precoKg || ''} onChange={(e) => atualizar(f.id, { precoKg: parseFloat(e.target.value) || 0 })} /></div></div>
            {state.filamentoItems.length > 1 && <button type="button" className="acc-remove" aria-label={t('wiz.remover')} onClick={() => set('filamentoItems', state.filamentoItems.filter((x) => x.id !== f.id))}>✕</button>}
          </div>
        ))}
        {erroFil && <span className="wiz-erro" role="alert">{t('wiz.erroMaterial')}</span>}
        <button type="button" className="link-btn" onClick={() => set('filamentoItems', [...state.filamentoItems, novoFilamentoItem()])}>+ {t('wiz.maisUmMaterial')}</button>
      </div>

      <details className="wiz-mais">
        <summary>{t('wiz.linksOpcionais')}</summary>
        <div className="wiz-row">
          <div className="field"><label htmlFor="stlLink">{t('calc.linkBiblioteca')}</label>
            <input id="stlLink" type="url" placeholder={t('calc.placeholderLinkBiblioteca')} value={state.stlLink} onChange={(e) => set('stlLink', e.target.value)} /></div>
          <div className="field"><label htmlFor="concLink">{t('calc.referenciaConcorrente')}</label>
            <input id="concLink" type="url" placeholder={t('calc.placeholderReferenciaConcorrente')} value={state.concorrenteLink} onChange={(e) => set('concorrenteLink', e.target.value)} /></div>
        </div>
      </details>

      <ImpressoraDrawer open={impDrawer} onClose={() => setImpDrawer(false)} onUse={usarImpressora} />
      <FilamentoDrawer open={filDrawer} onClose={() => setFilDrawer(false)} onUse={(f) => set('filamentoItems', [...state.filamentoItems.filter((x) => x.nome || x.pesoG || x.precoKg), novoFilamentoItem(f.nome, f.cor, f.preco, 0)])} />
    </div></div>
  );
}
