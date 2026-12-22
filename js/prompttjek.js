// Enkelt prompt-tjek uden AI: kigger efter de fire dele Hvad, Hvem, Format og Tone.
// Reglerne er bevidst large – det er en hjælp, ikke en karakter.

export const DELE = [
  { noegle: 'hvad', navn: 'Hvad', tip: 'Skriv, hvad Copilot skal gøre, fx "Skriv et svar …" eller "Opsummer …".' },
  { noegle: 'hvem', navn: 'Hvem', tip: 'Skriv, hvem det handler om eller er til, fx "til en kunde" eller "jeg har ikke fulgt med".' },
  { noegle: 'format', navn: 'Format', tip: 'Skriv, hvordan svaret skal se ud, fx "i punktform" eller "højst fem linjer".' },
  { noegle: 'tone', navn: 'Tone', tip: 'Skriv, hvordan det skal lyde, fx "venligt" eller "i et enkelt sprog".' },
];

const MOENSTRE = {
  hvad: /(^|[^a-zæøå])(skriv|lav|opsummer|opsummér|forklar|giv|find|vis|gør|ret|omskriv|sammenlign|foreslå|hjælp|svar|oversæt|list|forbered|udarbejd|tjek|saml|fortæl|hvad|hvordan|hvilke|hvilken|hvem|hvornår|hvor)(?![a-zæøå])/,
  hvem: /(kunde|kolleg|chef|leder|ledelse|team|medarbejder|modtager|nyansat|borger|leverandør|afdeling|deltager|gæst|publikum|firma|bestyrelse|jeg (er|har|skal|vil|kan|ved)|\bmig\b|\bmit\b|\bmin\b|\bmine\b|\bvi\b|\bvores\b|\bhan\b|\bhun\b|\bhende\b|\bham\b|\bde er\b|\btil (mette|jonas|aisha|peter|kirsten)\b)/,
  format: /(punkt|liste|tabel|\bkort\b|\bkorte\b|linje|sætning|overskrift|slide|side\b|højst|maks|mindst|afsnit|trin|oversigt|skema|dagsorden|\b\d+\s*(ord|minutter)\b)/,
  tone: /(venlig|rolig|professionel|uformel|formel|høflig|enkel|simpel|uden fagudtryk|positiv|direkte|varm|neutral|saglig|imødekommende|tone|sprog|stil\b|nemt at forstå|let at forstå|afslappet|kortfattet|undskyld)/,
};

export function tjekPrompt(tekst) {
  const t = ' ' + String(tekst || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  const ord = t.trim() ? t.trim().split(' ').length : 0;
  const dele = {};
  for (const { noegle } of DELE) dele[noegle] = MOENSTRE[noegle].test(t);
  // Et enkelt ord er ikke en opgave
  if (ord < 3) dele.hvad = false;
  return { dele, antal: Object.values(dele).filter(Boolean).length, ord };
}

/** Det vigtigste, der mangler – eller null, hvis alt er med. */
export const naesteTip = (resultat) => DELE.find((d) => !resultat.dele[d.noegle]) || null;
