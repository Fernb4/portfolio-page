// ==========================================================
// Hinweise (Post-its) speichern und lesen
// Gespeichert wird nur im Browser der Person, die schreibt
// (localStorage) – niemand sonst sieht ihre Post-its.
// ==========================================================

const STORAGE_KEY = "case-tips";
const MAIL_USER = "fernb4";
const MAIL_DOMAIN = "bfh.ch";

export const MAIL_ADDRESS = `${MAIL_USER}@${MAIL_DOMAIN}`;

/** Alle eigenen Hinweise (neueste zuletzt) */
export function loadTips() {
  try {
    const tips = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(tips) ? tips : [];
  } catch {
    return [];
  }
}

function saveTips(tips) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tips));
    return true;
  } catch {
    return false;
  }
}

/** Neuen Hinweis anhängen; gibt die neue id zurück (oder null, wenn nicht speicherbar) */
export function addTip({ name, email, topic, message }) {
  const tip = {
    id: Date.now().toString(36),
    name: name.trim(),
    email: email.trim(),
    topic,
    message: message.trim(),
    date: new Date().toISOString(),
  };
  return saveTips([...loadTips(), tip]) ? tip.id : null;
}

export function removeTip(id) {
  saveTips(loadTips().filter((tip) => tip.id !== id));
}

/**
 * mailto-Link mit Betreff und Text. encodeURIComponent sorgt dafür,
 * dass Umlaute, Leerzeichen und Zeilenumbrüche korrekt ankommen.
 */
export function buildMailto({ name, email, topic, message }) {
  const subject = `Hinweis über Portfolio: ${topic}`;
  const body = `${message.trim()}\n\n—\n${name.trim()}\n${email.trim()}`;
  return `mailto:${MAIL_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
