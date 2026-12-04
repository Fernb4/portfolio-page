// ==========================================================
// Lern-Logbuch „Case Files“
// Verknüpft meine Lern-Notizen (learnings.json) mit den GitHub-
// Commits desselben Tages zu Fallakten. Mit Filter nach Thema
// und Pagination (Blättern durch die Akten).
// ==========================================================

import { loadCommits, loadLearnings } from "./api.js";

const PER_PAGE = 2;
const ALL = "Alle";

/** UTC-Zeit → Datum in Schweizer Zeit als „JJJJ-MM-TT“ */
export function localDay(isoDate) {
  return new Date(isoDate).toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" });
}

/**
 * Kombiniert Notizen und Commits: jede Akte bekommt die Commits ihres Tages.
 * Neueste Akte zuerst.
 */
export function combine(cases, commits) {
  const byDay = new Map();
  commits.forEach((commit) => {
    const day = localDay(commit.date);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(commit);
  });

  return cases
    .map((entry) => ({ ...entry, commits: byDay.get(entry.date) ?? [] }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Akten nach Thema filtern */
export function filterCases(cases, tag) {
  return tag === ALL ? cases : cases.filter((entry) => entry.tags.includes(tag));
}

/** Eine Seite herausschneiden; page beginnt bei 1 */
export function paginate(items, page, perPage = PER_PAGE) {
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * perPage, current * perPage), page: current, pages };
}

// --- Darstellung ---
const dateFormat = new Intl.DateTimeFormat("de-CH", { day: "numeric", month: "long", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });

/** Kleines Hilfsmittel: Element mit Klasse und Text erzeugen (kein innerHTML) */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCase(entry) {
  const card = el("article", "case");
  card.setAttribute("aria-labelledby", `case-${entry.id}`);

  const head = el("header", "case__head");
  head.append(
    el("p", "case__number", `Case #${String(entry.id).padStart(3, "0")}`),
    el("p", "case__date", dateFormat.format(new Date(`${entry.date}T12:00:00`))),
  );
  const title = el("h3", "case__title", entry.title);
  title.id = `case-${entry.id}`;

  const tags = el("ul", "case__tags");
  tags.setAttribute("aria-label", "Themen");
  entry.tags.forEach((tag) => tags.append(el("li", "", tag)));

  const note = el("p", "case__note");
  note.append(el("span", "case__note-label", "Erkenntnis: "));
  note.append(entry.note ? entry.note : el("em", "", "Notiz folgt …"));

  // „So funktioniert's“: technische Erklärung mit Code-Beispiel
  let tech = null;
  if (entry.tech?.length) {
    tech = el("details", "case__tech");
    tech.append(el("summary", "", "So funktioniert's"));
    entry.tech.forEach(({ text, code }) => {
      tech.append(el("p", "", text));
      const pre = el("pre", "case__code");
      pre.append(el("code", "", code)); // textContent: Code wird angezeigt, nicht ausgeführt
      tech.append(pre);
    });
  }

  const traces = el("details", "case__traces");
  const summary = el("summary", "", `Spuren: ${entry.commits.length} Commits`);
  traces.append(summary);
  const list = el("ol", "case__commits");
  entry.commits.forEach((commit) => {
    const item = el("li");
    const link = el("a", "", commit.message);
    link.href = commit.url;
    link.target = "_blank";
    link.rel = "noopener";
    item.append(el("time", "case__time", timeFormat.format(new Date(commit.date))), " ", link);
    list.append(item);
  });
  traces.append(list);

  card.append(head, title, tags, note);
  if (tech) card.append(tech);
  if (entry.commits.length > 0) card.append(traces);
  card.append(el("p", "case__stamp", entry.commits.length > 0 ? "Solved" : "Open"));
  return card;
}

/**
 * @param {HTMLElement} root - Container mit data-logbook
 */
export async function initLogbook(root) {
  if (!root) return;

  const filterBox = root.querySelector("[data-logbook-filter]");
  const list = root.querySelector("[data-logbook-list]");
  const pager = root.querySelector("[data-logbook-pager]");
  const status = root.querySelector("[data-logbook-status]");

  status.textContent = "Spuren werden gesichert …";

  let cases;
  try {
    const [learnings, { commits, source }] = await Promise.all([loadLearnings(), loadCommits()]);
    cases = combine(learnings, commits);
    const total = cases.reduce((sum, entry) => sum + entry.commits.length, 0);
    const from = { api: "frisch von GitHub", cache: "aus dem Zwischenspeicher", stale: "aus dem Zwischenspeicher (GitHub gerade nicht erreichbar)" }[source];
    status.textContent = `${cases.length} Akten, ${total} Spuren – ${from}.`;
  } catch {
    // Ohne Commits trotzdem die Notizen zeigen, falls die vorhanden sind
    try {
      cases = combine(await loadLearnings(), []);
      status.textContent = "GitHub ist gerade nicht erreichbar – die Akten werden ohne Spuren gezeigt.";
    } catch {
      status.textContent = "Die Akten konnten nicht geladen werden. Bitte später nochmal versuchen.";
      return;
    }
  }

  let tag = ALL;
  let page = 1;

  // Filterknöpfe: alle Themen, die in den Akten vorkommen
  const tags = [ALL, ...new Set(cases.flatMap((entry) => entry.tags))];
  tags.forEach((name) => {
    const button = el("button", "logbook__filter-btn", name);
    button.type = "button";
    button.setAttribute("aria-pressed", String(name === ALL));
    button.addEventListener("click", () => setTag(name));
    filterBox.append(button);
  });

  /** Filter setzen – von den Knöpfen und vom Netzwerk aus */
  function setTag(name) {
    tag = name;
    page = 1;
    filterBox.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === name)));
    render();
  }

  // Ermittlungsnetzwerk (D3) separat laden: fällt das CDN aus, läuft das Logbuch trotzdem
  const networkBox = root.querySelector("[data-network]");
  if (networkBox) {
    import("./network.js")
      .then(({ drawNetwork }) => drawNetwork(networkBox, cases, (name) => {
        setTag(name);
        list.focus({ preventScroll: true });
        list.scrollIntoView({ behavior: "smooth", block: "start" });
      }))
      .catch(() => {
        networkBox.hidden = true;
      });
  }

  function render() {
    const filtered = filterCases(cases, tag);
    const view = paginate(filtered, page);
    page = view.page;

    list.replaceChildren(...view.items.map(renderCase));
    if (view.items.length === 0) list.append(el("p", "", "Keine Akten zu diesem Thema."));

    // Pagination: Zurück, Seitenzahl, Weiter
    pager.replaceChildren();
    const prev = el("button", "logbook__page-btn", "← Zurück");
    const next = el("button", "logbook__page-btn", "Weiter →");
    prev.type = next.type = "button";
    prev.disabled = page <= 1;
    next.disabled = page >= view.pages;
    prev.addEventListener("click", () => { page -= 1; render(); list.focus(); });
    next.addEventListener("click", () => { page += 1; render(); list.focus(); });
    const info = el("p", "logbook__page-info", `Seite ${page} von ${view.pages}`);
    info.setAttribute("aria-live", "polite");
    pager.append(prev, info, next);
  }

  render();
}
