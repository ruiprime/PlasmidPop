import { CHINESE_GUIDE, GUIDE, guidePage } from './guide';
import {
  guideLinkTarget,
  parseMarkdown,
  tutorialLinkTarget,
  type Block,
  type Inline,
} from './markdown';
import { guideSections } from './guideIndex';
import { TUTORIAL_ORDER } from './staticTutorials';

function links(inlines: readonly Inline[]): string[] {
  return inlines.flatMap((i) =>
    i.kind === 'link' ? [i.href, ...links(i.children)] : 'children' in i ? links(i.children) : [],
  );
}

function blockLinks(block: Block): string[] {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return links(block.children);
    case 'list':
      return [...block.items.flatMap(links), ...(block.details ?? []).flat().flatMap(blockLinks)];
    case 'table':
      return [...block.header.flatMap(links), ...block.rows.flat().flatMap(links)];
    case 'quote':
      return block.children.flatMap(blockLinks);
    case 'code':
      return [];
  }
}

describe('the user guide', () => {
  it('has a titled page per file with unique ids', () => {
    expect(GUIDE.length).toBeGreaterThanOrEqual(10);
    for (const p of GUIDE) {
      expect(p.title).not.toBe(p.id);
      expect(p.markdown.startsWith(`# ${p.title}`)).toBe(true);
    }
    expect(new Set(GUIDE.map((p) => p.id)).size).toBe(GUIDE.length);
  });

  it('only links to pages that exist', () => {
    for (const p of GUIDE) {
      for (const href of parseMarkdown(p.markdown).flatMap(blockLinks)) {
        const target = guideLinkTarget(href);
        if (target === null) continue;
        expect(guidePage(target), `${p.id} links to ${href}`).toBeDefined();
      }
    }
  });

  it('has no relative link that is neither a page link nor an anchor', () => {
    for (const p of GUIDE) {
      for (const href of parseMarkdown(p.markdown).flatMap(blockLinks)) {
        if (/^(https?:|#)/.test(href)) continue;
        const known = guideLinkTarget(href) ?? tutorialLinkTarget(href);
        expect(known, `${p.id} links to ${href}`).not.toBeNull();
      }
    }
  });

  it('only links to tutorials that exist (item 137)', () => {
    const ids = new Set([...TUTORIAL_ORDER, 'README']);
    let seen = 0;
    for (const p of GUIDE) {
      for (const href of parseMarkdown(p.markdown).flatMap(blockLinks)) {
        const target = tutorialLinkTarget(href);
        if (target === null) continue;
        seen++;
        expect(ids.has(target), `${p.id} links to ${href}`).toBe(true);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(6);
  });

  it('mentions every sidebar tab and the main shortcuts', () => {
    const all = GUIDE.map((p) => p.markdown).join('\n');
    for (const word of ['Features', 'Enzymes', 'ORFs', 'Translate', 'Primers', 'Align', 'Cloning'])
      expect(all).toContain(word);
    for (const keys of ['Ctrl+S', 'Ctrl+F', 'Ctrl+Z', 'Ctrl+C', 'Ctrl+V'])
      expect(all).toContain(keys);
  });
});

it('provides the same chapters and resolvable guide and tutorial links in Chinese', () => {
  expect(CHINESE_GUIDE.map((page) => page.id)).toEqual(GUIDE.map((page) => page.id));
  const anchors = new Set(guideSections(CHINESE_GUIDE).map((s) => s.page + '#' + s.anchor));
  for (const link of [
    '02-files#formats',
    '02-files#downloading-in-firefox-and-safari',
    '02-files#sharing-a-link',
    '02-files#local-storage-and-recent-files',
    '12-cloning#yeast-assembly',
  ])
    expect(anchors.has(link), link).toBe(true);
  for (const page of CHINESE_GUIDE) {
    expect(page.title).toMatch(/\p{Script=Han}/u);
    expect(page.markdown).not.toContain('<!-- validation-tables -->');
    for (const href of parseMarkdown(page.markdown).flatMap(blockLinks)) {
      if (/^(https?:|#)/.test(href)) continue;
      const target = guideLinkTarget(href);
      if (target !== null) expect(guidePage(target, CHINESE_GUIDE), href).toBeDefined();
      else expect([...TUTORIAL_ORDER, 'README'], href).toContain(tutorialLinkTarget(href));
    }
  }
});
