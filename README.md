# Javelin Guitars – statisches Frontend (Astro)

Schneller Neubau von javelinguitars.de. Ausgeliefert wird fertiges HTML und CSS. JavaScript gibt es nur dort, wo es gebraucht wird: Shop-Filter, Variantenauswahl, Lightbox, Mobilmenü. Das sind zusammen wenige KB.

**WooCommerce bleibt das Backend.** Produkte, Preise, Lager, Warenkorb, Kasse, Zahlungen, Germanized und Bestell-Mails laufen weiter über WordPress. Die neue Seite liest die Daten beim Build über die öffentliche Store API. Für den Kauf übergibt sie an den WooCommerce-Warenkorb.

```
 Besucher ──► statische Seiten (Astro, CDN)            ──► "In den Warenkorb"
                ▲                                              │
                │ npm run sync (Store API, beim Build)         ▼
             WordPress + WooCommerce  ◄──────────── /cart/?add-to-cart=…
             (Admin, Kasse, Zahlungen, Mails)
```

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run sync` | Produkte, Varianten und Kategorien aus WooCommerce holen; Bilder als AVIF + WebP in mehreren Größen erzeugen (gecacht); danach Podcast und Kanal von YouTube |
| `npm run sync:youtube` | Nur YouTube: Podcast-Folgen (Titel, Länge, Kapitel, Vorschaubilder) und neueste Kanal-Videos nach `src/data/youtube.json` |
| `npm run build` | Seite nach `dist/` bauen (~1 s), inkl. Sitemap |
| `npm run audit` | SEO-Prüfung über alle gebauten Seiten (Titel, Descriptions, H1, Canonical, Alt-Texte, JSON-LD, tote Links, Sitemap) |
| `npm run dev` | Entwicklungsserver auf http://localhost:4321 |
| `npm run preview` | Fertigen Build lokal ansehen |
| `npm run migrate` | **Einmalig:** Inhaltsseiten aus dem Oxygen-Builder übernehmen. Überschreibt `src/data/pages/*.json` |

Ein Deploy ist `npm run sync && npm run build && npm run audit`.

## Umgebungsvariablen

| Variable | Standard | Bedeutung |
|---|---|---|
| `WC_URL` | `https://javelinguitars.de` | WooCommerce-Backend für den Sync |
| `PUBLIC_WC_URL` | Wert aus dem Sync | Ziel für Warenkorb-Links |
| `SITE_URL` | `https://javelinguitars.de` | Kanonische URL (SEO) |
| `PUBLIC_GA_ID` | leer | Google-Analytics-ID. Leer heißt: kein Tracking, kein Cookie-Banner |

## Wo was liegt

- `src/pages/index.astro`, `shop.astro`: Startseite und Shop. Preise, Bilder und Verfügbarkeit kommen aus den Shop-Daten.
- `src/data/categories.ts`: SEO-Titel, Überschriften und Texte der Kategorieseiten.
- `src/lib/seo.ts`: Firmendaten (eine Quelle für Name, Adresse, Kontakt) und strukturierte Daten (schema.org).
- `src/styles/modernize.css`: Gleicht die übernommenen Seiten optisch an das neue Design an.
- `src/data/merch.ts`: kuratierte Produktlisten mit Badges für Startseite und Shop. Ausverkaufte Produkte werden automatisch ausgeblendet.
- `src/data/product-notes.ts`: kurze Hinweise unter der Kurzbeschreibung einzelner Produkte (derzeit: Kombinierbarkeit der Schablonen).
- `src/pages/produkt/[slug].astro`: Produktseite mit Galerie, Varianten, Warenkorb-Übergabe und schema.org-Daten.
- `src/pages/product-category/[slug].astro`, `produkte.astro`: Kategorien und alle Produkte (sortierbar).
- `src/data/pages/*.json`: übernommene Inhaltsseiten (Gitarren & Bässe inkl. Korpusmodelle, Werkzeuge, Kurse, Über, Rechtliches). Hier direkt bearbeiten. Die früheren Seiten `/baesse/` und `/modelle/` sind in `/gitarren/` aufgegangen und leiten per 301 auf `#bass` bzw. `#modelle` um.
- `src/data/disabled-pages.ts`: vorübergehend abgeschaltete Inhaltsseiten (derzeit: Kurse). Sie werden nicht gebaut und nirgends verlinkt; die alte URL leitet per 302 auf die Startseite um (`public/_redirects`).
- `src/pages/podcast.astro`, `src/lib/youtube.ts`: Podcast „Irgendwas mit Gitarren!“ mit allen Folgen; auf der Startseite der Podcast-Block unter den Produkten.
- `src/components/YouTubePlayer.astro`: Video-Player, der YouTube erst beim Klick auf Play lädt (youtube-nocookie.com). Bis dahin nur das eigene Vorschaubild: keine Cookies, keine Verbindung zu Google.
- `scripts/`: Sync, Migration und Bild-Pipeline.

Die URLs bleiben gleich (`/produkt/…`, `/product-category/…`, `/gitarren/` …), bestehende Links und Google-Einträge funktionieren also weiter.

## Deployment

**Aktuell (Testumgebung javelin-guitars.lanochaos.de, Plesk):** Jeder Push auf `main` startet die GitHub Action `.github/workflows/deploy.yml`. Sie baut die Seite, führt `npm run audit` aus und schreibt das fertige `dist/` in den Branch `deploy`. Bei SEO-Fehlern bricht sie ab, dann wird nichts deployt. Plesk zieht per Git-Webhook nur den Branch `deploy`. Auf dem Server wird nichts gebaut, die Plesk-Shell ist chrooted und hat kein Node. Manuell auslösen: GitHub → Actions → Build & Deploy → Run workflow.

Plesk wertet `_headers` und `_redirects` nicht aus. Dort gilt stattdessen `public/.htaccess` mit denselben Weiterleitungen und Headern. Änderungen bitte in beiden Dateien pflegen.

Die Seite ist reines statisches HTML. Sie läuft auf jedem Webspace oder CDN (Netlify, Cloudflare Pages, all-inkl usw.). WooCommerce muss für Warenkorb, Kasse und Admin erreichbar bleiben. Dafür gibt es zwei Wege:

1. **WordPress auf eine Subdomain** (z. B. `shop.javelinguitars.de`), die statische Seite auf die Hauptdomain. Danach `PUBLIC_WC_URL` setzen und in WordPress die Website-Adresse anpassen.
2. **Gleicher Server:** Der Webserver liefert die statischen Dateien aus und leitet nur `/cart/`, `/checkout/`, `/my-account/`, `/wp-admin/`, `/wp-json/` und `/wp-content/` an WordPress weiter.

**Aktualität:** Nach Preis- oder Lageränderungen muss neu gebaut werden. Am einfachsten richtet man einen WooCommerce-Webhook ein ("Produkt aktualisiert", "Bestellung erstellt"), der den Build-Hook des Hosters auslöst. Ein Sync mit gefülltem Bild-Cache dauert unter einer Minute. Neue Podcast-Folgen erscheinen ebenfalls erst nach einem Build: am besten einen täglichen geplanten Build beim Hoster einrichten (oder nach jeder neuen Folge den Build-Hook auslösen).

## Performance & SEO – was eingebaut ist

- **Bilder:** AVIF (rund 33 % kleiner als WebP) mit WebP als Fallback, responsive Größen, Lazy Loading, feste Maße gegen Layout-Shifts. Das Hero-Bild wird vorgeladen.
- **CSS** steht direkt im HTML (kein blockierender Request), **JavaScript** gibt es nur, wo es gebraucht wird. Die Startseite kommt ohne JS-Framework aus, Animationen laufen per CSS und respektieren „reduzierte Bewegung“.
- **Sofortige Navigation:** Speculation Rules rendern interne Seiten beim Hovern vor (Chrome/Edge), andere Browser laden per Prefetch vor.
- **SEO:** individuelle Titel und Descriptions, genau ein H1 pro Seite, Canonicals, Open Graph/Twitter-Vorschau, `sitemap-index.xml`, `robots.txt`, strukturierte Daten (Organisation/Store, WebSite, Breadcrumbs, Produkte mit Preis, Verfügbarkeit und Zustand neu/gebraucht, Kategorielisten, FAQ).
- **Hoster-Dateien:** `public/_headers` (Caching, Sicherheits-Header) und `public/_redirects` (alte WordPress-URLs) im Netlify-/Cloudflare-Format.

## Bekannte Lücken / TODO

- **Logo:** Das JG-Monogramm stammt aus der Original-Vektordatei (`brand/jg_logo.svg`), eingebaut in `src/components/Monogram.astro` und `public/favicon.svg`. Die Wortmarke „JAVELIN Custom Guitars“ im Header ist noch das alte PNG. Falls es sie als Vektor gibt, kann sie genauso ersetzt werden.

- **Datenschutzerklärung:** Sie ist die WordPress-Standardvorlage (Kommentare, Gravatar …). Es fehlt die Angabe des Verantwortlichen mit Anschrift (Art. 13 DSGVO). Google Analytics und Jetpack-Statistik, die live laufen, sind nicht erwähnt. Sie sollte neu erstellt werden, z. B. mit einem Datenschutz-Generator. Die neue Seite lädt standardmäßig keine Tracker und keine externen Schriften, das macht die Erklärung einfacher.
- **Rechtstexte in WordPress:** Impressum (alte Adresse Heinrich-Schuetz-Str. 21) und die leere Widerrufsbelehrung sind im Neubau korrigiert (`scripts/migrate-pages.mjs`, Funktion `legalFixes`). Auf der **Live-Seite** müssen sie trotzdem in WordPress angepasst werden, solange sie dort online ist.
- **AGB:** Sie erwähnen ein Euro-Label-Siegel und Trusted Shops, beides ist auf der Seite nicht vorhanden. Bitte prüfen, ob das noch zutrifft.
- **Versandkosten:** Der Link neben jedem Preis zeigte live auf eine nicht existierende Seite (`?page_id=33`). Er zeigt jetzt auf die AGB, dort stehen aber keine konkreten Beträge. Eine eigene Versandkosten-Seite fehlt.
- **Kurse-Formular:** Live wurde statt des Formulars der Shortcode `[fluentform id="5"]` als Text angezeigt. Jetzt gibt es ein echtes Formular, das eine vorausgefüllte E-Mail öffnet. Sobald der Hoster feststeht, kann es an einen Formular-Dienst (z. B. Netlify Forms) angebunden werden.
- **Newsletter-Popup, Kundenportal, Blog:** Diese WordPress-Funktionen wurden nicht übernommen. Bei Bedarf bleiben sie unter der WooCommerce-Adresse erreichbar.
