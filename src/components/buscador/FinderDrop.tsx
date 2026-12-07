import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../context/I18nContext';
import Icon from '../Icon';
import {
  CREDITOS_POR_GERACAO,
  DROP_ATUALIZADO_DIA,
  DROP_ATUAL,
  FORMAS,
  PREVIAS_GRATIS_POR_DIA,
  TEXTURAS,
  URL_PRODUTO,
  previasUsadasHoje,
  rastrearDrop,
  registrarPrevia,
  salvarFlagsDrop,
  type AcessoDrop,
  type CampoDrop,
  type EventoDrop,
  type FlagsDrop,
  type PosicaoDrop,
  type Forma,
  type ModeloDrop,
  type ProdutoDrop,
  type Textura,
} from '../../lib/finderDrop';

type Modal =
  | { tipo: 'opcoes'; modelo: ModeloDrop }
  | { tipo: 'previaFlix'; modelo: ModeloDrop }
  | { tipo: 'gerador'; modelo: ModeloDrop }
  | { tipo: 'paywall'; modelo: ModeloDrop; produto: ProdutoDrop };

interface PosAcao {
  modelo: ModeloDrop;
  produto: ProdutoDrop;
}

interface Props {
  flags: FlagsDrop;
  aba: string;
  /** Abre o gerador de anúncios com o modelo já como título do rascunho. */
  onCriarAnuncio: (modelo: ModeloDrop) => void;
}

/** Bloco "Mais vendidos da semana · Drop STLFLIX". Mesmo conteúdo nas abas Todos, Mercado Livre e Shopee. */
export default function FinderDrop({ flags, aba, onCriarAnuncio }: Props) {
  const { t, idioma } = useI18n();
  const [modal, setModal] = useState<Modal | null>(null);
  const [posAcao, setPosAcao] = useState<PosAcao | null>(null);
  const raiz = useRef<HTMLElement>(null);
  const flagsRef = useRef(flags);
  flagsRef.current = flags;

  // finder_drop_viewed: dispara quando o bloco entra na tela (e de novo ao trocar de aba ou variação de posição).
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const obs = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      rastrearDrop('finder_drop_viewed', flagsRef.current, { aba });
      obs.disconnect();
    }, { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [aba, flags.posicao]);

  useEffect(() => {
    if (!modal) return;
    const aoTecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setModal(null); };
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [modal]);

  const track = (e: EventoDrop, extra: Record<string, string | number | boolean> = {}) => rastrearDrop(e, flags, extra);

  function abrirPaywall(modelo: ModeloDrop, produto: ProdutoDrop) {
    track('finder_drop_paywall_viewed', { produto, origem: 'degustacao', modelo: modelo.id });
    setModal({ tipo: 'paywall', modelo, produto });
  }

  /** Versão "página de produto": o clique já leva para a página do produto, onde mora o paywall. */
  function irParaProduto(modelo: ModeloDrop, produto: ProdutoDrop) {
    track('finder_drop_paywall_viewed', { produto, origem: 'pagina_produto', modelo: modelo.id });
    window.open(URL_PRODUTO[produto], '_blank', 'noopener,noreferrer');
  }

  function baixarPronto(modelo: ModeloDrop) {
    track('finder_drop_download_clicked', { modelo: modelo.id, posicao_drop: modelo.posicao });
    setModal(null);
    if (flags.temFlix) { setPosAcao({ modelo, produto: 'flix' }); return; }
    if (flags.acesso === 'produto') { irParaProduto(modelo, 'flix'); return; }
    track('finder_drop_preview_opened', { produto: 'flix', modelo: modelo.id });
    setModal({ tipo: 'previaFlix', modelo });
  }

  function gerarNoStlia(modelo: ModeloDrop) {
    track('finder_drop_generate_clicked', { modelo: modelo.id, posicao_drop: modelo.posicao });
    setModal(null);
    if (!flags.temIa && flags.acesso === 'produto') { irParaProduto(modelo, 'ia'); return; }
    track('finder_drop_preview_opened', { produto: 'ia', modelo: modelo.id });
    setModal({ tipo: 'gerador', modelo });
  }

  function verOpcoes(modelo: ModeloDrop) {
    track('finder_drop_card_clicked', { modelo: modelo.id, posicao_drop: modelo.posicao });
    setModal({ tipo: 'opcoes', modelo });
  }

  function aoClicarCard(modelo: ModeloDrop, acao: 'baixar' | 'gerar') {
    track('finder_drop_card_clicked', { modelo: modelo.id, posicao_drop: modelo.posicao });
    if (acao === 'baixar') baixarPronto(modelo); else gerarNoStlia(modelo);
  }

  function concluirGeracao(modelo: ModeloDrop) {
    setModal(null);
    setPosAcao({ modelo, produto: 'ia' });
  }

  return (
    <section ref={raiz} className={'busc-dropflix busc-marca-flix busc-dropflix-' + flags.posicao} aria-label={t('drop.titulo')}>
      <header className="busc-dropflix-head">
        <div className="busc-dropflix-titulo">
          <span className="busc-dropflix-icone"><Icon name="layers" size={18} /></span>
          <h3>{t('drop.titulo')}</h3>
        </div>
        <div className="busc-dropflix-chips">
          <span className="busc-dropflix-chip">{t('drop.chipModelos').replace('{n}', String(DROP_ATUAL.length))}</span>
          <span className="busc-dropflix-chip"><Icon name="clock" size={12} />{t('drop.chipAtualizado').replace('{dia}', t('drop.dia.' + DROP_ATUALIZADO_DIA))}</span>
        </div>
      </header>
      <p className="busc-dropflix-sub">{t('drop.subtitulo')}</p>

      {posAcao && (
        <div className="busc-dropflix-pos" role="status">
          <Icon name="check" size={16} />
          <span>{t(posAcao.produto === 'flix' ? 'drop.pos.baixou' : 'drop.pos.gerou').replace('{nome}', posAcao.modelo.nome)}</span>
          <button
            type="button"
            className="btn-dark cl-btn-sm"
            onClick={() => { track('finder_drop_myads_clicked', { modelo: posAcao.modelo.id, produto: posAcao.produto }); onCriarAnuncio(posAcao.modelo); }}
          >
            {t('drop.pos.criarAnuncio')}
          </button>
          <button type="button" className="busc-dropflix-pos-x" aria-label={t('drop.fechar')} onClick={() => setPosAcao(null)}><Icon name="close" size={14} /></button>
        </div>
      )}

      <div className={'busc-dropflix-lista' + (flags.posicao === 'A2' ? ' carrossel' : '') + (flags.posicao === 'C' ? ' compacta' : '')}>
        {flags.posicao === 'B' ? DROP_ATUAL.map((m) => (
          <button key={m.id} type="button" className="busc-dropflix-hero" onClick={() => verOpcoes(m)}>
            <span className="busc-dropflix-hero-thumb">{m.emoji}<b>{t('drop.numero').replace('{n}', String(m.posicao))}</b></span>
            <strong title={m.nome}>{m.nome}</strong>
            <span className="busc-dropflix-hero-metricas">
              <span><small>{t('drop.vendas')}</small>{valor(m.vendas, (v: number) => (v >= 1000 ? `+${Math.round(v / 1000)}${idioma === 'en' ? 'k' : ' mil'}` : `+${v}`))}</span>
              <span><small>{t('drop.preco')}</small>{valor(m.preco, (v: number) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</span>
              <span className="margem"><small>{t('drop.margem')}</small>{valor(m.margem, (v) => v + '%')}</span>
            </span>
            <span className="busc-dropflix-hero-cta">{t('drop.verOpcoes')}</span>
          </button>
        )) : flags.posicao === 'C' ? DROP_ATUAL.map((m) => (
          <button key={m.id} type="button" className="busc-dropflix-mini" onClick={() => verOpcoes(m)}>
            <span className="busc-dropflix-mini-thumb">{m.emoji}<b>#{m.posicao}</b></span>
            <span className="busc-dropflix-mini-txt">
              <strong title={m.nome}>{m.nome}</strong>
              <em>{m.margem.valor === null ? '—' : m.margem.valor + '%'} {t('drop.margem').toLowerCase()}</em>
            </span>
          </button>
        )) : DROP_ATUAL.map((m) => (
          <ModeloCard key={m.id} modelo={m} flags={flags} onBaixar={() => aoClicarCard(m, 'baixar')} onGerar={() => aoClicarCard(m, 'gerar')} onOpcoes={() => verOpcoes(m)} />
        ))}
      </div>

      {modal?.tipo === 'opcoes' && (
        <ModalBase titulo={t('drop.opcoes.titulo').replace('{nome}', modal.modelo.nome)} onClose={() => setModal(null)} largo>
          <div className="busc-dropflix-opcoes">
            <div className="busc-dropflix-opcao">
              <h5><Icon name="download" size={16} />{t('drop.opcoes.flixTitulo')}</h5>
              <ul>
                <li>{t('drop.opcoes.flix1')}</li>
                <li>{t('drop.opcoes.flix2')}</li>
                <li>{t('drop.opcoes.flix3')}</li>
              </ul>
              <button type="button" className="btn-dark" onClick={() => baixarPronto(modal.modelo)}>{t('drop.baixarPronto')}</button>
            </div>
            <div className="busc-dropflix-opcao destaque busc-marca-ai">
              <span className="busc-dropflix-difer">{t('drop.opcoes.diferencial')}</span>
              <h5><Icon name="spark" size={16} />{t('drop.opcoes.iaTitulo')}</h5>
              <ul>
                <li>{t('drop.opcoes.ia1')}</li>
                <li>{t('drop.opcoes.ia2')}</li>
                <li>{t('drop.opcoes.ia3')}</li>
              </ul>
              <button type="button" className="btn-dark busc-dropflix-btn-ia" onClick={() => gerarNoStlia(modal.modelo)}>{t('drop.gerarStlia')}</button>
            </div>
          </div>
        </ModalBase>
      )}

      {modal?.tipo === 'previaFlix' && (
        <ModalBase titulo={modal.modelo.nome} onClose={() => setModal(null)}>
          <Visualizador3D emoji={modal.modelo.emoji} />
          <p className="busc-dropflix-dica">{t('drop.previaFlix.dica')}</p>
          <button type="button" className="btn-dark busc-dropflix-full" onClick={() => abrirPaywall(modal.modelo, 'flix')}>
            <Icon name="download" size={15} />{t('drop.previaFlix.baixarStl')}
          </button>
        </ModalBase>
      )}

      {modal?.tipo === 'gerador' && (
        <GeradorIa
          key={modal.modelo.id}
          modelo={modal.modelo}
          temAcesso={flags.temIa}
          onClose={() => setModal(null)}
          onGerou={() => track('finder_drop_preview_generated', { modelo: modal.modelo.id })}
          onPaywall={() => abrirPaywall(modal.modelo, 'ia')}
          onConcluir={() => concluirGeracao(modal.modelo)}
        />
      )}

      {modal?.tipo === 'paywall' && (
        <ModalBase titulo={t(modal.produto === 'flix' ? 'drop.paywall.tituloFlix' : 'drop.paywall.tituloIa')} onClose={() => setModal(null)}>
          <div className={'busc-dropflix-paywall busc-marca-' + modal.produto}>
            <div className="busc-dropflix-paywall-icone"><Icon name="lock" size={22} /></div>
            <p>{t(modal.produto === 'flix' ? 'drop.paywall.descFlix' : 'drop.paywall.descIa')}</p>
            <button
              type="button"
              className="btn-dark busc-dropflix-full"
              onClick={() => { track('finder_drop_paywall_cta_clicked', { produto: modal.produto, modelo: modal.modelo.id }); window.open(URL_PRODUTO[modal.produto], '_blank', 'noopener,noreferrer'); }}
            >
              {t(modal.produto === 'flix' ? 'drop.paywall.ctaFlix' : 'drop.paywall.ctaIa')}
            </button>
            <button type="button" className="btn-outline busc-dropflix-full" onClick={() => setModal(null)}>{t('drop.paywall.agoraNao')}</button>
          </div>
        </ModalBase>
      )}
    </section>
  );
}

function valor(campo: CampoDrop, fmt: (v: number) => string): string {
  return campo.valor === null ? '—' : fmt(campo.valor);
}

function ModeloCard({ modelo, flags, onBaixar, onGerar, onOpcoes }: { modelo: ModeloDrop; flags: FlagsDrop; onBaixar: () => void; onGerar: () => void; onOpcoes: () => void }) {
  const { t, idioma } = useI18n();
  const brl = (v: number) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const vendas = (v: number) => (v >= 1000 ? `+${Math.round(v / 1000)}${idioma === 'en' ? 'k' : ' mil'}` : `+${v}`);
  const semAcesso = !flags.temFlix || !flags.temIa;
  const fonte = (c: CampoDrop) => `${c.fonte} · ${c.atualizadoEm}`;
  return (
    <article className="busc-dropflix-card">
      <div className="busc-dropflix-thumb">
        <span className="busc-dropflix-emoji">{modelo.emoji}</span>
        <span className="busc-dropflix-pos-badge">#{modelo.posicao}</span>
      </div>
      <h4 title={modelo.nome}>{modelo.nome}</h4>
      <dl className="busc-dropflix-dados">
        <div title={fonte(modelo.vendas)}><dt>{t('drop.vendas')}</dt><dd>{valor(modelo.vendas, vendas)}</dd></div>
        <div title={fonte(modelo.preco)}><dt>{t('drop.preco')}</dt><dd>{valor(modelo.preco, brl)}</dd></div>
        <div title={fonte(modelo.custo)}><dt>{t(modelo.custo.estimado ? 'drop.custoEstimado' : 'drop.custo')}</dt><dd>{valor(modelo.custo, brl)}</dd></div>
        <div className="margem" title={fonte(modelo.margem)}><dt>{t('drop.margem')}</dt><dd>{valor(modelo.margem, (v) => v + '%')}</dd></div>
      </dl>
      {semAcesso && flags.acesso === 'degustacao' && <div className="busc-dropflix-degust"><Icon name="lock" size={12} />{t('drop.degustacao')}</div>}
      {flags.acao === 'botoes' ? (
        <div className="busc-dropflix-acoes">
          <button type="button" className="btn-dark" onClick={onBaixar}><Icon name="download" size={14} />{t('drop.baixarPronto')}</button>
          <button type="button" className="btn-outline" onClick={onGerar}><Icon name="spark" size={14} />{t('drop.gerarStlia')}</button>
        </div>
      ) : (
        <div className="busc-dropflix-acoes">
          <button type="button" className="btn-dark" onClick={onOpcoes}>{t('drop.verOpcoes')}</button>
        </div>
      )}
    </article>
  );
}

export function ModalBase({ titulo, onClose, largo, children }: { titulo: string; onClose: () => void; largo?: boolean; children: React.ReactNode }) {
  const { t } = useI18n();
  // Portal no body: a faixa lateral é sticky e cria um contexto de empilhamento que deixaria os cards da lista por cima do modal.
  return createPortal(
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className={'modal-center busc-dropflix-modal' + (largo ? ' largo' : '')} role="dialog" aria-modal="true" aria-label={titulo}>
        <button type="button" className="modal-levar-x" onClick={onClose} aria-label={t('drop.fechar')}><Icon name="close" size={18} /></button>
        <h4>{titulo}</h4>
        {children}
      </div>
    </>,
    document.body,
  );
}

/** Prévia 3D girando (arrastar para girar). Protótipo: cubo CSS com o emoji do modelo.
 * Produção: trocar por um viewer de STL de verdade (ex.: three.js + STLLoader). */
function Visualizador3D({ emoji }: { emoji: string }) {
  const [angulo, setAngulo] = useState(20);
  const [arrastando, setArrastando] = useState(false);
  const ultimoX = useRef(0);

  useEffect(() => {
    if (arrastando) return;
    const id = window.setInterval(() => setAngulo((a) => (a + 1.2) % 360), 40);
    return () => window.clearInterval(id);
  }, [arrastando]);

  function mover(e: ReactPointerEvent<HTMLDivElement>) {
    if (!arrastando) return;
    setAngulo((a) => a + (e.clientX - ultimoX.current) * 0.8);
    ultimoX.current = e.clientX;
  }

  return (
    <div
      className={'busc-dropflix-3d' + (arrastando ? ' arrastando' : '')}
      onPointerDown={(e) => { setArrastando(true); ultimoX.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={mover}
      onPointerUp={() => setArrastando(false)}
      onPointerCancel={() => setArrastando(false)}
      role="img"
      aria-label="3D"
    >
      <div className="busc-dropflix-3d-objeto" style={{ transform: `rotateY(${angulo}deg)` }}>{emoji}</div>
    </div>
  );
}

export function GeradorIa({ modelo, temAcesso, creditos = CREDITOS_POR_GERACAO, onClose, onGerou, onPaywall, onConcluir }: { modelo: Pick<ModeloDrop, 'id' | 'nome' | 'emoji'>; temAcesso: boolean; creditos?: number; onClose: () => void; onGerou: () => void; onPaywall: () => void; onConcluir: () => void }) {
  const { t } = useI18n();
  const [textura, setTextura] = useState<Textura>('liso');
  const [forma, setForma] = useState<Forma>('original');
  const [gerado, setGerado] = useState(false);
  const [usadas, setUsadas] = useState(() => previasUsadasHoje());
  const limite = !temAcesso && usadas >= PREVIAS_GRATIS_POR_DIA;

  function gerar() {
    if (limite) return;
    if (!temAcesso) { registrarPrevia(); setUsadas(previasUsadasHoje()); }
    setGerado(true);
    onGerou();
  }

  return (
    <ModalBase titulo={t('drop.gerador.titulo').replace('{nome}', modelo.nome)} onClose={onClose}>
      <div className="busc-dropflix-gerador">
        <div className={'busc-dropflix-previa textura-' + textura + ' forma-' + forma + (gerado ? '' : ' vazio')}>
          <span>{modelo.emoji}</span>
          {gerado && !temAcesso && <div className="busc-dropflix-marca" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i}>STLIA · {t('drop.gerador.marca')}</i>)}</div>}
        </div>
        <div className="busc-dropflix-controles">
          <label>{t('drop.gerador.textura')}
            <select value={textura} onChange={(e) => { setTextura(e.target.value as Textura); setGerado(false); }}>
              {TEXTURAS.map((x) => <option key={x} value={x}>{t('drop.textura.' + x)}</option>)}
            </select>
          </label>
          <label>{t('drop.gerador.forma')}
            <select value={forma} onChange={(e) => { setForma(e.target.value as Forma); setGerado(false); }}>
              {FORMAS.map((x) => <option key={x} value={x}>{t('drop.forma.' + x)}</option>)}
            </select>
          </label>
          <p className="hint">
            {temAcesso
              ? t('drop.gerador.custo').replace('{n}', String(creditos))
              : t('drop.gerador.restantes').replace('{n}', String(Math.max(0, PREVIAS_GRATIS_POR_DIA - usadas)))}
          </p>
        </div>
      </div>
      {limite && <div className="alert">{t('drop.gerador.limite')}</div>}
      {!gerado ? (
        <button type="button" className="btn-dark busc-dropflix-full" disabled={limite} onClick={gerar}>
          <Icon name="spark" size={15} />{t(temAcesso ? 'drop.gerador.gerar' : 'drop.gerador.gerarPrevia')}
        </button>
      ) : temAcesso ? (
        <button type="button" className="btn-dark busc-dropflix-full" onClick={onConcluir}><Icon name="download" size={15} />{t('drop.gerador.baixar')}</button>
      ) : (
        <button type="button" className="btn-dark busc-dropflix-full" onClick={onPaywall}><Icon name="lock" size={15} />{t('drop.gerador.baixar')}</button>
      )}
    </ModalBase>
  );
}

/** Controles de teste A/B (feature flags simuladas) e acesso do seller. Só existe no protótipo. */
export function DropFlagsPanel({ flags, onChange }: { flags: FlagsDrop; onChange: (f: FlagsDrop) => void }) {
  const { t } = useI18n();
  const set = (parcial: Partial<FlagsDrop>) => { const n = { ...flags, ...parcial }; salvarFlagsDrop(n); onChange(n); };
  const grupo = <V extends string>(rotulo: string, atual: V, opcoes: { v: V; l: string }[], aoMudar: (v: V) => void) => (
    <div className="cluster-modo-row">
      <span className="hint">{rotulo}</span>
      <div className="cluster-modo-toggle painel-modo-toggle">
        {opcoes.map((o) => <button key={o.v} type="button" className={atual === o.v ? 'active' : ''} onClick={() => aoMudar(o.v)}>{o.l}</button>)}
      </div>
    </div>
  );
  return (
    <details className="busc-dropflix-flags">
      <summary>{t('drop.flag.teste')}</summary>
      {grupo<PosicaoDrop>(t('drop.flag.posicao'), flags.posicao, [{ v: 'C', l: t('drop.flag.posC') }, { v: 'B', l: t('drop.flag.posB') }], (posicao) => set({ posicao }))}
      {grupo<AcessoDrop>(t('drop.flag.acesso'), flags.acesso, [{ v: 'degustacao', l: t('drop.flag.acessoDegust') }, { v: 'produto', l: t('drop.flag.acessoProduto') }], (acesso) => set({ acesso }))}
      <label className="busc-dropflix-flag-check"><input type="checkbox" checked={flags.temFlix} onChange={(e) => set({ temFlix: e.target.checked })} /> {t('drop.flag.temFlix')}</label>
      <label className="busc-dropflix-flag-check"><input type="checkbox" checked={flags.temIa} onChange={(e) => set({ temIa: e.target.checked })} /> {t('drop.flag.temIa')}</label>
    </details>
  );
}
