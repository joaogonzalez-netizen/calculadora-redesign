import { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import Icon from '../Icon';
import { GeradorIa, ModalBase } from './FinderDrop';
import { URL_PRODUTO, type FlagsDrop } from '../../lib/finderDrop';
import { MODELOS_FLIX, MODELOS_IA, alternarModeloFlixNoHistorico, modelosFlixNoHistorico, type ModeloFlix, type ModeloIa, type Objetivo } from '../../lib/finderModelos';

/** Faixa de modelos das abas "Modelos STLFLIX" (já calculados) e "Personalizáveis" (STLIA). */
export default function ModelosStrip({ marca, flags }: { marca: 'flix' | 'ai'; flags: FlagsDrop }) {
  const { t } = useI18n();
  const k = marca === 'flix' ? 'flix' : 'ia';
  return (
    <section className={'busc-modelos busc-marca-' + marca} aria-label={t(`modelos.${k}.titulo`)}>
      <header className="busc-modelos-head">
        <div className="busc-modelos-texto">
          <div className="busc-modelos-selos">
            <span className="busc-modelos-badge">{t(`modelos.${k}.badge`)}</span>
            <span className="busc-modelos-da">{t(`modelos.${k}.da`)}</span>
          </div>
          <h2>{t(`modelos.${k}.titulo`)}</h2>
          <p>{t(`modelos.${k}.desc`)}</p>
        </div>
        <a className="busc-modelos-mais" href={URL_PRODUTO[marca === 'flix' ? 'flix' : 'ia']} target="_blank" rel="noopener noreferrer">
          {t('modelos.verMais')}<Icon name="chevron" size={16} />
        </a>
      </header>
      {marca === 'flix' ? <ListaFlix /> : <ListaIa flags={flags} />}
    </section>
  );
}

function ListaFlix() {
  const { t } = useI18n();
  const [noHistorico, setNoHistorico] = useState(modelosFlixNoHistorico);
  const [aviso, setAviso] = useState(false);

  function alternar(m: ModeloFlix) {
    const adicionou = alternarModeloFlixNoHistorico(m);
    setNoHistorico(modelosFlixNoHistorico());
    setAviso(adicionou);
  }

  return (
    <>
      {aviso && <div className="busc-modelos-aviso" role="status"><Icon name="check" size={15} />{t('modelos.adicionado')}</div>}
      <Camadas itens={MODELOS_FLIX} card={(m) => {
          const adicionado = noHistorico.has(m.id);
          return (
            <article key={m.id} className="busc-modelo">
              <div className="busc-modelo-img"><span>{m.emoji}</span></div>
              <div className="busc-modelo-corpo">
                <h3 title={m.nome}>{m.nome}</h3>
                <span className="busc-modelo-sub">STL #{m.codigo} · FDM</span>
                <div className="busc-modelo-stats">
                  <Stat rotulo={t('modelos.tempo')} valor={m.tempo} />
                  <Stat rotulo={t('modelos.filamento')} valor={`≈ ${m.gramas} g`} />
                  <Stat rotulo={t(m.tamanhoRotulo === 'altura' ? 'modelos.altura' : 'modelos.comprimento')} valor={`${m.tamanhoCm.toLocaleString('pt-BR')} cm`} />
                </div>
                <button type="button" className={'busc-modelo-cta' + (adicionado ? ' feito' : '')} onClick={() => alternar(m)} aria-pressed={adicionado}>
                  <Icon name={adicionado ? 'check' : 'plus'} size={15} />
                  {t(adicionado ? 'modelos.noHistorico' : 'modelos.adicionar')}
                </button>
              </div>
            </article>
          );
        }} />
    </>
  );
}

function ListaIa({ flags }: { flags: FlagsDrop }) {
  const { t } = useI18n();
  const [gerando, setGerando] = useState<ModeloIa | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [feito, setFeito] = useState(false);

  return (
    <>
      {feito && <div className="busc-modelos-aviso" role="status"><Icon name="check" size={15} />{t('modelos.ia.gerado')}</div>}
      <Camadas itens={MODELOS_IA} card={(m) => (
          <article key={m.id} className="busc-modelo">
            <div className="busc-modelo-img"><span>{m.emoji}</span></div>
            <div className="busc-modelo-corpo">
              <h3 title={m.nome}>{m.nome}</h3>
              <span className="busc-modelo-sub"><Icon name="spark" size={11} /> STLIA · {m.vendas} {t('modelos.ia.vendas')}</span>
              <div className="busc-modelo-stats">
                <Stat rotulo={t('modelos.ia.entrada')} valor={t(m.entradaKey)} />
                <Stat rotulo={t('modelos.ia.geracao')} valor={`~${m.minutos} ${t('modelos.ia.min')}`} />
                <Stat rotulo={t('modelos.ia.creditos')} valor={String(m.creditos)} />
              </div>
              <button type="button" className="busc-modelo-cta ia" onClick={() => { setFeito(false); setGerando(m); }}>
                <Icon name="spark" size={15} />{t('modelos.ia.cta')}
              </button>
            </div>
          </article>
        )} />
      {gerando && (
        <GeradorIa
          key={gerando.id}
          modelo={gerando}
          temAcesso={flags.temIa}
          creditos={gerando.creditos}
          onClose={() => setGerando(null)}
          onGerou={() => undefined}
          onPaywall={() => { setGerando(null); setPaywall(true); }}
          onConcluir={() => { setGerando(null); setFeito(true); }}
        />
      )}
      {paywall && (
        <ModalBase titulo={t('drop.paywall.tituloIa')} onClose={() => setPaywall(false)}>
          <div className="busc-dropflix-paywall busc-marca-ia">
            <div className="busc-dropflix-paywall-icone"><Icon name="lock" size={22} /></div>
            <p>{t('drop.paywall.descIa')}</p>
            <button type="button" className="btn-dark busc-dropflix-full" onClick={() => window.open(URL_PRODUTO.ia, '_blank', 'noopener,noreferrer')}>{t('drop.paywall.ctaIa')}</button>
            <button type="button" className="btn-outline busc-dropflix-full" onClick={() => setPaywall(false)}>{t('drop.paywall.agoraNao')}</button>
          </div>
        </ModalBase>
      )}
    </>
  );
}

const OBJETIVOS: Objetivo[] = ['online', 'local'];

/** Uma camada (carrossel) por objetivo do seller, igual ao "Subindo agora". "Ver todos" abre a grade do objetivo. */
function Camadas<T extends { id: string; objetivo: Objetivo }>({ itens, card }: { itens: T[]; card: (item: T) => React.ReactNode }) {
  const { t } = useI18n();
  const [aberto, setAberto] = useState<Objetivo | null>(null);
  const contagem = (n: number) => t('buscador.produtosNaCategoria').replace('{n}', n.toLocaleString());

  if (aberto) {
    const lista = itens.filter((i) => i.objetivo === aberto);
    return (
      <>
        <div className="busc-secao-head">
          <div>
            <button type="button" className="busc-voltar" onClick={() => setAberto(null)}><Icon name="chevron" size={13} />{t('buscador.voltarCamadas')}</button>
            <h3>{t('modelos.obj.' + aberto)}</h3>
            <p className="hint">{contagem(lista.length)}</p>
          </div>
        </div>
        <div className="busc-modelos-grade">{lista.map(card)}</div>
      </>
    );
  }
  return (
    <>
      {OBJETIVOS.map((o) => {
        const lista = itens.filter((i) => i.objetivo === o);
        if (lista.length === 0) return null;
        return (
          <section key={o} className="busc-camada">
            <div className="busc-secao-head">
              <div>
                <h3>{t('modelos.obj.' + o)}</h3>
                <p className="hint">{contagem(lista.length)}</p>
              </div>
              <button type="button" className="busc-ver-todos" onClick={() => setAberto(o)}>{t('buscador.verTodos')}</button>
            </div>
            <div className="busc-carrossel busc-carrossel-modelos">{lista.map(card)}</div>
          </section>
        );
      })}
    </>
  );
}

function Stat({ rotulo, valor }: { rotulo: string; valor: string }) {
  return <div className="busc-modelo-stat"><span>{rotulo}</span><b>{valor}</b></div>;
}
