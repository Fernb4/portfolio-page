// ==========================================================
// Zugangsseite „Akteneinsicht beantragen“
// Ein Buchstabensalat vor der Seite: alle Begriffe sind schon
// durchgestrichen, nur der eingekreiste Name bleibt. Besucher tragen
// sich als Detective ein und tippen den Namen (Gross/klein egal).
// Wer es löst (oder überspringt), sieht es beim nächsten Besuch
// nicht mehr. Der Name bleibt nur im eigenen Browser gespeichert.
//
// Hinweis: Das ist ein Spiel, kein Passwortschutz – die Lösung
// steht im Code, und auf der Seite ist nichts Geheimes.
// ==========================================================

import { WORDSEARCH } from "./wordsearch.js";

const ACCESS_KEY = "case-access";
const NAME_KEY = "case-detective";
const SOLUTIONS = ["BRIGHTNEY", "BRIGHTNEYFERNANDO"]; // Vorname oder ganzer Name
const HINT_AFTER = 3;                 // Zusatzhinweis nach so vielen Fehlversuchen

/**
 * Antwort vereinheitlichen: Grossbuchstaben, ohne Leer- und Satzzeichen
 * („Brightney Fernando“ → „BRIGHTNEYFERNANDO“).
 * @param {string} value
 */
export function normalizeAnswer(value) {
  return value
    .toUpperCase()
    .replace(/[^A-ZÄÖÜ]/g, "");
}

/** @param {string} value */
export function isCorrect(value) {
  return SOLUTIONS.includes(normalizeAnswer(value));
}

/** Name prüfen: 2–40 Zeichen, Buchstaben, Leerzeichen, Bindestrich, Apostroph */
export function validateName(value) {
  const name = value.trim();
  if (name === "") return "Bitte trag deinen Namen als Detective ein.";
  if (name.length < 2) return "Der Name ist etwas kurz – mindestens 2 Zeichen.";
  if (!/^[\p{L}][\p{L} '\-.]*$/u.test(name)) return "Der Name darf nur Buchstaben enthalten.";
  return "";
}

// --- localStorage, abgesichert (kann im Browser gesperrt sein) ---
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* nicht speicherbar: gilt dann nur bis zum Neuladen */
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";
const STEP = { h: [1, 0], v: [0, 1], d: [1, 1], u: [1, -1] };

/**
 * Baut den Buchstabensalat: ein Raster aus Buchstaben und darüber ein SVG
 * mit Strichen (gefundene Begriffe) und einem Kreis um den Namen.
 * Koordinaten im SVG = Feldnummern, Mitte eines Feldes = x + 0.5.
 */
function buildWordsearch(box, { rows, words }) {
  const cols = rows[0].length;
  box.style.setProperty("--cols", cols);

  const nameCells = new Set();
  words.filter((w) => w.name).forEach(({ word, x, y, d }) => {
    for (let i = 0; i < word.length; i += 1) {
      nameCells.add(`${x + STEP[d][0] * i},${y + STEP[d][1] * i}`);
    }
  });

  rows.forEach((row, y) => {
    row.split("").forEach((letter, x) => {
      const cell = document.createElement("span");
      cell.className = "wordsearch__cell";
      if (nameCells.has(`${x},${y}`)) cell.classList.add("is-name");
      cell.textContent = letter;
      box.append(cell);
    });
  });

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "wordsearch__marks");
  svg.setAttribute("viewBox", `0 0 ${cols} ${rows.length}`);
  svg.setAttribute("preserveAspectRatio", "none");

  words.forEach(({ word, x, y, d, name }) => {
    const [dx, dy] = STEP[d];
    const len = word.length - 1;
    const x1 = x + 0.5;
    const y1 = y + 0.5;
    const x2 = x + dx * len + 0.5;
    const y2 = y + dy * len + 0.5;

    if (name) {
      // Hand-Kreis um den Namen: Ellipse um die Mitte, leicht schräg
      const ring = document.createElementNS(SVG_NS, "ellipse");
      ring.setAttribute("class", "wordsearch__ring");
      ring.setAttribute("cx", (x1 + x2) / 2);
      ring.setAttribute("cy", (y1 + y2) / 2);
      ring.setAttribute("rx", len / 2 + 0.85);
      ring.setAttribute("ry", 0.75);
      ring.setAttribute("transform", `rotate(-2 ${(x1 + x2) / 2} ${(y1 + y2) / 2})`);
      svg.append(ring);
      return;
    }

    // Durchgestrichen: Strich etwas über das erste und letzte Feld hinaus
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", x1 - dx * 0.35);
    line.setAttribute("y1", y1 - dy * 0.35);
    line.setAttribute("x2", x2 + dx * 0.35);
    line.setAttribute("y2", y2 + dy * 0.35);
    svg.append(line);
  });

  box.append(svg);
}

/** Vermerk im Footer: „Eingesehen von Detective …“ */
function showVisitor(name) {
  const visitor = document.querySelector("[data-visitor]");
  if (!visitor || !name) return;
  // textContent statt innerHTML: eingegebener Text wird nie als HTML ausgeführt
  visitor.querySelector("[data-visitor-name]").textContent = name;
  visitor.hidden = false;
}

/**
 * @param {HTMLDialogElement} dialog
 */
export function initGate(dialog) {
  showVisitor(read(NAME_KEY));

  if (!dialog || typeof dialog.showModal !== "function") return;
  if (read(ACCESS_KEY) === "granted") return; // schon gelöst: Seite direkt zeigen

  buildWordsearch(dialog.querySelector("[data-wordsearch]"), WORDSEARCH);

  const form = dialog.querySelector(".gate__form");
  const nameInput = form.elements.detective;
  const answerInput = form.elements.answer;
  const message = dialog.querySelector(".gate__message");
  const extraHint = dialog.querySelector("[data-extra-hint]");
  let failedAttempts = 0;

  const close = () => {
    write(ACCESS_KEY, "granted");
    dialog.close();
    document.documentElement.classList.remove("has-gate");
  };

  const fail = (input, text) => {
    message.textContent = text;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  };

  // Fehlermarkierung entfernen, sobald man tippt
  [nameInput, answerInput].forEach((input) => {
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.textContent = "";

    const nameError = validateName(nameInput.value);
    if (nameError) return fail(nameInput, nameError);

    if (answerInput.value.trim() === "") {
      return fail(answerInput, "Bitte gib deine Lösung ein.");
    }

    if (!isCorrect(answerInput.value)) {
      failedAttempts += 1;
      fail(answerInput, `Falsche Spur (${failedAttempts}). Versuch's nochmal.`);
      answerInput.select();
      dialog.classList.remove("is-wrong");
      void dialog.offsetWidth; // Wackel-Animation neu starten
      dialog.classList.add("is-wrong");
      if (failedAttempts >= HINT_AFTER) extraHint.hidden = false;
      return;
    }

    // Richtig!
    const name = nameInput.value.trim();
    write(NAME_KEY, name);
    showVisitor(name);
    message.textContent = `Willkommen, Detective ${name}. Die Akte wird geöffnet …`;
    dialog.classList.add("is-granted");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(close, reduceMotion ? 800 : 1800);
  });

  // Überspringen: Link oder Escape-Taste
  dialog.querySelector("[data-skip]").addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  document.documentElement.classList.add("has-gate");
  dialog.showModal();
  nameInput.focus({ preventScroll: true });
  dialog.querySelector(".gate__folder").scrollTop = 0;
}
