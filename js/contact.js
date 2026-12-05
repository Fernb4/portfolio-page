// ==========================================================
// Kontaktformular „Hinweis abgeben“
// Prüft jedes Feld selbst (eigene Validierung statt Browser-Blasen),
// zeigt Fehler direkt unter dem Feld. Ist alles gültig, wird der
// Hinweis als Post-it gespeichert und das Hinweis-Board geöffnet.
// ==========================================================

import { addTip, buildMailto, MAIL_ADDRESS } from "./tips.js";

const MIN_MESSAGE = 20;
const MAX_MESSAGE = 1000;

/** Prüfregeln: gibt eine Fehlermeldung zurück oder "" wenn alles stimmt */
export const rules = {
  name(value) {
    const name = value.trim();
    if (name === "") return "Bitte gib deinen Namen ein.";
    if (name.length < 2) return "Der Name braucht mindestens 2 Zeichen.";
    if (!/^[\p{L}][\p{L} '\-.]*$/u.test(name)) return "Der Name darf nur Buchstaben enthalten.";
    return "";
  },
  email(value) {
    const email = value.trim();
    if (email === "") return "Bitte gib deine E-Mail-Adresse ein.";
    // einfache Prüfung: etwas@etwas.endung, ohne Leerzeichen
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return "Das sieht nicht nach einer E-Mail-Adresse aus (z. B. name@beispiel.ch).";
    return "";
  },
  topic(value) {
    return value === "" ? "Bitte wähle die Art des Hinweises." : "";
  },
  message(value) {
    const length = value.trim().length;
    if (length === 0) return "Bitte schreib eine Nachricht.";
    if (length < MIN_MESSAGE) return `Die Nachricht ist zu kurz – noch ${MIN_MESSAGE - length} Zeichen.`;
    if (length > MAX_MESSAGE) return `Die Nachricht ist zu lang – höchstens ${MAX_MESSAGE} Zeichen.`;
    return "";
  },
};

export { buildMailto };

/**
 * @param {HTMLFormElement} form
 */
export function initContact(form) {
  if (!form) return;

  const status = form.querySelector("[data-contact-status]");
  const counter = form.querySelector("[data-counter]");
  const fields = ["name", "email", "topic", "message"].map((key) => form.elements[key]);

  /** Ein Feld prüfen und Fehler anzeigen; gibt true zurück, wenn es stimmt */
  const check = (field) => {
    const error = rules[field.name](field.value);
    const output = form.querySelector(`#${field.id}-error`);
    output.textContent = error;
    if (error) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    return error === "";
  };

  // Prüfen beim Verlassen eines Feldes – und danach live beim Tippen
  fields.forEach((field) => {
    field.addEventListener("blur", () => {
      if (field.value !== "") check(field);
    });
    field.addEventListener("input", () => {
      if (field.hasAttribute("aria-invalid")) check(field);
    });
  });

  // Zeichenzähler für die Nachricht
  const message = form.elements.message;
  message.addEventListener("input", () => {
    counter.textContent = `${message.value.trim().length} / ${MAX_MESSAGE} Zeichen (mind. ${MIN_MESSAGE})`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "";

    const results = fields.map(check);
    const firstInvalid = fields[results.indexOf(false)];
    if (firstInvalid) {
      status.textContent = "Bitte prüf die markierten Felder.";
      firstInvalid.focus();
      return;
    }

    const data = Object.fromEntries(fields.map((field) => [field.name, field.value]));
    const id = addTip(data);

    if (id) {
      // Weiter zum Hinweis-Board, dort klebt die Nachricht als Post-it
      window.location.href = `hinweise.html?neu=${id}`;
      return;
    }

    // Speichern nicht möglich (z. B. privater Modus): direkt per Mail
    window.location.href = buildMailto(data);
    status.textContent = `Danke! Dein E-Mail-Programm öffnet sich. Falls nicht, schreib mir an ${MAIL_ADDRESS}.`;
    form.classList.add("is-sent");
  });
}
