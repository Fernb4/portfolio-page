# Portfolio – Brightney Fernando

Persönliche Portfolioseite für das Modul EWEB (HS26) an der BFH – gestaltet als Ermittlungsboard.

## Aufbau

```
index.html          Seitenstruktur (semantisches HTML)
css/tokens.css      Farben, Schriften, Abstände (Design-Tokens, Hell = Kork, Dunkel = Nacht-Board)
css/base.css        Grundstyles, Typografie, Fokus, Buttons
css/layout.css      Header, Navigation, Mobile-Menü, Footer
css/board.css       Ermittlungsboard: Zettel, Pins, Klebeband, Stempel, Raster
js/main.js          Einstiegspunkt (ES-Modul)
js/navigation.js    Mobile-Menü (aria-expanded, Escape, Link-Klick)
js/threads.js       Rote Fäden zwischen den Zetteln (SVG)
```

## Lokal ansehen

Die Seite nutzt ES-Module, deshalb über einen kleinen Server öffnen, z. B.:

```
python -m http.server
```

und dann http://localhost:8000 im Browser aufrufen.
