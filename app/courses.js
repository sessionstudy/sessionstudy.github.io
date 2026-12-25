// The word paths for the four languages Session is made for, exactly as in the
// app (LanguageCourses.swift): Spanish, English (for Hungarian speakers),
// German and French. The same thirty-six topics, eight words each, in five
// stages: A1, A2, B1, B2 and C1.
// Plus where a student is on a path (LanguageProgress.swift) and the days in
// a row (LanguageStreak).
import { normalized } from "./engine.js";

// the same topics in every language, stage by stage: A1 to C1
const TOPICS = [
  ["People", "people", 0], ["Home", "home", 0], ["Food and drink", "food", 0], ["School", "school", 0],
  ["Around town", "town", 0], ["Time and days", "calendar", 0], ["Everyday verbs", "walk", 0], ["Describing things", "palette", 0],
  ["Feelings", "smile", 1], ["Weather and nature", "sun", 1], ["Travel", "plane", 1], ["Body and health", "heart", 1],
  ["Free time", "music", 1], ["Useful verbs", "hand", 1],
  ["Opinions", "bubbles", 2], ["Work and the future", "case", 2], ["The news", "paper", 2], ["Linking words", "link", 2],
  ["Describing people", "person", 2], ["Big ideas", "bulb", 2],
  ["Arguing a point", "speech", 3],
  ["Study and research", "search", 3],
  ["Science and technology", "atom", 3],
  ["Society", "people", 3],
  ["Money and business", "chart", 3],
  ["Strong feelings", "heart", 3],
  ["Planet and climate", "leaf", 3],
  ["Precise verbs", "target", 3],
  ["Fine distinctions", "half", 4],
  ["Law and politics", "columns", 4],
  ["Character", "masks", 4],
  ["Abstract ideas", "infinity", 4],
  ["Links for essays", "quote", 4],
  ["Set phrases", "bubbles", 4],
  ["Words about words", "book", 4],
  ["Powerful verbs", "flame", 4],
];

/** The path in five stages, the levels schools use (CourseStage in the app). */
export const STAGES = [
  { id: 0, code: "A1", name: "Starter" },
  { id: 1, code: "A2", name: "Elementary" },
  { id: 2, code: "B1", name: "Intermediate" },
  { id: 3, code: "B2", name: "Confident" },
  { id: 4, code: "C1", name: "Advanced" },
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
    // B2
    [["no obstante", "nevertheless"], ["además", "moreover"], ["al contrario", "on the contrary"], ["siempre que", "as long as"], ["a menos que", "unless"], ["en conclusión", "in conclusion"], ["por ejemplo", "for example"], ["la prueba", "the proof"]],
    [["la investigación", "the research"], ["el ensayo", "the essay"], ["la habilidad", "the skill"], ["la beca", "the scholarship"], ["la conferencia", "the lecture"], ["mejorar", "to improve"], ["lograr", "to achieve"], ["comparar", "to compare"]],
    [["el desarrollo", "the development"], ["el dispositivo", "the device"], ["la red", "the network"], ["los datos", "the data"], ["el descubrimiento", "the discovery"], ["el invento", "the invention"], ["desarrollar", "to develop"], ["fiable", "reliable"]],
    [["la sociedad", "the society"], ["el ciudadano", "the citizen"], ["la igualdad", "the equality"], ["la pobreza", "the poverty"], ["el derecho", "the right"], ["el comportamiento", "the behaviour"], ["la costumbre", "the custom"], ["pertenecer", "to belong"]],
    [["los ingresos", "the income"], ["la deuda", "the debt"], ["el impuesto", "the tax"], ["la publicidad", "the advertising"], ["el cliente", "the customer"], ["ahorrar", "to save money"], ["invertir", "to invest"], ["asequible", "affordable"]],
    [["decepcionado", "disappointed"], ["agradecido", "grateful"], ["celoso", "jealous"], ["aliviado", "relieved"], ["esperanzado", "hopeful"], ["el miedo", "the fear"], ["la alegría", "the joy"], ["arrepentirse", "to regret"]],
    [["el cambio climático", "climate change"], ["la contaminación", "the pollution"], ["los residuos", "the waste"], ["la sequía", "the drought"], ["la inundación", "the flood"], ["proteger", "to protect"], ["reciclar", "to recycle"], ["renovable", "renewable"]],
    [["evitar", "to avoid"], ["sugerir", "to suggest"], ["convencer", "to convince"], ["admitir", "to admit"], ["rechazar", "to reject"], ["apoyar", "to support"], ["mencionar", "to mention"], ["amenazar", "to threaten"]],
    // C1
    [["sutil", "subtle"], ["ambiguo", "ambiguous"], ["evidente", "obvious"], ["deliberado", "deliberate"], ["superficial", "superficial"], ["minucioso", "thorough"], ["inevitable", "inevitable"], ["generalizado", "widespread"]],
    [["el voto", "the vote"], ["la mayoría", "the majority"], ["el tribunal", "the court"], ["el juez", "the judge"], ["el testigo", "the witness"], ["el tratado", "the treaty"], ["el poder", "the power"], ["prohibir", "to ban"]],
    [["terco", "stubborn"], ["generoso", "generous"], ["reservado", "reserved"], ["ambicioso", "ambitious"], ["arrogante", "arrogant"], ["cauteloso", "cautious"], ["ingenioso", "witty"], ["digno de confianza", "trustworthy"]],
    [["la duda", "the doubt"], ["el significado", "the meaning"], ["la creencia", "the belief"], ["la sabiduría", "the wisdom"], ["la valentía", "the courage"], ["la justicia", "the justice"], ["la belleza", "the beauty"], ["la consecuencia", "the consequence"]],
    [["independientemente de", "regardless of"], ["mientras que", "whereas"], ["a pesar de", "in spite of"], ["según", "according to"], ["por consiguiente", "consequently"], ["en cuanto", "as soon as"], ["de lo contrario", "otherwise"], ["sobre todo", "above all"]],
    [["de memoria", "by heart"], ["por casualidad", "by chance"], ["a propósito", "on purpose"], ["por adelantado", "in advance"], ["rendirse", "to give up"], ["tener sentido", "to make sense"], ["tomar parte", "to take part"], ["desde ahora", "from now on"]],
    [["el refrán", "the proverb"], ["el titular", "the headline"], ["la traducción", "the translation"], ["el capítulo", "the chapter"], ["el personaje", "the character"], ["la trama", "the plot"], ["citar", "to quote"], ["con fluidez", "fluently"]],
    [["superar", "to overcome"], ["fortalecer", "to strengthen"], ["descuidar", "to neglect"], ["suponer", "to suppose"], ["engañar", "to deceive"], ["subrayar", "to emphasise"], ["distinguir", "to distinguish"], ["perseverar", "to persevere"]],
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
    // B2
    [["nevertheless", "mindazonáltal"], ["moreover", "ráadásul"], ["on the contrary", "éppen ellenkezőleg"], ["as long as", "mindaddig, amíg"], ["unless", "hacsak nem"], ["in conclusion", "összefoglalva"], ["for example", "például"], ["the proof", "a bizonyíték"]],
    [["the research", "a kutatás"], ["the essay", "az esszé"], ["the skill", "a készség"], ["the scholarship", "az ösztöndíj"], ["the lecture", "az előadás"], ["to improve", "javítani"], ["to achieve", "elérni"], ["to compare", "összehasonlítani"]],
    [["the development", "a fejlődés"], ["the device", "az eszköz"], ["the network", "a hálózat"], ["the data", "az adatok"], ["the discovery", "a felfedezés"], ["the invention", "a találmány"], ["to develop", "kifejleszteni"], ["reliable", "megbízható"]],
    [["the society", "a társadalom"], ["the citizen", "az állampolgár"], ["the equality", "az egyenlőség"], ["the poverty", "a szegénység"], ["the right", "a jog"], ["the behaviour", "a viselkedés"], ["the custom", "a szokás"], ["to belong", "tartozni valahová"]],
    [["the income", "a jövedelem"], ["the debt", "az adósság"], ["the tax", "az adó"], ["the advertising", "a reklám"], ["the customer", "az ügyfél"], ["to save money", "spórolni"], ["to invest", "befektetni"], ["affordable", "megfizethető"]],
    [["disappointed", "csalódott"], ["grateful", "hálás"], ["jealous", "féltékeny"], ["relieved", "megkönnyebbült"], ["hopeful", "reménykedő"], ["the fear", "a félelem"], ["the joy", "az öröm"], ["to regret", "megbánni"]],
    [["climate change", "a klímaváltozás"], ["the pollution", "a szennyezés"], ["the waste", "a hulladék"], ["the drought", "az aszály"], ["the flood", "az árvíz"], ["to protect", "megvédeni"], ["to recycle", "újrahasznosítani"], ["renewable", "megújuló"]],
    [["to avoid", "elkerülni"], ["to suggest", "javasolni"], ["to convince", "meggyőzni"], ["to admit", "beismerni"], ["to reject", "elutasítani"], ["to support", "támogatni"], ["to mention", "megemlíteni"], ["to threaten", "megfenyegetni"]],
    // C1
    [["subtle", "alig észrevehető"], ["ambiguous", "kétértelmű"], ["obvious", "nyilvánvaló"], ["deliberate", "szándékos"], ["superficial", "felszínes"], ["thorough", "alapos"], ["inevitable", "elkerülhetetlen"], ["widespread", "elterjedt"]],
    [["the vote", "a szavazat"], ["the majority", "a többség"], ["the court", "a bíróság"], ["the judge", "a bíró"], ["the witness", "a tanú"], ["the treaty", "a szerződés"], ["the power", "a hatalom"], ["to ban", "betiltani"]],
    [["stubborn", "makacs"], ["generous", "nagylelkű"], ["reserved", "visszafogott"], ["ambitious", "törekvő"], ["arrogant", "fennhéjázó"], ["cautious", "óvatos"], ["witty", "szellemes"], ["trustworthy", "szavahihető"]],
    [["the doubt", "a kétely"], ["the meaning", "a jelentés"], ["the belief", "a hit"], ["the wisdom", "a bölcsesség"], ["the courage", "a bátorság"], ["the justice", "az igazságosság"], ["the beauty", "a szépség"], ["the consequence", "a következmény"]],
    [["regardless of", "valamitől függetlenül"], ["whereas", "míg (ezzel szemben)"], ["in spite of", "valami ellenére"], ["according to", "valami szerint"], ["consequently", "következésképpen"], ["as soon as", "amint"], ["otherwise", "különben"], ["above all", "mindenekelőtt"]],
    [["by heart", "fejből"], ["by chance", "véletlenül"], ["on purpose", "szándékosan"], ["in advance", "előre"], ["to give up", "feladni"], ["to make sense", "értelmet nyerni"], ["to take part", "részt venni"], ["from now on", "mostantól"]],
    [["the proverb", "a közmondás"], ["the headline", "a főcím"], ["the translation", "a fordítás"], ["the chapter", "a fejezet"], ["the character", "a szereplő"], ["the plot", "a cselekmény"], ["to quote", "idézni"], ["fluently", "folyékonyan"]],
    [["to overcome", "leküzdeni"], ["to strengthen", "megerősíteni"], ["to neglect", "elhanyagolni"], ["to suppose", "feltételezni"], ["to deceive", "megtéveszteni"], ["to emphasise", "hangsúlyozni"], ["to distinguish", "megkülönböztetni"], ["to persevere", "kitartani"]],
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
    // B2
    [["dennoch", "nevertheless"], ["außerdem", "moreover"], ["im Gegenteil", "on the contrary"], ["solange", "as long as"], ["es sei denn", "unless"], ["abschließend", "in conclusion"], ["zum Beispiel", "for example"], ["der Beweis", "the proof"]],
    [["die Forschung", "the research"], ["der Aufsatz", "the essay"], ["die Fähigkeit", "the skill"], ["das Stipendium", "the scholarship"], ["die Vorlesung", "the lecture"], ["verbessern", "to improve"], ["erreichen", "to achieve"], ["vergleichen", "to compare"]],
    [["die Entwicklung", "the development"], ["das Gerät", "the device"], ["das Netzwerk", "the network"], ["die Daten", "the data"], ["die Entdeckung", "the discovery"], ["die Erfindung", "the invention"], ["entwickeln", "to develop"], ["zuverlässig", "reliable"]],
    [["die Gesellschaft", "the society"], ["der Bürger", "the citizen"], ["die Gleichheit", "the equality"], ["die Armut", "the poverty"], ["das Recht", "the right"], ["das Verhalten", "the behaviour"], ["der Brauch", "the custom"], ["gehören", "to belong"]],
    [["das Einkommen", "the income"], ["die Schulden", "the debt"], ["die Steuer", "the tax"], ["die Werbung", "the advertising"], ["der Kunde", "the customer"], ["sparen", "to save money"], ["investieren", "to invest"], ["erschwinglich", "affordable"]],
    [["enttäuscht", "disappointed"], ["dankbar", "grateful"], ["eifersüchtig", "jealous"], ["erleichtert", "relieved"], ["hoffnungsvoll", "hopeful"], ["die Angst", "the fear"], ["die Freude", "the joy"], ["bereuen", "to regret"]],
    [["der Klimawandel", "climate change"], ["die Umweltverschmutzung", "the pollution"], ["der Abfall", "the waste"], ["die Dürre", "the drought"], ["die Überschwemmung", "the flood"], ["schützen", "to protect"], ["recyceln", "to recycle"], ["erneuerbar", "renewable"]],
    [["vermeiden", "to avoid"], ["vorschlagen", "to suggest"], ["überzeugen", "to convince"], ["zugeben", "to admit"], ["ablehnen", "to reject"], ["unterstützen", "to support"], ["erwähnen", "to mention"], ["drohen", "to threaten"]],
    // C1
    [["subtil", "subtle"], ["mehrdeutig", "ambiguous"], ["offensichtlich", "obvious"], ["absichtlich", "deliberate"], ["oberflächlich", "superficial"], ["gründlich", "thorough"], ["unvermeidlich", "inevitable"], ["weit verbreitet", "widespread"]],
    [["die Stimme", "the vote"], ["die Mehrheit", "the majority"], ["das Gericht", "the court"], ["der Richter", "the judge"], ["der Zeuge", "the witness"], ["der Vertrag", "the treaty"], ["die Macht", "the power"], ["verbieten", "to ban"]],
    [["stur", "stubborn"], ["großzügig", "generous"], ["zurückhaltend", "reserved"], ["ehrgeizig", "ambitious"], ["überheblich", "arrogant"], ["vorsichtig", "cautious"], ["geistreich", "witty"], ["vertrauenswürdig", "trustworthy"]],
    [["der Zweifel", "the doubt"], ["die Bedeutung", "the meaning"], ["der Glaube", "the belief"], ["die Weisheit", "the wisdom"], ["der Mut", "the courage"], ["die Gerechtigkeit", "the justice"], ["die Schönheit", "the beauty"], ["die Folge", "the consequence"]],
    [["unabhängig von", "regardless of"], ["wohingegen", "whereas"], ["trotz", "in spite of"], ["laut", "according to"], ["folglich", "consequently"], ["sobald", "as soon as"], ["sonst", "otherwise"], ["vor allem", "above all"]],
    [["auswendig", "by heart"], ["zufällig", "by chance"], ["mit Absicht", "on purpose"], ["im Voraus", "in advance"], ["aufgeben", "to give up"], ["Sinn ergeben", "to make sense"], ["teilnehmen", "to take part"], ["ab jetzt", "from now on"]],
    [["das Sprichwort", "the proverb"], ["die Schlagzeile", "the headline"], ["die Übersetzung", "the translation"], ["das Kapitel", "the chapter"], ["die Figur", "the character"], ["die Handlung", "the plot"], ["zitieren", "to quote"], ["fließend", "fluently"]],
    [["überwinden", "to overcome"], ["stärken", "to strengthen"], ["vernachlässigen", "to neglect"], ["annehmen", "to suppose"], ["täuschen", "to deceive"], ["betonen", "to emphasise"], ["unterscheiden", "to distinguish"], ["durchhalten", "to persevere"]],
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
    // B2
    [["néanmoins", "nevertheless"], ["de plus", "moreover"], ["au contraire", "on the contrary"], ["tant que", "as long as"], ["à moins que", "unless"], ["en conclusion", "in conclusion"], ["par exemple", "for example"], ["la preuve", "the proof"]],
    [["la recherche", "the research"], ["la dissertation", "the essay"], ["la compétence", "the skill"], ["la bourse", "the scholarship"], ["la conférence", "the lecture"], ["améliorer", "to improve"], ["atteindre", "to achieve"], ["comparer", "to compare"]],
    [["le développement", "the development"], ["l’appareil", "the device"], ["le réseau", "the network"], ["les données", "the data"], ["la découverte", "the discovery"], ["l’invention", "the invention"], ["développer", "to develop"], ["fiable", "reliable"]],
    [["la société", "the society"], ["le citoyen", "the citizen"], ["l’égalité", "the equality"], ["la pauvreté", "the poverty"], ["le droit", "the right"], ["le comportement", "the behaviour"], ["la coutume", "the custom"], ["appartenir", "to belong"]],
    [["le revenu", "the income"], ["la dette", "the debt"], ["l’impôt", "the tax"], ["la publicité", "the advertising"], ["le client", "the customer"], ["économiser", "to save money"], ["investir", "to invest"], ["abordable", "affordable"]],
    [["déçu", "disappointed"], ["reconnaissant", "grateful"], ["jaloux", "jealous"], ["soulagé", "relieved"], ["plein d’espoir", "hopeful"], ["la peur", "the fear"], ["la joie", "the joy"], ["regretter", "to regret"]],
    [["le changement climatique", "climate change"], ["la pollution", "the pollution"], ["les déchets", "the waste"], ["la sécheresse", "the drought"], ["l’inondation", "the flood"], ["protéger", "to protect"], ["recycler", "to recycle"], ["renouvelable", "renewable"]],
    [["éviter", "to avoid"], ["suggérer", "to suggest"], ["convaincre", "to convince"], ["admettre", "to admit"], ["rejeter", "to reject"], ["soutenir", "to support"], ["mentionner", "to mention"], ["menacer", "to threaten"]],
    // C1
    [["subtil", "subtle"], ["ambigu", "ambiguous"], ["évident", "obvious"], ["délibéré", "deliberate"], ["superficiel", "superficial"], ["approfondi", "thorough"], ["inévitable", "inevitable"], ["répandu", "widespread"]],
    [["le vote", "the vote"], ["la majorité", "the majority"], ["le tribunal", "the court"], ["le juge", "the judge"], ["le témoin", "the witness"], ["le traité", "the treaty"], ["le pouvoir", "the power"], ["interdire", "to ban"]],
    [["têtu", "stubborn"], ["généreux", "generous"], ["réservé", "reserved"], ["ambitieux", "ambitious"], ["arrogant", "arrogant"], ["prudent", "cautious"], ["plein d’esprit", "witty"], ["digne de confiance", "trustworthy"]],
    [["le doute", "the doubt"], ["la signification", "the meaning"], ["la croyance", "the belief"], ["la sagesse", "the wisdom"], ["le courage", "the courage"], ["la justice", "the justice"], ["la beauté", "the beauty"], ["la conséquence", "the consequence"]],
    [["indépendamment de", "regardless of"], ["tandis que", "whereas"], ["malgré", "in spite of"], ["selon", "according to"], ["par conséquent", "consequently"], ["dès que", "as soon as"], ["sinon", "otherwise"], ["avant tout", "above all"]],
    [["par cœur", "by heart"], ["par hasard", "by chance"], ["exprès", "on purpose"], ["à l’avance", "in advance"], ["abandonner", "to give up"], ["avoir du sens", "to make sense"], ["prendre part", "to take part"], ["désormais", "from now on"]],
    [["le proverbe", "the proverb"], ["le gros titre", "the headline"], ["la traduction", "the translation"], ["le chapitre", "the chapter"], ["le personnage", "the character"], ["l’intrigue", "the plot"], ["citer", "to quote"], ["couramment", "fluently"]],
    [["surmonter", "to overcome"], ["renforcer", "to strengthen"], ["négliger", "to neglect"], ["supposer", "to suppose"], ["tromper", "to deceive"], ["souligner", "to emphasise"], ["distinguer", "to distinguish"], ["persévérer", "to persevere"]],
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

/** words in one round by ear */
export const LISTENING_WORDS = 5;

export const isKnown = (card) => (card.interval || 0) >= KNOWN_GAP_DAYS;
/** a word the level check skipped and that hasn't come up since: it counts as
    known, but nobody has asked for it yet */
export const isSkipped = (card) => Boolean(card.language) && isKnown(card) && !card.reviewCount && !card.lastReviewed;

// the same word however it's written: worked out once for each word
const keys = new Map();
const key = (term) => { let k = keys.get(term); if (k === undefined) { k = normalized(term); keys.set(term, k); } return k; };

// `added`: the student's own words, [{language, term, meaning}], from their lists
export function languageProgress(course, allCards, today, newPerDay = NEW_WORDS_PER_DAY, added = []) {
  const cards = allCards.filter((c) => c.language === course.id);
  const byTerm = new Map([...cards].reverse().map((c) => [key(c.answer), c]));
  const cardFor = (word) => byTerm.get(key(word.term)) || null;
  const state = (word) => { const c = cardFor(word); return !c ? "new" : isSkipped(c) ? "skipped" : isKnown(c) ? "known" : "learning"; };
  const knownCount = cards.filter(isKnown).length;
  // the student's own words: from the lists they added, and from cards made elsewhere
  const list = added.filter((w) => w.language === course.id).map(({ term, meaning }) => ({ term, meaning }));
  const elsewhere = new Set([...courseWords(course), ...list].map((w) => key(w.term)));
  const ownWords = [...list, ...cards.filter((c) => !elsewhere.has(key(c.answer))).map((c) => ({ term: c.answer, meaning: c.question.replace(/ = _____$/, "") }))];
  // the ones that haven't been met yet come before the path's
  const waitingOwnWords = ownWords.filter((w) => state(w) === "new");
  const currentUnitIndex = (() => { const i = course.units.findIndex((u) => u.words.some((w) => state(w) === "new")); return i === -1 ? null : i; })();

  const p = {
    course,
    cards,
    cardFor,
    state,
    knownCount,
    learningCount: cards.length - knownCount,
    ownWords,
    ownWordCount: ownWords.length,
    waitingOwnWords,
    isOwn: (word) => ownWords.some((w) => w.term === word.term && w.meaning === word.meaning),
    knownIn: (unit) => unit.words.filter((w) => state(w) === "known").length,
    startedIn: (unit) => unit.words.filter((w) => state(w) !== "new").length,
    currentUnitIndex,
    // units open one after another, as soon as every word before them has been met
    isOpen: (index) => index <= (currentUnitIndex ?? course.units.length),
    isDone: (unit) => unit.words.every((w) => state(w) === "known"),
    // before the student's level: open to practise, but not ticked off
    isSkipped: (unit) => unit.words.some((w) => state(w) === "skipped"),
    // the cards of a unit's words that have been met or skipped, for a round of just that unit
    practiceCards: (unit) => unit.words.map(cardFor).filter(Boolean),
    // words to write by ear, the harder way: the ones that haven't come up for longest
    // first. There's always a next round, also when the path has no new words left.
    listeningCards: (limit = LISTENING_WORDS) => cards.map((c, i) => [c, i, (c.heardAt || "") > (c.lastReviewed || "") ? c.heardAt : c.lastReviewed || ""])
      .sort(([, i, a], [, j, b]) => a.localeCompare(b) || i - j)
      .slice(0, limit).map(([c]) => c),
    level: Math.floor(knownCount / WORDS_PER_LEVEL) + 1,
    towardNext: knownCount % WORDS_PER_LEVEL,
    newPerDay,
    // A1 to C1: the stage the next new words come from
    stage: STAGES[Math.min(currentUnitIndex === null ? STAGES.length - 1 : course.units[currentUnitIndex].stage, STAGES.length - 1)],
  };

  // a few new words (more at a higher level): the student's own first, then the
  // current unit's. And the words that are back today (oldest first).
  p.todaysPlan = () => {
    const reviews = cards.filter((c) => c.due <= today).sort((a, b) => a.due.localeCompare(b.due)).slice(0, REVIEWS_PER_DAY);
    const newWords = waitingOwnWords.slice(0, newPerDay);
    const taken = new Set(newWords.map((w) => key(w.term)));
    if (currentUnitIndex !== null) newWords.push(...course.units[currentUnitIndex].words.filter((w) => state(w) === "new" && !taken.has(key(w.term))).slice(0, newPerDay - newWords.length));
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
/** The last stage is never asked about: whoever passes everything starts there,
    so there are always new words to learn. */
export const ASKED_STAGES = STAGES.length - 1;
/** after a stage's questions: { ask: next stage } or { start: where the path starts } */
export const placementStep = (stage, right) => (!passesStage(right) ? { start: stage } : stage + 1 < ASKED_STAGES ? { ask: stage + 1 } : { start: stage + 1 });
export const unitsIn = (course, stage) => course.units.filter((u) => u.stage === stage);
/** new words a day: three to start, four at A2, five from B1 */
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
