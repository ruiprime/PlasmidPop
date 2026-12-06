// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { getLanguagePreference, setLanguagePreference } from '@/i18n';
import { type DocumentSummary, RECENT_FILES_LIMIT } from '@/storage';

import { persistence } from '../state/persistence';
import { FileMenu } from './FileMenu';

afterEach(() => {
  vi.restoreAllMocks();
});

function showMenu() {
  const onBrowseFiles = vi.fn();
  const onOpenFile = vi.fn();
  const onStorage = vi.fn();
  render(
    <FileMenu
      doc={null}
      onOpenFile={onOpenFile}
      onCompare={vi.fn()}
      onBrowseFiles={onBrowseFiles}
      onStorage={onStorage}
    />,
  );
  const trigger = screen.getByRole('button', { name: 'File' });
  fireEvent.click(trigger);
  return { trigger, onOpenFile, onBrowseFiles, onStorage };
}

function row(id: string, updatedAt: number, kind: 'file' | 'scratch' = 'file'): DocumentSummary {
  return {
    id,
    name: id,
    fileName: id + '.gb',
    alphabet: 'nucleotide',
    length: 25,
    featureCount: 0,
    topology: 'linear',
    kind,
    updatedAt,
  };
}

it('offers opening, storage and backup commands without an active document', () => {
  const { onOpenFile, trigger } = showMenu();
  expect(trigger).toHaveTextContent(/^File$/);
  const list = within(screen.getByRole('menu', { name: 'File' }));
  for (const name of [
    'New',
    'Open file…',
    'Recent files',
    'Open from NCBI…',
    'Multiple alignment…',
    'Open example',
    'Back up all documents…',
    'Restore from backup…',
    'Storage and backup…',
  ]) {
    expect(list.getByRole('menuitem', { name })).toBeInTheDocument();
  }
  expect(list.getByRole('menuitem', { name: 'Bench' })).toBeEnabled();
  fireEvent.click(list.getByRole('menuitem', { name: 'Open file…' }));
  expect(onOpenFile).toHaveBeenCalledOnce();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('shows the latest kept documents in listing order and reopens by ID', async () => {
  const rows = Array.from({ length: RECENT_FILES_LIMIT + 2 }, (_, index) => {
    const document = row('Plasmid ' + index.toString(), 100 - index);
    return index === 1 || index === 2 ? { ...document, name: 'Sample' } : document;
  });
  vi.spyOn(persistence, 'listStored').mockResolvedValue([
    row('temporary', 120, 'scratch'),
    ...rows,
  ]);
  const open = vi.spyOn(persistence, 'openStored').mockResolvedValue();
  const { trigger } = showMenu();
  const recent = screen.getByRole('menuitem', { name: 'Recent files' });
  fireEvent.pointerEnter(recent, { pointerType: 'mouse' });
  const list = within(screen.getByRole('menu', { name: 'Recent files' }));
  await list.findByRole('menuitem', { name: 'Plasmid 0' });
  expect(list.getAllByRole('menuitem').map((b) => b.textContent)).toEqual([
    'Plasmid 0',
    'Sample (Plasmid 1.gb)',
    'Sample (Plasmid 2.gb)',
    ...rows.slice(3, RECENT_FILES_LIMIT).map((r) => r.name),
    'Browse all files…',
  ]);
  fireEvent.click(list.getByRole('menuitem', { name: 'Sample (Plasmid 1.gb)' }));
  expect(open).toHaveBeenCalledWith('Plasmid 1');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('navigates the submenu by keyboard, goes back one level, and can browse an empty library', async () => {
  const listStored = vi
    .spyOn(persistence, 'listStored')
    .mockResolvedValueOnce([row('A', 5)])
    .mockResolvedValue([]);
  const { trigger, onBrowseFiles } = showMenu();
  const recent = screen.getByRole('menuitem', { name: 'Recent files' });
  recent.focus();
  fireEvent.keyDown(recent, { key: 'ArrowRight' });
  const item = await screen.findByRole('menuitem', { name: 'A' });
  expect(item).toHaveFocus();
  fireEvent.keyDown(item, { key: 'ArrowDown' });
  const browse = screen.getByRole('menuitem', { name: 'Browse all files…' });
  expect(browse).toHaveFocus();
  fireEvent.keyDown(browse, { key: 'Escape' });
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(recent).toHaveFocus();
  expect(recent).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(recent);
  expect(await screen.findByRole('menuitem', { name: 'No recent files' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(listStored).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Browse all files…' }));
  expect(onBrowseFiles).toHaveBeenCalledOnce();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('keeps file management available if listing fails, including in Simplified Chinese', async () => {
  vi.spyOn(persistence, 'listStored').mockRejectedValue(new Error('unavailable'));
  const previous = getLanguagePreference();
  const { onStorage } = showMenu();
  try {
    act(() => {
      setLanguagePreference('zh-CN');
    });
    expect(screen.getByRole('menuitem', { name: '工作台' })).toBeEnabled();
    fireEvent.click(screen.getByRole('menuitem', { name: '最近文件' }));
    expect(await screen.findByRole('menuitem', { name: '无法读取最近文件。' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('menuitem', { name: '浏览所有文件…' })).toBeEnabled();
    fireEvent.click(screen.getByRole('menuitem', { name: '存储与备份…' }));
    expect(onStorage).toHaveBeenCalledOnce();
  } finally {
    act(() => {
      setLanguagePreference(previous);
    });
  }
});
