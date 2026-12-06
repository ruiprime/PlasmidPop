import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BENCH_REACTIONS } from '../state/cloningReaction';
import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { BenchProductSlot } from './benchProductSlot';
import { GatewayPanel } from './GatewayPanel';
import { GibsonPanel } from './GibsonPanel';
import { GoldenGatePanel } from './GoldenGatePanel';
import { SoePanel } from './SoePanel';
import { YeastAssemblyPanel } from './YeastAssemblyPanel';
import { ModularPanel } from './ModularPanel';
import { LigationPanel } from './LigationPanel';
import { ShelfPanel } from './ShelfPanel';

/**
 * The Cloning Bench (item 49): a full-width workspace for what
 * works across documents. Three columns: the parts on the shelf, the
 * reaction that joins them, and what it makes. The sidebar's Cloning tab
 * keeps what works on the document in front (Digest, PCR, Mutate), because
 * those draw on its views.
 */
export function Bench() {
  const { t } = useTranslation('bench');
  const { bench } = useEditorState();
  const reaction = bench.reaction;
  // The product column is filled by the reaction panel, through a portal.
  const [productSlot, setProductSlot] = useState<HTMLElement | null>(null);
  return (
    <div className="bench" aria-label={t('title')}>
      <section className="bench__column bench__parts" aria-label={t('parts')}>
        <ShelfPanel />
      </section>
      <section className="bench__column bench__reaction" aria-label={t('reaction')}>
        <div className="panel__section">
          <p className="panel__note">{t('intro')}</p>
          <div className="segmented bench__methods" role="group" aria-label={t('reaction')}>
            {BENCH_REACTIONS.map((method) => (
              <button
                key={method}
                type="button"
                className={`segmented__button${
                  reaction === method ? ' segmented__button--active' : ''
                }`}
                aria-pressed={reaction === method}
                data-tip={t(`reactions.${method}.tip`)}
                onClick={() => {
                  editorStore.setCloningReaction(method);
                }}
              >
                {t(`reactions.${method}.label`)}
              </button>
            ))}
          </div>
        </div>
        <div className="panel__section">
          <h3 className="panel__heading">
            {t(`reactions.${reaction}.heading`)}
            <span className="panel__heading-note">{t(`reactions.${reaction}.note`)}</span>
          </h3>
          <BenchProductSlot.Provider value={productSlot}>
            {reaction === 'ligation' && <LigationPanel />}
            {reaction === 'golden-gate' && <GoldenGatePanel />}
            {reaction === 'modular' && <ModularPanel />}
            {reaction === 'gibson' && <GibsonPanel />}
            {reaction === 'soe' && <SoePanel />}
            {reaction === 'gateway' && <GatewayPanel />}
            {reaction === 'yeast' && <YeastAssemblyPanel />}
          </BenchProductSlot.Provider>
        </div>
      </section>
      <section className="bench__column bench__product" aria-label={t('output')}>
        <div className="bench__preview" ref={setProductSlot} />
        <p className="panel__note bench__placeholder">
          {t(reaction === 'modular' ? 'product.modularPreview' : 'product.empty')}
        </p>
      </section>
    </div>
  );
}
