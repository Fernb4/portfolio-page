// ==========================================================
// Hell / Dunkel („UV-Licht“)
// Schaltet data-theme auf <html> um und merkt sich die Wahl.
// Der erste Wert wird schon im <head> gesetzt (kein Aufblitzen).
// ==========================================================

const STORAGE_KEY = "theme";
const root = document.documentElement;

/** Wahl speichern – localStorage kann gesperrt sein, daher try/catch. */
function store(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* nicht speicherbar: Modus gilt dann nur bis zum Neuladen */
  }
}

function storedTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * @param {HTMLButtonElement} button - der Knopf „UV-Licht“
 */
export function initTheme(button) {
  if (!button) return;

  const apply = (theme) => {
    root.dataset.theme = theme;
    // aria-pressed: Screenreader sagen „UV-Licht, gedrückt“ bzw. „nicht gedrückt“
    button.setAttribute("aria-pressed", String(theme === "dark"));
  };

  apply(root.dataset.theme === "dark" ? "dark" : "light");

  button.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    store(next);
  });

  // Ändert jemand die Systemeinstellung und hat selbst nichts gewählt: mitgehen
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    if (!storedTheme()) apply(event.matches ? "dark" : "light");
  });
}
