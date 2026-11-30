// ==========================================================
// Zugangsseite „Akteneinsicht beantragen“
// Ein Caesar-Chiffre-Rätsel vor der Seite. Wer es löst (oder
// überspringt), sieht es beim nächsten Besuch nicht mehr.
//
// Hinweis: Das ist ein Spiel, kein Passwortschutz – die Lösung
// steht im Code, und auf der Seite ist nichts Geheimes.
// ==========================================================

const STORAGE_KEY = "case-access";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SOLUTION = "DATEN";
const HINT_AFTER = 3; // Zusatzhinweis nach so vielen Fehlversuchen

/**
 * Verschiebt jeden Buchstaben um `shift` Stellen im Alphabet.
 * Mit negativem shift wird entschlüsselt. Andere Zeichen bleiben gleich.
 * @param {string} text
 * @param {number} shift
 */
export function caesar(text, shift) {
  return text
    .toUpperCase()
    .split("")
    .map((char) => {
      const index = ALPHABET.indexOf(char);
      if (index === -1) return char;
      // ((x % n) + n) % n: funktioniert auch mit negativen Zahlen
      return ALPHABET[(((index + shift) % 26) + 26) % 26];
    })
    .join("");
}

/** Eingabe vereinheitlichen: Leerzeichen weg, Grossbuchstaben */
const normalize = (value) => value.trim().replace(/\s+/g, "").toUpperCase();

function hasAccess() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "granted";
  } catch {
    return false;
  }
}

function rememberAccess() {
  try {
    localStorage.setItem(STORAGE_KEY, "granted");
  } catch {
    /* nicht speicherbar: Rätsel erscheint beim nächsten Besuch wieder */
  }
}

/** Buchstaben im Kreis anordnen (ein Ring des Entschlüsselungsrads) */
function buildRing(ring) {
  ALPHABET.split("").forEach((letter, index) => {
    const span = document.createElement("span");
    span.textContent = letter;
    span.style.setProperty("--angle", `${(360 / 26) * index}deg`);
    ring.append(span);
  });
}

/**
 * @param {HTMLDialogElement} dialog
 */
export function initGate(dialog) {
  if (!dialog || typeof dialog.showModal !== "function") return;
  if (hasAccess()) return; // schon gelöst: Seite direkt zeigen

  const cipherText = dialog.querySelector("[data-cipher]").textContent.trim();
  const shiftInput = dialog.querySelector("[data-shift]");
  const preview = dialog.querySelector("[data-preview]");
  const innerRing = dialog.querySelector('[data-ring="inner"]');
  const form = dialog.querySelector(".gate__form");
  const answer = form.elements.answer;
  const message = dialog.querySelector(".gate__message");
  const extraHint = dialog.querySelector("[data-extra-hint]");

  buildRing(dialog.querySelector('[data-ring="outer"]'));
  buildRing(innerRing);

  let failedAttempts = 0;

  // --- Entschlüsselungsrad ---
  const setShift = (value) => {
    const shift = ((Number(value) % 26) + 26) % 26 || 0;
    shiftInput.value = shift;
    // Innerer Ring dreht sich: Buchstabe X aussen steht über X - shift innen
    innerRing.style.setProperty("--turn", `${(360 / 26) * shift}deg`);
    preview.textContent = caesar(cipherText, -shift);
  };

  dialog.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      setShift(Number(shiftInput.value) + Number(button.dataset.step));
    });
  });
  shiftInput.addEventListener("input", () => setShift(shiftInput.value));

  // --- Schliessen ---
  const close = () => {
    rememberAccess();
    dialog.close();
    document.documentElement.classList.remove("has-gate");
  };

  // --- Lösung prüfen ---
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = normalize(answer.value);

    if (value === "") {
      message.textContent = "Bitte gib ein Codewort ein.";
      answer.setAttribute("aria-invalid", "true");
      answer.focus();
      return;
    }

    if (!/^[A-ZÄÖÜ]+$/.test(value)) {
      message.textContent = "Das Codewort besteht nur aus Buchstaben.";
      answer.setAttribute("aria-invalid", "true");
      answer.focus();
      return;
    }

    if (value !== SOLUTION) {
      failedAttempts += 1;
      message.textContent = `Falsche Spur (${failedAttempts}). Versuch's nochmal.`;
      answer.setAttribute("aria-invalid", "true");
      dialog.classList.remove("is-wrong");
      void dialog.offsetWidth; // Animation neu starten
      dialog.classList.add("is-wrong");
      if (failedAttempts >= HINT_AFTER) extraHint.hidden = false;
      answer.select();
      return;
    }

    // Richtig!
    answer.removeAttribute("aria-invalid");
    message.textContent = "Zugang gewährt. Die Akte wird geöffnet …";
    dialog.classList.add("is-granted");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(close, reduceMotion ? 600 : 1600);
  });

  // Überspringen: Link oder Escape-Taste
  dialog.querySelector("[data-skip]").addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  setShift(0);
  document.documentElement.classList.add("has-gate");
  dialog.showModal();
  // Fokus ins Eingabefeld, ohne den Titel auf kleinen Bildschirmen wegzuscrollen
  answer.focus({ preventScroll: true });
  dialog.querySelector(".gate__folder").scrollTop = 0;
}
