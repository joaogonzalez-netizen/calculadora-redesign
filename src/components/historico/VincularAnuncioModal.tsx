import { useMemo, useState } from 'react';
import type { Produto } from '../../lib/produtosMock';
import { produtosDoIdioma } from '../../lib/produtosMock';
import { getHistorico, readJson, PRODUTO_VINCULOS_KEY, type ProdutoVinculos } from '../../lib/storage';
import { useI18n } from '../../context/I18nContext';
import Icon from '../Icon';

interface Props {
  calculoId: number;
  calculoNome: string;
  onClose: () => void;
  onEscolher: (produto: Produto) => void;
}

// Vincula um cálculo salvo a um anúncio do próprio usuário (Anúncios marketplace).
export default function VincularAnuncioModal({ calculoId, calculoNome, onClose, onEscolher }: Props) {
  const { t, idioma } = useI18n();
  const [busca, setBusca] = useState('');
  // Anúncio que já tem outro custo vinculado: pede confirmação antes de substituir.
  const [substituir, setSubstituir] = useState<{ produto: Produto; atual: string } | null>(null);

  function escolher(produto: Produto) {
    const atual = readJson<ProdutoVinculos>(PRODUTO_VINCULOS_KEY, {})[produto.id];
    if (!atual || (atual.tipo === 'calculo' && atual.calculoId === calculoId)) { onEscolher(produto); return; }
    const nomeAtual = atual.tipo === 'calculo'
      ? getHistorico().find((h) => h.id === atual.calculoId)?.nome || t('calc.vincularCalculoSalvo')
      : t('calc.vincularCustoManual');
    setSubstituir({ produto, atual: nomeAtual });
  }
  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const todos = produtosDoIdioma(idioma);
    return termo ? todos.filter((p) => p.nome.toLowerCase().includes(termo) || p.sku.toLowerCase().includes(termo)) : todos;
  }, [busca, idioma]);

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="modal-center vincular-anuncio" role="dialog" aria-modal="true" aria-label={t('calc.vincularAnuncioTitulo')}>
        <button type="button" className="modal-levar-x" onClick={onClose} aria-label={t('calc.fechar')}><Icon name="close" size={16} /></button>
        {substituir ? (
          <>
            <h4>{t('calc.vincularSubstituirTitulo')}</h4>
            <p>{t('calc.vincularSubstituirTexto').replace('{anuncio}', substituir.produto.nome).replace('{atual}', substituir.atual).replace('{novo}', calculoNome || '-')}</p>
            <div className="cl-footer">
              <button type="button" className="btn-outline" onClick={() => setSubstituir(null)}>{t('calc.vincularVoltar')}</button>
              <button type="button" className="btn-dark cl-btn-sm" onClick={() => onEscolher(substituir.produto)}>{t('calc.vincularSubstituir')}</button>
            </div>
          </>
        ) : (
          <>
        <h4>{t('calc.vincularAnuncioTitulo')}</h4>
        <p>{t('calc.vincularAnuncioTexto').replace('{nome}', calculoNome || '-')}</p>
        <div className="cl-search"><Icon name="search" size={15} />
          <input type="text" autoFocus value={busca} placeholder={t('calc.vincularAnuncioBuscar')} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <ul className="vincular-anuncio__lista">
          {lista.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => escolher(p)}>
                <b>{p.nome}</b>
                <span>{p.marketplace} · {p.sku}</span>
              </button>
            </li>
          ))}
          {!lista.length && <li className="hint vincular-anuncio__vazio">{t('calc.vincularAnuncioNenhum')}</li>}
        </ul>
          </>
        )}
      </div>
    </>
  );
}
