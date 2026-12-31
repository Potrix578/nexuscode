export const LOCALES = [
  { code: "en", path: "", name: "English" },
  { code: "pt", path: "pt", name: "Português" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALIZED_PATHS = ["/", "/download"] as const;

export type LocalizedPath = (typeof LOCALIZED_PATHS)[number];

export const isLocalizedPath = (path: string): path is LocalizedPath =>
  (LOCALIZED_PATHS as ReadonlyArray<string>).includes(path);

export const localeInfo = (locale: Locale) => LOCALES.find((entry) => entry.code === locale)!;

export const localizedHref = (locale: Locale, path: LocalizedPath): string => {
  const prefix = localeInfo(locale).path;
  if (!prefix) return path;
  return path === "/" ? `/${prefix}` : `/${prefix}${path}`;
};

export const localeStaticPaths = () =>
  LOCALES.map((entry) => ({
    params: { locale: entry.path || undefined },
    props: { locale: entry.code as Locale },
  }));

export const templateParts = (template: string): Array<string | { key: string }> =>
  template
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((part) => (/^\{\w+\}$/.test(part) ? { key: part.slice(1, -1) } : part));

export const fillTemplate = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
