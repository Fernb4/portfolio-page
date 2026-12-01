// ==========================================================
// Daten laden: GitHub-Commits (API) und meine Lern-Notizen (JSON)
// Die GitHub-Antwort wird in localStorage zwischengespeichert,
// weil die API ohne Anmeldung nur 60 Anfragen pro Stunde erlaubt.
// ==========================================================

const REPO = "Fernb4/portfolio-page";
const BRANCH = "main";
const CACHE_KEY = "case-commits";
const CACHE_TTL = 30 * 60 * 1000; // 30 Minuten
const MAX_PAGES = 5;              // höchstens 5 × 100 Commits

// --- Cache-Hilfen (localStorage kann gesperrt oder voll sein) ---
function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(commits) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), commits }));
  } catch {
    /* nicht speicherbar: beim nächsten Besuch wird neu geladen */
  }
}

/**
 * Liest aus dem Link-Header der GitHub-API die Adresse der nächsten Seite.
 * Beispiel: <https://api.github.com/...&page=2>; rel="next", <...>; rel="last"
 * @param {string | null} header
 */
export function nextPageUrl(header) {
  if (!header) return null;
  const match = header.split(",").find((part) => part.includes('rel="next"'));
  return match ? match.slice(match.indexOf("<") + 1, match.indexOf(">")) : null;
}

/** Nur das Nötige aus einem API-Commit behalten (spart Platz im Cache) */
function simplify(item) {
  return {
    sha: item.sha.slice(0, 7),
    message: item.commit.message.split("\n")[0], // nur die erste Zeile
    date: item.commit.author.date,                // ISO-Zeit in UTC
    url: item.html_url,
  };
}

/**
 * Alle Commits des Repos laden – aus dem Cache, wenn er frisch ist.
 * Fällt die API aus, werden ältere Cache-Daten verwendet.
 * @returns {Promise<{commits: object[], source: "cache" | "api" | "stale"}>}
 */
export async function loadCommits() {
  const cached = readCache();
  if (cached && Date.now() - cached.savedAt < CACHE_TTL) {
    return { commits: cached.commits, source: "cache" };
  }

  try {
    const commits = [];
    let url = `https://api.github.com/repos/${REPO}/commits?sha=${BRANCH}&per_page=100`;

    // API-Pagination: Seite für Seite, bis es keine nächste mehr gibt
    for (let page = 0; url && page < MAX_PAGES; page += 1) {
      const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(`GitHub antwortet mit Status ${response.status}`);
      const items = await response.json();
      commits.push(...items.map(simplify));
      url = nextPageUrl(response.headers.get("Link"));
    }

    writeCache(commits);
    return { commits, source: "api" };
  } catch (error) {
    if (cached) return { commits: cached.commits, source: "stale" };
    throw error;
  }
}

/** Meine Lern-Notizen aus data/learnings.json */
export async function loadLearnings() {
  const response = await fetch("data/learnings.json");
  if (!response.ok) throw new Error("Lern-Notizen konnten nicht geladen werden");
  const data = await response.json();
  return data.cases;
}
