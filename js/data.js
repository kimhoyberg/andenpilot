// Henter indholdet (forløb, info, prompts) og gemmer det, mens siden er åben.

import { copilotValg } from './lager.js';

const cache = new Map();

export async function hentJson(sti) {
  if (cache.has(sti)) return cache.get(sti);
  const svar = await fetch(sti, { cache: 'no-cache' });
  if (!svar.ok) throw new Error(`${sti}: ${svar.status}`);
  const data = await svar.json();
  cache.set(sti, data);
  return data;
}

/** Som hentJson, men giver null i stedet for en fejl (til valgfrit indhold). */
export const hentHvisMuligt = (sti) => hentJson(sti).catch(() => null);

const gyldig = (id) => typeof id === 'string' && /^[\w-]+$/.test(id);

export const hentForloeb = (id) => hentJson(`forloeb/${encodeURIComponent(id)}.json`);

// oversigt.json kan have "grupper" (med overskrifter) eller blot en flad "forloeb"-liste
export async function hentGrupper() {
  const o = await hentJson('forloeb/oversigt.json');
  const grupper = Array.isArray(o.grupper)
    ? o.grupper.map((g) => ({ titel: g.titel || '', ids: (g.forloeb || []).filter(gyldig) }))
    : [{ titel: '', ids: (o.forloeb || []).filter(gyldig) }];
  return grupper.filter((g) => g.ids.length);
}

export async function alleForloeb() {
  const ids = (await hentGrupper()).flatMap((g) => g.ids);
  const resultater = await Promise.allSettled(ids.map(hentForloeb));
  return resultater.map((r, i) => (r.status === 'fulfilled' ? { ...r.value, id: ids[i] } : null)).filter(Boolean);
}

/** Kan forløbet/prompten bruges med den Copilot, brugeren har valgt? */
export const passer = (x) => !(copilotValg() === 'chat' && x.kraever === 'licens');
