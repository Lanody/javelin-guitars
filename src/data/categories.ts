// SEO texts for the category pages. Facts are taken from the product texts.
// h1/title: what people search for; intro: shown under the heading; text: optional longer block below the products.

export interface CategorySeo { h1: string; title: string; intro: string; text?: string[] }

export const categorySeo: Record<string, CategorySeo> = {
  schablonen: {
    h1: 'Frässchablonen für den Gitarrenbau',
    title: 'Frässchablonen für E-Gitarren, modular | Javelin Guitars',
    intro: 'Modulare Frässchablonen, Komplettsets und Einsätze für Korpus, Kopfplatte und Halstasche – entwickelt und gefertigt in Siegen. Jede Body-Schablone passt zu jeder Halsschablone. Drauflegen, fräsen, fertig.',
    text: [
      'Die modulare Frässchablone von Javelin Guitars ist die Grundlage jedes Javelin-Instruments. Austauschbare, frei konfigurierbare Einsätze in der Mitte ermöglichen jede Hardware- und Pickup-Konfiguration – ohne ewiges Messen, Kontrollieren und Ausrichten.',
      'Alle Schablonen gibt es auch als Offset-Version für eine 13-mm-Kopierhülse mit 8-mm-Fräser. So brauchst du für den Großteil der Taschen nur noch einen einzigen Fräser. Jede Schablone kommt mit drei Varianten der Halstasche.',
      'Alle Body-Schablonen aus dem Sortiment lassen sich mit allen Hals-, Griffbrett- und Kopfplattenschablonen kombinieren. Du wählst Korpus und Hals unabhängig voneinander und musst keine Kompatibilität prüfen.',
    ],
  },
  werkzeuge: {
    h1: 'Werkzeuge für Gitarrenbau & Setup',
    title: 'Gitarrenbau-Werkzeuge: Bundfeile & Co. | Javelin Guitars',
    intro: 'Spezialwerkzeuge für Bundierung, Setup und Bau – in der Werkstatt in Siegen entwickelt, veredelt und selbst täglich im Einsatz.',
    text: [
      'Vom Mensurlineal (Notched Straight Edge) über die Bundfeile auf Basis von Qualitätsfeilen der Firma Pferd bis zur Bohrlehre für Tune-o-matic-Brücken: Hier findest du Werkzeuge, die genau für die Arbeitsschritte gemacht sind, an denen Gitarrenbau sonst hakt.',
    ],
  },
  bausaetze: {
    h1: 'Gitarren-Bausätze: Body und Hals konfigurieren',
    title: 'Gitarren-Bausatz konfigurieren: Body & Hals | Javelin Guitars',
    intro: 'Korpus und Hals nach deiner Konfiguration: unlackiert, unversiegelt und mit 240er Körnung vorgeschliffen – bereit für Grundierung und dein eigenes Finish.',
    text: [
      'Im Bausatz-Konfigurator wählst du Korpusform, Orientierung (auch Linkshänder), Saitenzahl, Bridge und Armauflage. Alle Bausätze entstehen mit den eigenen modularen Frässchablonen und im Batch-Verfahren – das spart Rüstzeiten und macht sich im Preis bemerkbar.',
    ],
  },
  bodies: {
    h1: 'Gitarren-Bodies',
    title: 'Gitarren-Bodies & Korpusse | Javelin Guitars',
    intro: 'Gitarrenkorpusse in Javelin-Formen – als Bausatz konfigurierbar oder als verfügbarer Rohling.',
  },
  haelse: {
    h1: 'Gitarrenhälse',
    title: 'Gitarrenhälse konfigurieren | Javelin Guitars',
    intro: 'Hälse für dein Gitarrenprojekt – konfigurierbar nach Saitenzahl, Mensur und Orientierung.',
  },
  'haelse-in-stock': {
    h1: 'Gitarrenhälse – sofort verfügbar',
    title: 'Gitarrenhälse sofort verfügbar | Javelin Guitars',
    intro: 'Gitarrenhälse, die bereits gefertigt sind und direkt aus der Werkstatt in Siegen versendet werden können.',
  },
  instrumente: {
    h1: 'Gitarren & Bässe: Einzelstücke und Limited Runs',
    title: 'Gitarren & Bässe: Einzelstücke & Gebrauchte | Javelin Guitars',
    intro: 'Verfügbare Gitarren und Bässe, ausgewählte Gebrauchtinstrumente und zeitlich begrenzte Builds aus der Werkstatt in Siegen. Jedes Instrument ist ein Einzelstück.',
  },
  gebraucht: {
    h1: 'Gebrauchte Gitarren & Bässe',
    title: 'Gebrauchte E-Gitarren & Bässe | Javelin Guitars',
    intro: 'Ausgewählte Gebrauchtinstrumente – jedes ein Einzelstück, direkt aus der Werkstatt in Siegen.',
  },
  'limited-runs': {
    h1: 'Limited Runs',
    title: 'Limited Runs – limitierte Javelin-Gitarren | Javelin Guitars',
    intro: 'Zeitlich begrenzte Javelin-Builds in kleiner Stückzahl – gefertigt in der Werkstatt in Siegen, nur solange der Vorrat reicht.',
  },
  zubehoer: {
    h1: 'Zubehör für den Gitarrenbau',
    title: 'Gitarrenbau-Zubehör: Inlays, Klebeband & Picks | Javelin Guitars',
    intro: 'Verbrauchsmaterial, Griffbrett-Inlays, doppelseitiges Klebeband für Schablonen und handgefertigte Plektren.',
  },
  picks: {
    h1: 'Plektren: Forever Pick by Javelin',
    title: 'Plektren – Forever Pick by Javelin Guitars',
    intro: 'Handgefertigte Plektren von Javelin Guitars – der Forever Pick in mehreren Ausführungen, direkt aus der Werkstatt in Siegen.',
  },
  'swag-drip': {
    h1: 'Swag / Drip',
    title: 'Swag / Drip – Javelin-Aktionen | Javelin Guitars',
    intro: 'Besondere Aktionen und Dinge mit Javelin-DNA – abseits der Werkbank, direkt von Javelin Guitars aus Siegen.',
  },
};
