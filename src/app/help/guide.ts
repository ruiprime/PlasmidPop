import { markdownTitle } from './markdown';

export interface GuidePage {
  /** File stem, shared by translations and by the links between chapters. */
  readonly id: string;
  readonly title: string;
  readonly markdown: string;
}

function chapters(sources: Record<string, string>, validation: string): readonly GuidePage[] {
  return Object.keys(sources)
    .sort()
    .map((path) => {
      const id = path.slice(path.lastIndexOf('/') + 1, -3);
      const markdown = (sources[path] ?? '').replace(
        '<!-- validation-tables -->',
        () => validation,
      );
      return { id, title: markdownTitle(markdown) ?? id, markdown };
    });
}

export const GUIDE = chapters(
  import.meta.glob<string>('../../../docs/guide/[0-9]*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
  __VALIDATION_TABLES__,
);
export const CHINESE_GUIDE = chapters(
  import.meta.glob<string>('../../../docs/guide/zh-CN/[0-9]*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
  __VALIDATION_TABLES_ZH__,
);

export function guidePage(id: string, pages = GUIDE): GuidePage | undefined {
  return pages.find((page) => page.id === id);
}
