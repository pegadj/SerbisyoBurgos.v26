/**
 * Everything the public should be able to learn about Barangay Burgos, in ONE place.
 *
 *   - The landing page (index.html) shows it:    GET /public/barangay-profile
 *   - SB Assistant (the chatbot) learns from it:  node scripts/seed-barangay-knowledge.js
 *
 * HOW TO FILL IT IN
 *   1. Type the real information into the empty fields below (marked "FILL IN").
 *      Anything left empty ('' or []) is simply not shown and the assistant will not talk about it.
 *   2. Restart the backend so the landing page picks it up.
 *   3. Run   node scripts/seed-barangay-knowledge.js   so SB Assistant learns it. Safe to run again:
 *      it adds new answers and never overwrites a FAQ the barangay has edited by hand.
 *
 * Only write facts you are sure about. The assistant repeats exactly what is written here.
 *
 * Office hours, contact number, e-mail, address and the available services are NOT kept here:
 * they come from Configuration and the Service Catalog, so they never go out of date.
 */
module.exports = {
  name: "Barangay Burgos",
  formerName: "Poblacion",
  municipality: "San Marcelino",
  province: "Zambales",
  region: "Central Luzon (Region III)",

  // ---- Already filled in from public sources (please double-check them) ----------------------------------------
  about:
    "Barangay Burgos, formerly known as Poblacion, is one of the 18 barangays of the Municipality of San Marcelino in the province of Zambales, Central Luzon. San Marcelino is a landlocked municipality in the southern part of Zambales.",
  municipalityFacts: {
    barangayCount: 18,
    nameOrigin: "San Marcelino was named after Marcelino, its first Teniente del Barrio. After the people were Christianized, they chose Guillermo (St. William) as the town's patron saint."
  },

  // ---- FILL IN: leave '' or [] until you have the real information -------------------------------------------------
  history: "",              // A few sentences about how Barangay Burgos began and its past names.
  mission: "",              // Mission/vision of the barangay, if it has one.
  officials: [              // { position: "Punong Barangay", name: "Full name" } — add Kagawads, SK Chairperson, Secretary, Treasurer...
    { position: "Acting Punong Barangay", name: "Hon. Lilibeth C. Ballon" },
    { position: "SK Chairman", name: "Hon. Arvin L. Hipolito" },
    { position: "Committee on Education, Trade & Industry, and Ethic, Laws Ways & Means; Committee on Social Service Indigenous People, Women & Family", name: "Hon. Gemma F. Gelacio" },
    { position: "Committee on Agriculture & Environment & Infrastructure", name: "Hon. Gamie C. Asanion" },
    { position: "Committee on Transportation & Communication and Water & Power", name: "Hon. Arnel D. Lim" },
    { position: "Committee on Health & Sanitation", name: "Hon. Mercelita M. Silvestre" },
    { position: "Committee on Peace & Order", name: "Hon. Michael A. Brindez" },
  ],
  programs: [               // { title: "Feeding program", description: "Who it is for and when/where" }
    // { title: "", description: "" },
  ],
  facilities: [             // { name: "Barangay Health Center", description: "Where it is and what it offers" } (covered court, school, chapel, market...)
    // { name: "", description: "" },
  ],
  hotlines: [               // { name: "Barangay Tanod / BPSO", number: "09xx xxx xxxx" } (fire, police, rescue, health, MDRRMO...)
    // { name: "", number: "" },
  ],
  events: [                 // { title: "Barangay fiesta", when: "e.g. every January 10", description: "" }
    // { title: "", when: "", description: "" },
  ],
  moreFaqs: [               // Any other question residents ask: { question, answer, keywords: ["word", "salita"] }
    {
      question: "What are the barangay committees and who is in charge of each? / Anu-ano ang mga komite ng barangay at sino ang namumuno sa bawat isa?",
      answer: "The committees of Barangay Burgos and the officials in charge of them are: Committee on Budget & Appropriation and Finance and Brgy. Affairs - Hon. Lilibeth C. Ballon; Committee on Games & Amusement, Youth & Sports Development, Tourism - Hon. Arvin L. Hipolito (SK Chairman); Committee on Education, Trade & Industry, and Ethic, Laws Ways & Means and Committee on Social Service Indigenous People, Women & Family - Hon. Gemma F. Gelacio; Committee on Agriculture & Environment & Infrastructure - Hon. Gamie C. Asanion; Committee on Transportation & Communication and Water & Power - Hon. Arnel D. Lim; Committee on Health & Sanitation - Hon. Mercelita M. Silvestre; Committee on Peace & Order - Hon. Michael A. Brindez.",
      keywords: ["committee", "committees", "komite", "chairman", "chairperson", "namumuno", "in charge", "kagawad", "council", "konseho", "officials", "opisyal"]
    },
    {
      question: "What committee is Hon. Lilibeth C. Ballon in charge of? / Anong komite ang hawak ni Hon. Lilibeth Ballon?",
      answer: "Hon. Lilibeth C. Ballon is in charge of the Committee on Budget & Appropriation and Finance and Brgy. Affairs.",
      keywords: ["lilibeth", "ballon", "budget", "appropriation", "finance", "pondo", "pananalapi", "barangay affairs", "brgy affairs", "acting punong barangay", "kapitan"]
    },
    {
      question: "Who is in charge of Games & Amusement, Youth & Sports Development and Tourism? / Sino ang may hawak ng kabataan, palakasan at turismo?",
      answer: "The Committee on Games & Amusement, Youth & Sports Development, Tourism is headed by Hon. Arvin L. Hipolito, the SK Chairman.",
      keywords: ["arvin", "hipolito", "sk", "sk chairman", "sk chairperson", "youth", "kabataan", "sports", "palakasan", "games", "amusement", "tourism", "turismo"]
    },
    {
      question: "Who is in charge of Education, Trade & Industry, Ethics and Social Services? / Sino ang may hawak ng edukasyon, kalakalan, at serbisyong panlipunan?",
      answer: "Hon. Gemma F. Gelacio is in charge of two committees: the Committee on Education, Trade & Industry, and Ethic, Laws Ways & Means, and the Committee on Social Service Indigenous People, Women & Family.",
      keywords: ["gemma", "gelacio", "education", "edukasyon", "paaralan", "trade", "industry", "kalakalan", "ethics", "laws", "ways and means", "social service", "indigenous", "katutubo", "women", "kababaihan", "family", "pamilya"]
    },
    {
      question: "Who is in charge of Agriculture, Environment and Infrastructure? / Sino ang may hawak ng agrikultura, kapaligiran at imprastraktura?",
      answer: "The Committee on Agriculture & Environment & Infrastructure is headed by Hon. Gamie C. Asanion.",
      keywords: ["gamie", "asanion", "agriculture", "agrikultura", "magsasaka", "sakahan", "environment", "kapaligiran", "infrastructure", "imprastraktura", "kalsada", "road"]
    },
    {
      question: "Who is in charge of Transportation, Communication, Water and Power? / Sino ang may hawak ng transportasyon, komunikasyon, tubig at kuryente?",
      answer: "The Committee on Transportation & Communication and Water & Power is headed by Hon. Arnel D. Lim.",
      keywords: ["arnel", "lim", "transportation", "transportasyon", "sasakyan", "communication", "komunikasyon", "water", "tubig", "power", "kuryente", "ilaw"]
    },
    {
      question: "Who is in charge of Health & Sanitation? / Sino ang may hawak ng kalusugan at kalinisan?",
      answer: "The Committee on Health & Sanitation is headed by Hon. Mercelita M. Silvestre.",
      keywords: ["mercelita", "silvestre", "health", "kalusugan", "sanitation", "kalinisan", "sanitasyon", "clinic", "health center", "bhw"]
    },
    {
      question: "Who is in charge of Peace & Order? / Sino ang may hawak ng katahimikan at kaayusan?",
      answer: "The Committee on Peace & Order is headed by Hon. Michael A. Brindez.",
      keywords: ["michael", "brindez", "peace", "order", "peace and order", "katahimikan", "kaayusan", "seguridad", "tanod", "krimen", "away"]
    },
  ],

  // Where the verified facts above came from (for the person maintaining this file; never shown to residents).
  sources: [
    "https://www.philatlas.com/luzon/r03/zambales/san-marcelino/burgos.html",
    "https://www.barangaydirectory.com/barangay/san-marcelino/burgos",
    "https://sanmarcelinozambales.gov.ph/?p=28"
  ]
};