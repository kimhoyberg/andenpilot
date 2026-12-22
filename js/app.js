// Navigation. Siden skifter visning via adressen:
//   (ingen #)     → "Lær Copilot" (forsiden)
//   #prompts      → promptsamlingen
//   #premium      → "Hvad får jeg?" (indhold/premium.json)
//   #genopfrisk   → korte spørgsmål fra klarede forløb
//   #<id>         → forløbet i forloeb/<id>.json, fx #teams-referat

import { h } from './dom.js';
import { erFaerdig, samletMinutter } from './lager.js';
import { hentJson, hentForloeb, alleForloeb, passer } from './data.js';
import { visForloeb, forberedForloeb } from './forloeb.js';
import { visForside } from './forside.js';
import { visGenopfrisk } from './genopfrisk.js';
import { visPrompts } from './prompts.js';
import { infoSide } from './info.js';
import { faner } from './faner.js';

const rod = document.getElementById('app');

function fejlside(tekst) {
  rod.replaceChildren(
    h('div', { class: 'fejlside' },
      h('h1', {}, 'Ups – noget gik galt'),
      h('p', {}, tekst),
      h('p', {}, h('a', { href: '#' }, 'Til forsiden'))));
}

async function visInfo() {
  const [info, liste] = await Promise.all([hentJson('indhold/premium.json'), alleForloeb()]);
  document.title = `${info.fane || 'Hvad får jeg?'} · Copilot på 5 minutter`;
  rod.replaceChildren(
    faner('info', info.fane),
    ...infoSide(info, new Map(liste.map((f) => [f.id, f]))));
}

async function visEtForloeb(id) {
  const forloeb = await forberedForloeb({ ...(await hentForloeb(id)), id });
  let liste = [];
  try { liste = await alleForloeb(); } catch { liste = [forloeb]; }
  const ids = liste.map((f) => f.id);
  // Det næste forløb, man ikke har klaret – i rækkefølgen fra oversigten, efter dette
  const naesteForloeb = () => {
    const i = ids.indexOf(id);
    const raekkefoelge = [...liste.slice(i + 1), ...liste.slice(0, Math.max(0, i))];
    return raekkefoelge.find((f) => passer(f) && !erFaerdig(f.id)) || null;
  };
  visForloeb(rod, forloeb, { samletMinutter: () => samletMinutter(ids), naesteForloeb });
}

let nummer = 0; // hver navigation får et nummer, så en langsom gammel ikke overskriver en ny

async function rute() {
  const mit = ++nummer;
  const m = (location.hash || '').match(/^#(?:\/forloeb\/)?([\w-]+)$/);
  const side = m ? m[1] : '';
  try {
    if (side === 'premium') await visInfo();
    else if (side === 'prompts') await visPrompts(rod);
    else if (side === 'genopfrisk') await visGenopfrisk(rod);
    else if (side) await visEtForloeb(side);
    else await visForside(rod);
    if (mit === nummer) window.scrollTo({ top: 0 });
  } catch (e) {
    console.error(e);
    fejlside(location.protocol === 'file:'
      ? 'Siden skal åbnes via en webserver (fx GitHub Pages) – ikke direkte som fil. Se README.'
      : 'Siden kunne ikke hentes. Prøv at genindlæse.');
  }
}

window.addEventListener('hashchange', rute);
rute();
