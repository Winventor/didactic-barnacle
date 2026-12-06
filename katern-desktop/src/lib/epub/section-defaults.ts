import {
  getBrand,
  SHARED_DEDICATION,
  type BrandId,
  type BrandTheme,
} from "./brands";
import type { OptionalSectionId } from "./options";

export type SectionDefaultsContext = {
  brandId: BrandId;
  title?: string;
  author?: string;
  year?: number | string;
  publicationId?: string;
  version?: string;
  isbn?: string;
  includeCrisisHelpline?: boolean;
  brand?: BrandTheme;
  /** Optional: ", in het bijzonder …" fragments */
  namesColleagues?: string;
  namesThinkers?: string;
  namesBook?: string;
  extraThanks?: string;
};

function brand(ctx: SectionDefaultsContext): BrandTheme {
  return ctx.brand ?? getBrand(ctx.brandId);
}

function authorLine(ctx: SectionDefaultsContext): string {
  return (ctx.author ?? "").trim() || brand(ctx).defaultAuthor;
}

function titleLine(ctx: SectionDefaultsContext): string {
  return (ctx.title ?? "").trim() || "dit boek";
}

function yearLine(ctx: SectionDefaultsContext): string {
  if (ctx.year != null && String(ctx.year).trim()) return String(ctx.year).trim();
  return String(new Date().getFullYear());
}

function optionalPhrase(value: string | undefined): string {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : "";
}

function contactLine(b: BrandTheme): string {
  return [b.website, b.email, b.phone].filter(Boolean).join(" · ");
}

function addressLine(b: BrandTheme): string {
  const cityLine = [b.addressPostalCode, b.addressCity].filter(Boolean).join(" ");
  return [b.addressStreet, cityLine].filter(Boolean).join(", ");
}

function crisisAppendix(ctx: SectionDefaultsContext): string {
  if (!ctx.includeCrisisHelpline) return "";
  if (ctx.brandId === "walda-zakelijk") {
    return "\n\nGaat het om ernstige klachten? Bespreek dit met uw huisarts of bedrijfsarts.";
  }
  return "\n\nDenkt u aan zelfdoding? Bel 113 (0800-0113) of uw huisarts; bij direct gevaar 112.";
}

function dedicationBlock(b: BrandTheme): string {
  return `Uitgegeven door ${b.name} — ${b.slogan}

${SHARED_DEDICATION}`;
}

function thanksTail(ctx: SectionDefaultsContext): {
  colleagues: string;
  thinkers: string;
  book: string;
  extra: string;
} {
  const colleagues = optionalPhrase(ctx.namesColleagues);
  const thinkers = optionalPhrase(ctx.namesThinkers);
  const book = optionalPhrase(ctx.namesBook);
  const extra = optionalPhrase(ctx.extraThanks);
  return {
    colleagues: colleagues ? ` ${colleagues}` : "",
    thinkers: thinkers ? ` ${thinkers}` : "",
    book: book ? ` ${book}` : "",
    extra: extra ? ` ${extra}` : "",
  };
}

function colophonBase(
  ctx: SectionDefaultsContext,
  disclaimer?: string,
): string {
  const b = brand(ctx);
  const title = titleLine(ctx);
  const author = authorLine(ctx);
  const year = yearLine(ctx);
  const address = addressLine(b);
  const contact = contactLine(b);
  const pub = (ctx.publicationId ?? "").trim();
  const isbn = (ctx.isbn ?? "").trim();
  const version = (ctx.version ?? "").trim();
  const idLine = [
    isbn ? `ISBN ${isbn}` : "",
    pub ? `Publicatienummer ${pub}` : "",
    version,
  ]
    .filter(Boolean)
    .join(" · ");

  const lines = [
    title,
    `Tekst: ${author}`,
    `Uitgegeven door ${b.name} — ${b.slogan}`,
    address || null,
    contact || null,
    `${b.name} is een handelsnaam van Walda Coaching VOF, KvK ${b.kvk}.`,
    `© ${year} ${b.name}. Alle rechten voorbehouden. Niets uit deze uitgave mag worden verveelvoudigd of openbaar gemaakt zonder voorafgaande schriftelijke toestemming van de uitgever.`,
    idLine || null,
    disclaimer || null,
  ].filter((line): line is string => Boolean(line && line.trim()));

  return lines.join("\n");
}

const COPY: Record<
  BrandId,
  Record<Exclude<OptionalSectionId, "dedication" | "colophon">, string>
> = {
  "walda-coaching": {
    foreword: `Mensen komen bij ons met een vraag, een dilemma of gewoon het gevoel dat het zo niet verder kan. Vaak hebben ze al veel geprobeerd. Dit boek is geschreven voor dat moment. Het geeft geen kant-en-klare oplossingen, maar helpt u te zien wat er speelt en welke keuzes er zijn. U bepaalt zelf wat u ermee doet. Wij schrijven vanuit wat we dagelijks in onze praktijk zien, zonder oordeel en met een nuchtere blik.`,
    afterword: `Misschien herkent u na het lezen meer dan u had verwacht. Of juist minder. Beide zijn waardevol. Inzicht is een begin; verder komen gaat vaak makkelijker met iemand die meekijkt. Wilt u daarover praten? Een kennismaking van een half uur is gratis en vrijblijvend. U vindt ons op {website}.`,
    aboutAuthor: `{auteur} is relatietherapeut, conflictprofessional en senior top level multidisciplinaire coach bij Walda Coaching in Hoogeveen. Hij heeft een achtergrond in psychologie en bedrijfskunde en werkt sinds 2015 met conflicten in relaties, gezinnen en families. Samen met Babette Walda leidt hij de praktijk, die sinds 2006 bestaat. Hij werkt no-nonsense en realistisch, met oog voor wat mensen beweegt.`,
    furtherReading: `- {website} — diensten, blogs en de online keuzehulp
- Relatiescan — instap bij vastlopen in de relatie
- Rijksoverheid.nl — ouderlijk gezag en scheiding (feitelijke informatie)
- Wetenschappelijke literatuur bij het thema van het boek (met volledige bronvermelding)`,
    acknowledgements: `Dit boek bestaat dankzij de mensen die ons hun verhaal toevertrouwden. Hun vragen en twijfels hebben ons denken gevormd; hun namen blijven, zoals het hoort, bij ons. Een bijzonder woord van dank aan Babette Walda. Zij ondersteunt zeer professioneel op alle vlakken en is de gastvrouw van onze praktijk. Dank ook aan onze collega-begeleiders{namen_collegas} en aan de vakgenoten en sparringpartners met wie wij ideeën scherp mochten stellen. Wij bouwen voort op het werk van denkers die ons inspireerden{namen_denkers}. Meelezers en redactie{namen_boek} maakten de tekst beter. Tot slot dank aan onze samenwerkingspartners.{extra_dank}`,
  },
  "walda-zakelijk": {
    foreword: `Leidinggevenden, teams en ondernemers lopen vaak vast op dezelfde punten: werkdruk, samenwerking, conflicten die blijven sluimeren. Dit boek is bedoeld om sneller te zien wat werkt en wat remt. Het is praktisch van opzet, met voorbeelden uit organisaties in het noorden en midden van het land. Gebruik het als werkboek: lees wat u nodig hebt en zet het om in een volgende stap.`,
    afterword: `Een boek geeft richting; de verandering zit in wat u morgen anders doet. Wilt u toetsen hoe dit in uw team of organisatie uitpakt? Een kennismaking van een half uur is vrijblijvend. Daarna kijken we samen of en hoe we u verder kunnen helpen. U vindt ons op {website}.`,
    aboutAuthor: `{auteur} is coach, trainer, conflictadviseur, conflictprofessional en senior top level coach bij Walda Zakelijk. Hij heeft een achtergrond in bedrijfskunde en psychologie en bekleedde eerder adviserende en managementfuncties bij overheid en bedrijfsleven. Sinds 2015 werkt hij met conflicten in organisaties. Management en HR van bedrijven, zorginstellingen, scholen en overheden schakelen hem in voor strategisch conflictadvies en een second opinion.`,
    furtherReading: `- {website} — diensten en trainingen
- Arboportaal.nl — psychosociale arbeidsbelasting en werkdruk
- Rijksoverheid.nl — verzuim en re-integratie (feitelijke informatie)
- Vakliteratuur over leiderschap en teamdynamiek (met bronvermelding)`,
    acknowledgements: `Dank aan de leidinggevenden, teams en ondernemers met wie we werkten. Hun vragen uit de praktijk staan aan de basis van dit boek. Een bijzonder woord van dank aan Babette Walda. Zij ondersteunt zeer professioneel op alle vlakken en is de gastvrouw van onze praktijk. Dank ook aan onze collega-begeleiders{namen_collegas} en aan de vakgenoten en sparringpartners met wie wij ideeën scherp mochten stellen. Wij bouwen voort op het werk van denkers die ons inspireerden{namen_denkers}. Meelezers en redactie{namen_boek} maakten de tekst beter. Tot slot dank aan onze samenwerkingspartners.{extra_dank}`,
  },
  "mediation-bureau-noord": {
    foreword: `Wie uit elkaar gaat of een conflict wil afronden, staat voor veel beslissingen tegelijk. Dit boek legt uit hoe mediation werkt, wat u kunt verwachten en waar u zelf over beslist. Het is geschreven vanuit onze eigen werkwijze: ruimte voor emoties, geen overhaaste besluiten en afspraken die werkbaar zijn voor alle betrokkenen. Ook voor kinderen.`,
    afterword: `Mediation vraagt iets van beide partijen: bereidheid om te praten en te luisteren, ook als dat moeilijk is. Wij bewaken het proces en de onpartijdigheid; de uitkomst is van u. Wilt u weten of mediation bij uw situatie past? Een kennismaking van een half uur is vrijblijvend. U vindt ons op {website}.`,
    aboutAuthor: `{auteur} is mediator en conflictprofessional bij Mediation Bureau Noord in Hoogeveen. Hij werkt sinds 2015 met conflicten en is sinds 2016 mediator: bij scheidingen, in families, in arbeidsrelaties en tussen ondernemers. Hij heeft een achtergrond in psychologie en bedrijfskunde. Hij werkt volgens het MfN-mediationreglement en omschrijft zijn stijl als doortastend, open en praktisch.`,
    furtherReading: `- {website} — werkwijze, mediationreglement en intakeformulier
- Rechtspraak.nl — scheiding, ouderschapsplan en procedures
- Juridisch Loket — gratis juridische informatie
- Rijksoverheid.nl — ouderlijk gezag en alimentatie (feitelijke informatie)`,
    acknowledgements: `Dank aan alle mensen die ons in een moeilijke periode hun vertrouwen gaven. Zij lieten zien dat ook na een conflict goede afspraken mogelijk zijn; wat zij ons vertelden, blijft binnen de mediation. Een bijzonder woord van dank aan Babette Walda. Zij ondersteunt zeer professioneel op alle vlakken en is de gastvrouw van onze praktijk. Dank ook aan onze collega-begeleiders{namen_collegas} en aan de vakgenoten en sparringpartners met wie wij ideeën scherp mochten stellen. Wij bouwen voort op het werk van denkers die ons inspireerden{namen_denkers}. Meelezers en redactie{namen_boek} maakten de tekst beter. Tot slot dank aan onze samenwerkingspartners.{extra_dank}`,
  },
  "vertrouwenspersoon-noord": {
    foreword: `Wie op het werk iets meemaakt wat niet klopt, weet vaak niet waar hij heen kan. Of twijfelt of het wel erg genoeg is. Dit boek is er voor die twijfel. Het legt uit wat een externe vertrouwenspersoon doet, wat er met uw verhaal gebeurt en welke stappen u kunt zetten. U houdt zelf de regie; er gebeurt niets zonder uw toestemming.`,
    afterword: `Praten helpt vaak al om te ordenen wat er is gebeurd. Een vertrouwenspersoon luistert, denkt mee en staat naast u; hij onderzoekt geen feiten en oordeelt niet. Wilt u een gesprek? Dat is vertrouwelijk. Wij vragen wel uw naam en contactgegevens, zodat we u kunnen bereiken. U vindt ons op {website}.`,
    aboutAuthor: `{auteur} is sinds 2018 externe vertrouwenspersoon bij Vertrouwenspersoon Noord. Hij werkt sinds 2015 met conflicten en heeft een achtergrond in psychologie en bedrijfskunde. Hij is aanspreekpunt bij ongewenst gedrag en integriteitsvragen voor bedrijven, stichtingen, verenigingen, sportclubs en scholen. Hij werkt volgens de gedragscode van de LVV. Bij een organisatie waar hij vertrouwenspersoon is, vervult hij geen andere rol.`,
    furtherReading: `- {website} — werkwijze en melden
- Huis voor Klokkenluiders — informatie over integriteit en misstanden
- Arboportaal.nl — ongewenste omgangsvormen en de rol van de werkgever
- Rijksoverheid.nl — Wet bescherming klokkenluiders (feitelijke informatie)`,
    acknowledgements: `Dank aan de melders die de stap durfden te zetten. Hun moed om te praten maakte dit boek mogelijk; wie zij zijn, blijft vertrouwelijk. Dank ook aan de organisaties die werk maken van een sociaal veilige werkplek. Een bijzonder woord van dank aan Babette Walda. Zij ondersteunt zeer professioneel op alle vlakken en is de gastvrouw van onze praktijk. Dank ook aan onze collega-begeleiders{namen_collegas} en aan de vakgenoten en sparringpartners met wie wij ideeën scherp mochten stellen. Wij bouwen voort op het werk van denkers die ons inspireerden{namen_denkers}. Meelezers en redactie{namen_boek} maakten de tekst beter. Tot slot dank aan onze samenwerkingspartners.{extra_dank}`,
  },
};

function fillTemplate(template: string, ctx: SectionDefaultsContext): string {
  const b = brand(ctx);
  const tail = thanksTail(ctx);
  return template
    .replaceAll("{website}", b.website)
    .replaceAll("{email}", b.email)
    .replaceAll("{telefoon}", b.phone)
    .replaceAll("{auteur}", authorLine(ctx))
    .replaceAll("{titel}", titleLine(ctx))
    .replaceAll("{handelsnaam}", b.name)
    .replaceAll("{slogan}", b.slogan)
    .replaceAll("{namen_collegas}", tail.colleagues)
    .replaceAll("{namen_denkers}", tail.thinkers)
    .replaceAll("{namen_boek}", tail.book)
    .replaceAll("{extra_dank}", tail.extra);
}

/**
 * Labelsjabloon per onderdeel (incl. verder lezen).
 * Opdracht = "Uitgegeven door [handelsnaam]"; dedicatie is vast voor alle labels.
 */
export function sectionTemplateText(
  id: OptionalSectionId,
  ctx: SectionDefaultsContext,
): string {
  const b = brand(ctx);

  switch (id) {
    case "dedication":
      return dedicationBlock(b);
    case "colophon": {
      const disclaimer =
        ctx.brandId === "walda-coaching"
          ? "Dit boek is met zorg samengesteld. Het vervangt geen persoonlijke begeleiding."
          : ctx.brandId === "mediation-bureau-noord"
            ? "Dit boek geeft algemene informatie en is geen juridisch advies."
            : undefined;
      return colophonBase(ctx, disclaimer);
    }
    case "afterword":
      return (
        fillTemplate(COPY[ctx.brandId].afterword, ctx) + crisisAppendix(ctx)
      );
    default:
      return fillTemplate(COPY[ctx.brandId][id], ctx);
  }
}

/**
 * Defaults at start: verder lezen blijft leeg tot de gebruiker invult of herstelt.
 */
export function defaultSectionText(
  id: OptionalSectionId,
  ctx: SectionDefaultsContext,
): string {
  if (id === "furtherReading") return "";
  return sectionTemplateText(id, ctx);
}

export function defaultSectionTexts(
  ctx: SectionDefaultsContext,
): Record<OptionalSectionId, string> {
  return {
    dedication: defaultSectionText("dedication", ctx),
    foreword: defaultSectionText("foreword", ctx),
    afterword: defaultSectionText("afterword", ctx),
    aboutAuthor: defaultSectionText("aboutAuthor", ctx),
    furtherReading: defaultSectionText("furtherReading", ctx),
    acknowledgements: defaultSectionText("acknowledgements", ctx),
    colophon: defaultSectionText("colophon", ctx),
  };
}
