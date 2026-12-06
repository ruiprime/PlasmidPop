import { useTranslation } from 'react-i18next';

import { type AssemblyPart, flipFragment } from '@/core';
import { describeMapEnd } from '@/view/mapText';

import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { shelfIngredients } from './tube';

function ShelfRow({
  part,
  name,
  index,
  count,
}: {
  readonly part: AssemblyPart;
  readonly name: string;
  readonly index: number;
  readonly count: number;
}) {
  const { t, i18n } = useTranslation('bench', { keyPrefix: 'shelf' });
  const { t: mapT } = useTranslation('map');
  const f = part.fragment;
  const partNumber = { index: index + 1 };
  return (
    <li className="part">
      <span className="part__index">{index + 1}</span>
      <span className="part__text">
        <span className="part__name">{part.flipped ? t('flippedName', { name }) : name}</span>
        <span className="part__detail">
          {f.sequence.length.toLocaleString(i18n.language)} bp · {describeMapEnd(f.left, mapT)} →{' '}
          {describeMapEnd(f.right, mapT)}
          {f.dephosphorylated === true && ` · ${t('dephosphorylated')}`}
        </span>
      </span>
      <span className="part__actions">
        <button
          type="button"
          className="button button--quiet button--small"
          aria-pressed={f.dephosphorylated === true}
          data-tip={t('dephosphorylateTip')}
          aria-label={t('dephosphorylate', partNumber)}
          onClick={() => {
            editorStore.setShelfPartDephosphorylated(part.id, f.dephosphorylated !== true);
          }}
        >
          −P
        </button>
        <button
          type="button"
          className="button button--quiet button--small"
          data-tip={t('flipTip')}
          aria-label={t('flip', partNumber)}
          onClick={() => {
            editorStore.flipShelfPart(part.id, flipFragment(f));
          }}
        >
          ⇄
        </button>
        <button
          type="button"
          className="button button--quiet button--small"
          disabled={index === 0}
          aria-label={t('moveUp', partNumber)}
          onClick={() => {
            editorStore.moveShelfPart(part.id, -1);
          }}
        >
          ↑
        </button>
        <button
          type="button"
          className="button button--quiet button--small"
          disabled={index === count - 1}
          aria-label={t('moveDown', partNumber)}
          onClick={() => {
            editorStore.moveShelfPart(part.id, 1);
          }}
        >
          ↓
        </button>
        <button
          type="button"
          className="button button--quiet button--small"
          aria-label={t('remove', partNumber)}
          onClick={() => {
            editorStore.removeFromShelf(part.id);
          }}
        >
          ✕
        </button>
      </span>
    </li>
  );
}

/**
 * The fragment shelf: pieces collected from digests (and, later, PCR
 * products) for whichever reaction is picked below it. It belongs to the
 * bench rather than to Ligation (#16), because every reaction takes parts
 * from it; so it is drawn above the picker, and a fragment added while
 * Gibson is picked lands where it can be seen without the panel switching.
 *
 * Its order and each part's orientation are Ligation's order of joining;
 * the one-pot reactions work their own order out and ignore both.
 */
export function ShelfPanel() {
  const { t } = useTranslation('bench', { keyPrefix: 'shelf' });
  const { shelf } = useEditorState();
  const names = shelfIngredients(shelf);
  const total = shelf.reduce((n, p) => n + p.fragment.sequence.length, 0);
  return (
    <div className="panel__section">
      <h3 className="panel__heading">
        {t('heading')}
        {shelf.length > 0 && (
          <span className="panel__heading-note">{t('count', { count: shelf.length, total })}</span>
        )}
      </h3>
      {shelf.length === 0 ? (
        <p className="panel__note">{t('empty')}</p>
      ) : (
        <>
          <ol className="part-list shelf-list" aria-label={t('heading')}>
            {shelf.map((part, i) => (
              <ShelfRow
                key={part.id}
                part={part}
                name={names[i]?.document.name ?? part.fragment.source}
                index={i}
                count={shelf.length}
              />
            ))}
          </ol>
          <div className="panel__controls">
            <div className="panel__buttons">
              <button
                type="button"
                className="button button--quiet button--small"
                onClick={() => {
                  editorStore.clearShelf();
                }}
              >
                {t('clear')}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
