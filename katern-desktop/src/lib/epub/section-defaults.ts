import { getBrand, type BrandId, type BrandTheme } from "./brands";
import type { OptionalSectionId } from "./options";

export type SectionDefaultsContext = {
  brandId: BrandId;
  title?: string;
  author?: string;
};

function brand(ctx: SectionDefaultsContext): BrandTheme {
  return getBrand(ctx.brandId);
}

function authorLine(ctx: SectionDefaultsContext): string {
  return (ctx.author ?? "").trim() || "de auteur";
}

function titleLine(ctx: SectionDefaultsContext): string {
  return (ctx.title ?? "").trim() || "dit boek";
}

/**
 * Editable default copy per section. Opdracht is always given by the handelsnaam.
 */
export function defaultSectionText(
  id: OptionalSectionId,
  ctx: SectionDefaultsContext,
): string {
  const b = brand(ctx);
  const title = titleLine(ctx);
  const author = authorLine(ctx);

  switch (id) {
    case "dedication":
      return `Dit boek is tot stand gekomen in opdracht van ${b.name}.

${b.name} biedt ${b.tagline.toLowerCase()}. Met deze uitgave willen we kennis, ervaring en praktische handvatten toegankelijk maken voor lezers die verder willen — privé, in hun werk of binnen hun organisatie.

Meer informatie: ${b.website}`;

    case "foreword":
      return `Voor je ligt ${title}.

Dit boek is bedoeld als rustig en praktisch startpunt. Je hoeft het niet in één keer uit te lezen. Lees wat past bij jouw vraag, markeer wat raakt, en neem de tijd om te oefenen met wat je tegenkomt.

De teksten zijn geschreven vanuit de praktijk van ${b.name}: helder, respectvol en gericht op wat werkt. Gebruik dit boek als spiegel, als naslag en als uitnodiging tot een volgend gesprek — met jezelf of met een professional.`;

    case "afterword":
      return `Je bent aan het einde van ${title} gekomen.

Als er één inzicht is blijven hangen, begin daar. Grote verandering begint vaak bij één kleine, concrete stap. Schrijf die stap op, deel hem desgewenst met iemand die je vertrouwt, en plan wanneer je hem zet.

Heb je behoefte aan begeleiding of een klankbord? Neem gerust contact op met ${b.name}. We denken graag mee over wat voor jou of jouw situatie passend is.`;

    case "aboutAuthor":
      return `${author} schrijft en werkt vanuit ${b.name}.

${b.name} staat voor ${b.tagline.toLowerCase()}. In het werk combineren we vakkennis met een persoonlijke, laagdrempelige benadering. Dit boek sluit aan bij die werkwijze: praktisch, integer en gericht op beweging vooruit.

Contact en meer over de praktijk: ${b.website}`;

    case "furtherReading":
      return `- Website van ${b.name}: ${b.website}
- Gerelateerde thema’s en diensten via de website van ${b.name}
- Eigen notities: wat wil je de komende week anders doen?
- Gesprek met een professional bij ${b.name} als je vastloopt of wilt verdiepen`;

    case "acknowledgements":
      return `Met dank aan iedereen die heeft meegedacht, meegelezen of ervaringen heeft gedeeld.

Dank ook aan de cliënten, collega’s en samenwerkingspartners van ${b.name}. Jullie vragen en feedback helpen om teksten scherp, menselijk en bruikbaar te houden.

Fouten of onduidelijkheden komen voor rekening van de redactie; suggesties zijn welkom.`;

    case "colophon":
      return `Titel: ${title}
Auteur: ${author}
Opdrachtgever / handelsnaam: ${b.name}
Website: ${b.website}

Vormgeving: Katern-sjabloon (vaste lay-out per handelsnaam)
Taal: Nederlands

Deze uitgave is bedoeld voor persoonlijk of professioneel gebruik. Niets uit deze uitgave mag zonder toestemming van ${b.name} commercieel worden hergebruikt, tenzij anders overeengekomen.`;

    default:
      return "";
  }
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
