import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';

import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';

/** A linear or circular DNA sequence, or a protein (#66). */
type NewKind = 'linear' | 'circular' | 'protein';

/** The last kind chosen, for the next New in the same page load. */
let lastTopology: NewKind = 'linear';

/**
 * New sequence (#6): the name and whether the molecule is circular, asked
 * before the empty document opens rather than fixed with a rename and a
 * Make circular afterwards. It is one Enter away from what New did before —
 * the name is selected, the topology is the last one chosen — so starting
 * to type a sequence costs a keystroke, not a detour.
 */
export function NewDocumentDialog() {
  const { newDialog } = useEditorState();
  // Mounted afresh each time it opens, so it starts from Untitled and the
  // last topology rather than from what was typed and cancelled last time.
  return newDialog ? <NewDocumentForm /> : null;
}

function NewDocumentForm() {
  const { t } = useTranslation('files');
  const [name, setName] = useState('Untitled');
  const [topology, setTopology] = useState(lastTopology);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Selected, so typing a name replaces it and Enter keeps it.
    nameRef.current?.focus();
    nameRef.current?.select();
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') editorStore.dismissNewDocument();
    };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
    };
  }, []);

  return (
    <div className="dialog-backdrop">
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-document-title"
        onSubmit={(e) => {
          e.preventDefault();
          lastTopology = topology;
          editorStore.dismissNewDocument();
          if (topology === 'protein') editorStore.newDocument('linear', name, 'protein');
          else editorStore.newDocument(topology, name);
        }}
      >
        <h2 id="new-document-title" className="dialog__title">
          {t('new.title')}
        </h2>
        <div className="dialog__body new-document">
          <label className="panel__field new-document__name">
            <span>{t('new.name')}</span>
            <input
              ref={nameRef}
              className="panel__search"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
            />
          </label>
          <div className="segmented" role="group" aria-label={t('new.kind')}>
            {(['linear', 'circular', 'protein'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                className={`segmented__button${topology === kind ? ' segmented__button--active' : ''}`}
                aria-pressed={topology === kind}
                onClick={() => {
                  setTopology(kind);
                }}
              >
                {t(`new.${kind}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="dialog__actions">
          <button
            type="button"
            className="button"
            onClick={() => {
              editorStore.dismissNewDocument();
            }}
          >
            {t('new.cancel')}
          </button>
          <button type="submit" className="button button--primary">
            {t('new.create')}
          </button>
        </div>
      </form>
    </div>
  );
}
