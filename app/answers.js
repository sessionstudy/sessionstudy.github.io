// The built-in study answers: the same table as the app's StudyAI, so the web
// Coach says the same things when a question isn't in the notes.
const plain = (value) => String(value).toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "")
  .split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).join(" ");
const contains = (text, words) => {
  const haystack = ` ${plain(text)} `;
  return words.some((w) => { const needle = plain(w); return needle && haystack.includes(` ${needle} `); });
};

export function generateAnswer(prompt) {
    const text = prompt;

    if (contains(text, ["hello", "hi", "hey"])) {
        return "Hi! I can help with study plans, explanations, practice questions, summaries, and exam preparation. Tell me the subject and the exact topic.";
    }

    if (contains(text, ["study plan", "study plans", "schedule", "schedules", "plan", "plans", "timetable", "timetables"])) {
        return "Try this focused plan:\n\n1. Choose one specific topic.\n2. Study for 25 minutes, then take a 5-minute break.\n3. Write 3–5 questions about the topic and answer them without notes.\n4. Correct what you missed.\n5. Review it again for 10 minutes tomorrow.\n\nTell me your subject and how many days you have, and I’ll tailor the plan.";
    }

    if (contains(text, ["summary", "summarize", "summarise", "summarized", "summarised", "summarizing", "summarising", "notes", "outline"])) {
        return "Paste the text or the important part of your notes here. To make a strong summary: identify the key concepts, explain each in one sentence, then create five question-and-answer flashcards. Tell me whether you want a short, detailed, or exam-focused version.";
    }

    if (contains(text, ["math", "mathematics", "algebra", "calculus", "geometry", "trigonometry", "statistics", "probability", "equation", "derivative", "integral", "quadratic", "fraction", "percentage", "function", "matrix", "vector", "pythagoras", "pythagorean", "right triangle", "limit", "logarithm", "exponent"])) {
        return mathAnswer(text);
    }

    if (contains(text, ["photosynthesis", "mitosis", "meiosis", "dna", "cell", "biology", "ecosystem", "evolution", "natural selection", "genetics", "respiration", "anatomy"]) && !contains(text, ["cell phone", "mobile network"])) {
        return biologyAnswer(text);
    }

    if (contains(text, ["chemistry", "atom", "molecule", "periodic table", "chemical reaction", "acid", "base", "mole", "bond", "oxidation", "ph", "organic chemistry"]) && !contains(text, ["database"])) {
        return chemistryAnswer(text);
    }

    if (contains(text, ["history", "historical", "world war", "revolution", "empire", "ancient", "middle ages", "cold war", "president", "civilization"]) && !contains(text, ["astronomy", "planet", "solar system"])) {
        return historyAnswer(text);
    }

    if (contains(text, ["geography", "climate", "weather", "tectonic", "continent", "population", "map", "latitude", "longitude", "river", "volcano"])) {
        return geographyAnswer(text);
    }

    if (contains(text, ["psychology", "psychological", "memory", "motivation", "stress", "anxiety", "cognitive", "behavior", "personality"])) {
        return "Psychology is easiest to understand by separating concept, evidence, and example.\n\nFor any topic, ask: What does the term mean? Which experiment or theory supports it? How would it appear in everyday life? For example, working memory is the small amount of information we can actively hold and manipulate for a short time. Chunking and retrieval practice can make it easier to use. Tell me the exact psychology topic and I’ll explain it at the right level.";
    }

    if (contains(text, ["essay", "thesis", "argument", "literary", "literature", "poem", "book report", "write an introduction", "writing"])) {
        return literatureAnswer(text);
    }

    if (contains(text, ["economics", "economy", "inflation", "supply and demand", "market", "gdp", "finance", "budget", "business"])) {
        return "Economics becomes clearer when you identify who is affected, what is scarce, and what changes the incentives. Supply and demand meet at an equilibrium price; inflation means prices are rising across the economy, reducing purchasing power. Share the exact concept or graph and I’ll explain the axes, movement, and conclusion step by step.";
    }

    if (contains(text, ["physics", "speed", "velocity", "acceleration", "force", "energy", "current", "voltage", "gravity", "momentum", "mass", "newton", "circuit", "electricity", "sky blue", "rayleigh scattering", "light scattering"])) {
        return physicsAnswer(text);
    }

    if (contains(text, ["swift", "programming", "code", "error", "bug", "xcode", "algorithm", "data structure", "binary", "database", "network", "computer science"])) {
        return computerScienceAnswer(text);
    }

    if (contains(text, ["english", "grammar", "translate", "translation", "language", "tense", "passive voice", "conditional", "vocabulary"])) {
        return languageAnswer(text);
    }

    if (contains(text, ["astronomy", "planet", "solar system", "star", "galaxy", "universe", "orbit", "moon"])) {
        return astronomyAnswer(text);
    }

    if (contains(text, ["environment", "environmental", "sustainability", "climate change", "carbon cycle", "renewable", "pollution", "biodiversity"])) {
        return environmentalScienceAnswer(text);
    }

    if (contains(text, ["philosophy", "ethics", "moral", "logic", "sociology", "politics", "government", "democracy", "civics"])) {
        return "For this humanities question, separate the concept, the strongest argument for it, the strongest objection, and a concrete example. Define every key term before evaluating it. Send the exact question and I can build a balanced explanation or essay structure without inventing evidence.";
    }

    if (contains(text, ["practice", "question", "questions", "exercise", "exercises", "test", "tests", "quiz", "quizzes"])) {
        return "I can help you practise. Tell me the subject, exact topic, and level (beginner, intermediate, or advanced). If you select a library material, I can generate source-grounded questions, a marking guide, flashcards, or a full practice exam from it.";
    }

    if (contains(text, ["exam", "exams", "test", "tests", "revision", "prepare", "preparation"])) {
        return "Before an exam, don’t only reread your notes. Use active recall: write ten questions about the topic, answer from memory, then check your work. Review the difficult parts tomorrow and again one week later.";
    }

    if (contains(text, ["i don't understand", "help", "explain"])) {
        return "Of course. Tell me exactly which concept or question is unclear and what level you are studying at. A helpful request looks like: “Explain photosynthesis simply, then give one example.”";
    }

    return "I can help with that as a study task. Tell me the subject or topic and what you need: a simple explanation, a step-by-step solution, a summary, a study plan, or practice questions.";
}

function biologyAnswer(text) {
    if (contains(text, ["photosynthesis"])) {
        return "Photosynthesis is how plants turn light energy into chemical energy. In the chloroplasts, chlorophyll captures light and the plant uses carbon dioxide and water to make glucose and oxygen.\n\nThe overall equation is: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂. The light-dependent reactions make energy carriers; the Calvin cycle uses them to build glucose.";
    }
    if (contains(text, ["mitosis", "meiosis"])) {
        return "Mitosis makes two genetically identical body cells for growth and repair. Meiosis makes four genetically different reproductive cells (gametes) with half the chromosome number.\n\nThe key comparison is: mitosis = one division, same chromosome number; meiosis = two divisions, half chromosome number and variation through crossing over.";
    }
    if (contains(text, ["dna", "genetics", "gene"])) {
        return "DNA stores genetic information using the bases A, T, C, and G. A gene is a section of DNA that helps provide instructions for a product such as a protein. DNA is copied before cell division, and mutations are changes in its sequence; their effects can be harmful, neutral, or beneficial.";
    }
    if (contains(text, ["natural selection", "evolution"])) {
        return "## Natural selection\n\nNatural selection happens when individuals in a population vary, some differences are heritable, and those differences affect survival or reproduction. Helpful traits therefore become more common across generations — individuals do not evolve because they ‘need’ to.\n\n**Example:** in a bacterial population, a few bacteria may already carry resistance to an antibiotic. The antibiotic kills susceptible bacteria, while resistant ones survive and reproduce. The population becomes more resistant over time.\n\n**Recall check:** which three conditions must be present for natural selection to change a population?";
    }
    if (contains(text, ["cell", "anatomy"])) {
        return "A cell is the basic unit of life. The nucleus stores DNA, mitochondria release usable energy, ribosomes build proteins, and the cell membrane controls what enters and leaves. Plant cells also have a cell wall, chloroplasts, and a large central vacuole.";
    }
    return "Biology is easiest to learn by connecting structure to function: what is the part, what does it do, and why does that matter? Tell me the exact process, organism, or diagram and I’ll explain it with a clear example.";
}

function chemistryAnswer(text) {
    if (contains(text, ["atom", "periodic table"])) {
        return "An atom has a nucleus containing protons and neutrons, surrounded by electrons. The atomic number equals the number of protons and identifies the element. Electrons in the outer shell largely determine how an element reacts. The periodic table is arranged by atomic number and repeating chemical properties.";
    }
    if (contains(text, ["acid", "base", "ph"])) {
        return "The pH scale measures acidity: values below 7 are acidic, 7 is neutral, and values above 7 are basic. Acids donate H⁺ ions; bases accept H⁺ or release OH⁻. A neutralisation reaction is acid + base → salt + water. Each whole-number pH step represents a tenfold change in hydrogen-ion concentration.";
    }
    if (contains(text, ["mole", "molar", "stoichiometry"])) {
        return "A mole is a counting unit: one mole contains 6.022 × 10²³ particles. To convert mass to amount, use n = m/M, where m is mass and M is molar mass. In a balanced equation, the coefficients give the mole ratio between substances.";
    }
    if (contains(text, ["bond", "molecule", "chemical reaction"])) {
        return "Ionic bonds form when electrons are transferred and oppositely charged ions attract. Covalent bonds form when atoms share electrons. In a chemical reaction atoms are rearranged, but the total number of each type of atom is conserved, so equations must be balanced.";
    }
    return "Chemistry becomes clearer when you track particles, energy, and conservation. Tell me the exact element, reaction, equation, or lab result and I’ll explain what changes at the atomic level.";
}

function historyAnswer(text) {
    if (contains(text, ["world war 1", "world war i", "first world war"])) {
        return "World War I began in 1914 after the assassination of Archduke Franz Ferdinand triggered a wider alliance crisis. Long-term causes included militarism, rival alliances, imperial competition, and nationalism. Trench warfare and industrial weapons created enormous casualties. The war ended in 1918, and the Treaty of Versailles reshaped Europe while leaving tensions that contributed to later conflict.";
    }
    if (contains(text, ["world war 2", "world war ii", "second world war"])) {
        return "World War II lasted from 1939 to 1945. In Europe it began when Nazi Germany invaded Poland. Expansionism, the weakness of collective security, unresolved tensions after World War I, and totalitarian regimes were major causes. Key turning points included Stalingrad, Midway, and D-Day. Its consequences included the Holocaust's devastation, the creation of the United Nations, decolonisation, and the beginning of the Cold War.";
    }
    if (contains(text, ["french revolution"])) {
        return "The French Revolution began in 1789 because of state debt, unequal taxation, food shortages, Enlightenment ideas, and a political crisis. The fall of the Bastille became a symbol of resistance. The revolution ended feudal privileges and promoted citizenship and legal equality, but also produced violence during the Reign of Terror and eventually helped Napoleon rise to power.";
    }
    if (contains(text, ["cold war"])) {
        return "The Cold War was a global rivalry after World War II between the United States and the Soviet Union. It involved competing political and economic systems, nuclear deterrence, propaganda, alliances, and proxy wars rather than direct full-scale war between the superpowers. The Berlin Blockade, Cuban Missile Crisis, Vietnam War, and collapse of the Soviet Union are central turning points.";
    }
    return "A strong history explanation should connect cause → event → consequence. Start with the time and place, identify the main people or groups, then separate short-term effects from long-term change. Tell me the exact event or period and I’ll build a concise timeline, causes, turning points, and consequences.";
}

function physicsAnswer(text) {
    if (contains(text, ["sky blue", "rayleigh scattering", "light scattering"])) {
        return "## Why the sky looks blue\n\nSunlight contains many colours. When it enters Earth's atmosphere, tiny gas molecules scatter shorter wavelengths much more strongly than longer wavelengths. Blue light is therefore scattered across the sky and reaches your eyes from many directions. This is called **Rayleigh scattering**.\n\nViolet scatters even more, but sunlight contains less violet, some is absorbed high in the atmosphere, and human vision is less sensitive to it. Near sunset, light travels through more atmosphere, so much of the blue is scattered away and reds and oranges remain.";
    }
    if (contains(text, ["speed", "velocity", "acceleration"])) {
        return "Speed is distance divided by time: v = s/t. Velocity also includes direction. Acceleration is the change in velocity per unit time: a = Δv/Δt. For constant acceleration, useful equations include v = u + at and s = ut + ½at². List known values with units before choosing an equation.";
    }
    if (contains(text, ["newton", "force", "mass"])) {
        return "Newton's first law describes inertia. The second law connects net force, mass, and acceleration: F = ma. The third law says forces occur in equal and opposite pairs acting on different objects. Draw a free-body diagram and add forces as vectors before calculating the net force.";
    }
    if (contains(text, ["energy", "work", "power", "momentum"])) {
        return "Work transfers energy: W = Fd when force acts along the displacement. Kinetic energy is ½mv², gravitational potential energy near Earth is mgh, and power is energy transferred per second: P = E/t. Momentum is p = mv and is conserved in an isolated collision.";
    }
    if (contains(text, ["current", "voltage", "circuit", "electricity", "resistance"])) {
        return "Current is charge flow per second, voltage is energy transferred per unit charge, and resistance opposes current. Ohm's law is V = IR. In series, current is the same and resistances add; in parallel, voltage is the same across branches and total resistance decreases.";
    }
    return "For physics, list the known quantities, the unknown quantity, and units. Draw the system, choose the law that connects the values, rearrange symbolically, then substitute and check whether the result is physically reasonable. Send the full question for a line-by-line solution.";
}

function computerScienceAnswer(text) {
    if (contains(text, ["database", "database index", "relational database"])) {
        if (contains(text, ["database index", "index does", "index work"])) {
            return "## Database indexes\n\nA database index is an extra data structure that helps the database find rows without scanning an entire table. It commonly stores selected column values in an ordered structure such as a B-tree, together with pointers to the matching rows.\n\nIndexes make reads and filtering much faster, but they use storage and make inserts, updates, and deletes slightly slower because the index must also be maintained. A good index supports columns frequently used in `WHERE`, `JOIN`, or `ORDER BY` operations.";
        }
        return "## Databases\n\nA database is an organised collection of data managed so it can be stored, searched, changed, and protected reliably. In a relational database, data is kept in tables made of rows and columns; keys connect related tables, and SQL is commonly used to query them.\n\nA database management system also handles validation, concurrent users, permissions, backups, and transactions — not just file storage.";
    }
    if (contains(text, ["algorithm", "complexity", "big o"])) {
        return "An algorithm is a precise sequence of steps for solving a problem. Evaluate it for correctness, time complexity, and space complexity. Big-O describes how resource use grows with input size: O(1) is constant, O(log n) logarithmic, O(n) linear, and O(n²) quadratic.";
    }
    if (contains(text, ["data structure", "array", "stack", "queue", "tree", "dictionary"])) {
        return "Choose a data structure by the operations you need. Arrays give indexed access, stacks use last-in-first-out, queues use first-in-first-out, dictionaries provide key-based lookup, and trees represent hierarchy. Compare lookup, insertion, deletion, ordering, and memory cost.";
    }
    if (contains(text, ["binary", "bit", "byte"])) {
        return "Binary uses powers of two. Reading from right to left, place values are 1, 2, 4, 8, 16, and so on. For example, 10110₂ = 16 + 4 + 2 = 22₁₀. A bit is one binary digit; eight bits usually form one byte.";
    }
    if (contains(text, ["network", "internet", "http", "ip address"])) {
        return "A network connects devices that exchange packets. IP addresses identify endpoints, DNS translates domain names to addresses, TCP provides ordered reliable delivery, and HTTP defines web requests and responses. HTTPS adds encryption and identity verification through TLS.";
    }
    return "For programming, share the exact task, code, and error message. State the expected and actual behaviour. I can trace the data flow, explain the concept, propose a smaller reproducible test, and help verify a fix rather than only guessing at syntax.";
}

function literatureAnswer(text) {
    if (contains(text, ["poem", "poetry"])) {
        return "Analyse a poem in layers: speaker and situation, central tension, imagery and symbols, sound and rhythm, structural shifts, then the effect on meaning. Do not only name a technique—explain how the specific word or pattern shapes the reader's interpretation.";
    }
    if (contains(text, ["thesis", "essay", "argument", "introduction"])) {
        return "Build one clear line of reasoning: 1. Claim—answer the question. 2. Evidence—use a precise quotation or example. 3. Analysis—explain how the evidence proves the claim. 4. Link—connect it back to the thesis. A strong introduction ends with a specific, arguable thesis rather than a topic announcement.";
    }
    return "For literature, connect form, language, context, and meaning. Identify what changes in the text, choose precise evidence, then explain why the writer's choice matters. Send the title, passage, or question and I can help build an interpretation while preserving your own voice.";
}

function languageAnswer(text) {
    if (contains(text, ["passive voice"])) {
        return "The passive voice focuses on the receiver of an action: object + form of ‘be’ + past participle. ‘The scientist measured the sample’ becomes ‘The sample was measured by the scientist.’ Use it when the action or result matters more than the actor.";
    }
    if (contains(text, ["conditional"])) {
        return "English conditionals connect a condition and a result. Zero: if + present, present for general truths. First: if + present, will + verb for a real future possibility. Second: if + past, would + verb for an unreal situation. Third: if + past perfect, would have + past participle for an unreal past.";
    }
    if (contains(text, ["tense", "present perfect", "past simple"])) {
        return "Choose tense from the time relationship. Past simple describes a finished past time: ‘I studied yesterday.’ Present perfect connects a past action to now or leaves the time unfinished: ‘I have studied this week.’ Look for finished-time markers such as yesterday versus unfinished periods such as today.";
    }
    return "Send the sentence, draft, or language topic. I can correct grammar, explain the rule, compare natural alternatives, build vocabulary practice, and create a short exercise with answers. I will keep your intended meaning and writing voice.";
}

function astronomyAnswer(text) {
    if (contains(text, ["closest planet", "planet closest", "nearest planet"]) && contains(text, ["sun"])) {
        return "**Mercury** is the closest planet to the Sun, at an average distance of about 58 million kilometres (0.39 AU). It completes one orbit in roughly 88 Earth days. Venus is the second planet from the Sun.";
    }
    if (contains(text, ["orbit", "gravity"])) {
        return "An orbit is continuous free fall: gravity pulls an object inward while its sideways velocity keeps it from falling straight down. Planets follow elliptical orbits, moving faster when closer to the Sun and slower when farther away.";
    }
    if (contains(text, ["star", "sun"])) {
        return "A star forms when gravity compresses gas until the core becomes hot enough for nuclear fusion. Main-sequence stars fuse hydrogen into helium. A star's mass largely determines its lifetime and whether it ends as a white dwarf, neutron star, or black hole.";
    }
    return "Astronomy connects observations with gravity, light, scale, and time. Tell me the exact planet, object, or process and I can explain the evidence, the governing principle, and a useful scale comparison.";
}

function environmentalScienceAnswer(text) {
    if (contains(text, ["climate change", "greenhouse", "carbon cycle"])) {
        return "Greenhouse gases absorb and re-emit outgoing infrared radiation, warming the lower atmosphere. Human activities increase carbon dioxide, methane, and other gases, shifting Earth's energy balance. Evidence includes temperature records, ocean heat, ice loss, sea-level rise, and changes in ecosystems.";
    }
    if (contains(text, ["biodiversity", "ecosystem"])) {
        return "Biodiversity includes variation within species, between species, and across ecosystems. It supports resilience and ecosystem services such as pollination, soil formation, and water regulation. Habitat loss, overuse, invasive species, pollution, and climate change are major pressures.";
    }
    return "For an environmental question, connect the physical mechanism, ecological effect, human drivers, evidence, and realistic response. Distinguish mitigation, which reduces causes, from adaptation, which reduces harm.";
}

function geographyAnswer(text) {
    if (contains(text, ["climate", "weather"])) {
        return "Weather is the short-term state of the atmosphere; climate is the long-term pattern. Climate is shaped by latitude, altitude, distance from the sea, ocean currents, and prevailing winds. When explaining a climate graph, describe temperature, precipitation, seasonality, and the physical reasons behind the pattern.";
    }
    if (contains(text, ["tectonic", "volcano", "earthquake"])) {
        return "Tectonic plates move over the mantle. At divergent boundaries they move apart, at convergent boundaries they collide, and at transform boundaries they slide past each other. Most earthquakes and volcanoes occur near these boundaries because stress and rising magma are concentrated there.";
    }
    return "Geography connects place, people, and physical processes. Tell me the location or topic and I’ll explain the map, key data, causes, and human or environmental consequences in a clear structure.";
}

function mathAnswer(text) {
    if (contains(text, ["quadratic", "parabola", "ax2", "x^2", "x²"])) {
        return "## Quadratic equations\n\nA quadratic equation has the form **ax² + bx + c = 0**, where a ≠ 0.\n\n**The reliable method**\n1. Move everything to one side so the equation equals zero.\n2. Identify a, b, and c.\n3. Calculate the discriminant: **Δ = b² − 4ac**.\n4. Use **x = (−b ± √Δ) / 2a**.\n5. Substitute each answer back into the original equation.\n\n**Example:** x² − 5x + 6 = 0\nHere a = 1, b = −5, c = 6, so Δ = 25 − 24 = 1.\nTherefore x = (5 ± 1) / 2, giving **x = 3 or x = 2**.\n\nIf Δ > 0 there are two real solutions, Δ = 0 gives one repeated solution, and Δ < 0 gives no real solutions.";
    }

    if (contains(text, ["derivative", "derivatives", "differentiate", "differentiation", "gradient", "slope of a curve"])) {
        if (contains(text, ["x^2", "x²", "x2"])) {
            return "The derivative of **f(x) = x²** is **f′(x) = 2x**.\n\nUsing the power rule, d/dx(xⁿ) = n·xⁿ⁻¹, so d/dx(x²) = 2·x¹ = 2x. At x = 3, the slope is 6.";
        }
        return "## Derivatives\n\nA derivative measures the **instantaneous rate of change**: geometrically, it is the slope of a curve at one point.\n\n**Core rules**\n- Constant: d/dx(c) = 0\n- Power rule: d/dx(xⁿ) = n·xⁿ⁻¹\n- Sum rule: differentiate each term separately\n- Product: (fg)' = f'g + fg'\n- Chain rule: d/dx f(g(x)) = f'(g(x))·g'(x)\n\n**Example:** f(x) = 3x² − 4x + 1\nf'(x) = 6x − 4.\nAt x = 2, the slope is 6(2) − 4 = **8**.\n\nSend me the exact function if you want a full line-by-line solution.";
    }

    if (contains(text, ["integral", "integrals", "integrate", "integration", "antiderivative", "area under"])) {
        if (contains(text, ["x^2", "x²", "x2"])) {
            return "The indefinite integral of **x²** is **x³/3 + C**.\n\nThe power rule is ∫xⁿ dx = xⁿ⁺¹/(n+1) + C, so the exponent increases from 2 to 3 and we divide by 3. Differentiate x³/3 to check: it gives x².";
        }
        return "## Integrals\n\nAn integral reverses differentiation. A definite integral also measures signed area under a curve.\n\n**Power rule:** ∫xⁿ dx = xⁿ⁺¹/(n+1) + C, for n ≠ −1.\n\n**Example:** ∫(3x² − 4x + 1) dx = x³ − 2x² + x + C.\n\nFor a definite integral, find an antiderivative F and calculate **F(b) − F(a)**. The constant C disappears. For area questions, check whether the curve is below the x-axis and split the interval if it crosses.";
    }

    if (contains(text, ["linear equation", "simultaneous", "system of equations", "solve for x"])) {
        return "## Linear equations\n\nThe goal is to isolate the unknown while keeping both sides balanced.\n\n**Example:** 3x + 5 = 20\n1. Subtract 5: 3x = 15.\n2. Divide by 3: **x = 5**.\n\nFor two equations, you can use substitution or elimination. After solving, substitute the values into **both original equations** to check them. Share your equations and I’ll solve them step by step.";
    }

    if (contains(text, ["trigonometry", "sine", "cosine", "cos ", "tangent", "tan ", "sin "])) {
        return "## Trigonometry\n\nIn a right triangle, relative to an angle θ:\n- **sin θ = opposite / hypotenuse**\n- **cos θ = adjacent / hypotenuse**\n- **tan θ = opposite / adjacent**\n\nA useful identity is **sin²θ + cos²θ = 1**.\n\n**Example:** if the opposite side is 3 and the hypotenuse is 5, sin θ = 3/5 = 0.6, so θ ≈ **36.9°**. Make sure your calculator is in degrees when the question uses degrees.";
    }

    if (contains(text, ["probability", "chance", "expected value", "combinatorics", "combination", "combinations", "permutation", "permutations"])) {
        return "## Probability\n\nProbability is a number from 0 to 1: **P(event) = favourable outcomes / all equally likely outcomes**.\n\nFor independent events, multiply: P(A and B) = P(A)·P(B).\nFor mutually exclusive alternatives, add: P(A or B) = P(A) + P(B).\n\n**Example:** the chance of rolling a 6 and then a 6 is 1/6 · 1/6 = **1/36**. Always define the sample space before calculating.";
    }

    if (contains(text, ["percentage", "percent", "discount", "increase", "decrease"])) {
        return "## Percentages\n\nA percentage means “out of 100”. Convert p% to a decimal by dividing by 100.\n\n- **p% of N:** N · p/100\n- **Increase by p%:** N · (1 + p/100)\n- **Decrease by p%:** N · (1 − p/100)\n\n**Example:** 80 increased by 15% = 80 · 1.15 = **92**. A 15% decrease after that is not back to 80, because the second percentage uses a different base.";
    }

    if (contains(text, ["pythagoras", "pythagorean", "right triangle", "distance formula"])) {
        return "## Pythagorean theorem\n\nFor a right triangle, **a² + b² = c²**, where c is the hypotenuse (the side opposite the right angle).\n\n**Example:** with legs 3 and 4, c = √(3² + 4²) = √25 = **5**.\n\nIf you are finding a leg, rearrange first: a = √(c² − b²).";
    }

    if (contains(text, ["limit", "limits", "continuity"])) {
        return "## Limits and continuity\n\nA limit describes the value a function approaches as x gets close to a number. It does not always equal the value of the function at that point.\n\n**Example:** lim(x→2) (x² − 4)/(x − 2). Factor the numerator: (x−2)(x+2)/(x−2) = x+2. The limit is therefore **4**.\n\nA function is continuous at a point when its limit, its function value, and its left/right behaviour all agree.";
    }

    if (contains(text, ["function", "domain", "range", "composition"])) {
        return "## Functions\n\nA function maps every allowed input x to exactly one output f(x).\n\n- The **domain** is the set of allowed inputs.\n- The **range** is the set of outputs.\n- To evaluate f(3), replace every x with 3.\n\n**Example:** f(x) = 2x + 1, so f(3) = 2·3 + 1 = **7**. For a composition, (f∘g)(x) means f(g(x)): evaluate g first, then use that result in f.";
    }

    if (contains(text, ["mean", "median", "standard deviation", "variance", "statistics"])) {
        return "## Descriptive statistics\n\n- **Mean:** add all values and divide by the number of values.\n- **Median:** sort the values and take the middle one (or the average of the two middle values).\n- **Range:** largest value − smallest value.\n- **Standard deviation:** how spread out values are from the mean.\n\nFor 2, 4, 6, 8, the mean is (2+4+6+8)/4 = **5**, and the median is (4+6)/2 = **5**.";
    }

    if (contains(text, ["fraction", "fractions", "rational number"])) {
        return "## Fractions\n\nTo add or subtract fractions, use a common denominator. To multiply, multiply numerators and denominators. To divide, multiply by the reciprocal.\n\n**Example:** 2/3 + 1/6 = 4/6 + 1/6 = **5/6**.\n\nAlways simplify the final fraction by dividing the numerator and denominator by their greatest common factor.";
    }

    return "## Let’s solve the math clearly\n\n1. Write down what is known.\n2. State exactly what must be found.\n3. Choose the rule or formula.\n4. Substitute values with units and simplify one step at a time.\n5. Check the result in the original question.\n\nTell me the exact topic or paste the problem, and I’ll give you a complete step-by-step solution.";
}
