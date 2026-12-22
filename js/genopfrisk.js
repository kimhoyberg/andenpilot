// "#genopfrisk": op til tre korte spørgsmål fra forløb, man allerede har klaret.
// Gentagelse med stigende mellemrum er den sikreste måde at huske det lærte på.

import { h, ikon } from './dom.js';
import { klarTilGentagelse, registrerGentagelse, antalGentagelser } from './lager.js';
import { alleForloeb } from './data.js';
import { redigerTilstand } from './forloeb.js';
import { quiz } from './komponenter/quiz.js';

export async function visGenopfrisk(rod) {
  document.title = 'Genopfrisk · Copilot på 5 minutter';
  const alle = await alleForloeb();
  const efterId = new Map(alle.map((f) => [f.id, f]));
  const emner = klarTilGentagelse(alle.map((f) => f.id), redigerTilstand())
    .slice(0, 3)
    .map(({ id }) => {
      const f = efterId.get(id);
      // Forløbets ekstra spørgsmål først, så det ikke er det samme som sidst
      const pulje = [...(f.genopfrisk || []), ...(f.trin || []).filter((t) => t.type === 'quiz')];
      return pulje.length ? { f, spm: pulje[antalGentagelser(id) % pulje.length] } : null;
    })
    .filter(Boolean);

  const scene = h('section', { class: 'scene' });
  const fremskridt = h('ol', { class: 'fremskridt', 'aria-hidden': 'true' }, emner.map(() => h('li')));
  const naesteKnap = h('button', { class: 'knap knap--primaer', type: 'button', disabled: true }, 'Næste', ikon('pil'));
  const bund = h('nav', { class: 'forloeb-bund', 'aria-label': 'Trin' }, naesteKnap);
  rod.replaceChildren(
    h('header', { class: 'forloeb-top' }, h('a', { class: 'luk', href: '#' }, ikon('tilbage'), 'Forsiden'), fremskridt),
    scene, bund);

  let nu = 0;
  let rigtige = 0;

  function slut() {
    bund.remove();
    [...fremskridt.children].forEach((li) => { li.className = 'gjort'; });
    const titel = h('h1', { class: 'scene-titel', tabindex: '-1' },
      emner.length ? `Du huskede ${rigtige} af ${emner.length}` : 'Intet at genopfriske lige nu');
    scene.replaceChildren(
      h('p', { class: 'etiket' }, 'Genopfrisk'),
      titel,
      h('p', { class: 'scene-tekst' }, emner.length
        ? (rigtige === emner.length ? 'Flot! Vi spørger igen om et stykke tid.' : 'Godt klaret. Dem, du missede, kommer igen i morgen.')
        : 'Kom tilbage om et par dage, når du har klaret et forløb.'),
      h('p', {}, h('a', { class: 'knap knap--primaer', href: '#' }, 'Til forsiden', ikon('pil'))));
    titel.focus({ preventScroll: true });
  }

  function vis() {
    if (nu >= emner.length) { slut(); return; }
    const { f, spm } = emner[nu];
    [...fremskridt.children].forEach((li, i) => { li.className = i < nu ? 'gjort' : i === nu ? 'nu' : ''; });
    naesteKnap.disabled = true;
    const titel = h('h1', { class: 'scene-titel', tabindex: '-1' }, spm.spoergsmaal);
    scene.replaceChildren(
      h('p', { class: 'etiket' }, `Genopfrisk · ${f.titel}`),
      titel,
      quiz({ ...spm, titel: '' }, {
        klar: (rigtig) => {
          if (rigtig) rigtige += 1;
          registrerGentagelse(f.id, rigtig);
          naesteKnap.disabled = false;
          naesteKnap.focus({ preventScroll: true });
        },
      }));
    window.scrollTo({ top: 0 });
    titel.focus({ preventScroll: true });
  }

  naesteKnap.addEventListener('click', () => { nu += 1; vis(); });
  vis();
}
