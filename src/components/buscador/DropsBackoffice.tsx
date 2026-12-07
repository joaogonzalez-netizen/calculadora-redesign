import { useState } from 'react';
import Icon from '../Icon';
import { ModalBase } from './FinderDrop';
import {
  DROP_SLOTS,
  lerCadastroDrops,
  restaurarDropsPadrao,
  salvarCadastroDrops,
  validarCadastroDrop,
  type CadastroDrop,
} from '../../lib/finderDrop';

interface Props {
  onClose: () => void;
  /** Avisa o Finder para reler os drops depois de salvar. */
  onSalvou: () => void;
}

interface Formulario {
  /** slug do registro em edição; null = novo. */
  editando: string | null;
  slug: string;
  nome: string;
  modelosQtd: string;
  lancadoEm: string;
  urlIa: string;
  imagens: string;
}

const FORM_VAZIO: Formulario = { editando: null, slug: '', nome: '', modelosQtd: '', lancadoEm: '', urlIa: '', imagens: '' };

/** Backoffice de curadoria dos drops do Finder (protótipo). Em produção isto vive no backoffice da STLFLIX e grava na API;
 * aqui grava só no navegador. Interno e só em português. Contrato: docs/contrato-backend-drop-finder.md */
export default function DropsBackoffice({ onClose, onSalvou }: Props) {
  const [lista, setLista] = useState<CadastroDrop[]>(lerCadastroDrops);
  const [form, setForm] = useState<Formulario | null>(null);
  const [erros, setErros] = useState<string[]>([]);
  const [removendo, setRemovendo] = useState<string | null>(null);

  const ativos = lista.filter((d) => d.ativo).length;

  function persistir(nova: CadastroDrop[]) {
    setLista(nova);
    salvarCadastroDrops(nova);
    onSalvou();
  }

  function mover(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= lista.length) return;
    const nova = [...lista];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    persistir(nova);
  }

  function alternarAtivo(slug: string) {
    persistir(lista.map((d) => (d.slug === slug ? { ...d, ativo: !d.ativo } : d)));
  }

  function remover(slug: string) {
    persistir(lista.filter((d) => d.slug !== slug));
    setRemovendo(null);
  }

  function restaurar() {
    restaurarDropsPadrao();
    setLista(lerCadastroDrops());
    onSalvou();
  }

  function editar(d: CadastroDrop) {
    setErros([]);
    setForm({
      editando: d.slug, slug: d.slug, nome: d.nome, modelosQtd: String(d.modelosQtd), lancadoEm: d.lancadoEm,
      urlIa: d.urlIa ?? '', imagens: d.imagens.join('\n'),
    });
  }

  function salvarForm() {
    if (!form) return;
    const candidato: Partial<CadastroDrop> = {
      slug: form.slug.trim(),
      nome: form.nome.trim(),
      modelosQtd: form.modelosQtd.trim() === '' ? Number.NaN : Number(form.modelosQtd),
      lancadoEm: form.lancadoEm.trim(),
      urlIa: form.urlIa.trim() || undefined,
      imagens: form.imagens.split('\n').map((l) => l.trim()).filter(Boolean),
    };
    const outros = lista.filter((d) => d.slug !== form.editando);
    const e = validarCadastroDrop(candidato, outros);
    if (e.length > 0) { setErros(e); return; }
    const registro = { ...(candidato as Omit<CadastroDrop, 'ativo'>), ativo: lista.find((d) => d.slug === form.editando)?.ativo ?? true };
    persistir(form.editando === null ? [...lista, registro] : lista.map((d) => (d.slug === form.editando ? registro : d)));
    setErros([]);
    setForm(null);
  }

  const campo = (rotulo: string, chave: keyof Omit<Formulario, 'editando'>, extra?: { tipo?: string; dica?: string }) => (
    <label className="bo-drops-campo">
      <span>{rotulo}</span>
      <input
        type={extra?.tipo ?? 'text'}
        value={form?.[chave] ?? ''}
        disabled={chave === 'slug' && form?.editando !== null}
        onChange={(e) => setForm((f) => (f ? { ...f, [chave]: e.target.value } : f))}
      />
      {extra?.dica && <small>{extra.dica}</small>}
    </label>
  );

  return (
    <ModalBase titulo="Backoffice de drops (protótipo)" onClose={onClose} largo>
      <div className="bo-drops">
        <p className="bo-drops-aviso">
          Cadastro dos drops do bloco "Mais vendidos nos marketplaces". Salvo só neste navegador; em produção isto grava na API da STLFLIX.
          O bloco mostra os {DROP_SLOTS} primeiros drops ativos, na ordem abaixo, e não deixa posição vazia se houver menos.
        </p>
        {ativos > DROP_SLOTS && (
          <div className="alert" role="status">Há {ativos} drops ativos: só os {DROP_SLOTS} primeiros aparecem no Finder.</div>
        )}

        <ol className="bo-drops-lista">
          {lista.map((d, i) => (
            <li key={d.slug} className={'bo-drops-item' + (d.ativo ? '' : ' inativo')}>
              <div className="bo-drops-ordem">
                <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${d.nome}`}><Icon name="chevron" size={14} /></button>
                <button type="button" className="desce" onClick={() => mover(i, 1)} disabled={i === lista.length - 1} aria-label={`Descer ${d.nome}`}><Icon name="chevron" size={14} /></button>
              </div>
              {d.imagens[0] && <img src={d.imagens[0]} alt="" className="bo-drops-thumb" />}
              <div className="bo-drops-info">
                <strong>{d.nome}</strong>
                <span>{d.slug} · {d.modelosQtd} modelos · {d.imagens.length} fotos{d.urlIa ? ' · com STLIA' : ' · só download'}</span>
              </div>
              <label className="bo-drops-ativo">
                <input type="checkbox" checked={d.ativo} onChange={() => alternarAtivo(d.slug)} /> Ativo
              </label>
              <button type="button" className="btn-outline cl-btn-sm" onClick={() => editar(d)}>Editar</button>
              {removendo === d.slug ? (
                <button type="button" className="btn-dark cl-btn-sm" onClick={() => remover(d.slug)}>Confirmar remoção</button>
              ) : (
                <button type="button" className="btn-outline cl-btn-sm" onClick={() => setRemovendo(d.slug)}>Remover</button>
              )}
            </li>
          ))}
          {lista.length === 0 && <li className="bo-drops-vazio">Nenhum drop cadastrado.</li>}
        </ol>

        {form ? (
          <form className="bo-drops-form" onSubmit={(e) => { e.preventDefault(); salvarForm(); }}>
            <h5>{form.editando === null ? 'Novo drop' : `Editar ${form.editando}`}</h5>
            {campo('Slug do drop', 'slug', { dica: 'Parte final de platform.stlflix.com/pt-BR/drops/<slug>' })}
            {campo('Nome', 'nome')}
            {campo('Quantidade de modelos', 'modelosQtd', { tipo: 'number' })}
            {campo('Lançado em', 'lancadoEm', { tipo: 'date' })}
            {campo('Link do modelo no STLIA (opcional)', 'urlIa', { dica: 'Ex.: https://ai.stlflix.com/model/vial-guard. Sem link, o modal mostra só o download.' })}
            <label className="bo-drops-campo">
              <span>Fotos (um link https por linha)</span>
              <textarea rows={5} value={form.imagens} onChange={(e) => setForm((f) => (f ? { ...f, imagens: e.target.value } : f))} />
            </label>
            {erros.length > 0 && (
              <ul className="bo-drops-erros" role="alert">{erros.map((e) => <li key={e}>{e}</li>)}</ul>
            )}
            <div className="bo-drops-acoes">
              <button type="submit" className="btn-dark">Salvar drop</button>
              <button type="button" className="btn-outline" onClick={() => { setForm(null); setErros([]); }}>Cancelar</button>
            </div>
          </form>
        ) : (
          <div className="bo-drops-acoes">
            <button type="button" className="btn-dark" onClick={() => { setErros([]); setForm(FORM_VAZIO); }}>Adicionar drop</button>
            <button type="button" className="btn-outline" onClick={restaurar}>Restaurar padrão</button>
          </div>
        )}
      </div>
    </ModalBase>
  );
}
