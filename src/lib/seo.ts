// Central business data and schema.org (JSON-LD) builders.
// One source of truth, so name, address and contact data are consistent across the site.

export const BUSINESS = {
  name: 'Javelin Guitars',
  legalName: 'Javelin Guitars, Inh. Kevin Schmitz',
  founder: 'Kevin Schmitz',
  email: 'kevin@javelinguitars.de',
  phone: '+49 162 9379100',
  phoneDisplay: '0162-9379100',
  // Firmensitz und Werkstatt
  address: { street: 'Im Drottental 37', zip: '57080', city: 'Siegen', region: 'NRW', country: 'DE' },
  social: {
    facebook: 'https://www.facebook.com/javelinguitars',
    instagram: 'https://www.instagram.com/javelinguitars',
    youtube: 'https://www.youtube.com/@JavelinGuitars',
  },
  slogan: 'Hirn aus – Fräse an!',
};

const abs = (site: URL, path: string) => new URL(path, site).href;

export function organizationLd(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Store', 'Organization'],
    '@id': abs(site, '/#organization'),
    name: BUSINESS.name,
    legalName: BUSINESS.legalName,
    url: abs(site, '/'),
    logo: abs(site, '/logo.webp'),
    image: abs(site, '/og-default.jpg'),
    slogan: BUSINESS.slogan,
    description: 'Modulare Frässchablonen, Gitarrenbau-Werkzeuge und Bausätze sowie individuell gefertigte E-Gitarren und E-Bässe aus der Werkstatt in Siegen.',
    founder: { '@type': 'Person', name: BUSINESS.founder },
    email: BUSINESS.email,
    telephone: BUSINESS.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.address.street,
      postalCode: BUSINESS.address.zip,
      addressLocality: BUSINESS.address.city,
      addressRegion: BUSINESS.address.region,
      addressCountry: BUSINESS.address.country,
    },
    areaServed: ['DE', 'AT', 'CH', 'EU'],
    currenciesAccepted: 'EUR',
    paymentAccepted: 'PayPal, Kreditkarte',
    sameAs: Object.values(BUSINESS.social),
  };
}

export function websiteLd(site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': abs(site, '/#website'),
    name: BUSINESS.name,
    url: abs(site, '/'),
    inLanguage: 'de-DE',
    publisher: { '@id': abs(site, '/#organization') },
  };
}

/** crumbs: [label, path] from the start page down to the current page */
export function breadcrumbLd(site: URL, crumbs: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Startseite', '/'] as [string, string], ...crumbs].map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: abs(site, path),
    })),
  };
}

export function itemListLd(site: URL, name: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(site, it.path), name: it.name })),
  };
}

const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** Builds FAQPage data from <details><summary>Frage</summary>Antwort</details> blocks. */
export function faqLd(html: string) {
  const pairs = [...html.matchAll(/<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .map(([, q, a]) => ({ q: textOf(q), a: textOf(a) }))
    .filter((p) => p.q && p.a);
  if (pairs.length < 2) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pairs.map((p) => ({ '@type': 'Question', name: p.q, acceptedAnswer: { '@type': 'Answer', text: p.a } })),
  };
}

/** Trims a text to a sensible meta-description length on a word boundary. */
export function metaDescription(text: string, max = 158) {
  const t = textOf(text);
  if (t.length <= max) return t;
  return t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,;:–-]$/, '') + ' …';
}
