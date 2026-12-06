import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';

import {
  type BackupStatus,
  type DocumentSummary,
  BACKUP_NUDGE_DAYS,
  backupStatus,
  lastBackupAt,
  mayBeDroppedAfterAWeek,
  persistenceSentence,
} from '@/storage';

import { backUpAll, pickBackupAndRestore } from '../backup';
import { openGuide } from '../help/openGuide';
import { useEditorState } from '../state/useEditorStore';
import { BackupNotice } from './BackupNotice';

interface Props {
  /** The stored documents, newest first; the panel counts them and reads when they last changed. */
  readonly documents: readonly DocumentSummary[];
  /** Called after a restore or a backup, so the list above can be read again. */
  readonly onChanged: () => void;
}

function whenText(at: number, language: string): string {
  return new Date(at).toLocaleDateString(language, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Whether the browser granted persistent storage, or null where it cannot say. */
function usePersisted(refreshKey: unknown): boolean | null {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    const storage = (navigator as { storage?: StorageManager }).storage;
    if (storage === undefined || typeof storage.persisted !== 'function') return;
    let live = true;
    storage
      .persisted()
      .then((p) => {
        if (live) setPersisted(p);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [refreshKey]);
  return persisted;
}

function installed(): boolean {
  const nav = navigator as { standalone?: boolean };
  try {
    return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return nav.standalone === true;
  }
}

/**
 * Where the documents are and how safe they are (#203): whether the browser
 * promised to keep them, how many there are, when they were last backed up,
 * and the two actions. Everything here is read from this browser; nothing is
 * sent anywhere.
 */
export function StoragePanel({ documents, onChanged }: Props) {
  const { t, i18n } = useTranslation('files');
  const { backupNotice } = useEditorState();
  const persisted = usePersisted(backupNotice);
  const status: BackupStatus = backupStatus(
    documents.map((d) => d.updatedAt),
    lastBackupAt(),
  );
  const webkit = mayBeDroppedAfterAWeek({
    userAgent: navigator.userAgent,
    standalone: installed(),
  });
  return (
    <section className="recent storage-status" aria-label={t('storage.heading')}>
      <h2 className="recent__title">{t('storage.heading')}</h2>
      <BackupNotice />
      <ul className="storage-status__list">
        <li>
          {t('storage.documents', { count: status.documents })}{' '}
          {persistenceSentence(persisted, webkit, {
            kept: t('storage.persistent'),
            mayClear: t('storage.mayClear'),
          })}
        </li>
        <li>
          {status.lastBackupAt === null
            ? t('storage.never')
            : t('storage.last', { date: whenText(status.lastBackupAt, i18n.language) })}
          {status.documents > 0 &&
            status.unbackedUp > 0 &&
            status.lastBackupAt !== null &&
            t('storage.changed', { count: status.unbackedUp })}
        </li>
        {status.nudge && <li role="alert">{t('storage.nudge', { days: BACKUP_NUDGE_DAYS })}</li>}
        {webkit && <li role="alert">{t('storage.webkit')}</li>}
      </ul>
      <div className="storage-status__actions">
        <button
          type="button"
          className="button button--small"
          onClick={() => {
            void backUpAll().then(onChanged);
          }}
        >
          {t('menu.backup')}
        </button>
        <button
          type="button"
          className="button button--small"
          onClick={() => {
            void pickBackupAndRestore().then(onChanged);
          }}
        >
          {t('menu.restore')}
        </button>
        <button
          type="button"
          className="button button--quiet button--small"
          onClick={() => {
            openGuide('02-files#local-storage-and-recent-files');
          }}
        >
          {t('storage.about')}
        </button>
      </div>
    </section>
  );
}
