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
js/api.js           GitHub-API (Commits, Pagination über Link-Header) + Cache in localStorage
js/logbook.js       Lern-Logbuch: Notizen + Commits kombiniert, Filter, Pagination
js/network.js       Ermittlungsnetzwerk mit D3.js (Kraft-Simulation, Ziehen, Klick filtert)
css/logbook.css     Styles der Fallakten und des Netzwerks
js/contact.js       Kontaktformular: eigene Validierung, öffnet E-Mail-Programm (mailto)
css/contact.css     Styles des Kontaktformulars
hinweise.html       Hinweis-Board: eigene Hinweise als Post-its
js/tips.js          Hinweise in localStorage speichern/lesen, mailto-Link bauen
js/tips-page.js     Darstellung des Hinweis-Boards
css/tips.css        Post-its und Board-Seite
data/learnings.json Meine Lern-Notizen pro Arbeitstag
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

## Lern-Logbuch

`data/learnings.json` enthält pro Arbeitstag eine Notiz in meinen eigenen Worten. `js/api.js` lädt die Commits
des Repos über die GitHub-API (alle Seiten über den `Link`-Header) und speichert sie 30 Minuten in `localStorage`,
weil die API ohne Anmeldung nur 60 Anfragen pro Stunde erlaubt. `js/logbook.js` verknüpft beides über das Datum
(Schweizer Zeit) zu Fallakten, mit Filter nach Thema und Pagination. Ist GitHub nicht erreichbar, erscheinen die
Akten ohne Spuren.

## Ermittlungsnetzwerk (D3.js)

`js/network.js` zeichnet aus `learnings.json` ein Netzwerk: Fallakten als Karteikarten, Themen als Pins
(Grösse = Anzahl Akten), verbunden mit roten Fäden. D3 wird als ES-Modul von jsDelivr geladen; eine
`forceSimulation` ordnet die Knoten an, `d3.drag` macht sie verschiebbar. Ein Klick auf ein Thema setzt den
Filter im Logbuch. Ist das CDN nicht erreichbar, wird das Netzwerk ausgeblendet und das Logbuch läuft weiter.
Für Screenreader steht dieselbe Information als Liste daneben.

## Kontaktformular

`js/contact.js` prüft Name, E-Mail, Art des Hinweises und Nachricht (20–1000 Zeichen) mit eigenen Regeln
(`novalidate`, Fehler unter dem Feld, `aria-invalid`). Ist alles gültig, wird der Hinweis in `localStorage`
gespeichert und `hinweise.html` geöffnet: Dort klebt er als Post-it am Board. Die Post-its sind nur im Browser der
schreibenden Person sichtbar (GitHub Pages kann nichts serverseitig speichern). Über „An Brightney senden“ wird ein
`mailto:`-Link mit Betreff und Text (`encodeURIComponent`) geöffnet. Eingaben werden nur mit `textContent`
angezeigt, nie als HTML. Die Adresse steht nicht als Ganzes im HTML.
Ab dem 6.12.2026 sind meine Commits mit meinem eigenen Schlüssel signiert.