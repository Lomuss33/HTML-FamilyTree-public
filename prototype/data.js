// Fictional demo family for the prototype. No real people.
// Dates: "YYYY-MM-DD", "YYYY", or "~YYYY" (approximate).
export const DEFAULT_ME = "luka-horvat";

export const people = [
  { id: "ivan-horvat", given: "Ivan", surname: "Horvat", nickname: "Ive", gender: "M", parents: [], partners: ["marija-horvat"],
    events: [
      { type: "birth", date: "1921-03-14", place: "Split" },
      { type: "occupation", date: "1938", place: "Split", value: { hr: "ribar", en: "fisherman", de: "Fischer" } },
      { type: "marriage", date: "1946-06-02", place: "Split", with: "marija-horvat" },
      { type: "death", date: "1994-11-20", place: "Split" }],
    story: "Ive je cijeli život proveo uz more. Svako jutro prije zore isplovio bi gajetom „Marija”, nazvanom po supruzi. Unuci i danas prepričavaju njegove priče o buri iz 1956. i miris ribe na rivi.",
    photos: ["Ive na gajeti, 1955.", "Vjenčanje, 1946.", "Riva u Splitu, 1960-ih"] },
  { id: "marija-horvat", given: "Marija", surname: "Horvat", birthName: "Kovačić", gender: "F", parents: [], partners: ["ivan-horvat"],
    events: [
      { type: "birth", date: "1925-12-08", place: "Hvar" },
      { type: "move", date: "1946", place: "Split" },
      { type: "death", date: "2010-02-14", place: "Split" }],
    story: "Baka Marija došla je s Hvara s jednim koferom i receptom za hvarsku gregadu koji se u obitelji čuva do danas.",
    photos: ["Marija s djecom, 1955.", "Lavanda na Hvaru"] },
  { id: "ante-babic", given: "Ante", surname: "Babić", gender: "M", parents: [], partners: ["kata-babic"],
    events: [
      { type: "birth", date: "1919-04-02", place: "Sinj" },
      { type: "occupation", date: "~1935", place: "Sinj", value: { hr: "poljoprivrednik", en: "farmer", de: "Landwirt" } },
      { type: "marriage", date: "1947", place: "Sinj", with: "kata-babic" },
      { type: "death", date: "1988-08-15", place: "Sinj" }],
    story: "Ante je tri puta nosio koplje na Sinjskoj alci kao momak u pratnji i nikad nije propustio Veliku Gospu.",
    photos: ["Alka, 1950-ih"] },
  { id: "kata-babic", given: "Kata", surname: "Babić", birthName: "Perić", gender: "F", parents: [], partners: ["ante-babic"],
    events: [
      { type: "birth", date: "1923-07-26", place: "Trilj" },
      { type: "death", date: "2015-01-30", place: "Sinj" }],
    photos: ["Kata u nošnji"] },

  { id: "josip-horvat", given: "Josip", surname: "Horvat", nickname: "Joško", gender: "M", parents: ["ivan-horvat", "marija-horvat"], partners: ["ana-horvat"],
    events: [
      { type: "birth", date: "1948-09-10", place: "Split" },
      { type: "occupation", date: "1967", place: "Split", value: { hr: "brodograditelj", en: "shipbuilder", de: "Schiffbauer" } },
      { type: "marriage", date: "1973-05-19", place: "Split", with: "ana-horvat" },
      { type: "death", date: "2019-03-03", place: "Split" }],
    story: "Joško je četrdeset godina radio u brodogradilištu. Na porinuću svakog broda vodio je cijelu obitelj na rivu.",
    photos: ["Porinuće broda, 1978.", "S unucima na Marjanu", "Brodogradilište", "Obiteljski ručak, 1999."] },
  { id: "ana-horvat", given: "Ana", surname: "Horvat", birthName: "Babić", gender: "F", parents: ["ante-babic", "kata-babic"], partners: ["josip-horvat"],
    events: [
      { type: "birth", date: "1951-12-18", place: "Sinj" },
      { type: "education", date: "1972", place: "Split", value: { hr: "Učiteljska škola", en: "Teacher training college", de: "Lehrerbildungsanstalt" } },
      { type: "occupation", date: "1973", place: "Split", value: { hr: "učiteljica", en: "teacher", de: "Lehrerin" } },
      { type: "residence", date: "1973", place: "Split" }],
    story: "Baka Ana učila je generacije splitske djece čitati. Svaki Božić još uvijek peče fritule za cijelu obitelj.",
    photos: ["Ana u razredu, 1985.", "Fritule za Božić", "Sinj, 1960."] },
  { id: "marko-horvat", given: "Marko", surname: "Horvat", gender: "M", parents: ["ivan-horvat", "marija-horvat"], partners: ["vesna-horvat"],
    events: [
      { type: "birth", date: "1952-02-25", place: "Split" },
      { type: "occupation", date: "1975", place: "Rijeka", value: { hr: "kapetan duge plovidbe", en: "sea captain", de: "Kapitän" } },
      { type: "residence", date: "1980", place: "Rijeka" }],
    photos: ["Na mostu broda"] },
  { id: "vesna-horvat", given: "Vesna", surname: "Horvat", birthName: "Matić", gender: "F", parents: [], partners: ["marko-horvat"],
    events: [{ type: "birth", date: "1955-10-11", place: "Rijeka" }] },
  { id: "dragan-novak", given: "Dragan", surname: "Novak", gender: "M", parents: [], partners: ["ljubica-novak"],
    events: [
      { type: "birth", date: "1950-06-30", place: "Zagreb" },
      { type: "occupation", date: "1975", place: "Zagreb", value: { hr: "inženjer", en: "engineer", de: "Ingenieur" } }],
    photos: ["Dragan i Ljubica, 1976."] },
  { id: "ljubica-novak", given: "Ljubica", surname: "Novak", birthName: "Šimić", gender: "F", parents: [], partners: ["dragan-novak"],
    events: [
      { type: "birth", date: "1953-12-24", place: "Varaždin" },
      { type: "move", date: "1974", place: "Zagreb" }],
    story: "Ljubica je rođena na Badnjak, pa se u obitelji Novak Badnjak uvijek slavi dvostruko." },

  { id: "tomislav-horvat", given: "Tomislav", surname: "Horvat", nickname: "Tomo", gender: "M", parents: ["josip-horvat", "ana-horvat"], partners: ["petra-horvat"],
    events: [
      { type: "birth", date: "1975-01-17", place: "Split" },
      { type: "education", date: "1999", place: "Zagreb", value: { hr: "Medicinski fakultet", en: "School of Medicine", de: "Medizinische Fakultät" } },
      { type: "occupation", date: "2000", place: "Zagreb", value: { hr: "liječnik", en: "doctor", de: "Arzt" } },
      { type: "marriage", date: "2001-09-08", place: "Zagreb", with: "petra-horvat" },
      { type: "residence", date: "2001", place: "Zagreb" }],
    story: "Tomo je otišao studirati u Zagreb „na godinu dana” i ostao. Ljeta i dalje provodi u Splitu.",
    photos: ["Promocija, 1999.", "Vjenčanje, 2001.", "S Lukom i Lucijom", "Bol, 2015.", "Obiteljska slika, 2024."] },
  { id: "petra-horvat", given: "Petra", surname: "Horvat", birthName: "Novak", gender: "F", parents: ["dragan-novak", "ljubica-novak"], partners: ["tomislav-horvat"],
    events: [
      { type: "birth", date: "1978-04-22", place: "Zagreb" },
      { type: "occupation", date: "2003", place: "Zagreb", value: { hr: "arhitektica", en: "architect", de: "Architektin" } }],
    photos: ["Petra na gradilištu", "Vjenčanje, 2001."] },
  { id: "maja-juric", given: "Maja", surname: "Jurić", birthName: "Horvat", gender: "F", parents: ["josip-horvat", "ana-horvat"], partners: ["goran-juric"],
    events: [
      { type: "birth", date: "1979-08-03", place: "Split" },
      { type: "occupation", date: "2004", place: "Split", value: { hr: "novinarka", en: "journalist", de: "Journalistin" } },
      { type: "marriage", date: "2006-07-15", place: "Makarska", with: "goran-juric" }] },
  { id: "goran-juric", given: "Goran", surname: "Jurić", gender: "M", parents: [], partners: ["maja-juric"],
    events: [{ type: "birth", date: "1976-11-29", place: "Makarska" }] },
  { id: "dario-horvat", given: "Dario", surname: "Horvat", gender: "M", parents: ["marko-horvat", "vesna-horvat"], partners: [],
    events: [
      { type: "birth", date: "1980-12-12", place: "Rijeka" },
      { type: "occupation", date: "2005", place: "Rijeka", value: { hr: "programer", en: "software developer", de: "Softwareentwickler" } }] },
  { id: "filip-novak", given: "Filip", surname: "Novak", gender: "M", parents: ["dragan-novak", "ljubica-novak"], partners: [],
    events: [
      { type: "birth", date: "1981-02-09", place: "Zagreb" },
      { type: "move", date: "2010", place: "München" },
      { type: "occupation", date: "2010", place: "München", value: { hr: "kuhar", en: "chef", de: "Koch" } }],
    story: "Filip vodi mali restoran u Münchenu u kojem se petkom kuha samo dalmatinski.",
    photos: ["Restoran u Münchenu"] },

  { id: "luka-horvat", given: "Luka", surname: "Horvat", gender: "M", parents: ["tomislav-horvat", "petra-horvat"], partners: ["sara-kovac"],
    events: [
      { type: "birth", date: "2003-07-07", place: "Zagreb" },
      { type: "education", date: "2022", place: "Zagreb", value: { hr: "FER", en: "Faculty of Electrical Engineering", de: "Fakultät für Elektrotechnik" } }],
    photos: ["Matura, 2022.", "Mia, prvi dan"] },
  { id: "sara-kovac", given: "Sara", surname: "Kovač", gender: "F", parents: [], partners: ["luka-horvat"],
    events: [{ type: "birth", date: "2004-03-30", place: "Osijek" }] },
  { id: "mia-horvat", given: "Mia", surname: "Horvat", gender: "F", parents: ["luka-horvat", "sara-kovac"], partners: [],
    events: [{ type: "birth", date: "2025-10-01", place: "Zagreb" }], photos: ["Mia, 1 dan"] },
  { id: "lucija-horvat", given: "Lucija", surname: "Horvat", gender: "F", parents: ["tomislav-horvat", "petra-horvat"], partners: [],
    events: [{ type: "birth", date: "2006-12-05", place: "Zagreb" }] },
  { id: "nika-juric", given: "Nika", surname: "Jurić", gender: "F", parents: ["maja-juric", "goran-juric"], partners: [],
    events: [{ type: "birth", date: "2008-05-14", place: "Split" }] },
  { id: "leo-horvat", given: "Leo", surname: "Horvat", gender: "M", parents: ["dario-horvat"], partners: [],
    events: [{ type: "birth", date: "2012-09-21", place: "Rijeka" }] }
];
