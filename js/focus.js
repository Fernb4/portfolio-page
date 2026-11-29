// ==========================================================
// „Kamera-Zoom“ auf einen Zettel
// Klickt man in der Navigation (oder auf einen anderen Link) auf
// einen Bereich, kommt der passende Zettel nach vorne und die
// anderen treten in den Hintergrund. Escape oder ein Klick auf
// die Korkwand beendet den Zoom wieder.
// ==========================================================

const FOCUS_CLASS = "is-focused";

/**
 * @param {HTMLElement} board - das Ermittlungsboard (<main class="board">)
 */
export function initFocus(board) {
  if (!board) return;

  let current = null;

  const clear = () => {
    current?.classList.remove(FOCUS_CLASS);
    board.classList.remove("has-focus");
    current = null;
  };

  const focusNote = (note) => {
    if (!note || note === current) return;
    clear();
    current = note;
    note.classList.add(FOCUS_CLASS);
    board.classList.add("has-focus");
  };

  // Liefert den Zettel zu einem Anker wie "#skills"
  const noteForHash = (hash) => {
    if (!hash || hash === "#") return null;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    return target?.closest(".note") ?? null;
  };

  // Klick auf einen internen Link (#...) irgendwo auf der Seite
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      const note = noteForHash(link.getAttribute("href"));
      if (note) focusNote(note);
      else clear();
      return;
    }
    // Klick neben die Zettel (auf den Kork) beendet den Zoom
    if (current && !event.target.closest(".note")) clear();
  });

  // Escape beendet den Zoom
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") clear();
  });

  // Seite wurde direkt mit Anker geöffnet, z. B. .../#contact
  focusNote(noteForHash(window.location.hash));
}
