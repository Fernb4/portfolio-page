// ==========================================================
// Zugangsseite „Akteneinsicht beantragen“
// Ein Buchstabensalat zum Anklicken: Besucher suchen den Namen
// der gesuchten Person, tippen seine Buchstaben an (sie leuchten),
// tragen ihren eigenen Namen ein und bestätigen → APPROVED.
// Gelöst oder übersprungen: beim nächsten Besuch kein Rätsel mehr.
//
// Hinweis: Das ist ein Spiel, kein Passwortschutz – die Lösung
// steht im Code, und auf der Seite ist nichts Geheimes.
// ==========================================================

import { WORDSEARCH } from "./wordsearch.js";
import { announceArrival, showBadge } from "./radio.js";

const ACCESS_KEY = "case-access";
const NAME_KEY = "case-detective";
const HINT_AFTER = 2; // Zusatzhinweis nach so vielen falschen Bestätigungen
const STEP = { h: [1, 0], v: [0, 1], d: [1, 1], u: [1, -1] };

/** Felder („x,y“) eines Wortes im Raster */
export function cellsOf({ word, x, y, d }) {
  const [dx, dy] = STEP[d];
  return Array.from(word, (_, i) => `${x + dx * i},${y + dy * i}`);
}

/**
 * Stimmt die Auswahl? Genau die Felder des Namens, nicht mehr und nicht weniger.
 * @param {Set<string>} selected
 * @param {string[]} target
 */
export function isSolved(selected, target) {
  return selected.size === target.length && target.every((cell) => selected.has(cell));
}

/** Eigenen Namen prüfen: mind. 2 Zeichen, nur Buchstaben, Leerzeichen, - ' . */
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

/** Vermerk im Footer: „Eingesehen von Detective …“ */
function showVisitor(name) {
  const visitor = document.querySelector("[data-visitor]");
  if (!visitor || !name) return;
  // textContent statt innerHTML: eingegebener Text wird nie als HTML ausgeführt
  visitor.querySelector("[data-visitor-name]").textContent = name;
  visitor.hidden = false;
}

/**
 * Baut das klickbare Raster. Jedes Feld ist ein Knopf (aria-pressed).
 * Tastatur: nur ein Feld ist per Tab erreichbar, Pfeiltasten wandern
 * durchs Raster („roving tabindex“) – sonst wären es 168 Tab-Stopps.
 * @returns {Set<string>} die aktuell markierten Felder
 */
function buildWordsearch(box, { rows }, onChange) {
  const cols = rows[0].length;
  const selected = new Set();
  const buttons = [];
  box.style.setProperty("--cols", cols);

  rows.forEach((row, y) => {
    const rowEl = document.createElement("div");
    rowEl.className = "wordsearch__row";
    rowEl.setAttribute("role", "row");

    row.split("").forEach((letter, x) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wordsearch__cell";
      button.textContent = letter;
      button.dataset.cell = `${x},${y}`;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", `${letter}, Zeile ${y + 1}, Spalte ${x + 1}`);
      button.tabIndex = x === 0 && y === 0 ? 0 : -1;
      buttons.push(button);
      rowEl.append(button);
    });

    box.append(rowEl);
  });

  // Antippen: markieren / Markierung aufheben
  box.addEventListener("click", (event) => {
    const button = event.target.closest(".wordsearch__cell");
    if (!button) return;
    const key = button.dataset.cell;
    const on = !selected.has(key);
    if (on) selected.add(key);
    else selected.delete(key);
    button.setAttribute("aria-pressed", String(on));
    onChange(selected);
  });

  // Pfeiltasten: Fokus im Raster bewegen
  box.addEventListener("keydown", (event) => {
    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    if (!(event.key in moves)) return;
    const index = buttons.indexOf(document.activeElement);
    const next = buttons[index + moves[event.key]];
    if (index === -1 || !next) return;
    event.preventDefault();
    buttons[index].tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });

  return selected;
}

/**
 * @param {HTMLDialogElement} dialog
 */
export function initGate(dialog) {
  showVisitor(read(NAME_KEY));

  if (!dialog || typeof dialog.showModal !== "function") return;
  // schon gelöst: Seite direkt zeigen – ausser die Adresse endet auf ?raetsel (zum Testen/Vorführen)
  const forceGate = new URLSearchParams(location.search).has("raetsel");
  if (read(ACCESS_KEY) === "granted" && !forceGate) return;

  const target = cellsOf(WORDSEARCH.words.find((word) => word.name));
  const status = dialog.querySelector("[data-ws-status]");
  const form = dialog.querySelector(".gate__form");
  const nameInput = form.elements.detective;
  const message = dialog.querySelector(".gate__message");
  const extraHint = dialog.querySelector("[data-extra-hint]");
  let failedAttempts = 0;

  const selected = buildWordsearch(dialog.querySelector("[data-wordsearch]"), WORDSEARCH, (cells) => {
    status.textContent = `${cells.size} ${cells.size === 1 ? "Buchstabe" : "Buchstaben"} markiert`;
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let closed = false;
  let arrived = ""; // Name, sobald das Rätsel gelöst ist

  const close = () => {
    if (closed) return;
    closed = true;
    write(ACCESS_KEY, "granted");
    dialog.close();
    dialog.classList.remove("is-leaving");
    document.documentElement.classList.remove("has-gate");
    // Funkspruch „Detective … ist am Tatort eingetroffen“ (js/radio.js)
    if (arrived) announceArrival(arrived);
    else showBadge();
  };

  // Akte poppt kurz, fliegt nach oben weg, das Board wird scharf (gate.css: is-leaving).
  // Danach den Dialog wirklich schliessen. Bei „Bewegung reduzieren“ sofort.
  const leave = () => {
    if (reduceMotion.matches) return close();
    dialog.classList.add("is-leaving");
    setTimeout(close, 900);
  };

  const shake = () => {
    dialog.classList.remove("is-wrong");
    void dialog.offsetWidth; // Animation neu starten
    dialog.classList.add("is-wrong");
  };

  nameInput.addEventListener("input", () => nameInput.removeAttribute("aria-invalid"));

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    // 1. Ist der Name der gesuchten Person vollständig markiert?
    if (!isSolved(selected, target)) {
      failedAttempts += 1;
      message.textContent =
        selected.size === 0
          ? "Markiere zuerst den Namen der gesuchten Person im Buchstabensalat."
          : "Falsche Spur – das ist noch nicht der gesuchte Name. Prüf deine Markierungen.";
      if (failedAttempts >= HINT_AFTER) extraHint.hidden = false;
      shake();
      return;
    }

    // 2. Eigener Name als Detective
    const nameError = validateName(nameInput.value);
    if (nameError) {
      message.textContent = nameError;
      nameInput.setAttribute("aria-invalid", "true");
      nameInput.focus();
      return;
    }

    // Gelöst!
    const name = nameInput.value.trim();
    arrived = name;
    write(NAME_KEY, name);
    showVisitor(name);
    message.textContent = `Approved! Willkommen, Detective ${name}. Die Akte wird geöffnet …`;
    dialog.classList.add("is-granted");
    setTimeout(leave, reduceMotion.matches ? 900 : 1500); // erst den Stempel zeigen
  });

  // Überspringen: Link oder Escape-Taste
  dialog.querySelector("[data-skip]").addEventListener("click", leave);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    leave();
  });

  document.documentElement.classList.add("has-gate");
  dialog.showModal();
  dialog.querySelector(".gate__folder").focus({ preventScroll: true });
  dialog.querySelector(".gate__folder").scrollTop = 0;
}
