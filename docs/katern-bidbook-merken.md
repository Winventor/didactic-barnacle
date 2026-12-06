# Katern — merkkleuren & tekstprompt (bidbook)

Versie voor opslag in het bidbook / huisstijlmap. Bron in code: `src/lib/epub/brands.ts`.

## Merkkleuren (EPUB-huisstijl)

Gebruik deze HEX-waarden als vast referentiekader. Accent = primaire merkkleur in cover, logo-vlak en accentregels. Soft = lichte achtergrondtint. Ink = leestekst. Paper = pagina-achtergrond. Rule = dunne scheidingslijn.

| Handelsnaam | Accent | Soft | Ink | Paper | Rule | Herkomst |
| --- | --- | --- | --- | --- | --- | --- |
| **Walda Coaching** | `#4692E5` | `#EAF3FC` | `#494949` | `#FCFCFC` | `#D5E4F5` | Live Elementor-kit waldacoaching.nl (secondary) |
| **Walda Zakelijk** | `#6E5A8C` | `#F1EDF5` | `#3D3648` | `#FCFBFD` | `#DDD5E6` | Gekozen paarsrichting (geen publieke kit) |
| **Mediation Bureau Noord** | `#14878B` | `#EBF5F6` | `#494949` | `#FBFCFA` | `#CDE3E4` | Live Elementor-kit mediationbureaunoord.nl |
| **Vertrouwenspersoon Noord** | `#9B6B54` | `#F6EEE9` | `#43352F` | `#FCFAF8` | `#E6D7CE` | Warme clay; bewust afwijkend van blauw/paars/teal |

### Taglines (huidige defaults)

| Handelsnaam | Tagline |
| --- | --- |
| Walda Coaching | Persoonlijke groei en begeleiding |
| Walda Zakelijk | Zakelijke ontwikkeling en leiderschap |
| Mediation Bureau Noord | Conflictbemiddeling met rust en helderheid |
| Vertrouwenspersoon Noord | Vertrouwelijke steun en integriteit |

### Websites (huidige defaults in code)

| Handelsnaam | Website |
| --- | --- |
| Walda Coaching | https://waldacoaching.nl |
| Walda Zakelijk | https://waldacoaching.nl |
| Mediation Bureau Noord | https://mediationbureaunoord.nl |
| Vertrouwenspersoon Noord | https://waldacoaching.nl *(nog te bevestigen)* |

---

## Prompt voor een andere AI (copy-paste)

Plak onderstaande prompt in een andere AI (met browsen/zoeken). Plak daarna het antwoord terug in het Katern-gesprek.

```
Je helpt bij vaste standaardteksten voor e-books (EPUB) van vier Nederlandse handelsnamen:

1. Walda Coaching — https://waldacoaching.nl
2. Walda Zakelijk — (zelfde praktijk/familie als Walda Coaching; zoek of er een aparte pagina/site is)
3. Mediation Bureau Noord — https://mediationbureaunoord.nl
4. Vertrouwenspersoon Noord — zoek de juiste officiële website/URL en contactgegevens

Doel: feiten en toon ophalen zodat we standaardteksten kunnen schrijven voor:
- opdracht (opdrachtgever = de handelsnaam)
- voorwoord
- nawoord
- over de auteur
- verder lezen / bronnen
- dankwoord
- colofon

Zoek op de sites (About, Over mij, Diensten, Contact, Colofon, LinkedIn indien publiek) en beantwoord strikt per vraag. Markeer wat je zeker weet vs. wat een aanname is. Als iets niet te vinden is: schrijf "ONBEKEND".

Antwoord in het Nederlands, in dit vaste format:

### A. Feiten per handelsnaam
Voor elke handelsnaam:
- Officiële naam zoals op de site
- Website-URL
- Regio / werkgebied
- Kernactiviteiten (max 5 bullets)
- Toon van de site (formeel / warm / zakelijk / nuchter) + 3 voorbeeldzinnen of kernwoorden van de site
- Contactvorm die ze zelf noemen (mail, bel, intake, …)

### B. Auteur
1. Wie is de (hoofd)auteur/praktijkhouder? Volledige naam zoals publiek gebruikt.
2. Is één auteursnaam genoeg voor alle vier merken, of moet de byline per handelsnaam anders?
3. Welke publieke feiten mogen in “Over de auteur”? (opleiding, registraties, specialisaties, regio, jaren ervaring)
4. Wat moet er juist níet in (privacy, medische claims, garanties)?

### C. Tekstkeuzes (concrete aanbeveling per punt)
1. Opdracht: alleen “in opdracht van [handelsnaam]”, of ook ruimte voor een persoonlijke dedicatie (“Voor …”)?
2. Voorwoord: formeel, warm, of per merk verschillend? Geef per merk 1 zin toonrichting.
3. Nawoord: altijd CTA naar contact/website, of soms alleen reflectie zonder werving? Advies + voorbeeldzin.
4. Verder lezen: alleen eigen site/diensten, of ook externe bronnen? Zo ja: welke types?
5. Dankwoord: anoniem (“cliënten, collega’s, partners”) of vaste namen? Advies.
6. Colofon: copyright op persoonsnaam, handelsnaam, of beide? Jaar vast of huidig jaar?
7. VPN-toon: mogen woorden als “vertrouwelijk / veilig / integer” expliciet, of sober zonder die woorden?

### D. Conceptstandaardteksten (kort)
Schrijf voor ELKE handelsnaam een korte conceptversie (max ~80 woorden per blok) van:
1. Opdracht
2. Voorwoord
3. Nawoord
4. Over de auteur
5. Verder lezen (bulletlijst)
6. Dankwoord
7. Colofon (met placeholders {titel} {auteur} {jaar})

Houd de teksten rustig, professioneel Nederlands, geen marketinghype, geen medische beloftes.

### E. Bronnen
Lijst de geraadpleegde URL’s.
```

---

## Na terugkomst

Plak het AI-antwoord terug in het Katern-gesprek. Dan worden `section-defaults.ts` en eventueel websites/taglines in `brands.ts` bijgewerkt.
