import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { type DocumentSummary, RECENT_FILES_LIMIT } from '@/storage';
import { persistence } from '../state/persistence';

interface Props {
  readonly onOpen: (id: string) => void;
  readonly onBrowse: () => void;
}

interface Anchor {
  readonly button: HTMLButtonElement;
  readonly via: 'hover' | 'pointer' | 'keyboard';
}

export function RecentFilesMenu({ onOpen, onBrowse }: Props) {
  const { t } = useTranslation('files');
  const id = useId();
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const host = anchor?.button.closest('.menu');
  const dismiss = useCallback((): void => {
    setAnchor(null);
  }, []);
  const enter = (button: HTMLButtonElement, via: Anchor['via']): void => {
    setAnchor({ button, via });
  };

  return (
    <>
      <button
        type="button"
        role="menuitem"
        className="menu__item"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-controls={anchor === null ? undefined : id}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && anchor === null) enter(e.currentTarget, 'hover');
        }}
        onClick={(e) => {
          if (e.detail > 0 && anchor?.via === 'pointer') dismiss();
          else enter(e.currentTarget, e.detail === 0 ? 'keyboard' : 'pointer');
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            enter(e.currentTarget, 'keyboard');
          } else if (anchor !== null && (e.key === 'Escape' || e.key === 'ArrowLeft')) {
            e.preventDefault();
            e.stopPropagation();
            dismiss();
          }
        }}
      >
        <span>{t('home.recent')}</span>
        <span aria-hidden="true">›</span>
      </button>
      {anchor !== null &&
        host != null &&
        createPortal(
          <RecentFilesList
            id={id}
            anchor={anchor}
            onDismiss={dismiss}
            onOpen={onOpen}
            onBrowse={onBrowse}
          />,
          host,
        )}
    </>
  );
}

function RecentFilesList({
  id,
  anchor: { button, via },
  onDismiss,
  onOpen,
  onBrowse,
}: Props & { readonly id: string; readonly anchor: Anchor; readonly onDismiss: () => void }) {
  const { t } = useTranslation('files');
  const ref = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<readonly DocumentSummary[] | 'error' | null>(null);

  useEffect(() => {
    let active = true;
    void persistence.listStored().then(
      (list) => {
        // listStored returns visible summaries, newest updatedAt first.
        if (active) setRows(list.filter((row) => row.kind === 'file').slice(0, RECENT_FILES_LIMIT));
      },
      () => {
        if (active) setRows('error');
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const parent = button.closest('[role="menu"]');
    const leave = (event: Event): void => {
      if (event.target instanceof Element && event.target.closest('[role="menuitem"]') !== button) {
        onDismiss();
      }
    };
    parent?.addEventListener('pointerover', leave);
    parent?.addEventListener('focusin', leave);
    return () => {
      parent?.removeEventListener('pointerover', leave);
      parent?.removeEventListener('focusin', leave);
    };
  }, [button, onDismiss]);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const place = (): void => {
      const gap = 8;
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      if (width === 0) return;
      const edge = button.getBoundingClientRect();
      const parent = button.closest('[role="menu"]')?.getBoundingClientRect();
      if (parent && (edge.bottom <= parent.top || edge.top >= parent.bottom)) {
        onDismiss();
        return;
      }
      list.style.maxHeight = `${Math.max(0, height - 2 * gap)}px`;
      const { width: w, height: h } = list.getBoundingClientRect();
      const right = edge.right;
      const left = edge.left - w;
      const fitsRight = right + w <= width - gap;
      const fitsLeft = left >= gap;
      list.style.left = `${fitsRight ? right : fitsLeft ? left : Math.max(gap, width - gap - w)}px`;
      const top = fitsRight || fitsLeft ? edge.top : edge.bottom;
      list.style.top = `${Math.max(gap, Math.min(top, height - h - gap))}px`;
    };
    place();
    const parent = button.closest('[role="menu"]');
    parent?.addEventListener('scroll', place);
    window.addEventListener('resize', place);
    return () => {
      parent?.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [button, rows, onDismiss, t]);

  useLayoutEffect(() => {
    if (via !== 'keyboard') return;
    const list = ref.current;
    if (document.activeElement === button || document.activeElement === list) {
      const first = rows === null ? null : list?.querySelector<HTMLButtonElement>('button');
      (first ?? list)?.focus();
    }
  }, [button, via, rows]);

  const handleKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowLeft' || event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      button.focus();
      onDismiss();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const choices = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = choices.findIndex((choice) => choice === event.target);
    const first = choices[0];
    const last = choices.at(-1);
    if (event.key === 'Home') first?.focus();
    else if (event.key === 'End') last?.focus();
    else if (event.key === 'ArrowDown') (choices[index + 1] ?? first)?.focus();
    else (choices[index - 1] ?? last)?.focus();
  };

  return (
    <div
      id={id}
      ref={ref}
      role="menu"
      aria-label={t('home.recent')}
      className="menu__list menu__list--submenu"
      tabIndex={-1}
      onKeyDown={handleKey}
    >
      {rows !== null && rows !== 'error' && rows.length > 0 ? (
        rows.map((row) => {
          const duplicateName = rows.some(
            (other) => other.id !== row.id && other.name === row.name,
          );
          const name = duplicateName && row.fileName ? `${row.name} (${row.fileName})` : row.name;
          return (
            <button
              key={row.id}
              type="button"
              role="menuitem"
              className="menu__item"
              aria-description={row.fileName ?? undefined}
              data-tip={row.fileName ?? row.name}
              onClick={() => {
                onOpen(row.id);
              }}
            >
              <span className="menu__item-name">{name}</span>
            </button>
          );
        })
      ) : (
        <div className="menu__item" role="menuitem" aria-disabled="true">
          {t(
            rows === null
              ? 'menu.loadingRecent'
              : rows === 'error'
                ? 'menu.recentFailed'
                : 'menu.noRecent',
          )}
        </div>
      )}
      <div className="menu__separator" role="separator" />
      <button type="button" role="menuitem" className="menu__item" onClick={onBrowse}>
        {t('home.browse')}
      </button>
    </div>
  );
}
