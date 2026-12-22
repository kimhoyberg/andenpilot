// Komponent 6: "Tid sparet". Viser normal tid mod tid med Copilot og
// lægger besparelsen til brugerens samlede tal (kun i browseren).
// Brugeren vælger selv, hvor tit de gør opgaven – så er tallet deres eget.
//
// Datafelter: normalt (min), medCopilot (min), gangePrMaaned, hvad
// Valgfrit: foerTekst ("Det tager normalt"), normaltEtiket ("Normalt"), medEtiket ("Med Copilot")

import { h, ikon, formaterTid, reduceretBevaegelse } from '../dom.js';
import { markerFaerdig, gangeFor } from '../lager.js';

export function tid(trin, ctx) {
  const normalt = Number(trin.normalt) || 0;
  const med = Number(trin.medCopilot) || 0;
  const forslag = Number(trin.gangePrMaaned) || 1;
  const sparet = Math.max(0, normalt - med);
  const foerTekst = trin.foerTekst || 'Det tager normalt';
  const normaltEtiket = trin.normaltEtiket || 'Normalt';
  const medEtiket = trin.medEtiket || 'Med Copilot';

  const resultat = h('p', { class: 'tid-tekst', 'aria-live': 'polite' });
  const samletTal = h('strong');

  const muligheder = [...new Set([1, forslag, 4, 10, 20])].sort((a, b) => a - b);
  const valgKnapper = muligheder.map((n) => h('button', {
    class: 'gange-knap', type: 'button', onclick: () => saet(n),
  }, String(n)));

  function saet(gange) {
    markerFaerdig(ctx.forloeb.id, sparet * gange, gange);
    valgKnapper.forEach((k, i) => k.setAttribute('aria-pressed', String(muligheder[i] === gange)));
    resultat.replaceChildren(
      'Så sparer du ', h('strong', {}, formaterTid(sparet * gange)), ' om måneden.');
    samletTal.textContent = formaterTid(ctx.samletMinutter());
  }
  saet(gangeFor(ctx.forloeb.id) || forslag);

  const bjaelke = (etiket, min, klasse) => {
    const fyld = h('span', { class: 'bjaelke-fyld ' + klasse });
    const pct = normalt ? Math.max(6, (min / normalt) * 100) : 100;
    if (reduceretBevaegelse()) fyld.style.width = pct + '%';
    else requestAnimationFrame(() => requestAnimationFrame(() => { fyld.style.width = pct + '%'; }));
    return h('div', { class: 'bjaelke' },
      h('span', { class: 'bjaelke-etiket' }, etiket),
      h('span', { class: 'bjaelke-spor' }, fyld),
      h('span', { class: 'bjaelke-tal' }, `${min} min`));
  };

  return h('div', { class: 'tid' },
    h('p', { class: 'tid-stor' },
      `${foerTekst} ${normalt} min. `,
      h('span', { class: 'tid-ai' }, `${medEtiket}: ${med} min.`)),
    h('div', { class: 'bjaelker' },
      bjaelke(normaltEtiket, normalt, 'normal'),
      bjaelke(medEtiket, med, 'ai')),
    h('div', { class: 'gange' },
      h('p', { id: 'gange-spm' }, 'Hvor mange gange om måneden gør du det?'),
      h('div', { class: 'gange-valg', role: 'group', 'aria-labelledby': 'gange-spm' }, valgKnapper)),
    resultat,
    h('p', { class: 'tid-samlet' }, ikon('ur'),
      h('span', {}, 'I alt har du nu lært at spare ', samletTal, ' om måneden. Tallene er et skøn.')),
    naesteBlok(ctx));
}

// "slut": sidste trin i forløb uden tidsberegning. Markerer forløbet som klaret.
export function slut(trin, ctx) {
  markerFaerdig(ctx.forloeb.id, 0);
  return h('div', { class: 'tid' }, naesteBlok(ctx));
}

function naesteBlok(ctx) {
  const n = ctx.naesteForloeb ? ctx.naesteForloeb() : null;
  if (!n) {
    return h('p', { class: 'tid-alle' }, ikon('flueben'), h('span', {}, h('strong', {}, 'Du har klaret alle dine forløb.'), ' Flot klaret!'));
  }
  return h('a', { class: 'tid-naeste', href: `#${n.id}` },
    h('span', {}, h('small', {}, 'Næste forløb'), h('strong', {}, n.titel)),
    ikon('pil'));
}
