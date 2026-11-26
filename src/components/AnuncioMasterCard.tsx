import { useMemo, useState } from 'react';
import { useCalculadora } from '../context/CalculadoraContext';
import { useI18n } from '../context/I18nContext';
import { useMoeda } from '../context/MoedaContext';
import { moedaSimbolo } from '../lib/format';
import { produtosDoIdioma } from '../lib/produtosMock';
import { anuncioDoProduto, anuncioExemploShopee, calcularVariantes, criarMasterManual, novaCor, novoKit, tipoDe } from '../lib/anuncioMaster';
import type { AnuncioMaster, CorKit, KitAnuncio, TipoVariacao } from '../types';
import Card from './Card';

const TIPOS: { id: TipoVariacao; titulo: string; desc: string }[] = [
  { id: 'cores', titulo: 'calc.anuncioTipoCores', desc: 'calc.anuncioTipoCoresDesc' },
  { id: 'kits', titulo: 'calc.anuncioTipoKits', desc: 'calc.anuncioTipoKitsDesc' },
  { id: 'kits-cores', titulo: 'calc.anuncioTipoKitsCores', desc: 'calc.anuncioTipoKitsCoresDesc' },
];

const fmt = (n: number) => n.toFixed(2).replace('.', ',');

// Cálculo master: o anúncio da extensão com seus kits (e as cores de cada kit) dentro.
// O kit herda o resto da calculadora (impressora, filamento base, taxas do canal).
export default function AnuncioMasterCard() {
  const { state, set, importarAnuncio } = useCalculadora();
  const { t, idioma } = useI18n();
  const { moeda } = useMoeda();
  const simbolo = moedaSimbolo(moeda);
  const master = state.anuncioMaster;
  const variantes = useMemo(() => calcularVariantes(state), [state]);
  const produtosSeller = useMemo(() => produtosDoIdioma(idioma), [idioma]);
  const [produtoId, setProdutoId] = useState('');

  function usarAnuncioSeller(e: React.FormEvent) {
    e.preventDefault();
    const produto = produtosSeller.find((p) => p.id === produtoId);
    if (produto) importarAnuncio(anuncioDoProduto(produto));
  }

  function cadastrarManual(tipo: TipoVariacao) {
    importarAnuncio(criarMasterManual(tipo, state.nomePeca.trim(), state.canalAtivo, state.precoVenda));
  }

  if (!master) {
    return (
      <div className="card anuncio-vazio">
        <div className="card-body">
          <div className="anuncio-vazio__col">
            <b>{t('calc.anuncioVazioTitulo')}</b>
            <span>{t('calc.anuncioVazioTexto')}</span>
            <button type="button" className="btn-outline anuncio-vazio__simular" onClick={() => importarAnuncio(anuncioExemploShopee())}>
              {t('calc.anuncioSimular')}
            </button>
            <b className="anuncio-vazio__sub">{t('calc.anuncioSellerTitulo')}</b>
            <form className="anuncio-vazio__link" onSubmit={usarAnuncioSeller}>
              <select value={produtoId} aria-label={t('calc.anuncioSellerTitulo')} onChange={(e) => setProdutoId(e.target.value)}>
                <option value="">{t('calc.anuncioSellerEscolha')}</option>
                {produtosSeller.map((p) => <option key={p.id} value={p.id}>{p.nome} · {p.marketplace}</option>)}
              </select>
              <button type="submit" className="btn-outline anuncio-vazio__copiar" disabled={!produtoId}>{t('calc.anuncioSellerUsar')}</button>
            </form>
          </div>
          <div className="anuncio-vazio__ou">{t('calc.anuncioOu')}</div>
          <div className="anuncio-vazio__col">
            <b>{t('calc.anuncioManualTitulo')}</b>
            <span>{t('calc.anuncioManualTexto')}</span>
            <div className="anuncio-tipos">
              {TIPOS.map((tp) => (
                <button key={tp.id} type="button" className="anuncio-tipo" onClick={() => cadastrarManual(tp.id)}>
                  <b>{t(tp.titulo)}</b>
                  <span>{t(tp.desc)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const atualizar = (parcial: Partial<AnuncioMaster>) => set('anuncioMaster', { ...master, ...parcial });
  const atualizarKit = (kitId: string, parcial: Partial<KitAnuncio>) =>
    atualizar({ kits: master.kits.map((k) => (k.id === kitId ? { ...k, ...parcial } : k)) });
  const atualizarCor = (kitId: string, corId: string, parcial: Partial<CorKit>) =>
    atualizar({
      kits: master.kits.map((k) =>
        k.id === kitId ? { ...k, cores: k.cores.map((c) => (c.id === corId ? { ...c, ...parcial } : c)) } : k,
      ),
    });
  const removerKit = (kitId: string) => atualizar({ kits: master.kits.filter((k) => k.id !== kitId) });
  const removerCor = (kitId: string, corId: string) =>
    atualizar({ kits: master.kits.map((k) => (k.id === kitId ? { ...k, cores: k.cores.filter((c) => c.id !== corId) } : k)) });

  const tipo = tipoDe(master);
  const comKits = tipo !== 'cores';
  const comCores = tipo !== 'kits';
  const kitsVisiveis = tipo === 'cores' ? master.kits.slice(0, 1) : master.kits;
  const totalCores = variantes.length;
  const mudarTipo = (novo: TipoVariacao) => atualizar({ tipo: novo });
  const precos = variantes.map((v) => v.preco).filter((p) => p > 0);
  const faixa = precos.length ? `${simbolo} ${fmt(Math.min(...precos))} – ${simbolo} ${fmt(Math.max(...precos))}` : '';

  return (
    <Card icon="▦" title={t('calc.anuncioMasterTitulo')}>
      <div className="anuncio-master__topo">
        {master.foto ? <img className="anuncio-master__foto" src={master.foto} alt="" /> : <div className="anuncio-master__foto anuncio-master__foto--vazia" aria-hidden="true">▦</div>}
        <div className="anuncio-master__info">
          <b>{master.titulo || state.nomePeca || t('calc.anuncioTituloPadrao')}</b>
          <span className="hint">
            {master.canal} · {comKits ? `${kitsVisiveis.length} ${t('calc.anuncioKits')} · ` : ''}{totalCores} {comCores ? t('calc.anuncioCores') : t('calc.anuncioVariacoes')}
            {faixa && ` · ${faixa}`}
          </span>
        </div>
        <button type="button" className="btn-outline" onClick={() => set('anuncioMaster', null)}>{t('calc.anuncioRemover')}</button>
      </div>
      <div className="anuncio-tipos anuncio-tipos--troca" role="group" aria-label={t('calc.anuncioTipoLabel')}>
        {TIPOS.map((tp) => (
          <button key={tp.id} type="button" className={'anuncio-tipo' + (tp.id === tipo ? ' active' : '')} aria-pressed={tp.id === tipo} onClick={() => mudarTipo(tp.id)}>
            <b>{t(tp.titulo)}</b>
          </button>
        ))}
      </div>
      <div className="hint anuncio-master__ajuda">{t(tipo === 'cores' ? 'calc.anuncioAjudaCores' : tipo === 'kits' ? 'calc.anuncioAjudaKits' : 'calc.anuncioMasterAjuda')}</div>

            {kitsVisiveis.map((kit) => {
        const campoPreco = (
          <div className="field">
            <label>{t('calc.anuncioPrecoKit')}</label>
            <div className="prefix-wrap"><span className="pfx">{simbolo}</span>
              <input type="number" step="0.01" value={kit.precoAnuncio || ''} onChange={(e) => atualizarKit(kit.id, { precoAnuncio: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>
        );
        return (
          <section className="anuncio-kit" key={kit.id}>
            {comKits && (
              <>
                <header className="anuncio-kit__head">
                  <input
                    className="anuncio-kit__nome" type="text" value={kit.nome} placeholder={t('calc.anuncioNomeKit')}
                    onChange={(e) => atualizarKit(kit.id, { nome: e.target.value })}
                  />
                  <button type="button" className="acc-remove" aria-label={t('calc.anuncioRemoverKit')} onClick={() => removerKit(kit.id)} disabled={master.kits.length === 1}>✕</button>
                </header>
                <div className="row3">
                  <div className="field">
                    <label>{t('calc.anuncioPecasKit')}</label>
                    <input type="number" min={1} value={kit.pecas} onChange={(e) => atualizarKit(kit.id, { pecas: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
                  </div>
                  <div className="field">
                    <label>{t('calc.anuncioExtrasKit')}</label>
                    <div className="prefix-wrap"><span className="pfx">{simbolo}</span>
                      <input type="number" step="0.01" value={kit.extras || ''} onChange={(e) => atualizarKit(kit.id, { extras: parseFloat(e.target.value) || 0 })} />
                    </div>
                  </div>
                  {campoPreco}
                </div>
              </>
            )}
            {!comKits && <div className="row3">{campoPreco}</div>}

            {comCores && (
              <>
                <div className="anuncio-cor anuncio-cor--head">
                  <span /><span>{t('calc.cor')}</span><span>{t('calc.anuncioPrecoKg')}</span><span>{t('calc.anuncioPrecoCor')}</span>
                  <span />
                </div>
                {kit.cores.map((cor) => (
                  <div className="anuncio-cor" key={cor.id}>
                    <input type="color" className="anuncio-cor__hex" value={cor.hex} aria-label={t('calc.cor')} onChange={(e) => atualizarCor(kit.id, cor.id, { hex: e.target.value })} />
                    <input type="text" value={cor.nome} placeholder={t('calc.cor')} onChange={(e) => atualizarCor(kit.id, cor.id, { nome: e.target.value })} />
                    <input
                      type="number" step="0.01" value={cor.precoKg || ''}
                      placeholder={state.filamentoItems[0]?.precoKg ? fmt(state.filamentoItems[0].precoKg) : '0'}
                      onChange={(e) => atualizarCor(kit.id, cor.id, { precoKg: parseFloat(e.target.value) || 0 })}
                    />
                    <input
                      type="number" step="0.01" value={cor.precoAnuncio || ''} placeholder={kit.precoAnuncio ? fmt(kit.precoAnuncio) : '0'}
                      onChange={(e) => atualizarCor(kit.id, cor.id, { precoAnuncio: parseFloat(e.target.value) || 0 })}
                    />
                    <button type="button" className="acc-remove" aria-label={t('calc.anuncioRemoverCor')} onClick={() => removerCor(kit.id, cor.id)} disabled={kit.cores.length === 1}>✕</button>
                  </div>
                ))}
                <div className="add-item-row">
                  <button type="button" className="btn-outline" onClick={() => atualizarKit(kit.id, { cores: [...kit.cores, novaCor()] })}>+ {t('calc.anuncioAddCor')}</button>
                </div>
              </>
            )}
          </section>
        );
      })}

      {comKits && (
        <div className="add-item-row">
          <button type="button" className="btn-outline" onClick={() => atualizar({ kits: [...master.kits, novoKit()] })}>+ {t('calc.anuncioAddKit')}</button>
        </div>
      )}
    </Card>
  );
}
