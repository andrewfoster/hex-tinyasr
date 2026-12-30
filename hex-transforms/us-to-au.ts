// Fast, zero-dependency US English -> Australian English spelling converter.
// Follows Australian English conventions (Macquarie / Australian Government Style Manual):
// - Keeps "program", "artifact", and "dialog" (standard in AU / tech usage)
// - Skips code spans, URLs, flags (--color), identifiers with _/.//, and camelCase (backgroundColor)
// - Preserves original word capitalisation (lower, Title, UPPER)

const DICT: Map<string, string> = new Map()

function add(us: string, au: string): void {
  DICT.set(us, au)
}

function addPairs(pairs: readonly (readonly [string, string])[]): void {
  for (const [us, au] of pairs) {
    DICT.set(us, au)
  }
}

// -ize -> -ise (safe explicit stems so words like size/prize/seize/capsize are never touched)
const IZE_STEMS: readonly string[] = [
  "accessor", "actual", "aggrand", "agon", "alphabet", "amort", "anatom", "anesthet",
  "anglic", "animal", "anonym", "antagon", "antholog", "apolog", "apotheos", "appet",
  "aromat", "atom", "author", "automat", "bapt", "bastard", "brutal", "bureaucrat",
  "burglar", "canon", "capital", "caramel", "carbon", "categor", "catholic", "cauter",
  "central", "character", "christian", "civil", "climat", "cogn", "colon", "commercial",
  "compartmental", "component", "computer", "conceptual", "concret", "container",
  "contextual", "criminal", "critic", "crystall", "custom", "daemon", "deauthor",
  "decentral", "decolon", "decontextual", "deemphas", "defamiliar", "dehuman",
  "deindustrial", "delegitim", "demagnet", "dematerial", "demilitar", "demobil",
  "democrat", "demon", "demoral", "denational", "denormal", "deodor", "depersonal",
  "depolar", "depolitic", "depressur", "depriorit", "deregular", "desalin", "desensit",
  "deserial", "destabil", "desynchron", "detox", "deurban", "devital", "diabol",
  "dichotom", "digit", "disorgan", "docker", "dogmat", "dramat", "econom", "editorial",
  "empath", "emphas", "energ", "epitom", "equal", "eternal", "ethereal", "eulog",
  "euphem", "european", "evangel", "extempor", "external", "familiar", "fanatic",
  "fantas", "federal", "femin", "fertil", "fetish", "fictional", "final", "fluid",
  "focal", "formal", "formula", "fossil", "fractional", "fratern", "galvan", "general",
  "ghetto", "glamor", "global", "gospel", "harmon", "hellen", "homogen", "hospital",
  "human", "hybrid", "hypnot", "hypothes", "ideal", "idol", "immobil", "immortal",
  "immun", "incentiv", "individual", "industrial", "initial", "institutional",
  "instrumental", "intellectual", "internal", "international", "ion", "iron", "islam",
  "italic", "item", "jeopard", "journal", "juda", "legal", "legitim", "lexical",
  "liberal", "linear", "lion", "liquid", "literal", "local", "magnet", "marginal",
  "martyr", "masculin", "material", "mathemat", "maxim", "mechan", "medical", "memo",
  "memor", "memorial", "merchand", "mesmer", "metabol", "metaphor", "militar", "mineral",
  "miniatur", "minim", "mischaracter", "mobil", "modern", "modular", "moistur", "monet",
  "monopol", "monumental", "moral", "motor", "mutual", "mytholog", "nasal", "national",
  "natural", "nebul", "neutral", "normal", "notar", "novel", "object", "operational",
  "optim", "organ", "ostrac", "overemphas", "overgeneral", "overoptim", "overorgan",
  "overutil", "oxid", "oxygen", "pagan", "palatal", "parallel", "parameter", "parametr",
  "particular", "pasteur", "patron", "pauper", "penal", "personal", "philosoph",
  "plagiar", "plural", "polar", "politic", "polymer", "popular", "pressur", "priorit",
  "privat", "professional", "propagand", "proselyt", "proverbial", "pseudonym",
  "public", "pulver", "quant", "radical", "random", "rational", "real", "reauthor",
  "recogn", "recolon", "recontextual", "reemphas", "regular", "reinitial", "reorgan",
  "repriorit", "resynchron", "revital", "revolution", "rhapsod", "ritual", "roman",
  "romantic", "rubber", "rural", "sacral", "sanit", "satir", "scandal", "schemat",
  "scrutin", "secular", "sensational", "sensit", "sentimental", "serial", "sexual",
  "signal", "singular", "social", "solemn", "soliloqu", "special", "spiritual", "stabil",
  "standard", "steril", "stigmat", "styl", "subsid", "summar", "symbol", "sympath",
  "synchron", "synthes", "systemat", "tantal", "tempor", "tender", "terror", "theor",
  "thermal", "token", "total", "tranquil", "traumat", "trivial", "tyrann", "unauthor",
  "uncategor", "underutil", "unfamiliar", "unfinal", "unharmon", "unhospital", "unhuman",
  "unimmun", "unindustrial", "uninitial", "unitalic", "unlegal", "unlocal", "unmagnet",
  "unmechan", "unmemor", "unmobil", "unmodern", "unmonet", "unnormal", "unoptim",
  "unorgan", "unoxid", "unpasteur", "unpenal", "unpolar", "unpressur", "unprivat",
  "unpublic", "unquant", "unrecogn", "unregular", "unsanit", "unsecular", "unserial",
  "unspecial", "unstandard", "unsteril", "unstyl", "unsubsid", "unsynchron", "unurban",
  "unvector", "urban", "util", "valor", "vandal", "vapor", "vector", "verbal", "victim",
  "visual", "vital", "vocal", "vulcan", "vulgar", "weapon", "western", "winter", "woman",
]

for (const stem of IZE_STEMS) {
  const auStem = stem === "anesthet" ? "anaesthet" : stem === "tranquil" ? "tranquill" : stem
  add(`${stem}ize`, `${auStem}ise`)
  add(`${stem}izes`, `${auStem}ises`)
  add(`${stem}ized`, `${auStem}ised`)
  add(`${stem}izing`, `${auStem}ising`)
  add(`${stem}izer`, `${auStem}iser`)
  add(`${stem}izers`, `${auStem}isers`)
  add(`${stem}ization`, `${auStem}isation`)
  add(`${stem}izations`, `${auStem}isations`)
  add(`${stem}izable`, `${auStem}isable`)
  add(`${stem}izability`, `${auStem}isability`)
}

// -yze -> -yse
const YZE_STEMS: readonly string[] = [
  "anal", "breathal", "catal", "dial", "electrol", "hydrol",
  "overanal", "paral", "psychoanal", "reanal", "unanal",
]

for (const stem of YZE_STEMS) {
  add(`${stem}yze`, `${stem}yse`)
  add(`${stem}yzes`, `${stem}yses`)
  add(`${stem}yzed`, `${stem}ysed`)
  add(`${stem}yzing`, `${stem}ysing`)
  add(`${stem}yzer`, `${stem}yser`)
  add(`${stem}yzers`, `${stem}ysers`)
}

// -or -> -our
const OUR_STEMS: readonly string[] = [
  "arbor", "ardor", "armor", "behavior", "candor", "clamor", "color", "demeanor",
  "disfavor", "dishonor", "endeavor", "favor", "fervor", "flavor", "glamor", "harbor",
  "honor", "humor", "labor", "misbehavior", "multicolor", "neighbor", "odor", "parlor",
  "rancor", "rigor", "rumor", "savior", "savor", "splendor", "succor", "tumor", "valor",
  "vapor", "vigor", "watercolor", "belabor", "discolor", "recolor", "enamor",
]

for (const stem of OUR_STEMS) {
  const au = `${stem.slice(0, -2)}our`
  add(stem, au)
  add(`${stem}s`, `${au}s`)
  add(`${stem}ed`, `${au}ed`)
  add(`${stem}ing`, `${au}ing`)
  add(`${stem}er`, `${au}er`)
  add(`${stem}ers`, `${au}ers`)
  add(`${stem}ful`, `${au}ful`)
  add(`${stem}fully`, `${au}fully`)
  add(`${stem}less`, `${au}less`)
  add(`${stem}able`, `${au}able`)
  add(`${stem}ably`, `${au}ably`)
}

addPairs([
  ["behavioral", "behavioural"],
  ["behaviorally", "behaviourally"],
  ["behaviorism", "behaviourism"],
  ["behaviorist", "behaviourist"],
  ["coloration", "colouration"],
  ["favorite", "favourite"],
  ["favorites", "favourites"],
  ["favoritism", "favouritism"],
  ["unfavorable", "unfavourable"],
  ["unfavorably", "unfavourably"],
  ["uncolored", "uncoloured"],
  ["unflavored", "unflavoured"],
  ["unhonored", "unhonoured"],
  ["unarmored", "unarmoured"],
  ["armory", "armoury"],
  ["armories", "armouries"],
  ["neighborhood", "neighbourhood"],
  ["neighborhoods", "neighbourhoods"],
  ["neighborly", "neighbourly"],
  ["unneighborly", "unneighbourly"],
  ["flavorings", "flavourings"],
  ["dishonorable", "dishonourable"],
  ["dishonorably", "dishonourably"],
  ["off-color", "off-colour"],
  ["multi-color", "multi-colour"],
  ["multi-colored", "multi-coloured"],
  ["well-favored", "well-favoured"],
])

// -er -> -re
addPairs([
  ["center", "centre"],
  ["centers", "centres"],
  ["centered", "centred"],
  ["centering", "centring"],
  ["centerpiece", "centrepiece"],
  ["centerpieces", "centrepieces"],
  ["epicenter", "epicentre"],
  ["epicenters", "epicentres"],
  ["recenter", "recentre"],
  ["recentered", "recentred"],
  ["recentering", "recentring"],
  ["theater", "theatre"],
  ["theaters", "theatres"],
  ["amphitheater", "amphitheatre"],
  ["amphitheaters", "amphitheatres"],
  ["kilometer", "kilometre"],
  ["kilometers", "kilometres"],
  ["centimeter", "centimetre"],
  ["centimeters", "centimetres"],
  ["millimeter", "millimetre"],
  ["millimeters", "millimetres"],
  ["micrometer", "micrometre"],
  ["micrometers", "micrometres"],
  ["nanometer", "nanometre"],
  ["nanometers", "nanometres"],
  ["liter", "litre"],
  ["liters", "litres"],
  ["milliliter", "millilitre"],
  ["milliliters", "millilitres"],
  ["centiliter", "centilitre"],
  ["centiliters", "centilitres"],
  ["deciliter", "decilitre"],
  ["deciliters", "decilitres"],
  ["fiber", "fibre"],
  ["fibers", "fibres"],
  ["fiberglass", "fibreglass"],
  ["microfiber", "microfibre"],
  ["nanofiber", "nanofibre"],
  ["caliber", "calibre"],
  ["calibers", "calibres"],
  ["somber", "sombre"],
  ["somberly", "sombrely"],
  ["saber", "sabre"],
  ["sabers", "sabres"],
  ["specter", "spectre"],
  ["specters", "spectres"],
  ["luster", "lustre"],
  ["lustrous", "lustrous"],
  ["meager", "meagre"],
  ["meagerly", "meagrely"],
  ["ocher", "ochre"],
  ["miter", "mitre"],
  ["niter", "nitre"],
  ["reconnoiter", "reconnoitre"],
  ["reconnoitered", "reconnoitred"],
  ["reconnoitering", "reconnoitring"],
  ["maneuver", "manoeuvre"],
  ["maneuvers", "manoeuvres"],
  ["maneuvered", "manoeuvred"],
  ["maneuvering", "manoeuvring"],
  ["maneuverable", "manoeuvrable"],
  ["maneuverability", "manoeuvrability"],
])

// Doubled -l- before vowel suffixes
const DOUBLE_L_STEMS: readonly string[] = [
  "barrel", "bevel", "cancel", "channel", "chisel", "counsel", "dishevel", "duel",
  "equal", "fuel", "funnel", "gravel", "grovel", "initial", "jewel", "label", "level",
  "marshal", "marvel", "medal", "mislabel", "model", "panel", "pedal", "pencil",
  "quarrel", "refuel", "relabel", "remodel", "revel", "rival", "shovel", "signal",
  "snivel", "spiral", "stencil", "swivel", "total", "towel", "travel", "tunnel",
  "unravel", "yodel",
]

for (const stem of DOUBLE_L_STEMS) {
  add(`${stem}ed`, `${stem}led`)
  add(`${stem}ing`, `${stem}ling`)
  add(`${stem}er`, `${stem}ler`)
  add(`${stem}ers`, `${stem}lers`)
}

addPairs([
  ["counselor", "counsellor"],
  ["counselors", "counsellors"],
  ["marvelous", "marvellous"],
  ["marvelously", "marvellously"],
  ["medalist", "medallist"],
  ["medalists", "medallists"],
  ["panelist", "panellist"],
  ["panelists", "panellists"],
  ["jewelry", "jewellery"],
  ["woolen", "woollen"],
  ["woolens", "woollens"],
  ["tranquility", "tranquillity"],
  ["unlabeled", "unlabelled"],
  ["unrivaled", "unrivalled"],
  ["unequaled", "unequalled"],
  ["untrammeled", "untrammelled"],
  ["unpaneled", "unpanelled"],
  ["enroll", "enrol"],
  ["enrolls", "enrols"],
  ["enrollment", "enrolment"],
  ["enrollments", "enrolments"],
  ["fulfill", "fulfil"],
  ["fulfills", "fulfils"],
  ["fulfillment", "fulfilment"],
  ["skillful", "skilful"],
  ["skillfully", "skilfully"],
  ["skillfulness", "skilfulness"],
  ["willful", "wilful"],
  ["willfully", "wilfully"],
  ["willfulness", "wilfulness"],
  ["distill", "distil"],
  ["distills", "distils"],
  ["instill", "instil"],
  ["instills", "instils"],
  ["appall", "appal"],
  ["appalls", "appals"],
  ["enthrall", "enthral"],
  ["enthralls", "enthrals"],
])

// -se -> -ce, -og -> -ogue, ae/oe, and misc standard Australian English spellings
addPairs([
  ["defense", "defence"],
  ["defenses", "defences"],
  ["offense", "offence"],
  ["offenses", "offences"],
  ["pretense", "pretence"],
  ["pretenses", "pretences"],
  ["catalog", "catalogue"],
  ["catalogs", "catalogues"],
  ["cataloged", "catalogued"],
  ["cataloging", "cataloguing"],
  ["monolog", "monologue"],
  ["monologs", "monologues"],
  ["epilog", "epilogue"],
  ["epilogs", "epilogues"],
  ["prolog", "prologue"],
  ["prologs", "prologues"],
  ["travelog", "travelogue"],
  ["travelogs", "travelogues"],
  ["demagog", "demagogue"],
  ["demagogs", "demagogues"],
  ["pedagog", "pedagogue"],
  ["pedagogs", "pedagogues"],
  ["synagog", "synagogue"],
  ["synagogs", "synagogues"],
  ["gray", "grey"],
  ["grays", "greys"],
  ["grayed", "greyed"],
  ["graying", "greying"],
  ["grayer", "greyer"],
  ["grayest", "greyest"],
  ["grayish", "greyish"],
  ["grayscale", "greyscale"],
  ["aging", "ageing"],
  ["acknowledgment", "acknowledgement"],
  ["acknowledgments", "acknowledgements"],
  ["mold", "mould"],
  ["molds", "moulds"],
  ["molded", "moulded"],
  ["molding", "moulding"],
  ["moldings", "mouldings"],
  ["moldy", "mouldy"],
  ["molt", "moult"],
  ["molts", "moults"],
  ["molted", "moulted"],
  ["molting", "moulting"],
  ["smolder", "smoulder"],
  ["smolders", "smoulders"],
  ["smoldered", "smouldered"],
  ["smoldering", "smouldering"],
  ["mustache", "moustache"],
  ["mustaches", "moustaches"],
  ["mustached", "moustached"],
  ["pajamas", "pyjamas"],
  ["plow", "plough"],
  ["plows", "ploughs"],
  ["plowed", "ploughed"],
  ["plowing", "ploughing"],
  ["aluminum", "aluminium"],
  ["airplane", "aeroplane"],
  ["airplanes", "aeroplanes"],
  ["cozy", "cosy"],
  ["cozier", "cosier"],
  ["coziest", "cosiest"],
  ["cozily", "cosily"],
  ["coziness", "cosiness"],
  ["donut", "doughnut"],
  ["donuts", "doughnuts"],
  ["omelet", "omelette"],
  ["omelets", "omelettes"],
  ["yogurt", "yoghurt"],
  ["yogurts", "yoghurts"],
  ["skeptic", "sceptic"],
  ["skeptics", "sceptics"],
  ["skeptical", "sceptical"],
  ["skeptically", "sceptically"],
  ["skepticism", "scepticism"],
  ["checkbook", "chequebook"],
  ["checkbooks", "chequebooks"],
  ["curbside", "kerbside"],
  ["ax", "axe"],
  ["pediatric", "paediatric"],
  ["pediatrics", "paediatrics"],
  ["pediatrician", "paediatrician"],
  ["pediatricians", "paediatricians"],
  ["orthopedic", "orthopaedic"],
  ["orthopedics", "orthopaedics"],
  ["anesthesia", "anaesthesia"],
  ["anesthetic", "anaesthetic"],
  ["anesthetics", "anaesthetics"],
  ["anesthetist", "anaesthetist"],
  ["anesthetists", "anaesthetists"],
  ["anesthesiologist", "anaesthesiologist"],
  ["diarrhea", "diarrhoea"],
  ["esophagus", "oesophagus"],
  ["estrogen", "oestrogen"],
  ["fetus", "foetus"],
  ["fetuses", "foetuses"],
  ["gynecology", "gynaecology"],
  ["gynecologist", "gynaecologist"],
  ["gynecologists", "gynaecologists"],
  ["hematology", "haematology"],
  ["hemoglobin", "haemoglobin"],
  ["hemorrhage", "haemorrhage"],
  ["hemorrhages", "haemorrhages"],
  ["hemorrhaging", "haemorrhaging"],
  ["leukemia", "leukaemia"],
  ["encyclopedia", "encyclopaedia"],
  ["encyclopedias", "encyclopaedias"],
  ["archeology", "archaeology"],
  ["archeologist", "archaeologist"],
  ["archeologists", "archaeologists"],
  ["archeological", "archaeological"],
  ["esthetic", "aesthetic"],
  ["esthetics", "aesthetics"],
  ["ameba", "amoeba"],
  ["amebas", "amoebas"],
  ["edema", "oedema"],
  ["fecal", "faecal"],
  ["feces", "faeces"],
  ["specialty", "speciality"],
  ["specialties", "specialities"],
  ["installment", "instalment"],
  ["installments", "instalments"],
  ["judgment", "judgement"],
  ["judgments", "judgements"],
  ["licorice", "liquorice"],
  ["siphon", "syphon"],
  ["sulfur", "sulphur"],
  ["whiskey", "whisky"],
])

// Remove words where modern AU strongly prefers the US/international form
DICT.delete("sulfur")
DICT.delete("whiskey")

function matchCase(source: string, target: string): string {
  if (source === source.toLowerCase()) return target
  if (source === source.toUpperCase()) return target.toUpperCase()
  const first = source[0]
  const rest = source.slice(1)
  if (first === first.toUpperCase() && rest === rest.toLowerCase()) {
    return target[0].toUpperCase() + target.slice(1)
  }
  // Mixed/camelCase (e.g. backgroundColor) — leave untouched
  return source
}

function isProtectedContext(text: string, start: number, end: number): boolean {
  const prev = start > 0 ? text[start - 1] : ""
  const next = end < text.length ? text[end] : ""
  // Skip identifiers, paths, flags, domains, emails
  if (prev === "_" || next === "_" || prev === "/" || next === "/" || prev === "\\" || prev === "@" || prev === "$") {
    return true
  }
  // Skip CLI flags like --color or -color
  if (prev === "-" && (start < 2 || text[start - 2] === "-" || /\s/.test(text[start - 2]))) {
    return true
  }
  // Skip dot-access / extensions like .color or color.red (allow sentence-ending period after word)
  if (prev === "." && start >= 2 && /[A-Za-z0-9]/.test(text[start - 2])) {
    return true
  }
  if (next === "." && end + 1 < text.length && /[A-Za-z0-9]/.test(text[end + 1])) {
    return true
  }
  return false
}

function convertPlainSegment(segment: string): string {
  // 1. Contextual phrase conversions for ambiguous words (meter/metre, tire/tyre, license/licence, -story/-storey)
  let out = segment
    .replace(/\b(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|square|cubic)(\s+)(meter)(s?)\b/gi, (_m, n: string, sp: string, w: string, s: string) => {
      return `${n}${sp}${matchCase(w, "metre")}${s}`
    })
    .replace(/\b(flat|spare|car|bike|bicycle|front|rear|rubber|new|old|blown|punctured)(\s+)(tire)(s?)\b/gi, (_m, adj: string, sp: string, w: string, s: string) => {
      return `${adj}${sp}${matchCase(w, "tyre")}${s}`
    })
    .replace(/\b(driver'?s|driving|gun|fishing|boat|liquor|pilot'?s|learner'?s|provisional|medical|business)(\s+)(license)(s?)\b/gi, (_m, adj: string, sp: string, w: string, s: string) => {
      return `${adj}${sp}${matchCase(w, "licence")}${s}`
    })
    .replace(/\b(single|double|two|three|four|five|six|multi)-?(story)\b/gi, (m, prefix: string, w: string) => {
      const sep = m.includes("-") ? "-" : ""
      return `${prefix}${sep}${matchCase(w, "storey")}`
    })

  // 2. Dictionary word conversions
  out = out.replace(/[A-Za-z]+/g, (word, offset: number, full: string) => {
    if (isProtectedContext(full, offset, offset + word.length)) return word
    const lower = word.toLowerCase()
    const au = DICT.get(lower)
    if (!au) return word
    return matchCase(word, au)
  })

  return out
}

/** Convert US English prose spelling to Australian English while preserving code spans and URLs. */
export function usToAustralianEnglish(text: string): string {
  // Split around inline code (`...`) and URLs (https://...) so they are never modified
  const parts = text.split(/(`[^`]*`|https?:\/\/\S+)/g)
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = convertPlainSegment(parts[i])
  }
  return parts.join("")
}
