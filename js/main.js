// ==========================================================
// Einstiegspunkt der Seite.
// Importiert die einzelnen Module und startet sie.
// ==========================================================

import { initNavigation } from "./navigation.js";
import { initThreads } from "./threads.js";
import { initFocus } from "./focus.js";
import { initTheme } from "./theme.js";
import { initCountdown } from "./countdown.js";
import { initGate } from "./gate.js";
import { initRadio } from "./radio.js";
import { initLogbook } from "./logbook.js";
import { initContact } from "./contact.js";

// JavaScript läuft: Klasse wechseln, damit das CSS das Mobile-Menü
// einklappen darf. Ohne JavaScript bleibt die Navigation immer sichtbar.
document.documentElement.classList.replace("no-js", "js");

/**
 * Setzt das aktuelle Jahr überall dort ein, wo ein Element
 * das Attribut data-year hat (z. B. im Footer).
 */
function setCurrentYear() {
  const year = new Date().getFullYear();
  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = year;
  });
}

setCurrentYear();
initNavigation(document.querySelector(".site-header"));
initThreads(document.querySelector(".board"));
initFocus(document.querySelector(".board"));
initTheme(document.querySelector(".theme-toggle"));
initCountdown(document.querySelector("[data-countdown]"));
initGate(document.querySelector(".gate"));
initRadio(); // nach initGate: weiss dann, ob das Rätsel offen ist
initLogbook(document.querySelector("[data-logbook]"));
initContact(document.querySelector("[data-contact]"));
