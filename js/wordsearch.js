// ==========================================================
// Daten für den Buchstabensalat der Zugangsseite.
// rows: die Buchstaben Zeile für Zeile (10 × 10)
// words: versteckte Begriffe (x/y = Startfeld, d = Richtung)
//   h = waagrecht, v = senkrecht, d = diagonal nach unten, u = diagonal nach oben
// name: true = der gesuchte Name, die Lösung des Rätsels
// ==========================================================

export const WORDSEARCH = {
  rows: [
    "MDVVWLKZKD",
    "KALPBEWEIS",
    "UTAALIBIPF",
    "PEWUNVVOAN",
    "LNNVPCKFMA",
    "WBRIGHTNEY",
    "CSDALAFLVZ",
    "MONKFALLZZ",
    "PPDTWMLWLO",
    "NDCEUNSPUR",
  ],
  words: [
    {"word": "BRIGHTNEY", "x": 1, "y": 5, "d": "h", "name": true},
    {"word": "BEWEIS", "x": 4, "y": 1, "d": "h", "name": false},
    {"word": "DATEN", "x": 1, "y": 0, "d": "v", "name": false},
    {"word": "ALIBI", "x": 3, "y": 2, "d": "h", "name": false},
    {"word": "SPUR", "x": 6, "y": 9, "d": "h", "name": false},
    {"word": "AKTE", "x": 3, "y": 6, "d": "v", "name": false},
    {"word": "FALL", "x": 4, "y": 7, "d": "h", "name": false},
    {"word": "CODE", "x": 0, "y": 6, "d": "d", "name": false},
  ],
};
