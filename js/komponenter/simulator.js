// Komponent 1: Klik-simulator – en forenklet, neutral udgave af et møde,
// en mail eller et dokument. Brugeren finder Copilot-knappen, vælger eller
// skriver en prompt og sender den. Diskrete hints ved forkerte klik.
// Der er ingen forkerte veje: man kommer altid igennem.
//
// Datafelter (se README): app, vindue, opgave, prompts[{tekst, svar, kilder?, slides?}],
// fritekstSvar, faerdig, arbejde

import { h, ikon, formateret } from '../dom.js';
import { skrivFrem } from './copilot-svar.js';
import { tjekPrompt, naesteTip } from '../prompttjek.js';
import { copilotValg } from '../lager.js';

const APPS = {
  teams: { etiket: 'Møde', knapper: ['Chat', 'Personer', 'Reager', 'Del skærm', 'Copilot', 'Forlad'] },
  outlook: { etiket: 'Mail', knapper: ['Ny mail', 'Svar', 'Videresend', 'Slet', 'Copilot'] },
  word: { etiket: 'Dokument', knapper: ['Filer', 'Indsæt', 'Layout', 'Gennemse'], hjoerne: true },
  chat: { etiket: 'Start', knapper: ['Hjem', 'Mail', 'Kalender', 'Filer', 'Copilot'] },
  powerpoint: { etiket: 'Præsentation', knapper: ['Filer', 'Indsæt', 'Design', 'Animationer'], hjoerne: true },
  excel: { etiket: 'Regneark', knapper: ['Filer', 'Indsæt', 'Formler', 'Data'], hjoerne: true },
};

const FARVER = ['#C9E4DE', '#F2D7C4', '#D7DDF4', '#EADCF0', '#F3E7B8', '#D4E8C9'];

function initialer(navn) {
  return navn.split(/\s+/).map((d) => d[0]).join('').slice(0, 2).toUpperCase();
}

function avatar(navn, i) {
  return h('span', { class: 'avatar', style: `--farve:${FARVER[i % FARVER.length]}`, 'aria-hidden': 'true' }, initialer(navn));
}

// ---------- Indholdet i de tre slags vinduer ----------

function teamsIndhold(v) {
  const deltagere = v.deltagere || [];
  return h('div', { class: 'moede' },
    h('div', { class: 'moede-fliser' },
      deltagere.map((d, i) => h('div', { class: 'flise' }, avatar(d, i), h('span', { class: 'flise-navn' }, d)))),
    h('div', { class: 'udskrift', tabindex: '0', role: 'region', 'aria-label': 'Udskrift af mødet' },
      h('p', { class: 'udskrift-titel' },
        h('span', { class: 'prik-roed', 'aria-hidden': 'true' }), 'Transskription er slået til'),
      (v.udskrift || []).map((l) =>
        h('p', { class: 'udskrift-linje' },
          h('span', { class: 'udskrift-hvem' }, l.navn, ' ', h('span', { class: 'udskrift-tid' }, l.tid || '')),
          h('span', {}, l.tekst)))));
}

function outlookIndhold(v) {
  const liste = v.indbakke && v.indbakke.length
    ? h('ul', { class: 'indbakke', 'aria-label': 'Indbakke' },
      v.indbakke.map((m, i) => h('li', { class: i === 0 ? 'aktiv' : '' },
        h('strong', {}, m.fra), h('span', {}, m.emne))))
    : null;
  return h('div', { class: 'mailvisning' + (liste ? ' med-liste' : '') },
    liste,
    v.traad && v.traad.length
      ? h('article', { class: 'mail' },
        h('p', { class: 'mail-emne' }, v.emne || '', h('small', { class: 'mail-antal' }, ` · ${v.traad.length} mails`)),
        v.traad.map((m, i) => h('div', { class: 'traad-mail' },
          h('div', { class: 'mail-fra' }, avatar(m.fra || '?', i),
            h('span', {}, h('strong', {}, m.fra || ''), h('br'), h('small', {}, m.tid || ''))),
          h('div', { class: 'mail-tekst' }, (Array.isArray(m.tekst) ? m.tekst : [m.tekst || '']).map((p) => h('p', {}, formateret(p)))))))
      : h('article', { class: 'mail' },
        h('p', { class: 'mail-emne' }, v.emne || ''),
        h('div', { class: 'mail-fra' }, avatar(v.fra || '?', 2),
          h('span', {}, h('strong', {}, v.fra || ''), h('br'), h('small', {}, v.tid || ''))),
        h('div', { class: 'mail-tekst' }, (v.tekst || []).map((p) => h('p', {}, formateret(p))))));
}

function chatIndhold(v) {
  return h('div', { class: 'startside' },
    h('p', { class: 'start-hilsen' }, v.hilsen || 'Godmorgen'),
    v.kalender && v.kalender.length ? h('div', { class: 'start-blok' },
      h('p', { class: 'start-overskrift' }, 'I dag'),
      h('ul', {}, v.kalender.map((k) => h('li', {}, h('span', { class: 'start-tid' }, k.tid), k.titel)))) : null,
    v.filer && v.filer.length ? h('div', { class: 'start-blok' },
      h('p', { class: 'start-overskrift' }, 'Seneste filer'),
      h('ul', {}, v.filer.map((f) => h('li', {}, h('span', { class: 'fil-ikon', 'aria-hidden': 'true' }), f)))) : null);
}

function slide(s, stor) {
  return h('div', { class: 'slide' + (stor ? ' slide--stor' : '') },
    h('p', { class: 'slide-titel' }, s.titel || ''),
    s.punkter && s.punkter.length ? h('ul', {}, s.punkter.map((p) => h('li', {}, p))) : null);
}

function powerpointIndhold(v) {
  const slides = v.slides && v.slides.length ? v.slides : null;
  return h('div', { class: 'praesentation' },
    slides
      ? h('div', { class: 'slides' }, slides.map((s) => slide(s)))
      : h('div', { class: 'slide slide--stor slide--tom' }, h('p', {}, 'Klik for at tilføje titel')));
}

function excelIndhold(v) {
  const t = v.tabel || { kolonner: [], raekker: [] };
  const bogstav = (i) => String.fromCharCode(65 + i);
  return h('div', { class: 'regneark', tabindex: '0', role: 'region', 'aria-label': 'Regnearket' },
    h('table', {},
      h('thead', {}, h('tr', {}, h('th', { class: 'hjoerne' }, h('span', { class: 'sr' }, 'Række')), t.kolonner.map((_, i) => h('th', {}, bogstav(i))))),
      h('tbody', {},
        h('tr', { class: 'overskrifter' }, h('th', {}, '1'), t.kolonner.map((k) => h('td', {}, k))),
        t.raekker.map((r, i) => h('tr', {}, h('th', {}, String(i + 2)),
          r.map((c, j) => h('td', { class: j > 0 ? 'tal' : '' }, c)))))));
}

function wordIndhold(v) {
  return h('div', { class: 'dokument', tabindex: '0', role: 'region', 'aria-label': 'Dokumentet' },
    h('div', { class: 'side' },
      h('p', { class: 'side-titel' }, v.overskrift || ''),
      (v.afsnit || []).map((p) =>
        p.startsWith('## ') ? h('p', { class: 'side-under' }, p.slice(3)) : h('p', {}, formateret(p)))));
}

const INDHOLD = {
  teams: teamsIndhold, outlook: outlookIndhold, word: wordIndhold,
  chat: chatIndhold, powerpoint: powerpointIndhold, excel: excelIndhold,
};

// ---------- Selve simulatoren ----------

export function simulator(trin, ctx) {
  const appNavn = APPS[trin.app] ? trin.app : 'word';
  const app = APPS[appNavn];
  const v = trin.vindue || {};
  const prompts = trin.prompts || [];

  let forkerte = 0;
  let aaben = false;
  let travl = false;
  let klaret = false;

  const status = h('p', { class: 'sim-status', 'aria-live': 'polite' });
  const saetStatus = (tekst, type = '') => {
    status.textContent = tekst;
    status.dataset.type = type;
  };
  saetStatus(trin.opgave || 'Find Copilot-knappen, og klik på den.');

  // Værktøjslinje. I Word, Excel og PowerPoint sidder Copilot i hjørnet af dokumentet.
  const copilotKnap = h('button', {
    class: app.hjoerne ? 'vk vk--copilot cp-hjoerne' : 'vk vk--copilot', type: 'button', onclick: aabn,
    'aria-label': app.hjoerne ? 'Copilot' : null,
  }, ikon('gnist'), app.hjoerne ? null : h('span', {}, 'Copilot'));
  const knapper = app.knapper.map((navn) =>
    navn === 'Copilot'
      ? copilotKnap
      : h('button', { class: 'vk' + (navn === 'Forlad' ? ' vk--forlad' : ''), type: 'button', onclick: () => forkert(navn) }, navn));

  function forkert(navn) {
    if (aaben) return;
    forkerte += 1;
    if (forkerte === 1) {
      saetStatus(trin.hint || `«${navn}» er ikke Copilot. Kig efter ✦${app.hjoerne ? ' nede i hjørnet af dokumentet' : ''}.`, 'hint');
    } else {
      saetStatus('Den knap, der lyser nu, er Copilot. Prøv den.', 'hint');
      copilotKnap.classList.add('puls');
      copilotKnap.scrollIntoView({ block: 'nearest' });
    }
  }

  // Copilot-panelet
  const chat = h('div', { class: 'cp-chat', tabindex: '0', role: 'region', 'aria-label': 'Samtale med Copilot' },
    h('p', { class: 'cp-hej' }, trin.hilsen || 'Hej! Hvad kan jeg hjælpe dig med?'));
  const input = h('input', {
    class: 'cp-input', type: 'text', placeholder: 'Skriv til Copilot…', 'aria-label': 'Skriv til Copilot', autocomplete: 'off',
  });
  const sendKnap = h('button', { class: 'cp-send', type: 'submit', 'aria-label': 'Send' }, ikon('send'));
  const forslag = h('div', { class: 'cp-forslag', role: 'group', 'aria-label': 'Forslag til prompts' },
    prompts.map((p) => h('button', {
      class: 'chip', type: 'button',
      onclick: () => {
        input.value = p.tekst;
        sendKnap.classList.add('puls');
        saetStatus('Godt valg. Tryk nu på send-pilen.', '');
        sendKnap.focus();
      },
    }, p.tekst)));
  const formular = h('form', { class: 'cp-formular', onsubmit: send }, input, sendKnap);
  input.addEventListener('input', () => sendKnap.classList.toggle('puls', input.value.trim().length > 0));

  const panel = h('section', { class: 'cp-panel', 'aria-label': 'Copilot', hidden: true },
    h('header', { class: 'cp-hoved' }, ikon('gnist'), 'Copilot',
      trin.arbejde ? h('span', { class: 'cp-workiq', title: 'Work IQ er slået til: Copilot leder i dine egne mails, møder og filer' },
        'Work IQ', h('i', { 'aria-hidden': 'true' }), h('span', { class: 'sr' }, 'slået til')) : null),
    chat, forslag, formular);

  function aabn() {
    if (aaben) { input.focus(); return; }
    aaben = true;
    copilotKnap.classList.remove('puls');
    copilotKnap.classList.add('aktiv');
    copilotKnap.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    vindue.classList.add('panel-aaben');
    saetStatus(trin.opgave2 || 'Godt fundet! Vælg et af forslagene – eller skriv selv.', 'godt');
    // Lad animationen starte, før fokus flyttes
    requestAnimationFrame(() => forslag.querySelector('button')?.focus({ preventScroll: true }));
  }

  async function send(e) {
    e.preventDefault();
    const tekst = input.value.trim();
    if (!tekst) {
      saetStatus('Tryk på et af forslagene, eller skriv selv. Tryk så på send-pilen.', 'hint');
      return;
    }
    if (travl) return;
    travl = true;
    input.value = '';
    sendKnap.classList.remove('puls');
    forslag.querySelectorAll('button').forEach((b) => { b.disabled = true; });

    chat.append(h('div', { class: 'boble boble--mig' }, tekst));
    const match = prompts.find((p) => p.tekst.toLowerCase() === tekst.toLowerCase());
    const svar = match ? match.svar : (trin.fritekstSvar || prompts[0]?.svar || '');
    if (!match) {
      const mangler = naesteTip(tjekPrompt(tekst));
      chat.append(h('p', { class: 'cp-note' },
        'Her ser du et eksempel. I det rigtige program svarer Copilot på præcis det, du skriver.',
        mangler ? ` Tip: ${mangler.tip}` : ''));
    }
    saetStatus('Copilot arbejder…');
    const boble = await skrivFrem(chat, svar, { rul: chat });
    if (match?.kilder?.length) {
      boble.append(h('div', { class: 'kilder' },
        h('span', { class: 'kilder-titel' }, 'Kilder'),
        match.kilder.map((k, i) => h('span', { class: 'kilde' }, h('b', {}, String(i + 1)), k))));
      chat.scrollTop = chat.scrollHeight;
    }
    if (match?.slides?.length) {
      indhold.replaceChildren(h('div', { class: 'slides' }, match.slides.map((x) => slide(x))));
      indhold.classList.add('ny');
      vindue.classList.add('panel-lav'); // på mobil: træk panelet ned, så de nye slides kan ses
    }
    travl = false;
    forslag.querySelectorAll('button').forEach((b) => { b.disabled = false; });

    if (!klaret) {
      klaret = true;
      saetStatus(trin.faerdig || 'Flot! Sådan gør du. Prøv gerne et af de andre forslag også.', 'godt');
      ctx.klar();
    } else {
      saetStatus('Godt. Du kan blive ved, eller gå videre.', 'godt');
    }
  }

  const indhold = h('div', { class: 'vindue-indhold' }, INDHOLD[appNavn](v));
  const vindue = h('div', { class: `vindue vindue--${appNavn}` },
    h('div', { class: 'vindue-top' },
      h('span', { class: 'vindue-prikker', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('span', { class: 'vindue-etiket' }, app.etiket),
      h('span', { class: 'vindue-titel' }, v.titel || '')),
    h('div', { class: 'vindue-vaerktoej', role: 'toolbar', 'aria-label': 'Værktøjslinje' }, knapper),
    h('div', { class: 'vindue-krop' },
      app.hjoerne ? h('div', { class: 'vindue-flade' }, indhold, copilotKnap) : indhold,
      panel));

  // Har brugeren kun Copilot Chat, og har forløbet en anden vej for dem, så sig det
  const andenVej = appNavn !== 'outlook' && copilotValg() === 'chat' && (ctx.forloeb.trin || []).some((t) => t.type === 'goer-det' && t.chat);
  return h('div', { class: 'sim' },
    andenVej ? h('p', { class: 'sim-note' },
      'Øvelsen viser Copilot inde i programmet. Det har ikke alle uden licens. Så bruger du Copilot Chat og sætter teksten eller filen ind.') : null,
    status, vindue);
}
