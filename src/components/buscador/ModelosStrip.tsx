import { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import Icon from '../Icon';
import { URL_PRODUTO, urlModeloFlix, urlModeloIa } from '../../lib/finderDrop';
import { MODELOS_FLIX, MODELOS_IA, perfilDoModelo, type Objetivo } from '../../lib/finderModelos';

/** Faixa de modelos das abas "Modelos STLFLIX" (já calculados) e "Personalizáveis" (STLIA). */
export default function ModelosStrip({ marca }: { marca: 'flix' | 'ai' }) {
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
      {marca === 'flix' ? <ListaFlix /> : <ListaIa />}
    </section>
  );
}

function ListaFlix() {
  const { t } = useI18n();
  return (
    <Camadas itens={MODELOS_FLIX} card={(m) => {
      const escolhido = perfilDoModelo(m);
      const perfil = escolhido?.perfil;
      const temStats = perfil?.tempo || perfil?.gramas !== undefined || m.tamanhoCm !== undefined;
      return (
        <article key={m.id} className="busc-modelo">
          <div className="busc-modelo-img"><span>{m.emoji}</span></div>
          <div className="busc-modelo-corpo">
            <h3 title={m.nome}>{m.nome}</h3>
            <div className="busc-modelo-linha">
              <span className="busc-modelo-sub">STL #{m.codigo} · FDM</span>
              {escolhido && <span className="busc-modelo-tipo">{t('modelos.' + escolhido.tipo)}</span>}
            </div>
            {temStats && (
              <div className="busc-modelo-stats">
                {perfil?.tempo && <Stat rotulo={t('modelos.tempo')} valor={perfil.tempo} />}
                {perfil?.gramas !== undefined && <Stat rotulo={t('modelos.filamento')} valor={`≈ ${perfil.gramas} g`} />}
                {m.tamanhoCm !== undefined && <Stat rotulo={t(m.tamanhoRotulo === 'comprimento' ? 'modelos.comprimento' : 'modelos.altura')} valor={`${m.tamanhoCm.toLocaleString('pt-BR')} cm`} />}
              </div>
            )}
            <a className="busc-modelo-cta" href={urlModeloFlix(m.slug)} target="_blank" rel="noopener noreferrer">
              {t('modelos.flix.cta')}
            </a>
          </div>
        </article>
      );
    }} />
  );
}

function ListaIa() {
  const { t } = useI18n();
  return (
    <Camadas itens={MODELOS_IA} card={(m) => (
      <article key={m.id} className="busc-modelo">
        <div className="busc-modelo-img"><span>{m.emoji}</span></div>
        <div className="busc-modelo-corpo">
          <h3 title={m.nome}>{m.nome}</h3>
          <span className="busc-modelo-sub"><Icon name="spark" size={11} /> STLIA · {m.vendas} {t('modelos.ia.vendas')}</span>
          <a className="busc-modelo-cta ia" href={urlModeloIa(m.slug)} target="_blank" rel="noopener noreferrer">
            <Icon name="spark" size={15} />{t('modelos.ia.cta')}
          </a>
        </div>
      </article>
    )} />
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
