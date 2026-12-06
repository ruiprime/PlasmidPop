// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';

import { analytics } from '../analytics';
import { onOpenGuide } from '../help/openGuide';
import { editorStore } from '../state/editorStore';
import { EXAMPLES } from '../examples';
import { openExample } from '../openFile';
import { EmptyState } from './EmptyState';

vi.mock('../openFile', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  openExample: vi.fn(() => null),
}));

describe('EmptyState licence line', () => {
  it('names the MIT licence and links to LICENSE and the source', () => {
    render(<EmptyState />);
    const licence = screen.getByRole('link', { name: 'MIT licence' });
    expect(licence.getAttribute('href')).toBe(
      'https://github.com/BooneAndrewsLab/PlasmidPop/blob/main/LICENSE',
    );
    const source = screen.getByRole('link', { name: 'source is on GitHub' });
    expect(source.getAttribute('href')).toBe('https://github.com/BooneAndrewsLab/PlasmidPop');
    expect(licence.closest('p')?.textContent).toContain(
      'Free and open source under the MIT licence',
    );
  });
});

describe('EmptyState start buttons', () => {
  it('puts the tutorials and the user guide on the landing page', () => {
    const opened: string[] = [];
    const off = onOpenGuide((id) => opened.push(id));
    render(<EmptyState />);
    const tutorials = screen.getByRole('link', { name: 'Tutorials' });
    expect(tutorials.getAttribute('href')).toBe(`${import.meta.env.BASE_URL}tutorials/`);
    expect(tutorials.getAttribute('target')).toBe('_blank');
    fireEvent.click(screen.getByRole('button', { name: 'User guide' }));
    off();
    expect(opened).toEqual(['01-getting-started']);
  });

  it('reports a click on Tutorials as a coarse help event and still opens the page (#433)', () => {
    const once = vi.spyOn(analytics, 'trackOnce').mockImplementation(() => undefined);
    render(<EmptyState />);
    const tutorials = screen.getByRole('link', { name: 'Tutorials' });
    fireEvent.click(tutorials);
    expect(once).toHaveBeenCalledTimes(1);
    expect(once).toHaveBeenCalledWith('help', 'tutorials');
    expect(tutorials.getAttribute('href')).toBe(`${import.meta.env.BASE_URL}tutorials/`);
    expect(tutorials.getAttribute('target')).toBe('_blank');
    once.mockRestore();
  });

  it('offers the multiple alignment window, which needs no document (#369)', () => {
    render(<EmptyState />);
    fireEvent.click(screen.getByRole('button', { name: 'Align several' }));
    expect(editorStore.getState().msaDialog).toBe(true);
    act(() => {
      editorStore.dismissMsa();
    });
  });
});

describe('EmptyState on a touch phone', () => {
  const real = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  afterEach(() => {
    if (real === undefined) Reflect.deleteProperty(window, 'matchMedia');
    else Object.defineProperty(window, 'matchMedia', real);
  });
  const answer = (matching: readonly string[]): void => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string): MediaQueryList =>
        ({
          matches: matching.includes(query),
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    });
  };

  it('asks to open a file rather than to drop one, with no folded other-ways-in details', () => {
    answer(['(pointer: coarse)', '(max-width: 600px)']);
    render(<EmptyState />);
    expect(screen.getByText('Open a GenBank, FASTA or SnapGene file.')).toBeInTheDocument();
    expect(screen.queryByText(/^Drop a GenBank/)).toBeNull();
    expect(screen.queryByText(/Other ways in/)).toBeNull();
    const privacy = screen.getByText('Your data stays in your browser').closest('details');
    expect(privacy).not.toBeNull();
    expect(privacy).not.toHaveAttribute('open');
  });
});

describe('EmptyState other ways in', () => {
  it('keeps the drop wording and has no other-ways-in details on a mouse', () => {
    render(<EmptyState />);
    expect(screen.getByText(/^Drop a GenBank/)).toBeInTheDocument();
    expect(screen.queryByText(/Other ways in/)).toBeNull();
  });

  it('shows the paste line under the four buttons', () => {
    render(<EmptyState />);
    expect(
      screen.getByText('Or paste a sequence, GenBank or FASTA record here (Ctrl+V).'),
    ).toBeInTheDocument();
  });

  it('keeps the privacy wording unchanged in a details that starts collapsed', () => {
    render(<EmptyState />);
    const privacy = screen.getByText('Your data stays in your browser').closest('details');
    expect(privacy).not.toBeNull();
    expect(privacy).not.toHaveAttribute('open');
    expect(privacy?.textContent).toContain(
      'Everything stays in your browser: documents are kept here as you work and never uploaded, and no file on your disk is written to. Opening from NCBI sends NCBI the accession numbers you type, and nothing else. Download the ones you want as files. Your browser may ask whether PlasmidPop can keep its data; saying yes protects your documents when disk space runs low.',
    );
    const licence = screen.getByRole('link', { name: 'MIT licence' }).closest('p');
    expect(licence?.textContent).toBe(
      'Free and open source under the MIT licence; the source is on GitHub.',
    );
    expect(privacy).not.toContainElement(licence);
  });

  it('makes Open example the primary button and the others plain', () => {
    render(<EmptyState />);
    const example = screen.getByRole('button', { name: /^Open example: pBR322/ });
    expect(example).toHaveClass('button', 'button--primary');
    expect(example.textContent).toBe('Open example');
    for (const name of ['New sequence', 'From NCBI', 'Align several']) {
      const b = screen.getByRole('button', { name });
      expect(b).toHaveClass('button');
      expect(b).not.toHaveClass('button--primary');
    }
    expect(screen.getByRole('link', { name: 'Tutorials' })).not.toHaveClass('button--primary');
  });

  it('opens the bundled example from its button', () => {
    render(<EmptyState />);
    fireEvent.click(screen.getByRole('button', { name: /^Open example: pBR322/ }));
    expect(openExample).toHaveBeenCalledWith(EXAMPLES[0]);
  });

  it('starts a new sequence from its button', () => {
    render(<EmptyState />);
    const request = vi.spyOn(editorStore, 'requestNewDocument').mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: 'New sequence' }));
    expect(request).toHaveBeenCalledTimes(1);
    request.mockRestore();
  });

  it('opens the NCBI dialog from From NCBI', () => {
    render(<EmptyState />);
    fireEvent.click(screen.getByRole('button', { name: 'From NCBI' }));
    expect(editorStore.getState().ncbiDialog).toBe(true);
    act(() => {
      editorStore.dismissNcbi();
    });
    expect(editorStore.getState().ncbiDialog).toBe(false);
  });

  it('leaves out Open example when there is no example', () => {
    const mutable = EXAMPLES as unknown as unknown[];
    const saved = mutable.splice(0, mutable.length);
    try {
      render(<EmptyState />);
      expect(screen.queryByRole('button', { name: /^Open example/ })).toBeNull();
      expect(screen.getByRole('button', { name: 'New sequence' })).toBeInTheDocument();
    } finally {
      mutable.push(...saved);
    }
  });
});
