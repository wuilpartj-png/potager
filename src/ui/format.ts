/** French formats for the interface (DESIGN.md: numbers written the French way). */

const LOCALE = 'fr-FR';

/** "14:02" today, "hier à 14:02", or "le 3 décembre à 14:02". */
export function formatSavedTime(at: number, now: number = Date.now()): string {
  const date = new Date(at);
  const time = date.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  const day = startOfDay(at);
  const today = startOfDay(now);
  if (day === today) return `à ${time}`;
  if (day === startOfDay(today - 12 * 3600 * 1000)) return `hier à ${time}`;
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  if (date.getFullYear() !== new Date(now).getFullYear()) options.year = 'numeric';
  return `le ${firstOfMonth(date.toLocaleDateString(LOCALE, options))} à ${time}`;
}

/** "le 12/12 à 15:04", for the top bar (lot H). */
export function formatShortSavedTime(at: number): string {
  const date = new Date(at);
  const day = date.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit' });
  const time = date.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  return `le ${day} à ${time}`;
}

/** "Lundi 23 novembre 2026". */
export function formatLongDate(at: number): string {
  const text = new Date(at).toLocaleDateString(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return firstOfMonth(text.charAt(0).toUpperCase() + text.slice(1));
}

/** French writes "1er décembre", not "1 décembre". */
function firstOfMonth(text: string): string {
  return text.replace(/(^|\s)1(\s)/, '$11er$2');
}

/** "186 Ko", "1,2 Mo". */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  const mo = bytes / (1024 * 1024);
  return `${mo.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} Mo`;
}

function startOfDay(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "6,4" (French decimal comma, up to 2 decimals), for lengths in meters. */
export function formatMeters(value: number, decimals = 2): string {
  return value.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** A number typed the French way ("6,40", "6.4", "12 500"); null when it is not one. */
export function parseDecimal(text: string): number | null {
  const cleaned = text.replace(/[\s ]/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** "15 mars", "1er avril", or "15 mars 2027" with the year, from a date "YYYY-MM-DD". */
export function formatDay(iso: string, withYear = false): string {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return iso;
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  if (withYear) options.year = 'numeric';
  return firstOfMonth(date.toLocaleDateString(LOCALE, options));
}

/** "1 plant", "24 plants": a count with its word, singular or plural. */
export function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString(LOCALE)} ${Math.abs(count) > 1 ? many : one}`;
}
