// Content pages that are temporarily switched off: they are not built, not listed
// in navigation, footer, search or sitemap. Remove a slug here to bring it back
// (and drop its temporary redirect in public/_redirects).
export const DISABLED_PAGES: readonly string[] = ['kurse'];

export const isDisabledPath = (href: string) => DISABLED_PAGES.some((slug) => href === `/${slug}/` || href.startsWith(`/${slug}/#`));
