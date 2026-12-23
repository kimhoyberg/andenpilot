// Forsiden ("Lær Copilot"): valg af Copilot, fremskridt, genopfriskning,
// ugens udfordring og listen over forløb.

import { h, ikon, formaterTid, kopiKnap } from './dom.js';
import {
  erFaerdig, minutterFor, samletMinutter, lagringVirker, nulstil, copilotValg, saetCopilotValg,
  klarTilGentagelse, harProevet, markerProevet, antalProevet,
} from './lager.js';
import { ugeNoegle } from './dato.js';
import { alleForloeb, hentGrupper, hentHvisMuligt, passer } from './data.js';
import { faner } from './faner.js';
import { redigerTilstand } from './forloeb.js';

const CHAT = 'chat';

function copilotVaelger(vis) {
  const valg = copilotValg();
  const knap = (navn, v) => h('button', {
    class: 'vaelg-knap', type: 'button', 'aria-pressed': String(valg === v),
    onclick: () => { saetCopilotValg(v); vis(`vaelg-${v || 'alle'}`); },
    id: `vaelg-${v || 'alle'}`,
  }, navn);
  const hjaelp = {
    chat: ['Du ser de forløb, der virker uden licens.'],
    licens: ['Du ser alle forløb.'],
  }[valg] || ['Ved du det ikke? ', h('a', { href: '#premium' }, 'Sådan finder du ud af det'), '.'];
  return h('section', { class: 'vaelger' },
    h('p', { id: 'vaelger-spm', class: 'vaelger-spm' }, 'Hvilken Copilot har du?'),
    h('div', { class: 'vaelger-knapper', role: 'group', 'aria-labelledby': 'vaelger-spm' },
      knap('Copilot Chat', CHAT), knap('Med licens', 'licens'), knap('Ved ikke', null)),
    h('p', { class: 'vaelger-hjaelp' }, ...hjaelp));
}

function raekke(f, { startHer = false, maerk = false } = {}) {
  const klaret = erFaerdig(f.id);
  return h('li', {},
    h('a', { class: 'forloeb-raekke' + (klaret ? ' klaret' : ''), href: `#${f.id}` },
      h('span', { class: 'flueben-cirkel', 'aria-hidden': 'true' }, klaret ? ikon('flueben') : null),
      h('span', { class: 'raekke-tekst' },
        h('span', { class: 'raekke-titel' }, f.titel,
          startHer ? h('span', { class: 'start-her' }, 'Start her') : null),
        h('span', { class: 'raekke-meta' },
          klaret
            ? (minutterFor(f.id) ? `Klaret · ${formaterTid(minutterFor(f.id))} om måneden` : 'Klaret')
            : `${f.varighed || 5} min${f.program ? ' · ' + f.program : ''}${maerk ? ' · Kræver licens' : ''}`)),
      klaret ? h('span', { class: 'sr' }, '(klaret)') : null,
      ikon('pil', 'ikon raekke-pil')));
}

function udfordringBlok(udfordringer, vis) {
  const liste = (udfordringer?.udfordringer || []).filter(passer);
  if (!liste.length) return null;
  const uge = ugeNoegle();
  const u = liste[Number(uge.slice(-2)) % liste.length];
  const proevet = harProevet(uge);
  const promptTekst = h('p', { class: 'udfordring-prompt' }, `“${u.prompt}”`);
  const antal = antalProevet();
  return h('section', { class: 'udfordring', 'aria-labelledby': 'udfordring-titel' },
    h('p', { class: 'etiket' }, 'Ugens udfordring'),
    h('h2', { id: 'udfordring-titel' }, u.titel),
    h('p', {}, u.tekst),
    promptTekst,
    h('div', { class: 'udfordring-knapper' },
      kopiKnap(() => u.prompt, { navn: 'Kopiér prompten', vis: promptTekst }),
      proevet
        ? h('p', { class: 'udfordring-klaret' }, ikon('flueben'), 'Prøvet i denne uge')
        : h('button', { class: 'knap knap--sekundaer', type: 'button', id: 'proevet', onclick: () => { markerProevet(uge); vis(); } }, 'Jeg har prøvet den'),
      u.forloeb ? h('a', { class: 'knap knap--sekundaer', href: `#${u.forloeb}` }, 'Øv dig først') : null),
    antal > 1 ? h('p', { class: 'udfordring-antal' }, `Du har prøvet ${antal} udfordringer i alt.`) : null);
}

// "Start forfra" med bekræftelse direkte på siden (ingen pop-op)
function startForfra(vis) {
  const boks = h('div', { class: 'forfra' });
  const spoerg = () => boks.replaceChildren(
    h('span', {}, 'Nulstil dit fremskridt?'),
    h('button', { class: 'knap knap--sekundaer', type: 'button', onclick: () => { nulstil(); vis(); } }, 'Ja, start forfra'),
    h('button', { class: 'knap knap--sekundaer', type: 'button', onclick: tilbage }, 'Nej'));
  const tilbage = () => boks.replaceChildren(
    h('button', { class: 'knap knap--sekundaer', type: 'button', onclick: spoerg }, 'Start forfra'));
  tilbage();
  return boks;
}

export async function visForside(rod, fokusId) {
  document.title = 'Copilot på 5 minutter';
  const [alle, info, grupper, udfordringer] = await Promise.all([
    alleForloeb(), hentHvisMuligt('indhold/premium.json'), hentGrupper(), hentHvisMuligt('indhold/udfordringer.json'),
  ]);
  const vis = (id) => visForside(rod, id);
  const valg = copilotValg();
  const liste = alle.filter(passer);
  const ids = liste.map((f) => f.id);
  const antalKlaret = ids.filter(erFaerdig).length;
  const minutter = samletMinutter(alle.map((f) => f.id));
  const efterId = new Map(alle.map((f) => [f.id, f]));
  const pct = ids.length ? Math.round((antalKlaret / ids.length) * 100) : 0;
  const naeste = liste.find((f) => !erFaerdig(f.id));
  const tilGentagelse = klarTilGentagelse(alle.map((f) => f.id), redigerTilstand());

  const lister = grupper.map((g) => {
    const fl = g.ids.map((id) => efterId.get(id)).filter((f) => f && passer(f));
    if (!fl.length) return null;
    return h('section', { class: 'forloeb-gruppe' },
      g.titel ? h('h2', { class: 'gruppe-titel' }, g.titel) : null,
      h('ul', { class: 'forloeb-liste' }, fl.map((f) => raekke(f, {
        startHer: antalKlaret === 0 && f.id === ids[0],
        maerk: valg === null && f.kraever === 'licens',
      }))));
  }).filter(Boolean);

  const laaste = alle.filter((f) => !passer(f));
  const udfordring = udfordringBlok(udfordringer, () => vis('proevet'));

  rod.replaceChildren(...[
    faner('laer', info?.fane),
    h('header', { class: 'forside-top' },
      h('h1', { class: 'forside-titel' }, 'Lær Copilot på 5 minutter ad gangen.'),
      h('p', { class: 'forside-tekst' }, 'Vælg et forløb og prøv det selv i en øvebane, hvor intet kan gå galt.')),
    copilotVaelger(vis),

    h('section', { class: 'status', 'aria-label': 'Dit fremskridt' },
      h('div', { class: 'status-del' },
        h('p', { class: 'status-tal' }, `${antalKlaret} af ${ids.length} klaret`),
        h('div', { class: 'status-spor', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(ids.length), 'aria-valuenow': String(antalKlaret), 'aria-label': 'Forløb klaret' },
          h('span', { style: `width:${pct}%` }))),
      h('p', { class: 'status-tid' },
        minutter > 0
          ? ['Du har lært at spare ', h('strong', {}, formaterTid(minutter)), ' om måneden. ', h('span', { class: 'skoen' }, '(skøn)')]
          : 'Gennemfør et forløb, og se hvor meget tid du kan spare.')),

    tilGentagelse.length ? h('a', { class: 'kort-link kort-link--genopfrisk', href: '#genopfrisk' },
      ikon('igen'),
      h('span', {}, h('strong', {}, 'Genopfrisk det, du har lært'),
        h('small', {}, `${Math.min(3, tilGentagelse.length)} korte spørgsmål · 1 minut`)),
      ikon('pil', 'ikon raekke-pil')) : null,

    antalKlaret > 0 && naeste ? h('a', { class: 'kort-link kort-link--fortsaet', href: `#${naeste.id}` },
      ikon('gnist'),
      h('span', {}, h('strong', {}, 'Fortsæt: ' + naeste.titel), h('small', {}, `ca. ${naeste.varighed || 5} min`)),
      ikon('pil', 'ikon raekke-pil')) : null,

    ids.length && antalKlaret === ids.length ? h('section', { class: 'faerdig-kort' },
      h('h2', {}, 'Flot! Du har klaret alle dine forløb.'),
      h('p', {}, 'Hold vanen ved lige med ugens udfordring og promptsamlingen.')) : null,

    ...lister,

    laaste.length ? h('section', { class: 'forloeb-gruppe laaste' },
      h('h2', { class: 'gruppe-titel' }, 'Kræver Copilot med licens'),
      h('p', { class: 'laaste-tekst' }, laaste.map((f) => f.titel).join(' · ')),
      h('p', {}, h('a', { href: '#premium' }, 'Se, hvad licensen giver'))) : null,

    udfordring,

    info ? h('a', { class: 'forside-info', href: '#premium' },
      h('span', {}, 'Hvad er forskellen på Copilot Chat og Copilot med licens?'),
      ikon('pil', 'ikon raekke-pil')) : null,

    h('footer', { class: 'forside-bund' },
      h('p', {}, lagringVirker()
        ? 'Alt, du laver her, gemmes kun i din egen browser. Ingen andre kan se det.'
        : 'Din browser tillader ikke, at siden gemmer dit fremskridt. Du kan sagtens bruge den – den husker det bare ikke til næste gang.'),
      antalKlaret > 0 ? startForfra(() => vis()) : null),
  ].filter(Boolean));

  if (fokusId) document.getElementById(fokusId)?.focus({ preventScroll: true });
}
