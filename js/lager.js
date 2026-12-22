// Alt gemmes KUN i brugerens egen browser (localStorage). Intet sendes nogen
// steder hen. Virker localStorage ikke (privat vindue, blokerede cookies osv.),
// husker siden det kun, indtil fanen lukkes.

import { idag, plusDage } from './dato.js';

const NOEGLE = 'copilot5min.v1';

// Antal dage til næste genopfriskning, efter hver rigtig besvarelse
const INTERVALLER = [1, 3, 7, 21];

const tom = () => ({ faerdige: {}, copilot: null, gentag: {}, mine: [], gemte: [], udfordringer: {} });

let data = tom();
let virker = true;

const erObjekt = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

try {
  const raa = window.localStorage.getItem(NOEGLE);
  if (raa) {
    const d = JSON.parse(raa);
    if (erObjekt(d)) {
      // Tag kun felter med den rigtige form, så gamle eller ødelagte data ikke vælter siden
      for (const k of ['faerdige', 'gentag', 'udfordringer']) if (erObjekt(d[k])) data[k] = d[k];
      for (const k of ['mine', 'gemte']) if (Array.isArray(d[k])) data[k] = d[k];
      if (d.copilot === 'chat' || d.copilot === 'licens') data.copilot = d.copilot;
    }
  }
  // Prøv at skrive, så vi ved om det virker
  window.localStorage.setItem(NOEGLE + '.test', '1');
  window.localStorage.removeItem(NOEGLE + '.test');
} catch {
  virker = false;
}

function gem() {
  if (!virker) return;
  try {
    window.localStorage.setItem(NOEGLE, JSON.stringify(data));
  } catch {
    virker = false;
  }
}

export const lagringVirker = () => virker;

// ---------- Fremskridt og tid sparet ----------

export const erFaerdig = (id) => Boolean(data.faerdige[id]);

/** Markér et forløb som gennemført og gem, hvor mange minutter det sparer om måneden. */
export function markerFaerdig(id, minutterPrMaaned, gange) {
  data.faerdige[id] = {
    minutter: Math.max(0, Number(minutterPrMaaned) || 0),
    gange: Number(gange) || undefined,
    dato: data.faerdige[id]?.dato || idag(),
  };
  if (!data.gentag[id]) data.gentag[id] = { trin: 0, naeste: plusDage(idag(), INTERVALLER[0]) };
  gem();
}

export const minutterFor = (id) => data.faerdige[id]?.minutter || 0;

/** Brugerens eget valg af "hvor mange gange om måneden", hvis der er et. */
export const gangeFor = (id) => data.faerdige[id]?.gange || null;

/** Samlet tid sparet om måneden for de forløb, der stadig findes. */
export const samletMinutter = (ids) => ids.reduce((sum, id) => sum + minutterFor(id), 0);

// ---------- Hvilken Copilot har brugeren? ----------

export const copilotValg = () => data.copilot; // 'chat' | 'licens' | null (vis alle)

export function saetCopilotValg(v) {
  data.copilot = v === 'chat' || v === 'licens' ? v : null;
  gem();
}

// ---------- Genopfriskning (gentagelse over tid) ----------

function gentagFor(id) {
  if (data.gentag[id]) return data.gentag[id];
  // Forløb klaret før genopfriskningen fandtes
  const d = data.faerdige[id]?.dato;
  return d ? { trin: 0, naeste: plusDage(d, INTERVALLER[0]) } : null;
}

/** De klarede forløb, der er klar til genopfriskning. Ældste først. */
export function klarTilGentagelse(ids, alle = false) {
  const nu = idag();
  return ids
    .filter((id) => erFaerdig(id))
    .map((id) => ({ id, ...gentagFor(id) }))
    .filter((g) => g.naeste && (alle || g.naeste <= nu))
    .sort((a, b) => a.naeste.localeCompare(b.naeste));
}

export function registrerGentagelse(id, rigtigt) {
  const g = gentagFor(id) || { trin: 0 };
  const trin = rigtigt ? Math.min(g.trin + 1, INTERVALLER.length - 1) : 0;
  data.gentag[id] = { trin, naeste: plusDage(idag(), INTERVALLER[trin]), gange: (g.gange || 0) + 1 };
  gem();
}

export const antalGentagelser = (id) => data.gentag[id]?.gange || 0;

// ---------- Promptsamling ----------

export const erGemt = (noegle) => data.gemte.includes(noegle);

export function skiftGemt(noegle) {
  data.gemte = erGemt(noegle) ? data.gemte.filter((n) => n !== noegle) : [...data.gemte, noegle];
  gem();
  return erGemt(noegle);
}

export const minePrompts = () => data.mine.filter((p) => p && typeof p.tekst === 'string');

export function tilfoejPrompt(tekst) {
  data.mine = [{ id: 'm' + Date.now().toString(36), tekst: String(tekst).slice(0, 600) }, ...minePrompts()].slice(0, 50);
  gem();
}

export function sletPrompt(id) {
  data.mine = minePrompts().filter((p) => p.id !== id);
  gem();
}

// ---------- Ugens udfordring ----------

export const harProevet = (uge) => Boolean(data.udfordringer[uge]);

export function markerProevet(uge) {
  data.udfordringer[uge] = idag();
  gem();
}

export const antalProevet = () => Object.keys(data.udfordringer).length;

// ---------- Start forfra ----------

export function nulstil() {
  const { copilot } = data; // valget af Copilot-version beholdes
  data = { ...tom(), copilot, mine: data.mine };
  gem();
}
