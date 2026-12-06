// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { SeqDocument } from '@/core';

import { editorStore } from '../state/editorStore';
import { useEditorState } from '../state/useEditorStore';
import { Toolbar } from './Toolbar';

const PLASMID = SeqDocument.create({
  name: 'pTest',
  sequence: 'ATGCGTACGTTAGCCATGGATCCGAATTCAAGCTTGGTACC',
  topology: 'circular',
});

/** The toolbar over whatever document is in front, as the app puts it. */
function Bar() {
  const state = useEditorState();
  return <Toolbar doc={state.history?.present ?? null} />;
}

function nameButton(): HTMLElement {
  return screen.getByRole('button', { name: /^pTest|^pRenamed/ });
}

/** The topology word, when it is marked as changed; null when it is plain. */
function shape(container: HTMLElement): HTMLElement | null {
  return container.querySelector('.toolbar__changed');
}

describe('the toolbar says what the edit marks cannot (#31)', () => {
  beforeEach(() => {
    act(() => {
      editorStore.closeAllDocuments();
      editorStore.openDocument(PLASMID, 'pTest.gb');
      editorStore.setEditsBaseline('opened');
    });
  });

  it('marks nothing on a document as it was opened', () => {
    const { container } = render(<Bar />);
    expect(nameButton().className).not.toContain('toolbar__name--changed');
    expect(nameButton().getAttribute('data-tip')).not.toContain('Renamed from');
    expect(shape(container)).toBeNull();
  });

  it('marks a rename on the name, saying what it was', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'rename', name: 'pRenamed' });
    });
    expect(nameButton().className).toContain('toolbar__name--changed');
    expect(nameButton().getAttribute('data-tip')).toMatch(/^Renamed from “pTest”\n/);
    expect(nameButton().getAttribute('data-tip')).toContain('Click to rename');
    // The name is cut with an ellipsis on a narrow window; the tip has it whole.
    expect(nameButton().getAttribute('data-tip')).toContain('“pRenamed”');
    expect(shape(container)).toBeNull();
    expect(screen.getByRole('button', { name: /Edits/ }).getAttribute('data-tip')).toContain(
      'Since opened: renamed',
    );
  });

  it('marks a change of topology on the shape, saying what it was', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'setTopology', topology: 'linear' });
    });
    expect(shape(container)?.textContent).toBe('linear');
    expect(shape(container)?.getAttribute('data-tip')).toBe('Was circular');
    expect(nameButton().className).not.toContain('toolbar__name--changed');
    expect(screen.getByRole('button', { name: /Edits/ }).getAttribute('data-tip')).toContain(
      'made linear',
    );
  });

  it('marks both at once', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'rename', name: 'pRenamed' });
      editorStore.apply({ type: 'setTopology', topology: 'linear' });
    });
    expect(nameButton().getAttribute('data-tip')).toMatch(/^Renamed from “pTest”/);
    expect(shape(container)?.getAttribute('data-tip')).toBe('Was circular');
    expect(screen.getByRole('button', { name: /Edits/ }).getAttribute('data-tip')).toContain(
      'renamed · made linear',
    );
  });

  it('takes the name a working copy gives itself for no rename', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'insert', position: 0, text: 'A' });
    });
    expect(nameButton().textContent).toContain('pTest copy');
    expect(nameButton().className).not.toContain('toolbar__name--changed');
    expect(shape(container)).toBeNull();
  });

  it('marks nothing while the marks are off', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'rename', name: 'pRenamed' });
      editorStore.apply({ type: 'setTopology', topology: 'linear' });
      editorStore.setEditsBaseline('off');
    });
    expect(nameButton().className).not.toContain('toolbar__name--changed');
    expect(nameButton().getAttribute('data-tip')).not.toContain('Renamed from');
    expect(shape(container)).toBeNull();
  });

  it('follows the baseline: marked, back to opened, and compared', () => {
    const { container } = render(<Bar />);
    act(() => {
      editorStore.apply({ type: 'rename', name: 'pRenamed' });
      editorStore.markEditsFromHere();
    });
    // Measured from here, the rename is part of the baseline.
    expect(nameButton().className).not.toContain('toolbar__name--changed');

    act(() => {
      editorStore.setEditsBaseline('opened');
    });
    expect(nameButton().getAttribute('data-tip')).toMatch(/^Renamed from “pTest”/);

    // Against another file, the tooltip says what that one is called and is.
    const theirs = SeqDocument.create({
      name: 'pOther',
      sequence: PLASMID.sequence.toString(),
      topology: 'linear',
    });
    act(() => {
      editorStore.markComparedInViews('theirs.gb', theirs);
    });
    expect(nameButton().getAttribute('data-tip')).toMatch(/^Named “pOther” in theirs\.gb\n/);
    expect(shape(container)?.getAttribute('data-tip')).toBe('Linear in theirs.gb');
  });
});

describe('the document toolbar', () => {
  beforeEach(() => {
    act(() => {
      editorStore.closeAllDocuments();
      editorStore.openDocument(PLASMID, 'pTest.gb');
    });
  });

  it('places the text menu first, with the document name alongside', () => {
    render(<Bar />);
    const header = screen.getByRole('banner');
    const menu = within(header).getByRole('toolbar', { name: 'Application menu' });
    expect(
      within(menu)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['File', 'Edit', 'Format', 'Edits', 'Language', 'Help']);
    expect(within(header).queryByRole('img')).not.toBeInTheDocument();
    expect(
      menu.compareDocumentPosition(nameButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('navigates across menus and down into their items using the keyboard', async () => {
    render(<Bar />);
    const file = screen.getByRole('button', { name: 'File' });
    const edit = screen.getByRole('button', { name: 'Edit' });
    file.focus();
    fireEvent.keyDown(file, { key: 'ArrowDown' });
    const fileMenu = screen.getByRole('menu', { name: 'File' });
    await waitFor(() => {
      expect(fileMenu).toContainElement(document.activeElement as HTMLElement);
    });
    fireEvent.keyDown(document.activeElement ?? file, { key: 'ArrowRight' });
    expect(screen.queryByRole('menu', { name: 'File' })).toBeNull();
    expect(edit).toHaveAttribute('aria-expanded', 'true');
    expect(edit).toHaveFocus();
    fireEvent.keyDown(edit, { key: 'Escape' });
    expect(edit).toHaveAttribute('aria-expanded', 'false');
    expect(edit).toHaveFocus();
  });

  it('leaves view and track controls to the editor', () => {
    render(<Bar />);
    expect(screen.queryByRole('group', { name: 'View' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^View:/ })).toBeNull();
    for (const name of ['Sequence', 'Map', 'Both', 'Complement', 'Translations', 'Cut sites']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });
});
