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
js/focus.js         Zoom auf einen Zettel beim Klick in der Navigation
js/theme.js         Hell/Dunkel („UV-Licht“), Wahl in localStorage
js/countdown.js     Countdown bis Studienende (nur im UV-Licht)
js/gate.js          Zugangsseite: klickbarer Buchstabensalat, Detective-Name, Validierung
js/wordsearch.js    Daten des Buchstabensalats (Buchstaben + Wortpositionen)
css/neon.css        UV-Licht: Neonfarben, versteckte Botschaften, Spuren
css/gate.css        Zugangsseite
```

## Lokal ansehen

Die Seite nutzt ES-Module, deshalb über einen kleinen Server öffnen, z. B.:

```
python -m http.server
```

und dann http://localhost:8000 im Browser aufrufen.

## Zugangsseite

Beim ersten Besuch erscheint ein Buchstabensalat („Akteneinsicht beantragen“). Besucher suchen den Namen der
gesuchten Person, tippen seine Buchstaben an (sie leuchten auf), tragen ihren eigenen Namen ein und bestätigen.
Bedienbar mit Maus, Touch und Tastatur (Pfeiltasten + Enter). Es ist ein Spiel, kein Passwortschutz:
Die Lösung steht im Code, und es gibt einen Link zum Überspringen. Gelöst oder übersprungen wird es in
`localStorage` gemerkt. Der eingegebene Detective-Name bleibt nur im eigenen Browser und erscheint im Footer.
Zum erneuten Anzeigen: `localStorage.removeItem("case-access")` in der Browser-Konsole.
