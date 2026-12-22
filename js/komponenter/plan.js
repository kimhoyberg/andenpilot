// "Hvornår gør du det?": en lille "Når … så …"-plan og en påmindelse til
// kalenderen (.ics-fil, som Outlook og andre kalendere kan åbne).
// Alt sker i browseren.

import { h, ikon } from '../dom.js';
import { idag, plusDage } from '../dato.js';

const to = (n) => String(n).padStart(2, '0');

function naesteUgedag(ugedag) {
  const nu = new Date().getDay();
  return plusDage(idag(), ((ugedag - nu + 7) % 7) || 7);
}

// Tekst i .ics skal have tegn "escapet", og lange linjer skal foldes
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

function fold(linje) {
  const enc = new TextEncoder();
  let ud = '';
  let del = '';
  let bytes = 0;
  for (const tegn of linje) {
    const n = enc.encode(tegn).length;
    if (bytes + n > 73) { ud += del + '\r\n '; del = ''; bytes = 0; }
    del += tegn;
    bytes += n;
  }
  return ud + del;
}

export function lavIcs({ titel, beskrivelse, dato, tid }) {
  const start = `${dato.replace(/-/g, '')}T${tid.replace(':', '')}00`;
  const stempel = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Copilot paa 5 minutter//DA', 'BEGIN:VEVENT',
    `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@copilot5min`,
    `DTSTAMP:${stempel}`, `DTSTART:${start}`, 'DURATION:PT10M',
    `SUMMARY:${esc(titel)}`, `DESCRIPTION:${esc(beskrivelse)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(titel)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}

export function plan({ titel, prompt, opgave }) {
  const muligheder = [
    { navn: 'I morgen kl. 9', dato: () => plusDage(idag(), 1), tid: '09:00', naar: 'det bliver i morgen kl. 9' },
    { navn: 'Om to dage', dato: () => plusDage(idag(), 2), tid: '09:00', naar: 'der er gået to dage' },
    { navn: 'På mandag', dato: () => naesteUgedag(1), tid: '09:00', naar: 'det bliver mandag morgen' },
    { navn: 'Vælg selv', dato: null, tid: null, naar: null },
  ];
  let valgt = null;

  const saetning = h('p', { class: 'plan-saetning', 'aria-live': 'polite', hidden: true });
  const egenDato = h('input', { type: 'date', class: 'plan-felt', 'aria-label': 'Dato', min: idag(), value: plusDage(idag(), 1) });
  const egenTid = h('input', { type: 'time', class: 'plan-felt', 'aria-label': 'Klokkeslæt', value: '09:00' });
  const egen = h('div', { class: 'plan-egen', hidden: true }, egenDato, egenTid);
  const besked = h('p', { class: 'kopi-besked', 'aria-live': 'polite' });
  const hent = h('button', { class: 'knap knap--stille-kant', type: 'button', hidden: true, onclick: gemKalender },
    ikon('klokke'), 'Læg i min kalender');

  const chips = muligheder.map((m) => h('button', {
    class: 'chip', type: 'button', 'aria-pressed': 'false',
    onclick: (e) => {
      valgt = m;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget)));
      egen.hidden = Boolean(m.dato);
      saetning.hidden = false;
      saetning.replaceChildren(
        h('strong', {}, 'Når '), m.naar || 'tidspunktet kommer', h('strong', {}, ', så '),
        `${opgave || 'prøver jeg prompten i mit eget arbejde'}.`);
      hent.hidden = false;
      besked.textContent = '';
    },
  }, m.navn));

  function gemKalender() {
    const dato = valgt.dato ? valgt.dato() : egenDato.value;
    const tid = valgt.tid || egenTid.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dato) || !/^\d{2}:\d{2}/.test(tid)) {
      besked.textContent = 'Vælg både dato og tid.';
      return;
    }
    const link = location.href.split('#')[0];
    const ics = lavIcs({
      titel: `Prøv Copilot: ${titel}`,
      beskrivelse: `Prompt at prøve:\n${prompt}\n\nØvebanen: ${link}`,
      dato, tid: tid.slice(0, 5),
    });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = h('a', { href: url, download: 'proev-copilot.ics' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    const [aa, mm, dd] = dato.split('-');
    besked.textContent = `Filen er hentet (${dd}.${mm}.${aa} kl. ${to(Number(tid.slice(0, 2)))}.${tid.slice(3, 5)}). Åbn den, og tryk Gem.`;
  }

  return h('section', { class: 'plan' },
    h('h2', { class: 'plan-titel' }, 'Hvornår gør du det?'),
    h('p', { class: 'plan-tekst' }, 'Vælg et tidspunkt. Så er det meget lettere at få gjort.'),
    h('div', { class: 'plan-chips', role: 'group', 'aria-label': 'Tidspunkt' }, chips),
    egen, saetning, hent, besked);
}
