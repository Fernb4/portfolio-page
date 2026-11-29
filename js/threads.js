// ==========================================================
// Rote Fäden auf dem Ermittlungsboard
// Verbindet die Pins der Zettel mit leicht durchhängenden Linien.
// Rein dekorativ: das SVG ist für Screenreader versteckt.
// ==========================================================

const SVG_NS = "http://www.w3.org/2000/svg";

// Welche Zettel miteinander verbunden sind (Werte aus data-thread)
const CONNECTIONS = [
  ["case", "photo1"],
  ["photo1", "status"],
  ["status", "skills"],
  ["portrait", "about"],
  ["about", "skills"],
  ["news", "photo2"],
  ["photo2", "memo"],
  ["news", "logbook"],
  ["memo", "contact"],
  ["logbook", "contact"],
];

/**
 * Mittelpunkt des Pins (oder Klebebands) eines Zettels,
 * relativ zur linken oberen Ecke des Boards.
 * isPin sagt, ob dort ein Reissnagel steckt (dann wird er über dem Faden gezeichnet).
 */
function anchorPoint(note, boardRect) {
  const anchor = note.querySelector(":scope > .pin, :scope > div > .pin") ?? note.querySelector(".pin, .tape") ?? note;
  const rect = anchor.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - boardRect.left,
    y: rect.top + rect.height / 2 - boardRect.top,
    isPin: anchor.classList.contains("pin"),
  };
}

/**
 * Farbverlauf für die Pinköpfe – einmal pro Zeichnung in <defs> anlegen.
 * Gleiche Farben wie der CSS-Pin in board.css.
 */
function pinDefs() {
  const defs = document.createElementNS(SVG_NS, "defs");
  defs.innerHTML = `
    <radialGradient id="pin-head" cx="35%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#8f84e6"/>
      <stop offset="55%" stop-color="#4b3fa8"/>
      <stop offset="100%" stop-color="#2a2166"/>
    </radialGradient>`;
  return defs;
}

/**
 * Pfad zwischen zwei Punkten, der locker durchhängt wie ein echter Faden.
 * Kubische Bézierkurve (C): beide Kontrollpunkte liegen unterhalb der
 * Verbindungslinie. Je länger der Faden, desto stärker der Bogen.
 * Steile Fäden bekommen zusätzlich einen seitlichen Schwung,
 * abwechselnd nach links und rechts (index).
 */
function saggingPath(a, b, index) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const sag = distance * 0.16;                              // Durchhang nach unten
  const sway = (Math.abs(dy) / distance) * distance * 0.06; // seitlicher Schwung bei steilen Fäden
  const side = index % 2 === 0 ? 1 : -1;

  const c1x = a.x + dx * 0.25 + sway * side;
  const c1y = a.y + dy * 0.25 + sag;
  const c2x = a.x + dx * 0.75 + sway * side;
  const c2y = a.y + dy * 0.75 + sag;
  return `M ${a.x} ${a.y} C ${c1x} ${c1y} ${c2x} ${c2y} ${b.x} ${b.y}`;
}

/**
 * Zeichnet alle Fäden neu. Ist die SVG-Ebene per CSS versteckt
 * (Handy/Tablet), wird nichts gezeichnet.
 */
function draw(board, svg) {
  svg.replaceChildren();
  if (getComputedStyle(svg).display === "none") return;

  const boardRect = board.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
  svg.append(pinDefs());

  const points = {};
  board.querySelectorAll("[data-thread]").forEach((note) => {
    if (note.offsetParent === null) return; // versteckte Zettel überspringen
    points[note.dataset.thread] = anchorPoint(note, boardRect);
  });

  CONNECTIONS.forEach(([from, to], index) => {
    if (!points[from] || !points[to]) return;
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", saggingPath(points[from], points[to], index));
    svg.append(path);
  });

  // Pinköpfe zuletzt zeichnen: sie liegen damit ÜBER den Fadenenden,
  // die Knoten verschwinden darunter. (Die CSS-Pins sind auf Desktop versteckt.)
  Object.values(points).forEach(({ x, y, isPin }) => {
    if (!isPin) return; // Klebeband: Faden endet einfach darauf
    const head = document.createElementNS(SVG_NS, "circle");
    head.setAttribute("class", "thread-pin");
    head.setAttribute("cx", x);
    head.setAttribute("cy", y);
    head.setAttribute("r", 10.5);
    svg.append(head);
  });
}

/**
 * Startet die Fäden und zeichnet sie neu, sobald sich die Grösse
 * des Boards ändert (Fenster verkleinert, Schrift vergrössert, ...).
 */
export function initThreads(board) {
  const svg = board?.querySelector(".board__threads");
  if (!svg) return;

  const redraw = () => requestAnimationFrame(() => draw(board, svg));
  new ResizeObserver(redraw).observe(board);
  document.fonts?.ready.then(redraw); // nach dem Laden der Schriften verschieben sich Zettel
  redraw();
}
