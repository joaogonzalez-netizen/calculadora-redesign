import { useState, type KeyboardEvent } from 'react';
import { useI18n } from '../../context/I18nContext';
import Icon from '../Icon';

interface Props {
  imagens: string[];
  /** Texto alternativo base (nome do drop). */
  nome: string;
  /** Fallback quando não há foto. */
  emoji: string;
}

/** Carrossel de fotos de um drop: setas, teclado (← →), pontos e foco visível. */
export default function CarrosselDrop({ imagens, nome, emoji }: Props) {
  const { t } = useI18n();
  const [atual, setAtual] = useState(0);
  const total = imagens.length;

  if (total === 0) return <div className="busc-carrossel-drop vazio" aria-hidden="true">{emoji}</div>;

  const ir = (i: number) => setAtual(((i % total) + total) % total);
  const aoTecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(atual - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(atual + 1); }
  };
  const rotulo = (i: number) => t('drop.carrossel.foto').replace('{i}', String(i + 1)).replace('{n}', String(total));

  return (
    <div
      className="busc-carrossel-drop"
      role="group"
      aria-roledescription="carousel"
      aria-label={nome}
      tabIndex={0}
      onKeyDown={aoTecla}
    >
      <div className="busc-carrossel-drop-trilho" style={{ transform: `translateX(-${atual * 100}%)` }}>
        {imagens.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={`${nome}: ${rotulo(i)}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            draggable={false}
            aria-hidden={i !== atual}
          />
        ))}
      </div>
      {total > 1 && (
        <>
          <button type="button" className="busc-carrossel-drop-seta ant" onClick={() => ir(atual - 1)} aria-label={t('drop.carrossel.anterior')}>
            <Icon name="chevron" size={16} />
          </button>
          <button type="button" className="busc-carrossel-drop-seta prox" onClick={() => ir(atual + 1)} aria-label={t('drop.carrossel.proxima')}>
            <Icon name="chevron" size={16} />
          </button>
          <div className="busc-carrossel-drop-pontos" aria-live="polite">
            <span className="busc-carrossel-drop-sr">{rotulo(atual)}</span>
            {imagens.map((src, i) => (
              <button key={src} type="button" className={i === atual ? 'on' : ''} onClick={() => ir(i)} aria-label={rotulo(i)} aria-current={i === atual} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
