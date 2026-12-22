// Fanerne øverst på forsiden, promptsamlingen og info-siden.

import { h, ikon } from './dom.js';

export function faner(aktiv, infoNavn) {
  const fane = (navn, href, id) => h('a', {
    class: 'fane' + (aktiv === id ? ' aktiv' : ''), href,
    'aria-current': aktiv === id ? 'page' : null,
  }, navn);
  return h('nav', { class: 'faner-top', 'aria-label': 'Sider' },
    h('p', { class: 'maerkevare' }, ikon('gnist'), 'Copilot på 5 minutter'),
    h('div', { class: 'faner' },
      fane('Lær Copilot', '#', 'laer'),
      fane('Prompts', '#prompts', 'prompts'),
      fane(infoNavn || 'Hvad får jeg?', '#premium', 'info')));
}
