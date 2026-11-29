// ==========================================================
// Mobile Navigation
// Öffnet und schliesst das Menü auf kleinen Bildschirmen.
// aria-expanded sagt Screenreadern, ob das Menü offen ist.
// ==========================================================

const DESKTOP_QUERY = window.matchMedia("(min-width: 48rem)");

/**
 * Macht den Menüknopf funktionsfähig.
 * @param {HTMLElement} header - der Seitenkopf mit Knopf und Navigation
 */
export function initNavigation(header) {
  const toggle = header.querySelector(".nav-toggle");
  const list = header.querySelector(".site-nav__list");
  if (!toggle || !list) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    header.classList.toggle("is-nav-open", open);
  };

  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";

  // Klick auf den Knopf: Menü auf- oder zuklappen
  toggle.addEventListener("click", () => setOpen(!isOpen()));

  // Klick auf einen Link: Menü schliessen, damit der Inhalt sichtbar ist
  list.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  // Escape-Taste: Menü schliessen und Fokus zurück auf den Knopf
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Wechsel auf Desktop-Breite: Menü-Zustand zurücksetzen
  DESKTOP_QUERY.addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}
