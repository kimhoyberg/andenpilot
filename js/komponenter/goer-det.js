// "Gør det nu": en konkret opgave i brugerens eget program, en knap der
// kopierer prompten, og en plan for hvornår man gør det.
//
// Datafelter: trin[] (korte skridt), prompt
// Valgfrit: chat{ trin[], prompt } – bruges, når brugeren kun har Copilot Chat
//           opgave – slutningen på "Når …, så <opgave>"

import { h, formateret, kopiKnap } from '../dom.js';
import { copilotValg } from '../lager.js';
import { plan } from './plan.js';

export function goerDet(trin, ctx) {
  const kunChat = copilotValg() === 'chat' && trin.chat;
  const skridt = (kunChat ? trin.chat.trin : trin.trin) || [];
  const prompt = (kunChat ? trin.chat.prompt : null) || trin.prompt || '';
  const promptTekst = h('p', { class: 'prompt-tekst' }, prompt);

  return h('div', { class: 'goer-det' },
    kunChat && ctx.forloeb.program !== 'Outlook' ? h('p', { class: 'sim-note' }, 'Ser du Copilot-knappen inde i programmet, kan du også bruge den.') : null,
    skridt.length ? h('ol', { class: 'skridt' }, skridt.map((s) => h('li', {}, h('span', {}, formateret(s))))) : null,
    h('figure', { class: 'prompt-boks' },
      h('figcaption', {}, 'Din prompt'),
      promptTekst),
    h('div', { class: 'kopi-raekke' }, kopiKnap(() => prompt, { navn: 'Kopiér prompten', vis: promptTekst })),
    !kunChat && trin.chat && copilotValg() !== 'licens'
      ? h('details', { class: 'chat-vej' },
        h('summary', {}, 'En vej uden licens'),
        h('ol', { class: 'skridt' }, (trin.chat.trin || []).map((s) => h('li', {}, h('span', {}, formateret(s))))),
        trin.chat.prompt ? h('p', { class: 'chat-vej-prompt' }, `“${trin.chat.prompt}”`) : null)
      : null,
    h('p', { class: 'ser-anderledes' }, 'Microsoft flytter tit rundt på knapperne. Ser det anderledes ud hos dig, så kig efter Copilot-ikonet.'),
    plan({ titel: ctx.forloeb.titel, prompt, opgave: trin.opgave }));
}
