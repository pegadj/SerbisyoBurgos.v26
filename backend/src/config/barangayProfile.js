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
    // { position: "Punong Barangay", name: "" },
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
    // { question: "Where do I report a stray animal?", answer: "", keywords: ["stray", "aso", "pusa"] },
  ],

  // Where the verified facts above came from (for the person maintaining this file; never shown to residents).
  sources: [
    "https://www.philatlas.com/luzon/r03/zambales/san-marcelino/burgos.html",
    "https://www.barangaydirectory.com/barangay/san-marcelino/burgos",
    "https://sanmarcelinozambales.gov.ph/?p=28"
  ]
};