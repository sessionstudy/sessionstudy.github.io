// The word paths for the four languages Session is made for, exactly as in the
// app (LanguageCourses.swift): Spanish, English (for Hungarian speakers),
// German and French. The same twenty topics, eight words each, in three
// stages: A1, A2 and B1.
// Plus where a student is on a path (LanguageProgress.swift) and the days in
// a row (LanguageStreak).
import { normalized } from "./engine.js";

// the same topics in every language, stage by stage: A1, A2, B1
const TOPICS = [
  ["People", "people", 0], ["Home", "home", 0], ["Food and drink", "food", 0], ["School", "school", 0],
  ["Around town", "town", 0], ["Time and days", "calendar", 0], ["Everyday verbs", "walk", 0], ["Describing things", "palette", 0],
  ["Feelings", "smile", 1], ["Weather and nature", "sun", 1], ["Travel", "plane", 1], ["Body and health", "heart", 1],
  ["Free time", "music", 1], ["Useful verbs", "hand", 1],
  ["Opinions", "bubbles", 2], ["Work and the future", "case", 2], ["The news", "paper", 2], ["Linking words", "link", 2],
  ["Describing people", "person", 2], ["Big ideas", "bulb", 2],
];

/** The path in three stages, the levels schools use (CourseStage in the app). */
export const STAGES = [
  { id: 0, code: "A1", name: "Starter" },
  { id: 1, code: "A2", name: "Elementary" },
  { id: 2, code: "B1", name: "Intermediate" },
];
export const stageLabel = (s) => `${s.code} · ${s.name}`;

const units = (lang, lists) => lists.map((words, i) => ({
  id: `${lang}.${i + 1}`, title: TOPICS[i][0], icon: TOPICS[i][1], stage: TOPICS[i][2],
  words: words.map(([term, meaning]) => ({ term, meaning })),
}));

const SPANISH = {
  id: "es", name: "Spanish", note: null, greeting: "¡Hola!", meaningLanguage: "en",
  units: units("es", [
    [["la madre", "the mother"], ["el padre", "the father"], ["el hermano", "the brother"], ["la hermana", "the sister"], ["el abuelo", "the grandfather"], ["la abuela", "the grandmother"], ["el amigo", "the friend"], ["el niño", "the child"]],
    [["la casa", "the house"], ["la cocina", "the kitchen"], ["el dormitorio", "the bedroom"], ["la puerta", "the door"], ["la ventana", "the window"], ["la mesa", "the table"], ["la silla", "the chair"], ["la cama", "the bed"]],
    [["el pan", "the bread"], ["el agua", "the water"], ["la leche", "the milk"], ["el queso", "the cheese"], ["la manzana", "the apple"], ["el huevo", "the egg"], ["el pollo", "the chicken"], ["el arroz", "the rice"]],
    [["el libro", "the book"], ["el cuaderno", "the notebook"], ["el lápiz", "the pencil"], ["la mochila", "the backpack"], ["el profesor", "the teacher"], ["la clase", "the class"], ["los deberes", "the homework"], ["el examen", "the exam"]],
    [["la calle", "the street"], ["la tienda", "the shop"], ["el parque", "the park"], ["la estación", "the station"], ["el banco", "the bank"], ["la biblioteca", "the library"], ["el coche", "the car"], ["el autobús", "the bus"]],
    [["el día", "the day"], ["la semana", "the week"], ["el mes", "the month"], ["el año", "the year"], ["hoy", "today"], ["mañana", "tomorrow"], ["ayer", "yesterday"], ["la hora", "the hour"]],
    [["comer", "to eat"], ["beber", "to drink"], ["hablar", "to speak"], ["leer", "to read"], ["escribir", "to write"], ["dormir", "to sleep"], ["aprender", "to learn"], ["ir", "to go"]],
    [["grande", "big"], ["pequeño", "small"], ["feliz", "happy"], ["triste", "sad"], ["cansado", "tired"], ["rápido", "fast"], ["fácil", "easy"], ["difícil", "difficult"]],
    // A2
    [["enfadado", "angry"], ["asustado", "scared"], ["orgulloso", "proud"], ["emocionado", "excited"], ["nervioso", "nervous"], ["tranquilo", "calm"], ["sorprendido", "surprised"], ["preocupado", "worried"]],
    [["el sol", "the sun"], ["la lluvia", "the rain"], ["la nieve", "the snow"], ["el viento", "the wind"], ["el cielo", "the sky"], ["el árbol", "the tree"], ["el mar", "the sea"], ["la montaña", "the mountain"]],
    [["el tren", "the train"], ["el avión", "the plane"], ["el billete", "the ticket"], ["la maleta", "the suitcase"], ["el pasaporte", "the passport"], ["el hotel", "the hotel"], ["el mapa", "the map"], ["el viaje", "the journey"]],
    [["la cabeza", "the head"], ["la mano", "the hand"], ["el ojo", "the eye"], ["el corazón", "the heart"], ["el médico", "the doctor"], ["la medicina", "the medicine"], ["enfermo", "ill"], ["sano", "healthy"]],
    [["la música", "the music"], ["la película", "the film"], ["el juego", "the game"], ["el deporte", "the sport"], ["la canción", "the song"], ["jugar", "to play"], ["cantar", "to sing"], ["bailar", "to dance"]],
    [["comprar", "to buy"], ["abrir", "to open"], ["cerrar", "to close"], ["ayudar", "to help"], ["esperar", "to wait"], ["encontrar", "to find"], ["olvidar", "to forget"], ["entender", "to understand"]],
    // B1
    [["pensar", "to think"], ["creer", "to believe"], ["estar de acuerdo", "to agree"], ["explicar", "to explain"], ["decidir", "to decide"], ["la idea", "the idea"], ["la razón", "the reason"], ["la opinión", "the opinion"]],
    [["el trabajo", "the job"], ["el jefe", "the boss"], ["la empresa", "the company"], ["la reunión", "the meeting"], ["la meta", "the goal"], ["el futuro", "the future"], ["ganar", "to earn"], ["tener éxito", "to succeed"]],
    [["las noticias", "the news"], ["el gobierno", "the government"], ["la ley", "the law"], ["el medio ambiente", "the environment"], ["el problema", "the problem"], ["la solución", "the solution"], ["la elección", "the choice"], ["el cambio", "the change"]],
    [["aunque", "although"], ["sin embargo", "however"], ["por lo tanto", "therefore"], ["porque", "because"], ["en vez de", "instead of"], ["quizás", "maybe"], ["ya", "already"], ["todavía", "still"]],
    [["amable", "kind"], ["honesto", "honest"], ["perezoso", "lazy"], ["valiente", "brave"], ["tímido", "shy"], ["educado", "polite"], ["curioso", "curious"], ["paciente", "patient"]],
    [["la libertad", "the freedom"], ["la verdad", "the truth"], ["el conocimiento", "the knowledge"], ["la experiencia", "the experience"], ["el éxito", "the success"], ["el error", "the mistake"], ["la oportunidad", "the chance"], ["el recuerdo", "the memory"]],
  ]),
};

const ENGLISH = {
  id: "en", name: "English", note: "for Hungarian speakers", greeting: "Hello!", meaningLanguage: "hu",
  units: units("en", [
    [["the mother", "az anya"], ["the father", "az apa"], ["the brother", "a fiútestvér"], ["the sister", "a lánytestvér"], ["the grandfather", "a nagyapa"], ["the grandmother", "a nagymama"], ["the friend", "a barát"], ["the child", "a gyerek"]],
    [["the house", "a ház"], ["the kitchen", "a konyha"], ["the bedroom", "a hálószoba"], ["the door", "az ajtó"], ["the window", "az ablak"], ["the table", "az asztal"], ["the chair", "a szék"], ["the bed", "az ágy"]],
    [["the bread", "a kenyér"], ["the water", "a víz"], ["the milk", "a tej"], ["the cheese", "a sajt"], ["the apple", "az alma"], ["the egg", "a tojás"], ["the chicken", "a csirke"], ["the rice", "a rizs"]],
    [["the book", "a könyv"], ["the notebook", "a füzet"], ["the pencil", "a ceruza"], ["the backpack", "a hátizsák"], ["the teacher", "a tanár"], ["the class", "az osztály"], ["the homework", "a házi feladat"], ["the exam", "a vizsga"]],
    [["the street", "az utca"], ["the shop", "a bolt"], ["the park", "a park"], ["the station", "az állomás"], ["the bank", "a bank"], ["the library", "a könyvtár"], ["the car", "az autó"], ["the bus", "a busz"]],
    [["the day", "a nap"], ["the week", "a hét"], ["the month", "a hónap"], ["the year", "az év"], ["today", "ma"], ["tomorrow", "holnap"], ["yesterday", "tegnap"], ["the hour", "az óra"]],
    [["to eat", "enni"], ["to drink", "inni"], ["to speak", "beszélni"], ["to read", "olvasni"], ["to write", "írni"], ["to sleep", "aludni"], ["to learn", "tanulni"], ["to go", "menni"]],
    [["big", "nagy"], ["small", "kicsi"], ["happy", "boldog"], ["sad", "szomorú"], ["tired", "fáradt"], ["fast", "gyors"], ["easy", "könnyű"], ["difficult", "nehéz"]],
    // A2
    [["angry", "dühös"], ["scared", "ijedt"], ["proud", "büszke"], ["excited", "izgatott"], ["nervous", "ideges"], ["calm", "nyugodt"], ["surprised", "meglepett"], ["worried", "aggódó"]],
    [["the sun", "a nap (az égen)"], ["the rain", "az eső"], ["the snow", "a hó"], ["the wind", "a szél"], ["the sky", "az ég"], ["the tree", "a fa"], ["the sea", "a tenger"], ["the mountain", "a hegy"]],
    [["the train", "a vonat"], ["the plane", "a repülőgép"], ["the ticket", "a jegy"], ["the suitcase", "a bőrönd"], ["the passport", "az útlevél"], ["the hotel", "a szálloda"], ["the map", "a térkép"], ["the journey", "az utazás"]],
    [["the head", "a fej"], ["the hand", "a kéz"], ["the eye", "a szem"], ["the heart", "a szív"], ["the doctor", "az orvos"], ["the medicine", "a gyógyszer"], ["ill", "beteg"], ["healthy", "egészséges"]],
    [["the music", "a zene"], ["the film", "a film"], ["the game", "a játék"], ["the sport", "a sport"], ["the song", "a dal"], ["to play", "játszani"], ["to sing", "énekelni"], ["to dance", "táncolni"]],
    [["to buy", "venni"], ["to open", "kinyitni"], ["to close", "becsukni"], ["to help", "segíteni"], ["to wait", "várni"], ["to find", "megtalálni"], ["to forget", "elfelejteni"], ["to understand", "megérteni"]],
    // B1
    [["to think", "gondolni"], ["to believe", "hinni"], ["to agree", "egyetérteni"], ["to explain", "elmagyarázni"], ["to decide", "eldönteni"], ["the idea", "az ötlet"], ["the reason", "az ok"], ["the opinion", "a vélemény"]],
    [["the job", "a munka"], ["the boss", "a főnök"], ["the company", "a cég"], ["the meeting", "a megbeszélés"], ["the goal", "a cél"], ["the future", "a jövő"], ["to earn", "pénzt keresni"], ["to succeed", "sikerrel járni"]],
    [["the news", "a hírek"], ["the government", "a kormány"], ["the law", "a törvény"], ["the environment", "a környezet"], ["the problem", "a probléma"], ["the solution", "a megoldás"], ["the choice", "a választás"], ["the change", "a változás"]],
    [["although", "bár"], ["however", "azonban"], ["therefore", "ezért"], ["because", "mert"], ["instead of", "helyett"], ["maybe", "talán"], ["already", "már"], ["still", "még mindig"]],
    [["kind", "kedves"], ["honest", "őszinte"], ["lazy", "lusta"], ["brave", "bátor"], ["shy", "félénk"], ["polite", "udvarias"], ["curious", "kíváncsi"], ["patient", "türelmes"]],
    [["the freedom", "a szabadság"], ["the truth", "az igazság"], ["the knowledge", "a tudás"], ["the experience", "a tapasztalat"], ["the success", "a siker"], ["the mistake", "a hiba"], ["the chance", "a lehetőség"], ["the memory", "az emlék"]],
  ]),
};

const GERMAN = {
  id: "de", name: "German", note: null, greeting: "Hallo!", meaningLanguage: "en",
  units: units("de", [
    [["die Mutter", "the mother"], ["der Vater", "the father"], ["der Bruder", "the brother"], ["die Schwester", "the sister"], ["der Großvater", "the grandfather"], ["die Großmutter", "the grandmother"], ["der Freund", "the friend"], ["das Kind", "the child"]],
    [["das Haus", "the house"], ["die Küche", "the kitchen"], ["das Schlafzimmer", "the bedroom"], ["die Tür", "the door"], ["das Fenster", "the window"], ["der Tisch", "the table"], ["der Stuhl", "the chair"], ["das Bett", "the bed"]],
    [["das Brot", "the bread"], ["das Wasser", "the water"], ["die Milch", "the milk"], ["der Käse", "the cheese"], ["der Apfel", "the apple"], ["das Ei", "the egg"], ["das Hähnchen", "the chicken"], ["der Reis", "the rice"]],
    [["das Buch", "the book"], ["das Heft", "the notebook"], ["der Bleistift", "the pencil"], ["der Rucksack", "the backpack"], ["der Lehrer", "the teacher"], ["die Klasse", "the class"], ["die Hausaufgaben", "the homework"], ["die Prüfung", "the exam"]],
    [["die Straße", "the street"], ["der Laden", "the shop"], ["der Park", "the park"], ["der Bahnhof", "the station"], ["die Bank", "the bank"], ["die Bibliothek", "the library"], ["das Auto", "the car"], ["der Bus", "the bus"]],
    [["der Tag", "the day"], ["die Woche", "the week"], ["der Monat", "the month"], ["das Jahr", "the year"], ["heute", "today"], ["morgen", "tomorrow"], ["gestern", "yesterday"], ["die Stunde", "the hour"]],
    [["essen", "to eat"], ["trinken", "to drink"], ["sprechen", "to speak"], ["lesen", "to read"], ["schreiben", "to write"], ["schlafen", "to sleep"], ["lernen", "to learn"], ["gehen", "to go"]],
    [["groß", "big"], ["klein", "small"], ["glücklich", "happy"], ["traurig", "sad"], ["müde", "tired"], ["schnell", "fast"], ["leicht", "easy"], ["schwierig", "difficult"]],
    // A2
    [["wütend", "angry"], ["verängstigt", "scared"], ["stolz", "proud"], ["aufgeregt", "excited"], ["nervös", "nervous"], ["ruhig", "calm"], ["überrascht", "surprised"], ["besorgt", "worried"]],
    [["die Sonne", "the sun"], ["der Regen", "the rain"], ["der Schnee", "the snow"], ["der Wind", "the wind"], ["der Himmel", "the sky"], ["der Baum", "the tree"], ["das Meer", "the sea"], ["der Berg", "the mountain"]],
    [["der Zug", "the train"], ["das Flugzeug", "the plane"], ["die Fahrkarte", "the ticket"], ["der Koffer", "the suitcase"], ["der Reisepass", "the passport"], ["das Hotel", "the hotel"], ["die Landkarte", "the map"], ["die Reise", "the journey"]],
    [["der Kopf", "the head"], ["die Hand", "the hand"], ["das Auge", "the eye"], ["das Herz", "the heart"], ["der Arzt", "the doctor"], ["das Medikament", "the medicine"], ["krank", "ill"], ["gesund", "healthy"]],
    [["die Musik", "the music"], ["der Film", "the film"], ["das Spiel", "the game"], ["der Sport", "the sport"], ["das Lied", "the song"], ["spielen", "to play"], ["singen", "to sing"], ["tanzen", "to dance"]],
    [["kaufen", "to buy"], ["öffnen", "to open"], ["schließen", "to close"], ["helfen", "to help"], ["warten", "to wait"], ["finden", "to find"], ["vergessen", "to forget"], ["verstehen", "to understand"]],
    // B1
    [["denken", "to think"], ["glauben", "to believe"], ["zustimmen", "to agree"], ["erklären", "to explain"], ["entscheiden", "to decide"], ["die Idee", "the idea"], ["der Grund", "the reason"], ["die Meinung", "the opinion"]],
    [["die Arbeit", "the job"], ["der Chef", "the boss"], ["die Firma", "the company"], ["das Treffen", "the meeting"], ["das Ziel", "the goal"], ["die Zukunft", "the future"], ["verdienen", "to earn"], ["Erfolg haben", "to succeed"]],
    [["die Nachrichten", "the news"], ["die Regierung", "the government"], ["das Gesetz", "the law"], ["die Umwelt", "the environment"], ["das Problem", "the problem"], ["die Lösung", "the solution"], ["die Wahl", "the choice"], ["die Veränderung", "the change"]],
    [["obwohl", "although"], ["jedoch", "however"], ["deshalb", "therefore"], ["weil", "because"], ["statt", "instead of"], ["vielleicht", "maybe"], ["schon", "already"], ["noch", "still"]],
    [["nett", "kind"], ["ehrlich", "honest"], ["faul", "lazy"], ["mutig", "brave"], ["schüchtern", "shy"], ["höflich", "polite"], ["neugierig", "curious"], ["geduldig", "patient"]],
    [["die Freiheit", "the freedom"], ["die Wahrheit", "the truth"], ["das Wissen", "the knowledge"], ["die Erfahrung", "the experience"], ["der Erfolg", "the success"], ["der Fehler", "the mistake"], ["die Chance", "the chance"], ["die Erinnerung", "the memory"]],
  ]),
};

const FRENCH = {
  id: "fr", name: "French", note: null, greeting: "Bonjour !", meaningLanguage: "en",
  units: units("fr", [
    [["la mère", "the mother"], ["le père", "the father"], ["le frère", "the brother"], ["la sœur", "the sister"], ["le grand-père", "the grandfather"], ["la grand-mère", "the grandmother"], ["l’ami", "the friend"], ["l’enfant", "the child"]],
    [["la maison", "the house"], ["la cuisine", "the kitchen"], ["la chambre", "the bedroom"], ["la porte", "the door"], ["la fenêtre", "the window"], ["la table", "the table"], ["la chaise", "the chair"], ["le lit", "the bed"]],
    [["le pain", "the bread"], ["l’eau", "the water"], ["le lait", "the milk"], ["le fromage", "the cheese"], ["la pomme", "the apple"], ["l’œuf", "the egg"], ["le poulet", "the chicken"], ["le riz", "the rice"]],
    [["le livre", "the book"], ["le cahier", "the notebook"], ["le crayon", "the pencil"], ["le cartable", "the school bag"], ["le professeur", "the teacher"], ["la classe", "the class"], ["les devoirs", "the homework"], ["l’examen", "the exam"]],
    [["la rue", "the street"], ["le magasin", "the shop"], ["le parc", "the park"], ["la gare", "the station"], ["la banque", "the bank"], ["la bibliothèque", "the library"], ["la voiture", "the car"], ["le bus", "the bus"]],
    [["le jour", "the day"], ["la semaine", "the week"], ["le mois", "the month"], ["l’année", "the year"], ["aujourd’hui", "today"], ["demain", "tomorrow"], ["hier", "yesterday"], ["l’heure", "the hour"]],
    [["manger", "to eat"], ["boire", "to drink"], ["parler", "to speak"], ["lire", "to read"], ["écrire", "to write"], ["dormir", "to sleep"], ["apprendre", "to learn"], ["aller", "to go"]],
    [["grand", "big"], ["petit", "small"], ["heureux", "happy"], ["triste", "sad"], ["fatigué", "tired"], ["rapide", "fast"], ["facile", "easy"], ["difficile", "difficult"]],
    // A2
    [["en colère", "angry"], ["effrayé", "scared"], ["fier", "proud"], ["enthousiaste", "excited"], ["nerveux", "nervous"], ["calme", "calm"], ["surpris", "surprised"], ["inquiet", "worried"]],
    [["le soleil", "the sun"], ["la pluie", "the rain"], ["la neige", "the snow"], ["le vent", "the wind"], ["le ciel", "the sky"], ["l’arbre", "the tree"], ["la mer", "the sea"], ["la montagne", "the mountain"]],
    [["le train", "the train"], ["l’avion", "the plane"], ["le billet", "the ticket"], ["la valise", "the suitcase"], ["le passeport", "the passport"], ["l’hôtel", "the hotel"], ["la carte", "the map"], ["le voyage", "the journey"]],
    [["la tête", "the head"], ["la main", "the hand"], ["l’œil", "the eye"], ["le cœur", "the heart"], ["le médecin", "the doctor"], ["le médicament", "the medicine"], ["malade", "ill"], ["en bonne santé", "healthy"]],
    [["la musique", "the music"], ["le film", "the film"], ["le jeu", "the game"], ["le sport", "the sport"], ["la chanson", "the song"], ["jouer", "to play"], ["chanter", "to sing"], ["danser", "to dance"]],
    [["acheter", "to buy"], ["ouvrir", "to open"], ["fermer", "to close"], ["aider", "to help"], ["attendre", "to wait"], ["trouver", "to find"], ["oublier", "to forget"], ["comprendre", "to understand"]],
    // B1
    [["penser", "to think"], ["croire", "to believe"], ["être d’accord", "to agree"], ["expliquer", "to explain"], ["décider", "to decide"], ["l’idée", "the idea"], ["la raison", "the reason"], ["l’avis", "the opinion"]],
    [["le travail", "the job"], ["le patron", "the boss"], ["l’entreprise", "the company"], ["la réunion", "the meeting"], ["le but", "the goal"], ["l’avenir", "the future"], ["gagner", "to earn"], ["réussir", "to succeed"]],
    [["les actualités", "the news"], ["le gouvernement", "the government"], ["la loi", "the law"], ["l’environnement", "the environment"], ["le problème", "the problem"], ["la solution", "the solution"], ["le choix", "the choice"], ["le changement", "the change"]],
    [["bien que", "although"], ["cependant", "however"], ["donc", "therefore"], ["parce que", "because"], ["au lieu de", "instead of"], ["peut-être", "maybe"], ["déjà", "already"], ["encore", "still"]],
    [["gentil", "kind"], ["honnête", "honest"], ["paresseux", "lazy"], ["courageux", "brave"], ["timide", "shy"], ["poli", "polite"], ["curieux", "curious"], ["patient", "patient"]],
    [["la liberté", "the freedom"], ["la vérité", "the truth"], ["la connaissance", "the knowledge"], ["l’expérience", "the experience"], ["le succès", "the success"], ["l’erreur", "the mistake"], ["l’occasion", "the chance"], ["le souvenir", "the memory"]],
  ]),
};

export const COURSES = [SPANISH, ENGLISH, GERMAN, FRENCH];
export const courseById = (id) => COURSES.find((c) => c.id === id) || null;
export const courseWords = (course) => course.units.flatMap((u) => u.words);

// ---------- where a student is on a path ----------
// A word is "known" only once it has been remembered on different days
// (its gap has grown to four days or more).
export const KNOWN_GAP_DAYS = 4;
export const NEW_WORDS_PER_DAY = 3;
export const REVIEWS_PER_DAY = 7;
export const WORDS_PER_LEVEL = 8;

export const isKnown = (card) => (card.interval || 0) >= KNOWN_GAP_DAYS;

export function languageProgress(course, allCards, today, newPerDay = NEW_WORDS_PER_DAY) {
  const cards = allCards.filter((c) => c.language === course.id);
  const byTerm = new Map(cards.map((c) => [normalized(c.answer), c]));
  const cardFor = (word) => byTerm.get(normalized(word.term)) || null;
  const state = (word) => { const c = cardFor(word); return !c ? "new" : isKnown(c) ? "known" : "learning"; };
  const knownCount = cards.filter(isKnown).length;
  const pathTerms = new Set(courseWords(course).map((w) => normalized(w.term)));
  const currentUnitIndex = (() => { const i = course.units.findIndex((u) => u.words.some((w) => state(w) === "new")); return i === -1 ? null : i; })();

  const p = {
    course,
    cards,
    cardFor,
    state,
    knownCount,
    learningCount: cards.length - knownCount,
    ownWordCount: cards.filter((c) => !pathTerms.has(normalized(c.answer))).length,
    knownIn: (unit) => unit.words.filter((w) => state(w) === "known").length,
    startedIn: (unit) => unit.words.filter((w) => state(w) !== "new").length,
    currentUnitIndex,
    // units open one after another, as soon as every word before them has been met
    isOpen: (index) => index <= (currentUnitIndex ?? course.units.length),
    isDone: (unit) => unit.words.every((w) => state(w) === "known"),
    level: Math.floor(knownCount / WORDS_PER_LEVEL) + 1,
    towardNext: knownCount % WORDS_PER_LEVEL,
    newPerDay,
    // A1, A2 or B1: the stage the next new words come from
    stage: STAGES[Math.min(currentUnitIndex === null ? STAGES.length - 1 : course.units[currentUnitIndex].stage, STAGES.length - 1)],
  };

  // a few new words from the current unit (more at a higher level), and the words that are back today (oldest first)
  p.todaysPlan = () => {
    const reviews = cards.filter((c) => c.due <= today).sort((a, b) => a.due.localeCompare(b.due)).slice(0, REVIEWS_PER_DAY);
    const newWords = currentUnitIndex === null ? [] : course.units[currentUnitIndex].words.filter((w) => state(w) === "new").slice(0, newPerDay);
    return { newWords, reviews, count: newWords.length + reviews.length, isEmpty: !newWords.length && !reviews.length };
  };
  return p;
}

// ---------- the level check (LanguagePlacement in the app) ----------
// A few words from each stage, easiest first. Three of four right opens the
// next stage; the first stage that isn't passed is where the path starts.
export const QUESTIONS_PER_STAGE = 4;
export const PASS_MARK = 3;
export const passesStage = (right) => right >= PASS_MARK;
export const unitsIn = (course, stage) => course.units.filter((u) => u.stage === stage);
/** new words a day: three to start, four at A2, five at B1 */
export const newWordsPerDay = (stage) => (stage == null || stage < 1 ? 3 : stage === 1 ? 4 : 5);

const shuffled = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** one word from each part of a stage, with three wrong meanings from the same stage */
export function placementQuestions(course, stage) {
  const units = unitsIn(course, stage);
  const meanings = [...new Set(units.flatMap((u) => u.words.map((w) => w.meaning)))];
  const count = Math.min(QUESTIONS_PER_STAGE, units.length);
  return Array.from({ length: count }, (_, part) => {
    const group = units.slice(Math.floor((part * units.length) / count), Math.floor(((part + 1) * units.length) / count));
    const words = group.flatMap((u) => u.words);
    const word = words[Math.floor(Math.random() * words.length)];
    const wrong = shuffled(meanings.filter((m) => m !== word.meaning)).slice(0, 3);
    return { word, stage, options: shuffled([...wrong, word.meaning]) };
  });
}

// word cards for new words: they ask for the word, in its language
export const newWordCard = (course, word, today, extra = {}) => ({
  question: `${word.meaning} = _____`, answer: word.term, context: `${word.term} – ${word.meaning}`,
  topic: course.name, subject: "Languages", language: course.id, due: today, interval: 0, ...extra,
});

// "3 new · 2 back for review · about 2 minutes"
export function planLine(plan) {
  if (plan.isEmpty) return "Words come back on the day you’d start to forget them.";
  const parts = [];
  if (plan.newWords.length) parts.push(`${plan.newWords.length} new`);
  if (plan.reviews.length) parts.push(`${plan.reviews.length} back for review`);
  parts.push(plan.count > 6 ? "about 3 minutes" : "about 2 minutes");
  return parts.join(" · ");
}

// ---------- days in a row with a language session ----------
export function streakFrom(days, today, dayBefore) {
  const set = new Set(days);
  let day = set.has(today) ? today : dayBefore(today);
  let count = 0;
  while (set.has(day)) { count += 1; day = dayBefore(day); }
  return count;
}
