export type HelpLocale = 'en' | 'zh-CN';

/** Public paths stay relative to the installation (including a repository subdirectory). */
export function helpPath(
  section: 'guide' | 'tutorials',
  id: string | null = null,
  locale: HelpLocale = 'en',
): string {
  const root = locale === 'en' ? `${section}/` : `${section}/${locale}/`;
  if (id === null || id === 'README') return root;
  const slug = section === 'guide' ? guideSlug(id) : id;
  return `${root}${slug}/`;
}

/** The guide's chapter numbers set its reading order but are omitted from its URLs. */
export function guideSlug(id: string): string {
  return id.replace(/^\d+-/, '');
}
