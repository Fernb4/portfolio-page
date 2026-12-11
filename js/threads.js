// ==========================================================
// Rote Fäden auf dem Ermittlungsboard
// Verbindet die Pins der Zettel mit leicht durchhängenden Linien.
// Rein dekorativ: das SVG ist für Screenreader versteckt.
// ==========================================================

const SVG_NS = "http://www.w3.org/2000/svg";

// Welche Zettel miteinander verbunden sind (Werte aus data-thread)
const CONNECTIONS = [
  ["case", "photo1"],
  ["status", "skills"],
  ["about", "skills"],
  ["news", "photo2"],
  ["photo2", "memo"],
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
function saggingPath(a, b, index, wobble = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  // Zupfen: beide Kontrollpunkte quer zum Faden verschieben (Normale = Senkrechte zur Linie)
  const nx = -dy / distance;
  const ny = dx / distance;
  const sag = distance * 0.16;                              // Durchhang nach unten
  const sway = (Math.abs(dy) / distance) * distance * 0.06; // seitlicher Schwung bei steilen Fäden
  const side = index % 2 === 0 ? 1 : -1;

  const c1x = a.x + dx * 0.25 + sway * side + nx * wobble;
  const c1y = a.y + dy * 0.25 + sag + ny * wobble;
  const c2x = a.x + dx * 0.75 + sway * side + nx * wobble * 0.7;
  const c2y = a.y + dy * 0.75 + sag + ny * wobble * 0.7;
  return `M ${a.x} ${a.y} C ${c1x} ${c1y} ${c2x} ${c2y} ${b.x} ${b.y}`;
}

// Alle gezeichneten Fäden: { path, hit, a, b, index, pluckStart, phase, speed }
let threads = [];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Ruhiges Schwingen (immer) und Zupfen (beim Hover) in einer gemeinsamen Animation
const IDLE_AMPLITUDE = 3;    // Pixel: leichtes Wiegen wie im Luftzug
const PLUCK_AMPLITUDE = 14;  // Pixel: kräftiger Ausschlag beim Zupfen
const PLUCK_DURATION = 1.2;  // Sekunden, bis das Zupfen abgeklungen ist

let boardVisible = true;     // nur animieren, wenn das Board im Bild ist
let running = false;

/**
 * Zupft einen Faden: merkt sich nur die Startzeit.
 * Die Schwingung selbst berechnet animate().
 */
function pluck(thread) {
  if (reducedMotion.matches) return;
  const now = performance.now() / 1000;
  if (thread.pluckStart && now - thread.pluckStart < 0.4) return; // nicht dauernd neu starten
  thread.pluckStart = now;
}

/**
 * Ein Bild der Animation. Jeder Faden hat eine eigene Phase und
 * Geschwindigkeit, damit sie nicht im Gleichtakt schwingen.
 *   Wiegen:  A · sin(2π · f · t + Phase)
 *   Zupfen:  A · e^(−t/τ) · sin(2π · 5 · t)   (gedämpfte Schwingung)
 */
function animate(nowMs) {
  if (!boardVisible || reducedMotion.matches) { running = false; return; }
  const now = nowMs / 1000;

  // Solange das Rätsel offen ist, liegt das Board verschwommen dahinter:
  // jede Fadenbewegung müsste der Browser neu unscharf rechnen – also Pause.
  if (document.documentElement.classList.contains("has-gate")) {
    requestAnimationFrame(animate);
    return;
  }

  threads.forEach((thread) => {
    let wobble = IDLE_AMPLITUDE * Math.sin(2 * Math.PI * thread.speed * now + thread.phase);
    if (thread.pluckStart) {
      const t = now - thread.pluckStart;
      if (t < PLUCK_DURATION) wobble += PLUCK_AMPLITUDE * Math.exp(-t / 0.28) * Math.sin(2 * Math.PI * 5 * t);
      else thread.pluckStart = 0;
    }
    thread.path.setAttribute("d", saggingPath(thread.a, thread.b, thread.index, wobble));
  });

  requestAnimationFrame(animate);
}

function startAnimation() {
  if (running || !boardVisible || reducedMotion.matches) return;
  running = true;
  requestAnimationFrame(animate);
}

/**
 * Prüft bei jeder Mausbewegung, ob die Maus einen Faden berührt.
 * Das SVG selbst bleibt durchklickbar (pointer-events: none) –
 * isPointInStroke() prüft gegen einen unsichtbaren, breiteren Fühl-Pfad.
 */
function watchHover(board) {
  let pending = false;
  let hovered = null;

  board.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const rect = board.getBoundingClientRect();
      const point = new DOMPoint(event.clientX - rect.left, event.clientY - rect.top);
      const hit = threads.find((thread) => thread.hit.isPointInStroke(point)) ?? null;
      if (hit && hit !== hovered) pluck(hit); // nur beim Hineinfahren zupfen
      hovered = hit;
    });
  });
  board.addEventListener("pointerleave", () => { hovered = null; });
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

  threads = [];
  CONNECTIONS.forEach(([from, to], index) => {
    if (!points[from] || !points[to]) return;
    const a = points[from];
    const b = points[to];
    const d = saggingPath(a, b, index);

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);

    // unsichtbarer, breiter „Fühl-Pfad“: so trifft man den dünnen Faden leichter
    const hit = document.createElementNS(SVG_NS, "path");
    hit.setAttribute("class", "thread-hit");
    hit.setAttribute("d", d);

    svg.append(hit, path);
    threads.push({ path, hit, a, b, index, pluckStart: 0, phase: index * 1.7, speed: 0.18 + (index % 3) * 0.05 });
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

  const redraw = () => requestAnimationFrame(() => { draw(board, svg); startAnimation(); });
  watchHover(board);

  // Board ausserhalb des Bildschirms: Animation pausieren (spart Akku)
  new IntersectionObserver(([entry]) => {
    boardVisible = entry.isIntersecting;
    startAnimation();
  }).observe(board);
  reducedMotion.addEventListener("change", startAnimation);
  new ResizeObserver(redraw).observe(board);
  document.fonts?.ready.then(redraw); // nach dem Laden der Schriften verschieben sich Zettel
  redraw();
}
