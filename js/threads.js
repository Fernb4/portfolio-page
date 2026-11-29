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
  ["case", "about"],
  ["about", "skills"],
  ["status", "skills"],
  ["about", "news"],
  ["news", "photo2"],
  ["photo2", "memo"],
  ["skills", "memo"],
  ["news", "logbook"],
  ["memo", "contact"],
  ["logbook", "contact"],
];

/**
 * Mittelpunkt des Pins (oder Klebebands) eines Zettels,
 * relativ zur linken oberen Ecke des Boards.
 */
function anchorPoint(note, boardRect) {
  const anchor = note.querySelector(".pin, .tape") ?? note;
  const rect = anchor.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2 - boardRect.left,
    y: rect.top + rect.height / 2 - boardRect.top,
  };
}

/**
 * Pfad zwischen zwei Punkten, der in der Mitte leicht durchhängt –
 * wie ein echter Faden. Q = quadratische Bézierkurve.
 */
function saggingPath(a, b) {
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2 + distance * 0.08;
  return `M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`;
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

  const points = {};
  board.querySelectorAll("[data-thread]").forEach((note) => {
    if (note.offsetParent === null) return; // versteckte Zettel überspringen
    points[note.dataset.thread] = anchorPoint(note, boardRect);
  });

  CONNECTIONS.forEach(([from, to]) => {
    if (!points[from] || !points[to]) return;
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", saggingPath(points[from], points[to]));
    svg.append(path);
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
