// "Skriv selv": brugeren skriver sin egen prompt og får straks at se, hvilke
// af delene Hvad, Hvem, Format og Tone der er med. Ingen AI – simple regler i
// browseren. Svaret er et forberedt eksempel: et tyndt og et godt.
//
// Datafelter: situation (hvad man skal bede om), eksempel (en god prompt),
//             svar{ tyndt, godt }, placeholder

import { h, ikon, formateret } from '../dom.js';
import { DELE, tjekPrompt, naesteTip } from '../prompttjek.js';
import { skrivFrem } from './copilot-svar.js';

export function skriv(trin, ctx) {
  let travl = false;

  const felt = h('textarea', {
    class: 'skriv-felt', id: 'skriv-felt', rows: '3', maxlength: '400',
    placeholder: trin.placeholder || 'Skriv din prompt her …', 'aria-label': 'Din prompt',
  });

  const maerker = new Map(DELE.map((d) => [d.noegle,
    h('li', { class: `del del--${d.noegle}` },
      h('span', { class: 'del-prik', 'aria-hidden': 'true' }), d.navn,
      h('span', { class: 'sr del-status' }, ' mangler'))]));

  const tip = h('p', { class: 'skriv-tip', 'aria-live': 'polite' }, 'Skriv med dine egne ord. Delene lyser op, når de er med.');
  const sendKnap = h('button', { class: 'knap knap--ai', type: 'button', disabled: true, onclick: send },
    ikon('send'), 'Send til Copilot');
  const eksempelKnap = h('button', {
    class: 'knap knap--sekundaer', type: 'button',
    onclick: () => { felt.value = trin.eksempel || ''; opdater(); felt.focus(); },
  }, 'Vis et eksempel');
  const svarPlads = h('div', { class: 'skriv-svar' });

  function opdater() {
    const r = tjekPrompt(felt.value);
    for (const d of DELE) {
      const li = maerker.get(d.noegle);
      li.classList.toggle('med', r.dele[d.noegle]);
      li.querySelector('.del-status').textContent = r.dele[d.noegle] ? ' er med' : ' mangler';
    }
    sendKnap.disabled = travl || r.ord < 1;
    const mangler = naesteTip(r);
    if (r.ord < 1) tip.textContent = 'Skriv med dine egne ord. Delene lyser op, når de er med.';
    else tip.textContent = mangler ? mangler.tip : 'Alle fire dele ser ud til at være med. Send den!';
    return r;
  }

  async function send() {
    if (travl) return;
    const r = opdater();
    travl = true;
    sendKnap.disabled = true;
    const godt = r.antal >= 3;
    svarPlads.replaceChildren(h('p', { class: 'cp-note' }, 'Et eksempel på, hvad du kunne få tilbage:'));
    await skrivFrem(svarPlads, (godt ? trin.svar?.godt : trin.svar?.tyndt) || '');
    const mangler = naesteTip(r);
    svarPlads.append(h('p', { class: 'feedback', 'data-type': godt ? 'godt' : 'hint' },
      godt
        ? (mangler ? `Godt! Vil du have den endnu skarpere, så tilføj ${mangler.navn}.` : 'Flot! Det er en rigtig god prompt.')
        : 'Svaret bliver tyndt, fordi Copilot mangler noget. Ret din prompt, og send igen.'));
    travl = false;
    opdater();
    ctx.klar();
  }

  felt.addEventListener('input', opdater);

  return h('div', { class: 'skriv' },
    trin.situation ? h('p', { class: 'situation' }, formateret(trin.situation)) : null,
    felt,
    h('ul', { class: 'dele', 'aria-label': 'Dele i din prompt' }, DELE.map((d) => maerker.get(d.noegle))),
    tip,
    h('div', { class: 'skriv-knapper' }, sendKnap, trin.eksempel ? eksempelKnap : null),
    svarPlads);
}
