// Het adres dat de formulieren ontvangt en doormailt.
// Daar moet hosting/verstuur.php staan. Zonder dat bestand krijgen bezoekers een foutmelding met een e-maillink.
const VERZENDADRES = 'https://stukadoorsbedrijfdehaas.nl/verstuur.php';

const MAILADRES = 'willemdehaas17@gmail.com';
const MAX_FOTOS = 5;
const MAX_BYTES = 10 * 1024 * 1024;

{
  const menu = document.getElementById('menu');
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });

  const form = document.getElementById('offerte');
  const uit = document.getElementById('uit');
  const veld = naam => form.elements[naam];
  const knop = form.querySelector('button.knop');
  const fotoveld = form.querySelector('input[type=file]');
  let fotos = [];

  // Kies alvast het soort werk als iemand van een dienstenpagina komt
  const soort = {
    restauratie: 'Restauratie van stucwerk',
    repareren: 'Scheuren of gaten repareren',
    verwijderen: 'Oud stucwerk verwijderen',
    binnen: 'Nieuw stucwerk binnen',
    buiten: 'Nieuw stucwerk buiten'
  }[new URLSearchParams(location.search).get('werk')];
  if (soort) {
    const vakje = [...form.querySelectorAll('[name=werk][type=checkbox]')].find(v => v.value === soort);
    if (vakje) vakje.checked = true;
    else form.querySelector('select[name=werk]').value = soort;
  }

  function meld(tekst, fout, metMail) {
    uit.className = fout ? 'fout' : '';
    uit.textContent = tekst;
    if (!metMail) return;
    const a = document.createElement('a');
    a.href = mailLink();
    a.textContent = 'Zet mijn bericht in een e-mail';
    uit.append(' ', a);
  }

  function mailLink() {
    const d = new FormData(form);
    const regels = [
      ['Soort aanvraag', d.get('soort')], ['Naam', d.get('naam')], ['Plaats van het werk', d.get('plaats')],
      ['Telefoon', d.get('telefoon')], ['E-mail', d.get('email')], ['Soort werk', d.getAll('werk').join(', ')]
    ].filter(r => r[1]).map(r => r.join(': '));
    regels.push('', d.get('bericht'));
    if (fotos.length) regels.push('', '(Voeg uw foto\u2019s zelf toe als bijlage.)');
    return 'mailto:' + MAILADRES + '?subject=' + encodeURIComponent(d.get('soort') + ' via de website') +
      '&body=' + encodeURIComponent(regels.join('\r\n'));
  }

  // Verklein foto's in de browser: sneller versturen, en de locatie in de foto gaat niet mee
  async function verklein(bestand) {
    try {
      const beeld = await createImageBitmap(bestand);
      const schaal = Math.min(1, 1800 / Math.max(beeld.width, beeld.height));
      const doek = document.createElement('canvas');
      doek.width = Math.round(beeld.width * schaal);
      doek.height = Math.round(beeld.height * schaal);
      const ctx = doek.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, doek.width, doek.height);
      ctx.drawImage(beeld, 0, 0, doek.width, doek.height);
      const blob = await new Promise(klaar => doek.toBlob(klaar, 'image/jpeg', 0.82));
      return blob ? new File([blob], bestand.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : bestand;
    } catch {
      return bestand; // de browser kan dit type niet openen: stuur het origineel
    }
  }

  if (fotoveld) {
    const lijst = document.getElementById('fotolijst');
    const melding = document.getElementById('fotomelding');
    const toon = () => {
      lijst.replaceChildren(...fotos.map((foto, i) => {
        const li = document.createElement('li');
        const naam = document.createElement('span');
        const weg = document.createElement('button');
        naam.textContent = foto.name;
        weg.type = 'button';
        weg.textContent = 'Verwijderen';
        weg.setAttribute('aria-label', foto.name + ' verwijderen');
        weg.addEventListener('click', () => { fotos.splice(i, 1); melding.textContent = ''; toon(); fotoveld.focus(); });
        li.append(naam, weg);
        return li;
      }));
    };
    fotoveld.addEventListener('change', () => {
      const gekozen = [...fotoveld.files];
      const goed = gekozen.filter(f => f.type.startsWith('image/'));
      const teVeel = fotos.length + goed.length > MAX_FOTOS;
      fotos = [...fotos, ...goed].slice(0, MAX_FOTOS);
      fotoveld.value = '';
      melding.textContent = goed.length < gekozen.length ? 'U kunt alleen foto\u2019s toevoegen.'
        : teVeel ? `U kunt maximaal ${MAX_FOTOS} foto\u2019s meesturen. De rest is niet toegevoegd.` : '';
      toon();
    });
  }

  function controleer() {
    const tel = veld('telefoon'), mail = veld('email');
    const cijfers = tel.value.replace(/\D/g, '').length;
    tel.removeAttribute('aria-invalid');
    mail.removeAttribute('aria-invalid');
    let fout, bij;
    if (!tel.value.trim() && !mail.value.trim()) [fout, bij] = ['Vul uw telefoonnummer of e-mailadres in, dan kunnen wij u bereiken.', tel];
    else if (tel.value.trim() && cijfers < 10) [fout, bij] = ['Dit telefoonnummer is te kort. Controleer het nummer.', tel];
    else if (mail.value.trim() && !mail.checkValidity()) [fout, bij] = ['Dit e-mailadres klopt niet. Controleer het adres.', mail];
    if (!fout) return true;
    meld(fout, true);
    bij.setAttribute('aria-invalid', 'true');
    bij.focus();
    return false;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (knop.disabled || !controleer()) return;
    if (!VERZENDADRES) {
      meld('Dit formulier is nog niet aangesloten. Uw bericht is niet verstuurd.', true, true);
      return;
    }
    knop.disabled = true;
    meld('Bezig met versturen\u2026');
    try {
      const data = new FormData(form);
      const werk = data.getAll('werk').join(', ');
      data.delete('werk');
      data.append('werk', werk);
      const klein = await Promise.all(fotos.map(verklein));
      if (klein.reduce((som, f) => som + f.size, 0) > MAX_BYTES) {
        meld('De foto\u2019s zijn samen te groot. Verwijder er een of meer en probeer het opnieuw.', true);
        return;
      }
      klein.forEach(f => data.append('fotos[]', f, f.name));
      const antwoord = await fetch(VERZENDADRES, {
        method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(60000)
      });
      const uitslag = await antwoord.json();
      if (!antwoord.ok || !(uitslag.ok || uitslag.success)) throw new Error('niet verstuurd');
      const dank = document.createElement('div');
      dank.className = 'dank';
      dank.tabIndex = -1;
      dank.innerHTML = '<h2>Bedankt, uw bericht is verstuurd</h2><p>Wij nemen contact met u op via het telefoonnummer of e-mailadres dat u heeft ingevuld.</p>';
      form.replaceWith(dank);
      dank.focus({ preventScroll: true });
      dank.scrollIntoView({ block: 'center' });
    } catch {
      meld('Het is niet zeker dat uw bericht is aangekomen. Bel ons op 06 53 84 05 63 of stuur een e-mail.', true, true);
    } finally {
      knop.disabled = false;
    }
  });
}
