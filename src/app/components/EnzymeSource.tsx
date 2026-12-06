import { useTranslation } from 'react-i18next';
import { useEditorState } from '../state/useEditorStore';
import { CustomEnzymeForm } from './CustomEnzymeForm';
import { EnzymeImport } from './EnzymeImport';

/**
 * The Table page (item 133, E5): the table in use, then the two ways to add
 * to it, **Import an enzyme table** from REBASE and **Add an enzyme** of
 * your own, both open rather than behind links. The enzymes of your own are
 * listed in the second, each with **Remove**.
 */
export function EnzymeSource() {
  const { t } = useTranslation('digest');
  const { enzymeSetInfo } = useEditorState();
  return (
    <>
      <p className="panel__note" role="status">
        {enzymeSetInfo.bundled
          ? t('bundledScan')
          : t('customScan', {
              name:
                enzymeSetInfo.label === 'Imported enzymes'
                  ? t('importedLabel')
                  : enzymeSetInfo.label,
              source:
                enzymeSetInfo.fileName === null
                  ? ''
                  : t('fromFile', { file: enzymeSetInfo.fileName }),
            })}
        {enzymeSetInfo.custom.length > 0
          ? t('customCount', { count: enzymeSetInfo.custom.length })
          : ''}
      </p>
      <div className="enz-source">
        <EnzymeImport />
        <CustomEnzymeForm />
      </div>
    </>
  );
}
