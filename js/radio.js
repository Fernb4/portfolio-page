// ==========================================================
// Funkspruch: „Detective … ist am Tatort eingetroffen“
// Eine Meldung erscheint oben, fliegt dann in den Header und
// wird dort zur kleinen Marke „Detective …“.
// ==========================================================

const NAME_KEY = "case-detective";   // derselbe Schlüssel wie in gate.js
const SESSION_KEY = "case-radio";    // Funkspruch nur einmal pro Besuch

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function readLocal(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function readSession(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function writeSession(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* egal */ }
}

/** Kleines Funkgerät als SVG (rein dekorativ) */
const RADIO_ICON = `
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7 2 L7 7"/><rect x="4" y="7" width="12" height="15" rx="2"/>
    <rect x="7" y="10" width="6" height="4" rx="0.5"/><path d="M7 17 H13 M7 19.5 H13"/>
    <path class="radio-wave" d="M18.5 8.5 a4 4 0 0 1 0 6"/><path class="radio-wave radio-wave--2" d="M20.5 6.5 a7 7 0 0 1 0 10"/>
  </svg>`;

/** Marke im Header: „● Detective Name“ – einmal anlegen, danach nur den Namen setzen */
function badge(name) {
  const header = document.querySelector(".site-header__inner");
  if (!header) return null;
  let el = header.querySelector(".detective-badge");
  if (!el) {
    el = document.createElement("span");
    el.className = "detective-badge";
    el.innerHTML = `<span class="detective-badge__dot" aria-hidden="true"></span>
      <span class="visually-hidden">Am Fall: </span><span class="detective-badge__label">Detective</span>
      <b class="detective-badge__name"></b>`;
    header.querySelector(".site-header__logo")?.after(el);
  }
  el.querySelector(".detective-badge__name").textContent = name; // textContent: nie als HTML
  el.title = `Eingesehen von Detective ${name}`;
  return el;
}

/** Meldung oben einblenden und danach in die Marke „fliegen“ lassen */
function broadcast(name, text) {
  const target = badge(name);
  if (!target) return;
  target.classList.add("is-waiting"); // noch unsichtbar, bis der Funkspruch ankommt

  const toast = document.createElement("div");
  toast.className = "radio-toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = `${RADIO_ICON}<p><span class="radio-toast__label">Funkspruch</span>
    <span class="radio-toast__text">Detective <b></b> ${text}</span></p>`;
  toast.querySelector("b").textContent = name;
  document.body.append(toast);

  const land = () => {
    target.classList.remove("is-waiting");
    target.classList.add("is-new"); // kurzes Aufleuchten
    toast.remove();
  };

  setTimeout(() => {
    if (reducedMotion.matches || !toast.animate) {
      land();
      return;
    }
    // FLIP: von der Meldung zur Marke im Header schrumpfen und gleiten
    const from = toast.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const scale = Math.max(to.width / from.width, 0.2);
    toast.animate(
      [
        { transform: "translate(-50%, 0) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(${scale})`, opacity: 0.2 },
      ],
      { duration: 650, easing: "cubic-bezier(0.6, 0, 0.3, 1)", fill: "forwards" },
    ).finished.then(land, land);
  }, 3400);
}

/**
 * Seitenstart: Marke zeigen, wenn ein Detective-Name gespeichert ist.
 * Beim ersten Besuch dieser Sitzung zusätzlich der Funkspruch „wieder am Tatort“.
 */
export function initRadio() {
  const name = readLocal(NAME_KEY);
  if (!name) return;
  // Rätsel offen (z. B. mit ?raetsel): gate.js meldet sich danach selbst
  if (document.documentElement.classList.contains("has-gate")) return;

  if (readSession(SESSION_KEY)) {
    badge(name);
  } else {
    writeSession(SESSION_KEY, "1");
    broadcast(name, "ist zurück am Tatort.");
  }
}

/** Nach dem gelösten Rätsel: Ankunft melden */
export function announceArrival(name) {
  writeSession(SESSION_KEY, "1");
  broadcast(name, "ist am Tatort eingetroffen.");
}

/** Rätsel übersprungen: nur die Marke, falls schon ein Name bekannt ist */
export function showBadge() {
  const name = readLocal(NAME_KEY);
  if (name) badge(name);
}
