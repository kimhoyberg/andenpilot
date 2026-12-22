// "#prompts": alle prompts fra forløbene og nogle ekstra samlet ét sted, med
// filter på program, søgning, stjerner og brugerens egne prompts.

import { h, ikon, kopiKnap } from './dom.js';
import { copilotValg, erGemt, skiftGemt, minePrompts, tilfoejPrompt, sletPrompt } from './lager.js';
import { alleForloeb, hentHvisMuligt, passer } from './data.js';
import { faner } from './faner.js';

const PROGRAMMER = ['Outlook', 'Teams', 'Word', 'Excel', 'PowerPoint', 'Copilot Chat'];

function samlPrompts(forloeb, ekstra) {
  const fraForloeb = forloeb.flatMap((f) => {
    const g = (f.trin || []).find((t) => t.type === 'goer-det');
    if (!g?.prompt) return [];
    const chat = copilotValg() === 'chat' && g.chat?.prompt;
    return [{
      noegle: `f:${f.id}`, titel: f.titel, tekst: chat || g.prompt, kraever: f.kraever, forloeb: f.id,
      program: PROGRAMMER.includes(f.program) ? f.program : 'Copilot Chat',
    }];
  });
  const andre = (ekstra?.prompts || []).map((p) => ({ ...p, noegle: `e:${p.program}:${p.titel}` }));
  return [...fraForloeb, ...andre];
}

export async function visPrompts(rod) {
  document.title = 'Prompts · Copilot på 5 minutter';
  const [forloeb, ekstra, info] = await Promise.all([
    alleForloeb(), hentHvisMuligt('indhold/prompts.json'), hentHvisMuligt('indhold/premium.json'),
  ]);
  const alle = samlPrompts(forloeb, ekstra);
  const synlige = alle.filter(passer);
  const skjulte = alle.length - synlige.length;

  let program = 'Alle';
  let soeg = '';

  const listeEl = h('ul', { class: 'prompt-liste' });
  const antal = h('p', { class: 'sr', 'aria-live': 'polite' });

  function kort(p) {
    const tekst = h('p', { class: 'prompt-kort-tekst' }, p.tekst);
    const stjerne = h('button', {
      class: 'stjerne', type: 'button', 'aria-pressed': String(erGemt(p.noegle)),
      'aria-label': `Gem "${p.titel}"`,
      onclick: () => {
        stjerne.setAttribute('aria-pressed', String(skiftGemt(p.noegle)));
        if (program === 'Gemte') tegn();
      },
    }, ikon('stjerne'));
    return h('li', { class: 'prompt-kort' },
      h('div', { class: 'prompt-kort-top' },
        h('div', {}, h('h2', {}, p.titel),
          h('p', { class: 'prompt-kort-meta' }, p.program, copilotValg() === null && p.kraever === 'licens' ? ' · Kræver licens' : '')),
        stjerne),
      tekst,
      h('div', { class: 'prompt-kort-bund' },
        kopiKnap(() => p.tekst, { klasse: 'knap knap--lille', vis: tekst }),
        p.forloeb ? h('a', { href: `#${p.forloeb}` }, 'Øv dig') : null));
  }

  function tegn() {
    const q = soeg.trim().toLowerCase();
    const udvalg = synlige.filter((p) =>
      (program === 'Alle' || (program === 'Gemte' ? erGemt(p.noegle) : p.program === program)) &&
      (!q || `${p.titel} ${p.tekst} ${p.program}`.toLowerCase().includes(q)));
    listeEl.replaceChildren(...(udvalg.length ? udvalg.map(kort) : [
      h('li', { class: 'prompt-tom' }, program === 'Gemte' && !q
        ? 'Tryk på stjernen ved en prompt for at gemme den her.'
        : 'Ingen prompts passer til din søgning.'),
    ]));
    antal.textContent = `${udvalg.length} prompts vist`;
  }

  const filtre = ['Alle', 'Gemte', ...PROGRAMMER.filter((n) => synlige.some((p) => p.program === n))];
  const chips = filtre.map((n) => h('button', {
    class: 'chip', type: 'button', 'aria-pressed': String(n === program),
    onclick: () => {
      program = n;
      chips.forEach((c, i) => c.setAttribute('aria-pressed', String(filtre[i] === program)));
      tegn();
    },
  }, n));

  // Mine egne prompts
  const mineListe = h('ul', { class: 'mine-liste' });
  function tegnMine() {
    mineListe.replaceChildren(...minePrompts().map((p) => {
      const tekst = h('p', { class: 'prompt-kort-tekst' }, p.tekst);
      return h('li', { class: 'prompt-kort' }, tekst,
        h('div', { class: 'prompt-kort-bund' },
          kopiKnap(() => p.tekst, { klasse: 'knap knap--lille', vis: tekst }),
          h('button', { class: 'link-knap', type: 'button', onclick: () => { sletPrompt(p.id); tegnMine(); } }, 'Slet')));
    }));
  }
  const ny = h('textarea', { class: 'skriv-felt', id: 'ny-prompt', rows: '2', maxlength: '600', placeholder: 'Skriv en prompt, du vil huske …', 'aria-label': 'Ny prompt' });
  const gemKnap = h('button', { class: 'knap knap--stille-kant', type: 'button', onclick: () => {
    if (!ny.value.trim()) return;
    tilfoejPrompt(ny.value.trim());
    ny.value = '';
    tegnMine();
  } }, 'Gem prompten');

  rod.replaceChildren(...[
    faner('prompts', info?.fane),
    h('header', { class: 'forside-top' },
      h('h1', { class: 'forside-titel' }, 'Prompts, du kan bruge i dag'),
      h('p', { class: 'forside-tekst' }, 'Kopiér, sæt ind i Copilot, og ret det i [klammer].')),
    h('input', {
      class: 'soeg', type: 'search', placeholder: 'Søg, fx mail eller møde', 'aria-label': 'Søg i prompts',
      oninput: (e) => { soeg = e.target.value; tegn(); },
    }),
    h('div', { class: 'filtre', role: 'group', 'aria-label': 'Filtrér efter program' }, chips),
    antal,
    listeEl,
    skjulte ? h('p', { class: 'prompt-skjulte' }, `${skjulte} prompts er skjult, fordi de kræver Copilot med licens. `,
      h('a', { href: '#' }, 'Skift dit valg på forsiden')) : null,
    h('section', { class: 'mine' },
      h('h2', {}, 'Mine egne prompts'),
      h('p', {}, 'De gemmes kun i din browser.'),
      ny, gemKnap, mineListe),
  ].filter(Boolean));
  tegn();
  tegnMine();
}
