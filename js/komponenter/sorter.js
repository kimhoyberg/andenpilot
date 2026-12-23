// "Sortér kortene": ét kort ad gangen – god idé eller tænk dig om?
// Man kan ikke fejle: efter hvert valg vises svaret og en kort forklaring.
//
// Datafelter: ja, nej (knaptekster), kort[{ tekst, god: true|false, forklaring }]

import { h, ikon, formateret } from '../dom.js';

export function sorter(trin, ctx) {
  const kort = trin.kort || [];
  let nu = 0;
  let rigtige = 0;

  const taeller = h('p', { class: 'sorter-taeller' });
  const kortEl = h('p', { class: 'sorter-kort' });
  const feedback = h('p', { class: 'feedback', 'aria-live': 'polite' });
  const forklaring = h('p', { class: 'forklaring' });
  const jaKnap = h('button', { class: 'sorter-knap sorter-knap--ja', type: 'button', onclick: () => svar(true) },
    ikon('flueben'), trin.ja || 'God idé');
  const nejKnap = h('button', { class: 'sorter-knap sorter-knap--nej', type: 'button', onclick: () => svar(false) },
    h('span', { class: 'sorter-obs', 'aria-hidden': 'true' }, '!'), trin.nej || 'Tænk dig om');
  const valg = h('div', { class: 'sorter-valg' }, jaKnap, nejKnap);
  const videre = h('button', { class: 'knap knap--primaer', type: 'button', hidden: true, onclick: naeste }, 'Næste kort');

  function vis() {
    taeller.textContent = `Kort ${nu + 1} af ${kort.length}`;
    kortEl.textContent = kort[nu].tekst;
    kortEl.dataset.svar = '';
    feedback.textContent = '';
    forklaring.textContent = '';
    valg.hidden = false;
    videre.hidden = true;
  }

  function svar(god) {
    const k = kort[nu];
    const rigtig = god === Boolean(k.god);
    if (rigtig) rigtige += 1;
    valg.hidden = true;
    kortEl.dataset.svar = k.god ? 'ja' : 'nej';
    feedback.dataset.type = rigtig ? 'godt' : 'hint';
    feedback.textContent = `${rigtig ? 'Ja!' : 'Ikke helt.'} ${k.god ? (trin.ja || 'God idé') : (trin.nej || 'Tænk dig om')}.`;
    forklaring.replaceChildren(...formateret(k.forklaring || ''));
    if (nu < kort.length - 1) {
      videre.hidden = false;
      videre.focus({ preventScroll: true });
    } else {
      feedback.textContent += ` Du ramte ${rigtige} af ${kort.length}.`;
      ctx.klar();
    }
  }

  function naeste() {
    nu += 1;
    vis();
    jaKnap.focus({ preventScroll: true });
  }

  vis();
  return h('div', { class: 'sorter' }, taeller, kortEl, valg, feedback, forklaring, videre);
}
