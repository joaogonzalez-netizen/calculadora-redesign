import { calcular } from '../../lib/calc';
import { moedaSimbolo } from '../../lib/format';
import { useEffect, useMemo, useState } from 'react';
import { useCalculadora } from '../../context/CalculadoraContext';
import { useLibrarias } from '../../context/LibrariasContext';
import { useI18n } from '../../context/I18nContext';
import { useMoeda } from '../../context/MoedaContext';
import {
  calcularComparativo, canaisDoComparativo, lerPremissas, premissasPadrao, salvarPremissas,
  type PremissasComparativo,
} from '../../lib/comparativo';
import type { Canal, ModoComparativo } from '../../types';
import CanalCard from '../CanalCard';
import PecaStep from './steps/PecaStep';
import CustosStep from './steps/CustosStep';
import PrecoStep from './steps/PrecoStep';
import ComparativoTabela from './ComparativoTabela';
import WizardResumo from './WizardResumo';
import { guardarAnuncioDaCalculadora } from '../../lib/anuncioDaCalculadora';

const STEPS = [
  { key: 'wiz.step1', obrigatorios: ['mlCategoria', 'mlArCategoria', 'mlMxCategoria'] },
  { key: 'wiz.step2', obrigatorios: ['nomePeca', 'horasImpressao', 'minutosImpressao', 'filamentoList'] },
  { key: 'wiz.step3', obrigatorios: [] as string[] },
  { key: 'wiz.step4', obrigatorios: ['precoVenda'] },
  { key: 'wiz.step5', obrigatorios: [] as string[] },
];
const ULTIMO = STEPS.length - 1;

function num(v: string): number {
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function CalculadoraWizard({ onSaved, onGerarAnuncio }: { onSaved: () => void; onGerarAnuncio?: () => void }) {
  const { state, resultado, faltando, calcularClick, salvarHistorico } = useCalculadora();
  const { prefs } = useLibrarias();
  const { t, idioma, regiaoEs } = useI18n();
  const { moeda } = useMoeda();

  // O wizard começa pela margem: dispensa o preço de venda, o campo que mais barra o cálculo
  // (Amplitude, sel_calc_validation_failed). Quem já digitou um preço continua em "preço".
  const { set } = useCalculadora();
  useEffect(() => {
    if (state.modoPrec === 'preco' && state.precoVenda === 0) set('modoPrec', 'margem');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [passo, setPasso] = useState(0);
  const [maxPasso, setMaxPasso] = useState(0);
  const [aviso, setAviso] = useState(false);

  const faltandoNoPasso = (i: number) => faltando.filter((f) => STEPS[i].obrigatorios.includes(f.id));

  function ir(i: number) {
    // só avança por clique no stepper até onde já chegou, ou um passo adiante se o atual estiver completo
    if (i > passo && faltandoNoPasso(passo).length > 0) { calcularClick(); setAviso(true); return; }
    if (i > maxPasso + 1) return;
    setAviso(false);
    setPasso(i);
    setMaxPasso((m) => Math.max(m, i));
  }

  const pronto = resultado !== null;

  // Comparativo (passo 6)
  const [modo, setModo] = useState<ModoComparativo>('margem');
  const [todosMercados, setTodosMercados] = useState(false);
  // Preço único do modo "mesmo preço": começa no preço do passo 4 (ou no sugerido) e o usuário pode mudar.
  const [precoComp, setPrecoComp] = useState<number | null>(null);
  const precoSugerido = useMemo(() => {
    if (!pronto) return 0;
    const base = state.modoPrec === 'preco' && state.precoVenda > 0 ? state.precoVenda : calcular(state).precoConsumidor;
    return Math.round(base * 100) / 100;
  }, [pronto, state]);
  const precoUnico = modo === 'preco' ? (precoComp ?? precoSugerido) : undefined;
  const padrao = useMemo(
    () => premissasPadrao(prefs.taxaDebito ?? 1.99, prefs.taxaPix ?? 0, prefs.taxaCredito ?? 2.99),
    [prefs.taxaDebito, prefs.taxaPix, prefs.taxaCredito],
  );
  const [premissas, setPremissas] = useState<PremissasComparativo>(() => lerPremissas(padrao));
  function mudarPremissas(next: PremissasComparativo) {
    setPremissas(next);
    try { salvarPremissas(next); } catch { /* sem storage: premissas valem só nesta sessão */ }
  }

  const linhas = useMemo(
    () => (pronto
      ? calcularComparativo(state, modo, premissas, canaisDoComparativo(idioma, regiaoEs, todosMercados), precoUnico)
      : []),
    [pronto, state, modo, premissas, idioma, regiaoEs, todosMercados, precoUnico],
  );

  // Um registro só no Histórico: a peça no canal principal + custo e margem de todos os canais.
  const [salvoId, setSalvoId] = useState<number | null>(null);
  useEffect(() => { setSalvoId(null); }, [state, modo, premissas, todosMercados]);
  const melhor = useMemo(
    () => linhas.reduce<(typeof linhas)[number] | null>((m, l) => (l.lucro > 0 && (!m || l.lucro > m.lucro) ? l : m), null),
    [linhas],
  );
  function salvar(): number | null {
    if (!pronto || !linhas.length) return null;
    if (salvoId !== null) return salvoId;
    const id = salvarHistorico({ canais: linhas, canaisModo: modo, canaisMoeda: moeda });
    setSalvoId(id);
    onSaved();
    return id;
  }
  function gerarAnuncio() {
    const id = salvar();
    if (!pronto) return;
    guardarAnuncioDaCalculadora({
      calculoId: id, nome: state.nomePeca, canal: state.canalAtivo,
      pesoG: state.filamentoItems.reduce((s, f) => s + (f.pesoG || 0), 0), preco: resultado.precoConsumidor,
    });
    onGerarAnuncio?.();
  }

  function editarComissaoMl(canal: Canal, pct: number) {
    const campo = canal === 'Mercado Livre' ? 'mlBrManual' : canal === 'Mercado Livre Argentina' ? 'mlArManual' : 'mlMxManual';
    mudarPremissas({ ...premissas, [campo]: pct });
  }

  const setOutro = (id: string, campo: 'nome' | 'pct' | 'fixo', valor: string) =>
    mudarPremissas({
      ...premissas,
      outros: premissas.outros.map((o) => (o.id === id ? { ...o, [campo]: campo === 'nome' ? valor : num(valor) } : o)),
    });

  return (
    <div className="wiz">
      <nav aria-label={t('wiz.stepsLabel')}>
        <ol className="wiz-steps">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                className={'wiz-step' + (i === passo ? ' is-active' : '') + (i < passo ? ' is-done' : '')}
                aria-current={i === passo ? 'step' : undefined}
                disabled={i > maxPasso + 1}
                onClick={() => ir(i)}
              >
                <span className="wiz-step-n">{i < passo ? '✓' : i + 1}</span>
                <span className="wiz-step-t">{t(s.key)}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="wiz-grid">
        <div className="wiz-main">
          <p className="hint wiz-passo-n">{t('wiz.passoDe').replace('{n}', String(passo + 1)).replace('{m}', String(STEPS.length))}</p>

          {passo === 0 && (<><p className="wiz-intro">{t('wiz.intro1')}</p><CanalCard /></>)}
          {passo === 1 && <PecaStep />}
          {passo === 2 && <CustosStep />}
          {passo === 3 && <PrecoStep />}

          {passo === ULTIMO && (
            <div className="card">
              <div className="card-body wiz-comp">
                <h2>{t('wiz.compTitulo')}</h2>
                <p className="hint">{t('wiz.compDesc')}</p>
                {!pronto ? (
                  <div className="alert wiz-alerta" role="alert">{t('wiz.compIncompleto')}</div>
                ) : (
                  <>
                    <div className="toggle-cards cols-2">
                      <button type="button" className={'toggle-card' + (modo === 'margem' ? ' active' : '')} aria-pressed={modo === 'margem'} onClick={() => setModo('margem')}>
                        <b>{t('wiz.modoMargem')}</b><span>{t('wiz.modoMargemDesc').replace('{m}', String(state.margemDesejada))}</span>
                      </button>
                      <button type="button" className={'toggle-card' + (modo === 'preco' ? ' active' : '')} aria-pressed={modo === 'preco'} onClick={() => setModo('preco')}>
                        <b>{t('wiz.modoPreco')}</b><span>{t('wiz.modoPrecoDesc')}</span>
                      </button>
                    </div>
                    {modo === 'preco' && (
                      <div className="field wiz-preco-unico">
                        <label htmlFor="precoUnico">{t('wiz.precoTodos')}</label>
                        <div className="prefix-wrap"><span className="pfx">{moedaSimbolo(moeda)}</span>
                          <input id="precoUnico" type="number" step="0.01" min="0" value={precoUnico || ''} onChange={(e) => setPrecoComp(parseFloat(e.target.value) || 0)} /></div>
                        <span className="hint">{t('wiz.precoTodosDica')}</span>
                      </div>
                    )}
                    <label className="wiz-check">
                      <input type="checkbox" checked={todosMercados} onChange={(e) => setTodosMercados(e.target.checked)} /> {t('wiz.todosMercados')}
                    </label>

                    <div className="alert wiz-estimada" role="note"><b>{t('wiz.taxaEstimada')}.</b> {t('wiz.notaEstimativas')}</div>
                    <ComparativoTabela linhas={linhas} moeda={moeda} onEditarComissaoMl={editarComissaoMl} />

                    <details className="wiz-premissas">
                      <summary>{t('wiz.premissas')}</summary>
                      <p className="hint">{t('wiz.premissasDesc')}</p>
                      <div className="wiz-premissas-grid">
                        <div className="field"><label htmlFor="p-mlbr">{t('wiz.pComissaoMl')} (BR, %)</label>
                          <input id="p-mlbr" type="number" step="0.1" min="0" value={premissas.mlBrManual ?? premissas.mlBrComissao} onChange={(e) => mudarPremissas({ ...premissas, mlBrComissao: num(e.target.value), mlBrManual: num(e.target.value) })} /></div>
                        {todosMercados && (
                          <>
                            <div className="field"><label htmlFor="p-mlar">{t('wiz.pComissaoMl')} (AR, %)</label>
                              <input id="p-mlar" type="number" step="0.1" min="0" value={premissas.mlArManual ?? premissas.mlArComissao} onChange={(e) => mudarPremissas({ ...premissas, mlArComissao: num(e.target.value), mlArManual: num(e.target.value) })} /></div>
                            <div className="field"><label htmlFor="p-mlmx">{t('wiz.pComissaoMl')} (MX, %)</label>
                              <input id="p-mlmx" type="number" step="0.1" min="0" value={premissas.mlMxManual ?? premissas.mlMxComissao} onChange={(e) => mudarPremissas({ ...premissas, mlMxComissao: num(e.target.value), mlMxManual: num(e.target.value) })} /></div>
                          </>
                        )}
                        <div className="field"><label htmlFor="p-fs">{t('wiz.pFrete')} {t('calc.canalShopee')}</label>
                          <input id="p-fs" type="number" step="0.01" min="0" value={premissas.freteShopee} onChange={(e) => mudarPremissas({ ...premissas, freteShopee: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-ft">{t('wiz.pFrete')} {t('calc.canalTiktokShop')}</label>
                          <input id="p-ft" type="number" step="0.01" min="0" value={premissas.freteTiktok} onChange={(e) => mudarPremissas({ ...premissas, freteTiktok: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-fe">{t('wiz.pFrete')} {t('calc.canalEtsy')}</label>
                          <input id="p-fe" type="number" step="0.01" min="0" value={premissas.freteEtsy} onChange={(e) => mudarPremissas({ ...premissas, freteEtsy: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-fd">{t('wiz.pFrete')} {t('calc.canalVendaDireta')}</label>
                          <input id="p-fd" type="number" step="0.01" min="0" value={premissas.freteDireto} onChange={(e) => mudarPremissas({ ...premissas, freteDireto: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-pix">{t('calc.pix')} (%)</label>
                          <input id="p-pix" type="number" step="0.01" min="0" value={premissas.taxaPix} onChange={(e) => mudarPremissas({ ...premissas, taxaPix: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-deb">{t('calc.debito')} (%)</label>
                          <input id="p-deb" type="number" step="0.01" min="0" value={premissas.taxaDebito} onChange={(e) => mudarPremissas({ ...premissas, taxaDebito: num(e.target.value) })} /></div>
                        <div className="field"><label htmlFor="p-cr">{t('calc.credito')} (%)</label>
                          <input id="p-cr" type="number" step="0.01" min="0" value={premissas.taxaCredito[1]} onChange={(e) => mudarPremissas({ ...premissas, taxaCredito: { 1: num(e.target.value) } })} /></div>
                      </div>
                      <h3 className="wiz-sub">{t('wiz.pOutros')}</h3>
                      <p className="hint">{t('wiz.pOutrosDesc')}</p>
                      {premissas.outros.map((o) => (
                        <div className="wiz-outro" key={o.id}>
                          <div className="field"><label htmlFor={o.id + 'n'}>{t('wiz.pNome')}</label>
                            <input id={o.id + 'n'} type="text" value={o.nome} onChange={(e) => setOutro(o.id, 'nome', e.target.value)} /></div>
                          <div className="field"><label htmlFor={o.id + 'p'}>{t('wiz.pComissao')} (%)</label>
                            <input id={o.id + 'p'} type="number" step="0.1" min="0" value={o.pct || ''} onChange={(e) => setOutro(o.id, 'pct', e.target.value)} /></div>
                          <div className="field"><label htmlFor={o.id + 'f'}>{t('wiz.pTarifa')}</label>
                            <input id={o.id + 'f'} type="number" step="0.01" min="0" value={o.fixo || ''} onChange={(e) => setOutro(o.id, 'fixo', e.target.value)} /></div>
                          <button type="button" className="link-btn" onClick={() => mudarPremissas({ ...premissas, outros: premissas.outros.filter((x) => x.id !== o.id) })}>{t('wiz.remover')}</button>
                        </div>
                      ))}
                      <button type="button" className="btn-outline" onClick={() => mudarPremissas({ ...premissas, outros: [...premissas.outros, { id: 'outro_' + Date.now(), nome: '', pct: 0, fixo: 0 }] })}>+ {t('wiz.adicionarOutro')}</button>
                    </details>

                    <div className="wiz-salvar">
                      <button type="button" className="btn-calc" onClick={salvar}>{salvoId !== null ? t('wiz.salvoNoHistorico') : t('wiz.salvarTodosCanais')}</button>
                      <button type="button" className="btn-outline" onClick={gerarAnuncio}>{t('calc.gerarAnuncio')}</button>
                    </div>
                    {salvoId !== null && <p className="wiz-ok" role="status">{t('wiz.salvo')}</p>}
                  </>
                )}
              </div>
            </div>
          )}

          {aviso && faltandoNoPasso(passo).length > 0 && (
            <div className="alert wiz-alerta" role="alert">
              {t('wiz.faltaPreencher')} {faltandoNoPasso(passo).map((f) => t(f.labelKey)).join(', ')}
            </div>
          )}

          <div className="wiz-nav">
            <button type="button" className="btn-outline" disabled={passo === 0} onClick={() => ir(passo - 1)}>{t('wiz.voltar')}</button>
            {passo < ULTIMO && <button type="button" className="btn-calc" onClick={() => ir(passo + 1)}>{t('wiz.continuar')}</button>}
          </div>
        </div>

        <WizardResumo melhor={melhor} salvo={salvoId !== null} onSalvar={salvar} onGerarAnuncio={gerarAnuncio} onVerCanais={() => ir(ULTIMO)} />
      </div>
    </div>
  );
}
