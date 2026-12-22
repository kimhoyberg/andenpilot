// Små datofunktioner. Datoer gemmes som "ÅÅÅÅ-MM-DD" i brugerens lokale tid.

const to = (n) => String(n).padStart(2, '0');

export const tilDato = (d) => `${d.getFullYear()}-${to(d.getMonth() + 1)}-${to(d.getDate())}`;

export const idag = () => tilDato(new Date());

export function plusDage(dato, dage) {
  const [aa, mm, dd] = String(dato).split('-').map(Number);
  return tilDato(new Date(aa, mm - 1, dd + dage, 12));
}

/** ISO-uge, fx "2026-W52" */
export function ugeNoegle(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); // torsdagen i ugen afgør året
  const start = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const uge = Math.ceil(((t - start) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${to(uge)}`;
}
