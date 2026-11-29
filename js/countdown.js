// ==========================================================
// Countdown bis zum Studienabschluss
// Liest das Zieldatum aus data-countdown und zählt jede Sekunde
// Tage, Stunden, Minuten und Sekunden herunter.
// ==========================================================

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Zahl immer zweistellig: 7 → "07" */
const pad = (value) => String(value).padStart(2, "0");

/**
 * Zerlegt eine Zeitspanne in Millisekunden in Tage, Stunden, Minuten, Sekunden.
 * @param {number} ms
 */
export function splitDuration(ms) {
  return {
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / HOUR),
    minutes: Math.floor((ms % HOUR) / MINUTE),
    seconds: Math.floor((ms % MINUTE) / SECOND),
  };
}

/**
 * @param {HTMLElement} clock - Element mit data-countdown="JJJJ-MM-TTThh:mm:ss"
 */
export function initCountdown(clock) {
  if (!clock) return;

  // Ohne Zeitzone wird das Datum als Ortszeit gelesen (z. B. Schweizer Zeit)
  const target = new Date(clock.dataset.countdown);
  if (Number.isNaN(target.getTime())) return;

  const fields = {};
  clock.querySelectorAll("[data-unit]").forEach((field) => {
    fields[field.dataset.unit] = field;
  });

  let timer;

  const update = () => {
    const remaining = target.getTime() - Date.now();

    if (remaining <= 0) {
      clearInterval(timer);
      clock.textContent = "Fall abgeschlossen – Studium geschafft! 🎓";
      return;
    }

    const parts = splitDuration(remaining);
    fields.days.textContent = parts.days;
    fields.hours.textContent = pad(parts.hours);
    fields.minutes.textContent = pad(parts.minutes);
    fields.seconds.textContent = pad(parts.seconds);
  };

  update();
  timer = setInterval(update, SECOND);
}
