# Website Stukadoorsbedrijf de Haas

Voorbeeld van de vernieuwde website.

- `index.html`: homepage
- `specialisme.html`: Specialisme
- `diensten/`: overzicht, stucwerk herstellen (restauratie), repareren en verwijderen
- `stucwerk-binnen.html` en `stucwerk-buiten.html`: nieuw stucwerk en gevels
- `projecten/`: overzicht en zeventien projecten
- `over-de-haas.html`, `in-de-media.html`, `contact.html`, `privacy-cookies.html`
- `404.html`: de pagina die bezoekers zien als een adres niet bestaat
- `artikelen/`: het artikel uit Mebest (pdf)
- `js/formulier.js`: de werking van beide formulieren
- `hosting/verstuur.php`: mailt aanvragen door, voor op de eigen hosting (werkt niet op GitHub)
- `hosting/htaccess.txt`: doorverwijzingen van alle oude adressen, voor op de eigen hosting (werkt niet op GitHub)
- `css/stijl.css`: de vormgeving van alle pagina's
- `img/`: foto's en logo's
- `fonts/`: het lettertype Public Sans

Bekijken: open `index.html` in een browser. Er is geen installatie nodig.

## Voordat dit de echte website wordt

- De formulieren werken pas als `verstuur.php` op de hosting staat. Aansluiten via de eigen hosting:
  1. Controleer bovenaan `hosting/verstuur.php` het adres waarop aanvragen binnenkomen.
  2. Zet `verstuur.php` in de hoofdmap van de hosting van stukadoorsbedrijfdehaas.nl.
  3. Verstuur een offerte en een vraag, ook met foto's en vanaf een telefoon. Kijk ook in de spam.
- Haal in alle pagina's behalve `404.html` de regel met `noindex` weg, anders toont Google de site niet.
- Zet `hosting/htaccess.txt` als `.htaccess` in de hoofdmap van de hosting. Pas doen op de dag van de overstap, want het vervangt de instellingen van WordPress. Controleer daarna een paar oude adressen, zoals `/kildonkse-molen` en `/services/stucwerk-herstellen`.
- Laat de privacytekst nakijken en bevestigen: de bewaartermijn van een jaar en het gebruik van Gmail. Pas de tekst aan als er bezoekcijfers, een kaart of een ingesloten video bij komt.
- Laat huisnummer, KVK-nummer, werkgebied en teksten bevestigen door de eigenaar.
