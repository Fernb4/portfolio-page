// ==========================================================
// Daten für den Buchstabensalat der Zugangsseite.
// rows: die Buchstaben Zeile für Zeile
// words: gefundene Begriffe (x/y = Startfeld, d = Richtung)
//   h = waagrecht, v = senkrecht, d = diagonal nach unten, u = diagonal nach oben
// name: true markiert den Namen, der eingekreist wird
// ==========================================================

export const WORDSEARCH = {
  rows: [
      "BPZTNIPYTHONNN",
      "NDRWNNBGCGPFDL",
      "VBDAUDETDMVACG",
      "VBEWEISNEWIMVM",
      "RDDRPZRRALIBIK",
      "CEBRIGHTNEYDLI",
      "RFAKTETSZASGSV",
      "CMETDAASKEWPIC",
      "OISMAFTMHTUTUL",
      "DTSLTWOHVGOGLR",
      "EHNHEGRSRMMAIA",
      "AIRINGTVMPFMMN"
  ],
  words: [
    {"word": "BRIGHTNEY", "x": 2, "y": 5, "d": "h", "name": true},
    {"word": "TATORT", "x": 6, "y": 6, "d": "v", "name": false},
    {"word": "BEWEIS", "x": 1, "y": 3, "d": "h", "name": false},
    {"word": "ZEUGIN", "x": 8, "y": 6, "d": "d", "name": false},
    {"word": "PYTHON", "x": 6, "y": 0, "d": "h", "name": false},
    {"word": "DATEN", "x": 4, "y": 7, "d": "v", "name": false},
    {"word": "MOTIV", "x": 9, "y": 10, "d": "u", "name": false},
    {"word": "INDIZ", "x": 5, "y": 0, "d": "v", "name": false},
    {"word": "ALIBI", "x": 8, "y": 4, "d": "h", "name": false},
    {"word": "SPUR", "x": 10, "y": 6, "d": "d", "name": false},
    {"word": "CODE", "x": 0, "y": 7, "d": "v", "name": false},
    {"word": "AKTE", "x": 2, "y": 6, "d": "h", "name": false},
    {"word": "FALL", "x": 10, "y": 11, "d": "u", "name": false},
  ],
};
