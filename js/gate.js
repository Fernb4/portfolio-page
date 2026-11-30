// ==========================================================
// Zugangsseite „Akteneinsicht beantragen“
// Ein Worträtsel vor der Seite. Besucher tragen sich als
// Detective ein und tippen die Lösung (Gross/klein egal).
// Wer es löst (oder überspringt), sieht es beim nächsten Besuch
// nicht mehr. Der Name bleibt nur im eigenen Browser gespeichert.
//
// Hinweis: Das ist ein Spiel, kein Passwortschutz – die Lösung
// steht im Code, und auf der Seite ist nichts Geheimes.
// ==========================================================

const ACCESS_KEY = "case-access";
const NAME_KEY = "case-detective";
const SOLUTIONS = ["DATEN", "DATA"]; // Deutsch und Englisch gelten
const HINT_AFTER = 3;                 // Zusatzhinweis nach so vielen Fehlversuchen

/**
 * Antwort vereinheitlichen: Grossbuchstaben, ohne Leer- und Satzzeichen,
 * Artikel am Anfang weg („die Daten“ → „DATEN“).
 * @param {string} value
 */
export function normalizeAnswer(value) {
  return value
    .toUpperCase()
    .trim()
    .replace(/^(DIE|DER|DAS)\s+/, "")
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
