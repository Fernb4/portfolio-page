// ==========================================================
// Hinweis-Board (hinweise.html)
// Zeigt die eigenen Hinweise als Post-its. Der neue Hinweis
// (?neu=<id>) wird hervorgehoben und „klebt“ sich animiert an.
// ==========================================================

import { initNavigation } from "./navigation.js";
import { initTheme } from "./theme.js";
import { loadTips, removeTip, buildMailto } from "./tips.js";
import { initContact } from "./contact.js";
import { initRadio } from "./radio.js";

document.documentElement.classList.replace("no-js", "js");
document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
initNavigation(document.querySelector(".site-header"));
initTheme(document.querySelector(".theme-toggle"));
initContact(document.querySelector("[data-contact]"));
initRadio();

const COLORS = ["yellow", "pink", "blue", "green", "orange"];
const dateFormat = new Intl.DateTimeFormat("de-CH", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

const wall = document.querySelector("[data-tips]");
const status = document.querySelector("[data-tips-status]");
const newId = new URLSearchParams(window.location.search).get("neu");

/** Element mit Klasse und Text (textContent: Eingaben werden nie als HTML ausgeführt) */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Kleine, „zufällige“ aber feste Schräglage je Post-it (aus der id berechnet) */
function tiltFor(id) {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  return ((sum % 7) - 3) * 1.2;
}

function renderTip(tip, index) {
  const item = el("li", `postit postit--${COLORS[index % COLORS.length]}`);
  item.style.setProperty("--tilt", `${tiltFor(tip.id)}deg`);
  if (tip.id === newId) item.classList.add("is-new");

  const article = el("article");
  article.setAttribute("aria-label", `Hinweis von ${tip.name}`);
  article.append(
    el("span", "postit__tape"),
    el("p", "postit__topic", tip.topic),
    el("p", "postit__message", tip.message),
    el("p", "postit__from", `– ${tip.name}`),
  );

  const time = el("time", "postit__date", dateFormat.format(new Date(tip.date)));
  time.dateTime = tip.date;
  article.append(time);

  const actions = el("div", "postit__actions");
  const send = el("a", "postit__send", "✉ An Brightney senden");
  send.href = buildMailto(tip);
  const remove = el("button", "postit__remove", "Abreissen");
  remove.type = "button";
  remove.setAttribute("aria-label", `Hinweis von ${tip.name} entfernen`);
  remove.addEventListener("click", () => {
    removeTip(tip.id);
    status.textContent = "Post-it entfernt.";
    render();
  });
  actions.append(send, remove);
  article.append(actions);

  item.append(article);
  return item;
}

function render() {
  const tips = loadTips();
  wall.replaceChildren(...tips.map(renderTip));

  if (tips.length === 0) {
    const empty = el("li", "postit postit--empty");
    empty.append(el("p", "postit__message", "Noch keine Hinweise an der Wand. Schreib mir unten einen!"));
    wall.append(empty);
  }
}

render();

if (newId && loadTips().some((tip) => tip.id === newId)) {
  status.textContent = "Danke! Dein Hinweis klebt jetzt am Board. Schick ihn mir noch per E-Mail, damit er bei mir ankommt.";
  document.querySelector(".is-new .postit__send")?.focus({ preventScroll: true });
}
