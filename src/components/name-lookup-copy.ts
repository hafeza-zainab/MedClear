import type { LanguageCode } from "@/lib/languages";

export const nameLookupCopy: Record<LanguageCode, {
  title: string;
  intro: string;
  language: string;
  namesLabel: string;
  namesPlaceholder: string;
  submit: string;
  submitting: string;
  exactExample: string;
  typoExample: string;
  coverage: string;
  disclaimer: string;
  notRecognized: string;
  matchedAs: string;
  exactMethod: string;
  fuzzyMethod: string;
  ingredients: string;
  sharedHeading: string;
  sharedWarning: (ingredient: string) => string;
  noShared: string;
  incomplete: string;
  complete: string;
  generalInfo: string;
  invalid: string;
  disabled: string;
  requestFailed: string;
}> = {
  en: {
    title: "Name lookup (no photo needed)",
    intro: "Type two or more medicine names to see their active ingredients and any shared ingredient. General information only; this is not a safety check.",
    language: "Language",
    namesLabel: "Medicine names, one per line (2 to 6)",
    namesPlaceholder: "Tylenol Extra Strength Caplet\nTheraflu ExpressMax Severe Cold and Flu Caplets",
    submit: "Look up names",
    submitting: "Looking up names…",
    exactExample: "Exact-name example",
    typoExample: "One-letter typo example",
    coverage: "The dictionary is a sample of 3,000 US brand names plus their ingredient names, so many common names may not be recognized. An unrecognized name is unknown and does not indicate whether medicines can be taken together.",
    disclaimer: "MedClear gives general information only and never replaces a doctor or pharmacist.",
    notRecognized: "Not recognized. Check the label or ask your pharmacist.",
    matchedAs: "Matched as",
    exactMethod: "exact match",
    fuzzyMethod: "fuzzy match",
    ingredients: "Active ingredients",
    sharedHeading: "Shared ingredient",
    sharedWarning: (ingredient) => `A name lookup matched these entries. These names share the active ingredient ${ingredient}. Taking both may mean taking it twice. Ask your pharmacist.`,
    noShared: "No shared ingredient was found among the recognized names. This does not confirm that the medicines can be taken together. Interactions and other risks were not checked. Ask your pharmacist.",
    incomplete: "The duplicate check is incomplete because one or more names were not recognized.",
    complete: "The duplicate check compared the recognized names only.",
    generalInfo: "General information only; this is not a safety check.",
    invalid: "Enter 2 to 6 medicine names, each from 1 to 80 characters.",
    disabled: "Name lookup is disabled. Please ask your pharmacist.",
    requestFailed: "Name lookup could not be completed. Please ask your pharmacist.",
  },
  es: {
    title: "Consulta por nombre (sin foto)",
    intro: "Escribe dos o más nombres de medicamentos para ver sus principios activos y los que comparten. Solo información general; no es una revisión de seguridad.",
    language: "Idioma",
    namesLabel: "Nombres de medicamentos, uno por línea (de 2 a 6)",
    namesPlaceholder: "Tylenol Extra Strength Caplet\nTheraflu ExpressMax Severe Cold and Flu Caplets",
    submit: "Consultar nombres",
    submitting: "Consultando nombres…",
    exactExample: "Ejemplo con nombres exactos",
    typoExample: "Ejemplo con un error de una letra",
    coverage: "El diccionario es una muestra de 3.000 marcas de EE. UU. y sus ingredientes; por eso, es posible que no se reconozcan muchos nombres comunes. Un nombre no reconocido es desconocido y no indica si se pueden tomar juntos los medicamentos.",
    disclaimer: "MedClear ofrece solo información general y nunca sustituye a un médico o farmacéutico.",
    notRecognized: "No reconocido. Comprueba la etiqueta o consulta a tu farmacéutico.",
    matchedAs: "Coincidencia con",
    exactMethod: "coincidencia exacta",
    fuzzyMethod: "coincidencia aproximada",
    ingredients: "Principios activos",
    sharedHeading: "Principio activo compartido",
    sharedWarning: (ingredient) => `La consulta por nombre encontró coincidencias para estas entradas. Estos nombres comparten el principio activo ${ingredient}. Tomar ambos podría significar tomarlo dos veces. Consulta a tu farmacéutico.`,
    noShared: "No se encontró un principio activo compartido entre los nombres reconocidos. Esto no confirma que se puedan tomar juntos los medicamentos. No se comprobaron interacciones ni otros riesgos. Consulta a tu farmacéutico.",
    incomplete: "La comprobación de duplicados está incompleta porque no se reconocieron uno o más nombres.",
    complete: "La comprobación de duplicados comparó únicamente los nombres reconocidos.",
    generalInfo: "Solo información general; no es una revisión de seguridad.",
    invalid: "Introduce de 2 a 6 nombres de medicamentos, cada uno de 1 a 80 caracteres.",
    disabled: "La consulta por nombre está desactivada. Consulta a tu farmacéutico.",
    requestFailed: "No se pudo completar la consulta por nombre. Consulta a tu farmacéutico.",
  },
  fr: {
    title: "Recherche par nom (sans photo)",
    intro: "Saisissez au moins deux noms de médicaments pour voir leurs principes actifs et ceux qu’ils ont en commun. Information générale uniquement ; ceci n’est pas un contrôle de sécurité.",
    language: "Langue",
    namesLabel: "Noms des médicaments, un par ligne (de 2 à 6)",
    namesPlaceholder: "Tylenol Extra Strength Caplet\nTheraflu ExpressMax Severe Cold and Flu Caplets",
    submit: "Rechercher les noms",
    submitting: "Recherche des noms…",
    exactExample: "Exemple avec les noms exacts",
    typoExample: "Exemple avec une faute de frappe d’une lettre",
    coverage: "Le dictionnaire est un échantillon de 3 000 marques américaines et de leurs ingrédients ; de nombreux noms courants peuvent donc ne pas être reconnus. Un nom non reconnu reste inconnu et ne permet pas de conclure si les médicaments peuvent être pris ensemble.",
    disclaimer: "MedClear fournit uniquement des informations générales et ne remplace jamais un médecin ou un pharmacien.",
    notRecognized: "Nom non reconnu. Vérifiez l’étiquette ou demandez conseil à votre pharmacien.",
    matchedAs: "Correspond à",
    exactMethod: "correspondance exacte",
    fuzzyMethod: "correspondance approximative",
    ingredients: "Principes actifs",
    sharedHeading: "Principe actif commun",
    sharedWarning: (ingredient) => `La recherche par nom a trouvé des correspondances pour ces entrées. Ces noms ont le principe actif ${ingredient} en commun. Prendre les deux peut revenir à prendre ce principe actif deux fois. Demandez conseil à votre pharmacien.`,
    noShared: "Aucun principe actif commun n’a été trouvé parmi les noms reconnus. Cela ne confirme pas que les médicaments peuvent être pris ensemble. Les interactions et autres risques n’ont pas été vérifiés. Demandez conseil à votre pharmacien.",
    incomplete: "La vérification des doublons est incomplète, car au moins un nom n’a pas été reconnu.",
    complete: "La vérification des doublons a comparé uniquement les noms reconnus.",
    generalInfo: "Information générale uniquement ; ceci n’est pas un contrôle de sécurité.",
    invalid: "Saisissez de 2 à 6 noms de médicaments, chacun entre 1 et 80 caractères.",
    disabled: "La recherche par nom est désactivée. Demandez conseil à votre pharmacien.",
    requestFailed: "La recherche par nom n’a pas pu aboutir. Demandez conseil à votre pharmacien.",
  },
};

export function getNameLookupCopy(language: LanguageCode) {
  return nameLookupCopy[language];
}
