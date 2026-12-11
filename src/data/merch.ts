// Hand-picked product lists with badges, taken over from the old site.
// Prices, images and availability come from the shop data, so they never drift.
// Products that are sold out are hidden automatically.

export interface Pick {
  slug: string;
  label?: string; // display name, falls back to product name
  type: string; // small category line above the name
  badge?: string;
  keywords?: string; // extra search terms for the shop filter
  filter?: string; // shop filter groups, space separated
}

export const homeFeatured: Pick[] = [
  { slug: 'modulare-schablone-california', label: 'Komplettset California', type: 'Schablonen', badge: 'Komplettset' },
  { slug: 'modulare-fraesschablone-komplettset-teleblaster', label: 'Komplettset Teleblaster', type: 'Schablonen', badge: 'Komplettset' },
  { slug: 'modulare-fraesschablone-komplettset-les-p0rn', label: 'Komplettset Les p0rn', type: 'Schablonen', badge: 'Komplettset' },
  { slug: 'bausatz-body', label: 'Bausatz-Konfigurator · Body', type: 'Bausätze', badge: 'Konfigurierbar' },
  { slug: 'mensurlineal', label: 'Mensurlineal', type: 'Werkzeuge', badge: 'Setup' },
  { slug: 'bundfeile', label: 'Bundfeile', type: 'Werkzeuge' },
  { slug: 'bohrlehre_tunomatic', label: 'Bohrlehre für TOM Bridges', type: 'Werkzeuge', badge: 'Bohrhilfe' },
  { slug: 'hollow-dot-inlays', label: 'Hollow Dot Inlays', type: 'Zubehör' },
];

export const shopQuickAccess: Pick[] = [
  { slug: 'cruiser-by-crafter-hss-strat-in-dakora-red', label: 'Cruiser by Crafter · HSS Strat', type: 'Instrumente · Gebraucht', badge: 'Einzelstück', filter: 'instrumente', keywords: 'Gitarre gebraucht Instrument Dakota Red' },
  { slug: 'aria-pro-ii-xx-deluxe-flying-v-double-locking-tremolo-mij', label: 'Aria Pro II XX Deluxe Flying V', type: 'Instrumente · Gebraucht', badge: 'Einzelstück', filter: 'instrumente', keywords: 'Made Japan Gitarre gebraucht Instrument' },
  { slug: 'bausatz-body', label: 'Bausatz Konfigurator · Body', type: 'Bausätze', badge: 'Konfigurierbar', filter: 'bausaetze', keywords: 'Korpus Eigenbau' },
  { slug: 'modulare-fraesschablone-komplettset-teleblaster', label: 'Komplettset Teleblaster', type: 'Schablonen', badge: 'Komplettset', filter: 'schablonen', keywords: 'Modulare Frässchablone Template' },
  { slug: 'modulare-fraesschablone-komplettset-les-p0rn', label: 'Komplettset Les p0rn', type: 'Schablonen', badge: 'Komplettset', filter: 'schablonen', keywords: 'Modulare Frässchablone Template' },
  { slug: 'modulare-schablone-california', label: 'Komplettset California', type: 'Schablonen', badge: 'Komplettset', filter: 'schablonen', keywords: 'Modulare Frässchablone Template' },
  { slug: 'bohrlehre_tunomatic', label: 'Bohrlehre für TOM Bridges', type: 'Schablonen · Werkzeuge', badge: 'Neu', filter: 'schablonen werkzeuge', keywords: 'TOM Bridge Tunomatic Werkzeug Schablone' },
  { slug: 'bundfeile', label: 'Bundfeile', type: 'Werkzeuge', badge: 'Javelin Werkzeug', filter: 'werkzeuge', keywords: 'Abrichten Bundierung' },
  { slug: 'mensurlineal', label: 'Mensurlineal · Notched Straight Edge', type: 'Werkzeuge', badge: 'Setup', filter: 'werkzeuge', keywords: 'Notched Straight Edge' },
  { slug: 'doppelseitiges-klebeband', label: 'Doppelseitiges Klebeband', type: 'Zubehör', filter: 'zubehoer', keywords: 'Schablonen' },
  { slug: 'pick-sleep-shred-repeat', label: 'Forever Pick · Sleep. Shred. Repeat.', type: 'Picks · Zubehör', filter: 'zubehoer', keywords: 'Plektrum Picks' },
  { slug: 'hollow-dot-inlays', label: 'Hollow Dot Inlays', type: 'Zubehör', filter: 'zubehoer', keywords: 'Griffbrett' },
];
