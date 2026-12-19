// The word paths for the four languages Session is made for, exactly as in the
// app (LanguageCourses.swift): Spanish, English (for Hungarian speakers),
// German and French. The same eight everyday topics, eight words each.
// Plus where a student is on a path (LanguageProgress.swift) and the days in
// a row (LanguageStreak).
import { normalized } from "./engine.js";

const TOPICS = [
  ["People", "people"], ["Home", "home"], ["Food and drink", "food"], ["School", "school"],
  ["Around town", "town"], ["Time and days", "calendar"], ["Everyday verbs", "walk"], ["Describing things", "palette"],
];

const units = (lang, lists) => lists.map((words, i) => ({
  id: `${lang}.${i + 1}`, title: TOPICS[i][0], icon: TOPICS[i][1],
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

export function languageProgress(course, allCards, today) {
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
  };

  // up to three new words from the current unit, and the words that are back today (oldest first)
  p.todaysPlan = () => {
    const reviews = cards.filter((c) => c.due <= today).sort((a, b) => a.due.localeCompare(b.due)).slice(0, REVIEWS_PER_DAY);
    const newWords = currentUnitIndex === null ? [] : course.units[currentUnitIndex].words.filter((w) => state(w) === "new").slice(0, NEW_WORDS_PER_DAY);
    return { newWords, reviews, count: newWords.length + reviews.length, isEmpty: !newWords.length && !reviews.length };
  };
  return p;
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
