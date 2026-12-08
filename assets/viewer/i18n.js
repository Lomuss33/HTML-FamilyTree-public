// Interface text: Croatian first, English second, German third.
// English strings match the original wording used by status checks and tests.
export const LANGS = ["hr", "en", "de"];
const STORAGE_KEY = "family-lang";

const dict = {
  hr: {
    treeHelp: "Kako čitati stablo", lg_up: "Bake, djedovi, tetke, stričevi, ujaci", lg_down: "Unuci, sinovci, sestrići", g_grand: "Bake i djedovi", g_aunts: "Tetke, stričevi i ujaci", g_grandkids: "Unuci", g_nephews: "Sinovci i sestrići", legendTitle: "Što znače boje", lg_male: "Muškarac", lg_female: "Žena", lg_selected: "Odabrana osoba", lg_marked: "Označeni (dodirni broj na kartici)", lg_me: "Ti (oznaka TI)", lg_path: "Veza od tebe do odabrane osobe",
    lg_modes: "Gornja traka: biraj stranu (obje, očeva, majčina), koliko koljena gore i dolje, samo izravnu lozu ili i rođake. „Svi” prikazuje cijelo stablo; osoba koja se pojavljuje dvaput (udala se ili oženila u drugu prikazanu obitelj) ima isprekidani obrub.",
    helpBtn: "Pomoć", helpTitle: "Česta pitanja", markedInTree: "Označeno u stablu: {n} {w}", markCleared: "Oznaka uklonjena", matchIn: "{f}: {v}",
    faq_read_q: "Kako čitam stablo?", faq_read_a: "Plave kartice su muškarci, ružičaste žene. Crte vode od roditelja prema djeci, a partneri stoje jedno do drugoga. Dodirni karticu za sve podatke o osobi. Kod odabrane osobe roditelji su označeni narančasto, partner ljubičasto, a djeca zeleno.",
    faq_rel_q: "Kako vidim kako smo u rodu?", faq_rel_a: "U „Tko sam ja” odaberi sebe. Tada svaka kartica piše tko ti je ta osoba (npr. stric, sestrična) i pokazuje put od tebe do nje.",
    faq_swipe_q: "Kako brzo prijeđem na brata, sestru ili partnera?", faq_swipe_a: "Na mobitelu povuci karticu osobe ulijevo (partner) ili udesno (sljedeći brat ili sestra), ili dodirni obojenu traku na rubu kartice. Na računalu koristi strelice na tipkovnici.",
    faq_count_q: "Što znače brojevi na kartici (npr. 3 djeca)?", faq_count_a: "Dodirni broj i te osobe se označe u stablu. Dodirni ponovno da oznaku ukloniš.",
    faq_fix_q: "Nešto nije točno ili nedostaje. Što da radim?", faq_fix_a: "Otvori osobu i dodirni „Predloži ispravak”. Upiši što znaš, a netko iz obitelji to provjeri i doda.",
    faq_safe_q: "Jesu li podaci sigurni?", faq_safe_a: "Stablo je šifrirano. Otvara se samo u tvom pregledniku, obiteljskom lozinkom. Lozinku ne dijeli izvan obitelji.",
    faq_install_q: "Kako ga stavim na početni zaslon?", faq_install_a: "U skupini „Aplikacija i sigurnost” dodirni „Instaliraj aplikaciju”. Na iPhoneu: Dijeli → Dodaj na početni zaslon.",
    // Page titles, section explanations and the newcomer guide.
    ph_search: "Pronađi bilo koga po imenu, prezimenu, mjestu, zanimanju ili godini.",
    ph_people: "Svi članovi obitelji na jednom mjestu. Odaberi kako ih želiš složiti.",
    meTitle: "Ja i postavke", ph_me: "Reci tko si u stablu i prilagodi prikaz sebi.",
    sortBy: "Složi po", groupKin: "Srodstvo", jumpTo: "Skoči na", peopleCount: "{n} {n:osoba|osobe|osoba}",
    kin_self: "Ti", kin_close: "Uža obitelj", kin_close_d: "Roditelji, partner, djeca, braća i sestre",
    kin_lineage: "Preci i potomci", kin_lineage_d: "Bake i djedovi, unuci i dalje po izravnoj liniji",
    kin_extended: "Šira obitelj", kin_extended_d: "Tetke, stričevi, ujaci, sinovci i sestrići",
    kin_cousins: "Rođaci", kin_cousins_d: "Stričevići, ujčevići, tetkići i dalji rođaci",
    kin_inlaw: "Po braku", kin_inlaw_d: "Rodbina partnera i supružnici rođaka", kin_none: "Bez poznate veze",
    kinNeedsMe: "Za slaganje po srodstvu prvo odaberi tko si ti:",
    browseTitle: "Pregledaj po kategoriji", searchBySurname: "Prezimena", searchByPlace: "Mjesta", searchByJob: "Zanimanja",
    familyNumbers: "Obitelj u brojkama", areasTitle: "Što ovdje možeš",
    area_tree_d: "Cijela obitelj kao stablo. Dodirni osobu za njezinu karticu.",
    area_people_d: "Popis svih {n} osoba po prezimenu, generaciji, mjestu ili srodstvu.",
    area_search_d: "Pronađi nekoga po imenu, mjestu ili godini.",
    area_me_d: "Reci tko si, promijeni jezik, veličinu slova i izgled.",
    guideTitle: "Prvi koraci", guide_me: "Odaberi tko si ti u stablu", guide_open: "Otvori stablo i dodirni neku osobu",
    guide_search: "Potraži nekoga po imenu ili mjestu", guide_settings: "Pogledaj postavke: jezik i veličina slova",
    guideDone: "Gotovo! Sad znaš sve osnove.", hideGuide: "Sakrij", stepsDone: "{d} od {n}",
    tip_family: "Tvoji najbliži. Dodirni nekoga za njegovu karticu.", tip_meet: "Svaki dan netko drugi iz obitelji.",
    tip_soon: "Rođendani u sljedećih 30 dana.", tip_calendar: "Rođendani, imendani, obljetnice braka i godišnjice smrti u sljedećih 30 dana.", calendarTitle: "Obiteljski kalendar", homeNext: "Uskoro", gen_s_up1: "Roditelji", gen_s_up2: "Djedovi", gen_s_up3: "Pradjedovi", gen_s_down1: "Djeca", gen_s_down2: "Unuci", gen_s_down3: "Praunuci", genRail: "Generacije", addField: "Dodaj:", widerFamily: "Šira obitelj", me_dataTitle: "Podaci i promjene", me_helpLine: "Česta pitanja i prvi koraci", searchClear: "Obriši", meetTitle: "Upoznaj rođaka", meetWhy: "Svaki dan netko drugi iz obitelji: tko je i kako ste povezani.", meetSummary: "Danas: {n}", meetHow: "Kako ste povezani", meetOpen: "Otvori karticu", meetNext: "Sljedeći", fs_oldest: "Najstariji živući", fs_youngest: "Najmlađi", fs_longest: "Najdulji život", fs_kids: "Najviše djece", fs_kidsN: "{n} djece", fs_name: "Najčešće ime", fs_times: "{n} puta", fs_month: "Mjesec s najviše rođendana", fs_bdays: "{n} rođendana", fs_first: "Najstariji zapis", fs_bornIn: "rođ. {y}.", fs_marriage: "Najdulji brak", fs_since: "od {y}. · {n} god.", and: "i", searchTry: "Probaj upisati:", homeAllDates: "Još {n}", homeMore: "Više o obitelji", homeFacts: "Obitelj u brojkama", homeFactsLine: "{n} osoba · {g} generacija · {s} prezimena", homeGraves: "{n} grobova · {p}", homeAreasLine: "Stablo, osobe, traženje i tvoje postavke", todayInFamily: "Danas u obitelji", tomorrow: "sutra", ev_birthday: "rođendan", ev_nameday: "imendan", ev_wedding: "obljetnica braka s {p}", ev_memorial: "godišnjica smrti", ev_years: "{n}. god.", allSaints: "Svi sveti — grobovi", tip_allSaints: "Groblja i tko tamo počiva, za obilazak za Sve svete i Dušni dan.", missingGenderLabel: "Spol", tip_surnames: "Dodirni prezime za sve osobe s njim.",
    tip_complete: "Koliko je podataka već upisano. Nešto znaš? Pošalji preko Predloži ispravak.",
    tip_recent: "Osobe koje si nedavno otvorio/la.",
    cat_you: "Ti u stablu", cat_display: "Prikaz", cat_app: "Aplikacija i sigurnost", cat_help: "Pomoć",
    tip_lang: "Jezik izbornika i oznaka.", tip_text: "Veća slova za lakše čitanje.", tip_theme: "Automatski prati svijetlu ili tamnu postavku mobitela.", tip_look: "Svaki stil ima svijetlu i tamnu inačicu.",
    tip_rotate: "Što se okreće kad mobitel položiš.", tips: "Savjeti za početnike", tip_tips: "Kratka objašnjenja ispod naslova i prvi koraci na početnoj.",
    tipsOn: "Prikaži", tipsOff: "Sakrij", restartGuide: "Ponovno pokaži prve korake", tip_install: "Otvara se kao prava aplikacija, i bez interneta.",
    tip_device: "Zapamćen uređaj otvara stablo bez lozinke.",
    treeTipMouse: "Klikni osobu za detalje. Povuci mišem za pomicanje, kotačić za zum.", treeTip: "Dodirni osobu za detalje. Povuci prstom za pomicanje, dva prsta za zum.", gotIt: "Razumijem",
    cardContents: "Na ovoj kartici",
    appTitle: "Obiteljsko stablo", lockEyebrow: "Privatna obiteljska arhiva", lockTitle: "Naše obiteljsko stablo",
    lockLede: "Stablo je šifrirano. Upiši obiteljsku lozinku i otključava se samo u tvom pregledniku.",
    password: "Obiteljska lozinka", passwordPlaceholder: "Upiši obiteljsku lozinku", unlock: "Otvori stablo",
    rememberDevice: "Zapamti ovaj uređaj", rememberHint: "Sljedeći put otvara se odmah, bez lozinke (30 dana).",
    unlocking: "Otključavam obiteljsko stablo...", unlockFailed: "Otključavanje nije uspjelo. Provjeri lozinku, vezu i šifrirano stablo.",
    locked: "Stablo je zaključano. Osvježavanje stranice također zaključava.", suggestGuest: "Predloži ispravak",
    navHome: "Početna", navTree: "Stablo", navSearch: "Traži", navPeople: "Osobe", navMe: "Ja",
    tbBack: "Natrag", tbBackTo: "Natrag na: {name}", tbChipLabel: "U središtu: {name}. Dodirni za traženje osobe u stablu", tbFind: "Nađi u stablu", tbFindPlaceholder: "Nađi osobu u stablu", tbFindHint: "Dodirni i upiši ime", tbSuggested: "Predloženo", tbNoMatch: "Nitko ne odgovara", tbSideFather: "Očeva", tbSideMother: "Majčina", modeClose_d: "Odabrani, roditelji, djedovi i bake, braća, djeca i unuci", modeWide_d: "Šira obitelj s jedne strane: od djeda i bake nadolje, s tetama, stričevima i rođacima", modeAll_d: "Svi od najstarijeg pretka s odabrane strane", tvAll: "Svi", tvAll_d: "Prikaži cijelo stablo: {n} {n:osoba|osobe|osoba}", tvEveryone: "Cijelo stablo", tvSide: "Strana", tvBoth: "Obje", tvBothSides: "Obje strane", tvUp: "Koljena gore", tvDown: "Koljena dolje", tvLess: "Manje", tvMore: "Više", tvBranches: "Grane", tvLine: "Samo loza", tvCousins: "S rođacima", tvUp0: "Bez predaka", tvUp3: "Pradjedovi", tvDown0: "Bez potomaka", tvDown3: "Praunuci", tvGensN: "{n} {n:koljeno|koljena|koljena}", tvMaxN: "najviše {n}", tvShown: "{n} od {total} {total:osobe|osobe|osoba}", tvPresets: "Što prikazati", tvCustom: "Prilagodi", tvCustomize: "Prilagodi prikaz", tvReset: "Zadano", tvCustomOn: "Prilagođeno", tvRoles: "Uloge na karticama", tvP_family: "Obitelj", tvP_ancestors: "Preci", tvP_descendants: "Potomci", tvP_cousins: "Rođaci", tvP_everyone: "Svi", tvP_family_d: "Roditelji, djedovi i bake, braća i sestre, djeca i unuci", tvP_ancestors_d: "Svi preci, koljeno po koljeno prema gore", tvP_descendants_d: "Djeca, unuci i svi dalje", tvP_cousins_d: "Tete, stričevi, ujaci i njihova djeca", tvP_everyone_d: "Cijelo stablo, sve obitelji odjednom", tvPeopleN: "{n} {n:osoba|osobe|osoba}", tvNone: "Nema nikoga za prikazati", dupHint: "Ova osoba je i drugdje u stablu (u obitelji supružnika). Dodirni za glavnu karticu.", tbFindShort: "Nađi u stablu", tvUpShort: "Gore", tvDownShort: "Dolje", tvCycleHint: "klik za sljedeće, Shift za prethodno", modeClose: "Uža", modeWide: "Šira", modeAll: "Cijelo stablo", lg_fade: "Izblijeđeno: nije u rodu s odabranim", lg_rail: "Traka lijevo: generacije od odabranog s godinama rođenja (tople boje starije, hladne mlađe); dodirni za cijelu generaciju", gen_up1: "Roditelji", gen_up2: "Djedovi i bake", gen_up3: "Pradjedovi i dalje", gen_down1: "Djeca", gen_down2: "Unuci", gen_down3: "Praunuci i dalje", gen_same0: "Ista generacija", gen_of: "Generacija: {n}", gen_me: "Tvoja generacija", treeSideFather: "Očeva strana", treeSideMother: "Majčina strana", rolesFor: "Uloge prema", roleMe: "meni", roleSelected: "odabranom",
    edit: "Uredi", discard: "Odbaci", save: "Spremi", saving: "Spremam...", checkSave: "Provjeri spremanje",
    downloadDraft: "Preuzmi skicu", suggestUpdate: "Predloži izmjenu", review: "Pregled", lock: "Zaključaj",
    hello: "Dobro došli", helloName: "Bok, {n}!", homeLede: "{p} osoba · {g} generacija", openTree: "Otvori stablo",
    whoAreYou: "Tko si ti u stablu?", whoAreYouHint: "Odaberi sebe da svaki profil pokaže kako ste u rodu.", choose: "Odaberi…",
    soon: "Uskoro", birthdayIn: "rođendan za {n} d.", birthdayToday: "danas slavi rođendan! 🎉", turns: "puni {n}",
    nothingSoon: "Nema rođendana u sljedećih 30 dana.", onThisDay: "Na današnji dan", recent: "Nedavno gledano",
    searchPlaceholder: "Ime, prezime, mjesto, godina…", searchEmpty: "Nema rezultata za „{q}”.",
    searchHelp: "Pretraga ne mari za kvačice: „simic” pronalazi „Šimić”. Možeš tražiti i mjesto ili godinu.",
    groupSurname: "Prezime", groupGeneration: "Generacija", groupPlace: "Mjesto", generation: "{n}. generacija", unknownPlace: "Nepoznato mjesto",
    genderMissing: "spol nije upisan", printTitle: "Ispis i PDF", tip_print: "Za tiskanje ili spremanje kao PDF: u prozoru za ispis odaberi pisač ili „Spremi kao PDF”.", printWall: "Zidno stablo (A3)", printBook: "Obiteljska knjiga", printWallTitle: "Obiteljsko stablo", printBookTitle: "Obiteljska knjiga", printPeople: "{n} osoba", printSeeAbove: "djeca su prikazana gore", icsExport: "U kalendar", icsDone: "Kalendar preuzet — otvori datoteku da ga dodaš u kalendar mobitela.", ics_birthday: "🎂 {n} — rođendan", ics_nameday: "🌼 {n} — imendan", ics_wedding: "💍 {n} i {p} — obljetnica braka", ics_memorial: "🕯 {n} — godišnjica smrti", historyTitle: "Povijest promjena", tip_history: "Svako spremanje s popisom promjena. Možeš vratiti stablo kakvo je bilo prije bilo kojeg spremanja.", historyShow: "Prikaži povijest", historyLoading: "Učitavam…", historyFailed: "Povijest se ne može učitati.", historyEmpty: "Još nema spremanja.", historyCount: "promjena: {n}", historyAdded: "dodan/a", historyRemoved: "uklonjen/a", historyRelChanged: "promijenjeno", historyRestore: "Vrati stanje prije ovoga", historyConfirm: "Učitati stablo kakvo je bilo prije ovog spremanja? Vidjet ćeš ga kao nespremljene promjene, a Spremi ga potvrđuje.", historyRestored: "Starija verzija učitana — Spremi da je zadržiš", editHint: "Dodirni bilo koje polje da ga promijeniš. Promjene se spremaju gumbom Spremi.", editedToast: "Promijenjeno — Poništi ili Spremi dolje", undoneToast: "Poništeno", editCount: "Promjena: {n}", editUndo: "Poništi", editSave: "Spremi", editDiscard: "Odbaci", unionWith: "Veza s:", unionStatus: "Status", unionDate: "Datum vjenčanja", unionPlace: "Mjesto vjenčanja", union_unknown: "nije upisano", union_married: "vjenčani", union_engaged: "zaručeni", union_partners: "izvanbračni partneri", union_divorced: "razvedeni", weddingShort: "vjenčani", weddingIn: "u", missingGender: "{n} bez upisanog spola", notYou: "Nisi {n}? Promijeni", whoWatching: "Tko gleda?", nowWatching: "Sad gleda: {n}", settingsMe: "Tko sam ja", language: "Jezik", textSize: "Veličina teksta", textNormal: "Normalno", textLarge: "Veliko",
    theme: "Svijetlo ili tamno", look: "Stil", themeAuto: "Automatski", themeLight: "Svijetlo", themeDark: "Tamno",
    device: "Ovaj uređaj", deviceRemembered: "Uređaj je zapamćen do {d}.", deviceNotRemembered: "Uređaj nije zapamćen. Lozinka se traži svaki put.",
    forgetDevice: "Zaboravi uređaj", rememberNow: "Zapamti uređaj", forgot: "Uređaj je zaboravljen.", rememberedToast: "Uređaj je zapamćen 30 dana.",
    you: "Ti", showInTree: "U stablu", share: "Podijeli", suggest: "Predloži ispravak", close: "Zatvori", openProfile: "Cijeli profil", swipeMore: "Više", c_siblings: "braća/sestre", c_children: "djeca", c_grandchildren: "unuci", c_greatGrandchildren: "praunuci", c_auntsUncles: "tete/ujaci", c_cousins: "rođaci", c_niecesNephews: "nećaci", c_ancestors: "preci", c_descendants: "potomci", c_married: "U braku s", whoShort: "Tko si ti?", fabMe: "Pokaži mene", fabFit: "Cijelo stablo na zaslon", zoomIn: "Približi", zoomOut: "Udalji", offline: "Nema interneta — prikazujem spremljenu verziju.", online: "Ponovno na mreži.", appSection: "Aplikacija", install: "Instaliraj aplikaciju", installed: "Aplikacija je instalirana na ovom uređaju.", installIos: "Na iPhoneu: Dijeli → Dodaj na početni zaslon.", installOther: "U izborniku preglednika odaberi „Instaliraj aplikaciju” ili „Dodaj na početni zaslon”.", pickMeFirst: "Prvo u „Ja” odaberi tko si.", swipeRelease: "Pusti za prijelaz", swipeFurther: "Povuci dalje · vrati za odustajanje", rotateTitle: "Okretanje mobitela", rotateTree: "Okreće se samo stablo", rotateAll: "Okreće se sve", f_first: "Ime", f_last: "Prezime", f_maiden: "Rođeno prezime", f_nick: "Nadimak", f_gender: "Spol", g_M: "muški", g_F: "ženski", f_born: "Rođen/a", f_birthPlace: "Mjesto rođenja", f_died: "Umro/la", f_deathPlace: "Mjesto smrti", f_burial: "Pokopan/a", f_age: "Dob", f_nextBday: "Sljedeći rođendan", f_residence: "Živi u", f_occupation: "Zanimanje", f_education: "Obrazovanje", f_phone: "Telefon", f_email: "E-pošta", f_address: "Adresa", f_generation: "Generacija", sec_personal: "Osobno", sec_life: "Život", sec_work: "Posao i škola", sec_contact: "Kontakt", sec_notes: "Bilješke", noStory: "Još nema priče.", noNotes: "Nema bilježaka.", missingHint: "Prazna polja (—) možeš popuniti preko Uredi ili Predloži ispravak.", noOne: "nitko", noPartner: "nema partnera", noSiblingSwipe: "Nema braće ni sestara", noPartnerSwipe: "Nema partnera", birthdaySoon: "Rođendan", generationN: "Generacija", genN: "{n}. generacija", highlightAll: "Prikazano cijelo stablo", inDays: "za {n} dana", today: "danas",
    linkCopied: "Poveznica kopirana.", howRelated: "Kako smo u rodu?", sideFather: "po ocu", sideMother: "po majci",
    born: "Rođenje", died: "Smrt", burial: "Pokop", occupation: "Zanimanje", education: "Obrazovanje", livesIn: "Prebivalište",
    contact: "Kontakt", birthName: "rođ. {n}", story: "Priča", lifePath: "Životni put", family: "Obitelj", photos: "Fotografije",
    parents: "Roditelji", partners: "Partner", siblings: "Braća i sestre", children: "Djeca",
    ageAlive: "{n} god.", ageDead: "u {n}. godini", approx: "oko", ev_birth: "Rođenje", ev_death: "Smrt", ev_child: "Rođenje djeteta: {n}",
    noDetails: "Još nema više podataka. Predloži ih!", keyboardHint: "Tipke: / traži · ← → braća i sestre · ↑ roditelj · ↓ dijete · P partner · Esc zatvori",
    missingBirthdaysLabel: "Datumi rođenja", missingPlacesLabel: "Mjesta rođenja", missingPhotosLabel: "Fotografije",
    tl_birth: "Rođenje", tl_child: "Dijete", tl_grandchild: "Unuče", tl_parentDeath: "Smrt roditelja", tl_partnerDeath: "Smrt partnera", tl_death: "Smrt", tl_none: "Još nema datuma.", atAge: "u {n}. god.", call: "Nazovi",
    f_birthday: "Datum rođenja", f_deathDate: "Datum smrti", f_photoUrl: "Fotografija (poveznica)", g_Male: "Muško", g_Female: "Žensko", cancel: "Odustani", formSave: "Spremi karticu", formDelete: "Obriši osobu", formRemoveRel: "Ukloni vezu", formRemoveRelCancel: "Odustani od uklanjanja", formAddRelative: "Dodaj rođaka", formToggleEdit: "Uredi / zaključaj", formMore: "Više podataka", datePlaceholder: "npr. 1970 ili 1970-03-12", homeStatsPeople: "osoba", homeStatsGen: "generacija", homeStatsSurnames: "prezimena", homeStatsPlaces: "mjesta", myFamily: "Moja obitelj", meetRelative: "Upoznaj rođaka", another: "Drugi", completeness: "Popunjenost podataka", missingBirthdays: "{n} bez datuma rođenja", missingPlaces: "{n} bez mjesta rođenja", missingPhotos: "{n} bez fotografije", allComplete: "Sve je popunjeno!", surnamesTitle: "Prezimena", oldest: "Najstariji", youngest: "Najmlađi", r_parents: "Roditelji", r_partner: "Partner", r_children: "Djeca", r_siblings: "Braća i sestre", seeAll: "Svi",
    status_private: "Privatni pregled. Osvježavanje ili Zaključaj zatvara sesiju.",
    status_readonly: "Samo pregled. Uređivanje traži zaštićenu lokalnu aplikaciju i novo otključavanje.",
    status_ready: "Uređivanje je spremno. Klikni Uredi za izmjene.", status_editing: "Uredi karticu pa spremi cijelo stablo. Skica ostaje u ovoj kartici dok ne spremiš.",
    status_prepare: "Popravljeni izvor je spreman. Klikni Spremi za pripremu i provjeru šifriranog izdanja.",
    status_saving: "Spremam i provjeravam obiteljske datoteke...", status_saved: "Spremljeno i provjereno. Pregledaj javne promjene u Gitu prije objave.",
    status_draft: "Skica ažurirana. Spremi cijelo stablo kad budeš spreman.", status_discarded: "Nespremljene promjene odbačene.",
    ppFilter: "Filtriraj osobe…", pv_kin: "Srodstvo", pv_surname: "Prezimena", pv_gen: "Generacije", pv_bday: "Rođendani", pv_place: "Mjesta",
    ppOf: "{n} od {t}", ppNone: "Nitko ne odgovara: „{q}”", ppThisMonth: "ovaj mjesec", ppNextMonth: "sljedeći mjesec", ppNoDate: "Nepoznat datum rođenja",
    ppNoSurname: "Bez prezimena", ppBorn: "rođ. {s}", ppMarked: "U stablu: {w} ({n})", ppChange: "Promijeni",
    pk_self: "Ti", pk_partners: "Partneri", pk_parents: "Roditelji", pk_children: "Djeca", pk_siblings: "Braća i sestre", pk_grand: "Bake, djedovi i preci",
    pk_grandkids: "Unuci i potomci", pk_aunts: "Tete, stričevi i ujaci", pk_nephews: "Nećaci", pk_cousins: "Rođaci", pk_distant: "Dalja rodbina", pk_inlaw: "Po braku", pk_none: "Bez poznate veze",
    pg_u1: "Generacija roditelja", pg_u2: "Generacija baka i djedova", pg_u3: "Generacija prabaka i pradjedova", pg_uN: "{n} {n:generacija|generacije|generacija} iznad tebe",
    pg_d1: "Generacija djece", pg_d2: "Generacija unuka", pg_d3: "Generacija praunuka", pg_dN: "{n} {n:generacija|generacije|generacija} ispod tebe",
    ppTip_kin: "Kako ti je tko u rodu, od najbližih prema daljima. Dodirni osobu za njezinu karticu.",
    ppTip_surname: "Po prezimenu. Tko je promijenio prezime, vidi se i pod rođenim.", ppTip_generation: "Svaka generacija zajedno, od najstarijih.",
    ppTip_birthday: "Rođendani po mjesecima, počevši od ovog.", ppTip_place: "Po mjestu rođenja, najčešća mjesta prva.",
    lookVivid: "Jarko", lookVintage: "Starinsko", lookVaporwave: "Vaporwave",
    lookVivid_d: "Čisto bijelo ili crno, jake boje", lookVintage_d: "Garamond, bjelokost i bordo", lookVaporwave_d: "Pastelni neon, meki oblici",
    greetMorning: "Dobro jutro, {n}", greetDay: "Dobar dan, {n}", greetEvening: "Dobra večer, {n}", greetHey: "Hej, {n}!",
    pnTitle: "Privatnost", pnText: "Ono što ovdje pošaljete koristi se samo za pregled izmjena obiteljskog stabla. Pohranjuje se kod Amazon Web Servicesa u EU (Stockholm, eu-north-1) i automatski se briše {days} dana nakon slanja.",
    pnContact: "Za uvid ili ranije brisanje pišite na", pnContactNone: "Za uvid ili ranije brisanje obratite se osobi koja vodi ovo obiteljsko stablo.",
    pnSensitive: "Ne navodite osjetljive podatke o živim rođacima, poput zdravlja, vjere ili političkih stavova.",
    pnConsent: "Pristajem da se moje ime, e-adresa (ako je navedem) i prijedlog obrađuju u tu svrhu.", pnConsentNeeded: "Za slanje potvrdite privolu.",
    lookHi_vivid: "boje su upaljene do kraja.", lookHi_vintage: "dobro došli na dvor.", lookHi_vaporwave: "dobrodošli u 1986."
  },
  en: {
    treeHelp: "How to read the tree", lg_up: "Grandparents, aunts & uncles", lg_down: "Grandchildren, nieces & nephews", g_grand: "Grandparents", g_aunts: "Aunts & uncles", g_grandkids: "Grandchildren", g_nephews: "Nieces & nephews", legendTitle: "What the colours mean", lg_male: "Man", lg_female: "Woman", lg_selected: "Selected person", lg_marked: "Marked (tap a number on the card)", lg_me: "You (YOU tag)", lg_path: "Link from you to the selected person",
    lg_modes: "Top bar: choose the side (both, father's, mother's), how many generations up and down, and the direct line only or with cousins. “Everyone” shows the whole tree; a person drawn twice (married into another shown family) has a dashed outline.",
    helpBtn: "Help", helpTitle: "Common questions", markedInTree: "Marked in the tree: {n} {w}", markCleared: "Marking removed", matchIn: "{f}: {v}",
    faq_read_q: "How do I read the tree?", faq_read_a: "Blue cards are men, pink cards are women. Lines lead from parents to children; partners stand side by side. Tap a card for everything about that person. Around the selected person, parents are marked orange, the partner purple and children green.",
    faq_rel_q: "How do I see how we are related?", faq_rel_a: "Under “Who I am”, pick yourself. Every card then says who that person is to you (e.g. uncle, cousin) and shows the path from you to them.",
    faq_swipe_q: "How do I quickly move to a sibling or partner?", faq_swipe_a: "On a phone, swipe the person's card left (partner) or right (next brother or sister), or tap the coloured strip on the card's edge. On a computer, use the arrow keys.",
    faq_count_q: "What do the numbers on a card mean (e.g. 3 children)?", faq_count_a: "Tap a number and those people are marked in the tree. Tap again to remove the marking.",
    faq_fix_q: "Something is wrong or missing. What do I do?", faq_fix_a: "Open the person and tap “Suggest a fix”. Write what you know, and someone in the family checks and adds it.",
    faq_safe_q: "Is the data safe?", faq_safe_a: "The tree is encrypted. It only opens in your own browser, with the family password. Don't share the password outside the family.",
    faq_install_q: "How do I put it on my home screen?", faq_install_a: "Under “App & security”, tap “Install app”. On iPhone: Share → Add to Home Screen.",
    ph_search: "Find anyone by first name, surname, place, occupation or year.",
    ph_people: "Every family member in one place. Choose how to sort them.",
    meTitle: "Me & settings", ph_me: "Tell us who you are in the tree and make the app yours.",
    sortBy: "Sort by", groupKin: "Kinship", jumpTo: "Jump to", peopleCount: "{n} {n:person|people|people}",
    kin_self: "You", kin_close: "Close family", kin_close_d: "Parents, partner, children, brothers and sisters",
    kin_lineage: "Ancestors & descendants", kin_lineage_d: "Grandparents, grandchildren and further along the direct line",
    kin_extended: "Extended family", kin_extended_d: "Aunts, uncles, nieces and nephews",
    kin_cousins: "Cousins", kin_cousins_d: "First cousins and more distant cousins",
    kin_inlaw: "By marriage", kin_inlaw_d: "Your partner's family and relatives' spouses", kin_none: "No known link",
    kinNeedsMe: "To sort by kinship, first choose who you are:",
    browseTitle: "Browse by category", searchBySurname: "Surnames", searchByPlace: "Places", searchByJob: "Occupations",
    familyNumbers: "The family in numbers", areasTitle: "What you can do here",
    area_tree_d: "The whole family as a tree. Tap a person to see their card.",
    area_people_d: "All {n} people by surname, generation, place or kinship.",
    area_search_d: "Find someone by name, place or year.",
    area_me_d: "Say who you are, change language, text size and look.",
    guideTitle: "First steps", guide_me: "Choose who you are in the tree", guide_open: "Open the tree and tap a person",
    guide_search: "Search for someone by name or place", guide_settings: "Look at settings: language and text size",
    guideDone: "Done! You know all the basics now.", hideGuide: "Hide", stepsDone: "{d} of {n}",
    tip_family: "Your closest family. Tap someone to see their card.", tip_meet: "Someone different from the family every day.",
    tip_calendar: "Birthdays, name days, wedding and memorial anniversaries in the next 30 days.", calendarTitle: "Family calendar", homeNext: "Coming up", gen_s_up1: "Parents", gen_s_up2: "Grandp.", gen_s_up3: "Great-gp.", gen_s_down1: "Children", gen_s_down2: "Grandch.", gen_s_down3: "Great-gc.", genRail: "Generations", addField: "Add:", widerFamily: "Wider family", me_dataTitle: "Data and changes", me_helpLine: "Common questions and first steps", searchClear: "Clear", meetTitle: "Meet a relative", meetWhy: "Every day someone else from the family: who they are and how you are related.", meetSummary: "Today: {n}", meetHow: "How you are related", meetOpen: "Open card", meetNext: "Next", fs_oldest: "Oldest living", fs_youngest: "Youngest", fs_longest: "Longest life", fs_kids: "Most children", fs_kidsN: "{n} children", fs_name: "Most common name", fs_times: "{n} times", fs_month: "Month with most birthdays", fs_bdays: "{n} birthdays", fs_first: "Earliest record", fs_bornIn: "born {y}", fs_marriage: "Longest marriage", fs_since: "since {y} · {n} yrs", and: "and", searchTry: "Try typing:", homeAllDates: "{n} more", homeMore: "More about the family", homeFacts: "Family in numbers", homeFactsLine: "{n} people · {g} generations · {s} surnames", homeGraves: "{n} graves · {p}", homeAreasLine: "Tree, people, search and your settings", todayInFamily: "Today in the family", tomorrow: "tomorrow", ev_birthday: "birthday", ev_nameday: "name day", ev_wedding: "wedding anniversary with {p}", ev_memorial: "anniversary of death", ev_years: "{n} yrs", allSaints: "All Saints — graves", tip_allSaints: "Cemeteries and who rests there, for visits on All Saints and All Souls.", missingGenderLabel: "Gender", tip_soon: "Birthdays in the next 30 days.", tip_surnames: "Tap a surname to see everyone with it.",
    tip_complete: "How much is already filled in. Know something? Send it with Suggest a fix.",
    tip_recent: "People you opened recently.",
    cat_you: "You in the tree", cat_display: "Display", cat_app: "App & security", cat_help: "Help",
    tip_lang: "Language of menus and labels.", tip_text: "Bigger letters for easier reading.", tip_theme: "Automatic follows your phone's light or dark setting.", tip_look: "Every style has a light and a dark version.",
    tip_rotate: "What turns when you hold the phone sideways.", tips: "Tips for newcomers", tip_tips: "Short explanations under titles and first steps on Home.",
    tipsOn: "Show", tipsOff: "Hide", restartGuide: "Show first steps again", tip_install: "Opens like a real app, even offline.",
    tip_device: "A remembered device opens the tree without the password.",
    treeTipMouse: "Click a person for details. Drag with the mouse to move, scroll to zoom.", treeTip: "Tap a person for details. Drag to move, pinch with two fingers to zoom.", gotIt: "Got it",
    cardContents: "On this card",
    appTitle: "Family Tree", lockEyebrow: "Private Family Archive", lockTitle: "A lightweight family tree, unlocked locally.",
    lockLede: "This site runs entirely on GitHub Pages. The tree data stays encrypted until you enter the shared password in your browser.",
    password: "Family password", passwordPlaceholder: "Enter family password", unlock: "Enter Family Tree",
    rememberDevice: "Remember this device", rememberHint: "Next time it opens instantly, without the password (30 days).",
    unlocking: "Unlocking the family tree...", unlockFailed: "Unable to unlock. Check the password, connection, and encrypted tree.",
    locked: "Tree locked. Refreshing also locks this session.", suggestGuest: "Suggest a correction",
    navHome: "Home", navTree: "Tree", navSearch: "Search", navPeople: "People", navMe: "Me",
    tbBack: "Back", tbBackTo: "Back to: {name}", tbChipLabel: "In focus: {name}. Tap to find someone in the tree", tbFind: "Find in tree", tbFindPlaceholder: "Find someone in the tree", tbFindHint: "Tap and type a name", tbSuggested: "Suggested", tbNoMatch: "No one matches", tbSideFather: "Father's", tbSideMother: "Mother's", modeClose_d: "The selected person, parents, grandparents, siblings, children and grandchildren", modeWide_d: "Wider family on one side: from the grandparents down, with aunts, uncles and cousins", modeAll_d: "Everyone from the oldest ancestor on the chosen side", tvAll: "Everyone", tvAll_d: "Show the whole tree: all {n} people", tvEveryone: "Whole tree", tvSide: "Side", tvBoth: "Both", tvBothSides: "Both sides", tvUp: "Generations up", tvDown: "Generations down", tvLess: "Fewer", tvMore: "More", tvBranches: "Branches", tvLine: "Direct line", tvCousins: "With cousins", tvUp0: "No ancestors", tvUp3: "Great-grandparents", tvDown0: "No descendants", tvDown3: "Great-grandchildren", tvGensN: "{n} generations", tvMaxN: "up to {n}", tvShown: "{n} of {total} {total:person|people|people}", tvPresets: "What to show", tvCustom: "Customize", tvCustomize: "Customize the view", tvReset: "Default", tvCustomOn: "Custom", tvRoles: "Role names on the cards", tvP_family: "Family", tvP_ancestors: "Ancestors", tvP_descendants: "Descendants", tvP_cousins: "Cousins", tvP_everyone: "Everyone", tvP_family_d: "Parents, grandparents, brothers and sisters, children and grandchildren", tvP_ancestors_d: "Every ancestor, generation by generation upwards", tvP_descendants_d: "Children, grandchildren and everyone after", tvP_cousins_d: "Aunts, uncles and their children", tvP_everyone_d: "The whole tree, every family at once", tvPeopleN: "{n} {n:person|people|people}", tvNone: "No one more to show", dupHint: "This person also appears elsewhere in the tree (in their partner's family). Tap for the main card.", tbFindShort: "Find in tree", tvUpShort: "Up", tvDownShort: "Down", tvCycleHint: "click for next, Shift for previous", modeClose: "Close", modeWide: "Wider", modeAll: "Whole tree", lg_fade: "Faded: not related to the selected person", lg_rail: "Left strip: generations from the selected person with birth years (warm colours older, cool younger); tap one to see the whole generation", gen_up1: "Parents", gen_up2: "Grandparents", gen_up3: "Great-grandparents and up", gen_down1: "Children", gen_down2: "Grandchildren", gen_down3: "Great-grandchildren and down", gen_same0: "Same generation", gen_of: "Generation: {n}", gen_me: "Your generation", treeSideFather: "Father's side", treeSideMother: "Mother's side", rolesFor: "Roles for", roleMe: "me", roleSelected: "selected",
    edit: "Edit", discard: "Discard", save: "Save", saving: "Saving...", checkSave: "Check save",
    downloadDraft: "Download draft", suggestUpdate: "Suggest an update", review: "Review", lock: "Lock",
    hello: "Welcome", helloName: "Hi, {n}!", homeLede: "{p} people · {g} generations", openTree: "Open tree",
    whoAreYou: "Who are you in the tree?", whoAreYouHint: "Pick yourself so every profile shows how you are related.", choose: "Choose…",
    soon: "Coming up", birthdayIn: "birthday in {n} d", birthdayToday: "birthday today! 🎉", turns: "turns {n}",
    nothingSoon: "No birthdays in the next 30 days.", onThisDay: "On this day", recent: "Recently viewed",
    searchPlaceholder: "Name, surname, place, year…", searchEmpty: "No results for “{q}”.",
    searchHelp: "Search ignores accents: “simic” finds “Šimić”. You can also search a place or a year.",
    groupSurname: "Surname", groupGeneration: "Generation", groupPlace: "Place", generation: "Generation {n}", unknownPlace: "Unknown place",
    genderMissing: "gender not entered", printTitle: "Print & PDF", tip_print: "To print or save as PDF: in the print window choose a printer or “Save as PDF”.", printWall: "Wall tree (A3)", printBook: "Family book", printWallTitle: "Family tree", printBookTitle: "Family book", printPeople: "{n} people", printSeeAbove: "children shown above", icsExport: "To calendar", icsDone: "Calendar downloaded — open the file to add it to your phone calendar.", ics_birthday: "🎂 {n} — birthday", ics_nameday: "🌼 {n} — name day", ics_wedding: "💍 {n} & {p} — wedding anniversary", ics_memorial: "🕯 {n} — anniversary of death", historyTitle: "Change history", tip_history: "Every save with what changed. You can bring the tree back to how it was before any save.", historyShow: "Show history", historyLoading: "Loading…", historyFailed: "The history could not be loaded.", historyEmpty: "No saves yet.", historyCount: "changes: {n}", historyAdded: "added", historyRemoved: "removed", historyRelChanged: "changed", historyRestore: "Restore the state before this", historyConfirm: "Load the tree as it was before this save? It appears as unsaved changes; Save confirms it.", historyRestored: "Older version loaded — Save to keep it", editHint: "Tap any field to change it. Save keeps your changes.", editedToast: "Changed — Undo or Save below", undoneToast: "Undone", editCount: "Changes: {n}", editUndo: "Undo", editSave: "Save", editDiscard: "Discard", unionWith: "Relationship with:", unionStatus: "Status", unionDate: "Wedding date", unionPlace: "Wedding place", union_unknown: "not entered", union_married: "married", union_engaged: "engaged", union_partners: "partners", union_divorced: "divorced", weddingShort: "married", weddingIn: "in", missingGender: "{n} without gender", notYou: "Not {n}? Switch", whoWatching: "Who is watching?", nowWatching: "Now watching: {n}", settingsMe: "Who I am", language: "Language", textSize: "Text size", textNormal: "Normal", textLarge: "Large",
    theme: "Light or dark", look: "Style", themeAuto: "Automatic", themeLight: "Light", themeDark: "Dark",
    device: "This device", deviceRemembered: "This device is remembered until {d}.", deviceNotRemembered: "This device is not remembered. The password is asked every time.",
    forgetDevice: "Forget device", rememberNow: "Remember device", forgot: "Device forgotten.", rememberedToast: "Device remembered for 30 days.",
    you: "You", showInTree: "In tree", share: "Share", suggest: "Suggest a fix", close: "Close", openProfile: "Full profile", swipeMore: "More", c_siblings: "siblings", c_children: "children", c_grandchildren: "grandkids", c_greatGrandchildren: "great-grandkids", c_auntsUncles: "aunts/uncles", c_cousins: "cousins", c_niecesNephews: "nieces/nephews", c_ancestors: "ancestors", c_descendants: "descendants", c_married: "Married to", whoShort: "Who are you?", fabMe: "Show me", fabFit: "Fit whole tree", zoomIn: "Zoom in", zoomOut: "Zoom out", offline: "No internet — showing the saved version.", online: "Back online.", appSection: "App", install: "Install app", installed: "The app is installed on this device.", installIos: "On iPhone: Share → Add to Home Screen.", installOther: "In the browser menu choose “Install app” or “Add to Home screen”.", pickMeFirst: "First pick who you are in “Me”.", swipeRelease: "Let go to switch", swipeFurther: "Pull further · back to cancel", rotateTitle: "Turning the phone", rotateTree: "Only the tree turns", rotateAll: "Everything turns", f_first: "First name", f_last: "Last name", f_maiden: "Birth surname", f_nick: "Nickname", f_gender: "Gender", g_M: "male", g_F: "female", f_born: "Born", f_birthPlace: "Birthplace", f_died: "Died", f_deathPlace: "Place of death", f_burial: "Buried", f_age: "Age", f_nextBday: "Next birthday", f_residence: "Lives in", f_occupation: "Occupation", f_education: "Education", f_phone: "Phone", f_email: "Email", f_address: "Address", f_generation: "Generation", sec_personal: "Personal", sec_life: "Life", sec_work: "Work & school", sec_contact: "Contact", sec_notes: "Notes", noStory: "No story yet.", noNotes: "No notes.", missingHint: "Empty fields (—) can be filled via Edit or Suggest a fix.", noOne: "none", noPartner: "no partner", noSiblingSwipe: "No siblings", noPartnerSwipe: "No partner", birthdaySoon: "Birthday", generationN: "Generation", genN: "generation {n}", highlightAll: "Showing the whole tree", inDays: "in {n} days", today: "today",
    linkCopied: "Link copied.", howRelated: "How are we related?", sideFather: "father's side", sideMother: "mother's side",
    born: "Born", died: "Died", burial: "Burial", occupation: "Occupation", education: "Education", livesIn: "Residence",
    contact: "Contact", birthName: "née {n}", story: "Story", lifePath: "Life", family: "Family", photos: "Photos",
    parents: "Parents", partners: "Partner", siblings: "Siblings", children: "Children",
    ageAlive: "{n} yrs", ageDead: "aged {n}", approx: "c.", ev_birth: "Born", ev_death: "Died", ev_child: "Child born: {n}",
    noDetails: "No more details yet. Suggest some!", keyboardHint: "Keys: / search · ← → siblings · ↑ parent · ↓ child · P partner · Esc close",
    missingBirthdaysLabel: "Birth dates", missingPlacesLabel: "Birthplaces", missingPhotosLabel: "Photos",
    tl_birth: "Born", tl_child: "Child", tl_grandchild: "Grandchild", tl_parentDeath: "Parent died", tl_partnerDeath: "Partner died", tl_death: "Died", tl_none: "No dates yet.", atAge: "age {n}", call: "Call",
    f_birthday: "Date of birth", f_deathDate: "Date of death", f_photoUrl: "Photo (link)", g_Male: "Male", g_Female: "Female", cancel: "Cancel", formSave: "Save card", formDelete: "Delete person", formRemoveRel: "Remove relation", formRemoveRelCancel: "Cancel removing", formAddRelative: "Add relative", formToggleEdit: "Edit / lock", formMore: "More details", datePlaceholder: "e.g. 1970 or 1970-03-12", homeStatsPeople: "people", homeStatsGen: "generations", homeStatsSurnames: "surnames", homeStatsPlaces: "places", myFamily: "My family", meetRelative: "Meet a relative", another: "Another", completeness: "Data completeness", missingBirthdays: "{n} without a birth date", missingPlaces: "{n} without a birthplace", missingPhotos: "{n} without a photo", allComplete: "Everything is filled in!", surnamesTitle: "Surnames", oldest: "Oldest", youngest: "Youngest", r_parents: "Parents", r_partner: "Partner", r_children: "Children", r_siblings: "Siblings", seeAll: "All",
    status_private: "Private viewing session. Refresh or Lock to close it.",
    status_readonly: "Read only. Local editing needs the protected local app and a fresh unlock.",
    status_ready: "Local editing is ready. Click Edit to update the family tree.", status_editing: "Edit a card, then Save the whole tree. Drafts stay in this tab until saved.",
    status_prepare: "The repaired source is ready. Click Save to prepare and verify the encrypted edition.",
    status_saving: "Saving and verifying the family files...", status_saved: "Saved and verified. Review the public changes in Git before publishing.",
    status_draft: "Draft updated. Save the whole tree when ready.", status_discarded: "Unsaved changes discarded.",
    ppFilter: "Filter people…", pv_kin: "Kinship", pv_surname: "Surnames", pv_gen: "Generations", pv_bday: "Birthdays", pv_place: "Places",
    ppOf: "{n} of {t}", ppNone: "No one matches “{q}”", ppThisMonth: "this month", ppNextMonth: "next month", ppNoDate: "Birthday unknown",
    ppNoSurname: "No surname", ppBorn: "née {s}", ppMarked: "In the tree: {w} ({n})", ppChange: "Change",
    pk_self: "You", pk_partners: "Partners", pk_parents: "Parents", pk_children: "Children", pk_siblings: "Siblings", pk_grand: "Grandparents & ancestors",
    pk_grandkids: "Grandchildren & descendants", pk_aunts: "Aunts & uncles", pk_nephews: "Nieces & nephews", pk_cousins: "Cousins", pk_distant: "Distant relatives", pk_inlaw: "By marriage", pk_none: "No known link",
    pg_u1: "Parents' generation", pg_u2: "Grandparents' generation", pg_u3: "Great-grandparents' generation", pg_uN: "{n} generations above you",
    pg_d1: "Children's generation", pg_d2: "Grandchildren's generation", pg_d3: "Great-grandchildren's generation", pg_dN: "{n} generations below you",
    ppTip_kin: "How everyone is related to you, closest first. Tap someone to open their card.",
    ppTip_surname: "By surname. Anyone who changed their surname also appears under their birth surname.", ppTip_generation: "Each generation together, oldest first.",
    ppTip_birthday: "Birthdays by month, starting with this one.", ppTip_place: "By birthplace, most common first.",
    lookVivid: "Vivid", lookVintage: "Vintage", lookVaporwave: "Vaporwave",
    lookVivid_d: "Pure white or black, strong colours", lookVintage_d: "Garamond, ivory and bordeaux", lookVaporwave_d: "Pastel neon, soft shapes",
    greetMorning: "Good morning, {n}", greetDay: "Good afternoon, {n}", greetEvening: "Good evening, {n}", greetHey: "Hey, {n}!",
    pnTitle: "Privacy", pnText: "What you send here is used only to review updates to the family tree. It is stored with Amazon Web Services in the EU (Stockholm, eu-north-1) and deleted automatically {days} days after you send it.",
    pnContact: "To see it or have it deleted sooner, write to", pnContactNone: "To see it or have it deleted sooner, ask the person who runs this family tree.",
    pnSensitive: "Please do not include sensitive details about living relatives, such as health, religion or political views.",
    pnConsent: "I agree that my name, my email (if given) and my suggestion are processed for this purpose.", pnConsentNeeded: "Please confirm your consent to send.",
    lookHi_vivid: "the colours are turned all the way up.", lookHi_vintage: "welcome to court.", lookHi_vaporwave: "welcome to 1986."
  },
  de: {
    treeHelp: "So liest du den Baum", lg_up: "Großeltern, Tanten & Onkel", lg_down: "Enkel, Nichten & Neffen", g_grand: "Großeltern", g_aunts: "Tanten & Onkel", g_grandkids: "Enkel", g_nephews: "Nichten & Neffen", legendTitle: "Was die Farben bedeuten", lg_male: "Mann", lg_female: "Frau", lg_selected: "Ausgewählte Person", lg_marked: "Markiert (tippe auf eine Zahl auf der Karte)", lg_me: "Du (DU-Marke)", lg_path: "Verbindung von dir zur ausgewählten Person",
    lg_modes: "Obere Leiste: Seite wählen (beide, väterlich, mütterlich), wie viele Generationen hoch und runter, nur direkte Linie oder mit Cousins. „Alle” zeigt den ganzen Baum; wer doppelt erscheint (in eine andere gezeigte Familie eingeheiratet), hat einen gestrichelten Rand.",
    helpBtn: "Hilfe", helpTitle: "Häufige Fragen", markedInTree: "Im Baum markiert: {n} {w}", markCleared: "Markierung entfernt", matchIn: "{f}: {v}",
    faq_read_q: "Wie lese ich den Baum?", faq_read_a: "Blaue Karten sind Männer, rosa Karten Frauen. Linien führen von Eltern zu Kindern, Partner stehen nebeneinander. Tippe auf eine Karte für alles über die Person. Bei der ausgewählten Person sind Eltern orange, der Partner lila und Kinder grün markiert.",
    faq_rel_q: "Wie sehe ich, wie wir verwandt sind?", faq_rel_a: "Wähle dich unter „Wer ich bin“. Dann zeigt jede Karte, wer die Person für dich ist (z. B. Onkel, Cousine), und den Weg von dir zu ihr.",
    faq_swipe_q: "Wie wechsle ich schnell zu Geschwistern oder Partner?", faq_swipe_a: "Am Handy wische die Karte nach links (Partner) oder rechts (nächstes Geschwister) oder tippe auf den farbigen Streifen am Kartenrand. Am Computer nutze die Pfeiltasten.",
    faq_count_q: "Was bedeuten die Zahlen auf der Karte (z. B. 3 Kinder)?", faq_count_a: "Tippe auf eine Zahl und diese Personen werden im Baum markiert. Nochmal tippen entfernt die Markierung.",
    faq_fix_q: "Etwas stimmt nicht oder fehlt. Was tun?", faq_fix_a: "Öffne die Person und tippe auf „Korrektur vorschlagen“. Schreib, was du weißt; jemand aus der Familie prüft und ergänzt es.",
    faq_safe_q: "Sind die Daten sicher?", faq_safe_a: "Der Baum ist verschlüsselt. Er öffnet sich nur in deinem Browser mit dem Familienpasswort. Teile das Passwort nicht außerhalb der Familie.",
    faq_install_q: "Wie lege ich es auf den Startbildschirm?", faq_install_a: "Unter „App & Sicherheit“ tippe auf „App installieren“. Am iPhone: Teilen → Zum Home-Bildschirm.",
    ph_search: "Finde jeden nach Vorname, Nachname, Ort, Beruf oder Jahr.",
    ph_people: "Alle Familienmitglieder an einem Ort. Wähle, wie sie sortiert werden.",
    meTitle: "Ich & Einstellungen", ph_me: "Sag, wer du im Baum bist, und passe die App an.",
    sortBy: "Sortieren nach", groupKin: "Verwandtschaft", jumpTo: "Springe zu", peopleCount: "{n} {n:Person|Personen|Personen}",
    kin_self: "Du", kin_close: "Engste Familie", kin_close_d: "Eltern, Partner, Kinder, Geschwister",
    kin_lineage: "Vorfahren & Nachkommen", kin_lineage_d: "Großeltern, Enkel und weiter in direkter Linie",
    kin_extended: "Weitere Familie", kin_extended_d: "Tanten, Onkel, Nichten und Neffen",
    kin_cousins: "Cousins", kin_cousins_d: "Cousins, Cousinen und entferntere",
    kin_inlaw: "Angeheiratet", kin_inlaw_d: "Familie des Partners und Ehepartner von Verwandten", kin_none: "Keine bekannte Verbindung",
    kinNeedsMe: "Um nach Verwandtschaft zu sortieren, wähle zuerst, wer du bist:",
    browseTitle: "Nach Kategorie stöbern", searchBySurname: "Nachnamen", searchByPlace: "Orte", searchByJob: "Berufe",
    familyNumbers: "Die Familie in Zahlen", areasTitle: "Was du hier tun kannst",
    area_tree_d: "Die ganze Familie als Baum. Tippe auf eine Person für ihre Karte.",
    area_people_d: "Alle {n} Personen nach Nachname, Generation, Ort oder Verwandtschaft.",
    area_search_d: "Finde jemanden nach Name, Ort oder Jahr.",
    area_me_d: "Sag, wer du bist, ändere Sprache, Schriftgröße und Aussehen.",
    guideTitle: "Erste Schritte", guide_me: "Wähle, wer du im Baum bist", guide_open: "Öffne den Baum und tippe auf eine Person",
    guide_search: "Suche jemanden nach Name oder Ort", guide_settings: "Sieh dir die Einstellungen an: Sprache und Schriftgröße",
    guideDone: "Fertig! Du kennst jetzt alle Grundlagen.", hideGuide: "Ausblenden", stepsDone: "{d} von {n}",
    tip_family: "Deine engste Familie. Tippe für ihre Karte.", tip_meet: "Jeden Tag jemand anderes aus der Familie.",
    tip_calendar: "Geburtstage, Namenstage, Hochzeits- und Todestage in den nächsten 30 Tagen.", calendarTitle: "Familienkalender", homeNext: "Demnächst", gen_s_up1: "Eltern", gen_s_up2: "Großelt.", gen_s_up3: "Urgroßelt.", gen_s_down1: "Kinder", gen_s_down2: "Enkel", gen_s_down3: "Urenkel", genRail: "Generationen", addField: "Hinzufügen:", widerFamily: "Weitere Familie", me_dataTitle: "Daten und Änderungen", me_helpLine: "Häufige Fragen und erste Schritte", searchClear: "Löschen", meetTitle: "Verwandte kennenlernen", meetWhy: "Jeden Tag jemand anderes aus der Familie: wer es ist und wie ihr verwandt seid.", meetSummary: "Heute: {n}", meetHow: "Wie ihr verwandt seid", meetOpen: "Karte öffnen", meetNext: "Nächste", fs_oldest: "Älteste lebende Person", fs_youngest: "Jüngste Person", fs_longest: "Längstes Leben", fs_kids: "Die meisten Kinder", fs_kidsN: "{n} Kinder", fs_name: "Häufigster Vorname", fs_times: "{n}-mal", fs_month: "Monat mit den meisten Geburtstagen", fs_bdays: "{n} Geburtstage", fs_first: "Ältester Eintrag", fs_bornIn: "geb. {y}", fs_marriage: "Längste Ehe", fs_since: "seit {y} · {n} J.", and: "und", searchTry: "Probier mal:", homeAllDates: "{n} weitere", homeMore: "Mehr über die Familie", homeFacts: "Familie in Zahlen", homeFactsLine: "{n} Personen · {g} Generationen · {s} Nachnamen", homeGraves: "{n} Gräber · {p}", homeAreasLine: "Stammbaum, Personen, Suche und deine Einstellungen", todayInFamily: "Heute in der Familie", tomorrow: "morgen", ev_birthday: "Geburtstag", ev_nameday: "Namenstag", ev_wedding: "Hochzeitstag mit {p}", ev_memorial: "Todestag", ev_years: "{n} J.", allSaints: "Allerheiligen — Gräber", tip_allSaints: "Friedhöfe und wer dort ruht, für Allerheiligen und Allerseelen.", missingGenderLabel: "Geschlecht", tip_soon: "Geburtstage in den nächsten 30 Tagen.", tip_surnames: "Tippe auf einen Nachnamen für alle mit ihm.",
    tip_complete: "Wie viel schon eingetragen ist. Du weißt etwas? Schick es mit Korrektur vorschlagen.",
    tip_recent: "Personen, die du zuletzt geöffnet hast.",
    cat_you: "Du im Baum", cat_display: "Anzeige", cat_app: "App & Sicherheit", cat_help: "Hilfe",
    tip_lang: "Sprache der Menüs und Beschriftungen.", tip_text: "Größere Schrift zum leichteren Lesen.", tip_theme: "Automatisch folgt der hellen oder dunklen Einstellung des Handys.", tip_look: "Jeder Stil hat eine helle und eine dunkle Version.",
    tip_rotate: "Was sich dreht, wenn du das Handy quer hältst.", tips: "Tipps für Neue", tip_tips: "Kurze Erklärungen unter Überschriften und erste Schritte auf der Startseite.",
    tipsOn: "Zeigen", tipsOff: "Ausblenden", restartGuide: "Erste Schritte wieder zeigen", tip_install: "Öffnet sich wie eine echte App, auch offline.",
    tip_device: "Ein gemerktes Gerät öffnet den Baum ohne Passwort.",
    treeTipMouse: "Klicke auf eine Person für Details. Mit der Maus ziehen zum Verschieben, Mausrad zum Zoomen.", treeTip: "Tippe auf eine Person für Details. Ziehen zum Verschieben, zwei Finger zum Zoomen.", gotIt: "Verstanden",
    cardContents: "Auf dieser Karte",
    appTitle: "Stammbaum", lockEyebrow: "Privates Familienarchiv", lockTitle: "Unser Stammbaum",
    lockLede: "Der Stammbaum ist verschlüsselt. Gib das Familienpasswort ein; entsperrt wird nur in deinem Browser.",
    password: "Familienpasswort", passwordPlaceholder: "Familienpasswort eingeben", unlock: "Stammbaum öffnen",
    rememberDevice: "Dieses Gerät merken", rememberHint: "Beim nächsten Mal öffnet es sofort, ohne Passwort (30 Tage).",
    unlocking: "Stammbaum wird entsperrt...", unlockFailed: "Entsperren fehlgeschlagen. Prüfe Passwort, Verbindung und verschlüsselten Stammbaum.",
    locked: "Gesperrt. Neu laden sperrt ebenfalls.", suggestGuest: "Korrektur vorschlagen",
    navHome: "Start", navTree: "Baum", navSearch: "Suche", navPeople: "Personen", navMe: "Ich",
    tbBack: "Zurück", tbBackTo: "Zurück zu: {name}", tbChipLabel: "Im Mittelpunkt: {name}. Tippen, um jemanden im Baum zu finden", tbFind: "Im Baum finden", tbFindPlaceholder: "Jemanden im Baum finden", tbFindHint: "Tippen und Namen eingeben", tbSuggested: "Vorschläge", tbNoMatch: "Niemand passt", tbSideFather: "Väterlich", tbSideMother: "Mütterlich", modeClose_d: "Die Auswahl, Eltern, Großeltern, Geschwister, Kinder und Enkel", modeWide_d: "Weitere Familie einer Seite: ab den Großeltern abwärts, mit Tanten, Onkeln und Cousins", modeAll_d: "Alle ab dem ältesten Vorfahren der gewählten Seite", tvAll: "Alle", tvAll_d: "Ganzen Baum zeigen: alle {n} Personen", tvEveryone: "Ganzer Baum", tvSide: "Seite", tvBoth: "Beide", tvBothSides: "Beide Seiten", tvUp: "Generationen hoch", tvDown: "Generationen runter", tvLess: "Weniger", tvMore: "Mehr", tvBranches: "Zweige", tvLine: "Direkte Linie", tvCousins: "Mit Cousins", tvUp0: "Keine Vorfahren", tvUp3: "Urgroßeltern", tvDown0: "Keine Nachkommen", tvDown3: "Urenkel", tvGensN: "{n} Generationen", tvMaxN: "bis {n}", tvShown: "{n} von {total} {total:Person|Personen|Personen}", tvPresets: "Was zeigen", tvCustom: "Anpassen", tvCustomize: "Ansicht anpassen", tvReset: "Standard", tvCustomOn: "Angepasst", tvRoles: "Rollen auf den Karten", tvP_family: "Familie", tvP_ancestors: "Vorfahren", tvP_descendants: "Nachkommen", tvP_cousins: "Cousins", tvP_everyone: "Alle", tvP_family_d: "Eltern, Großeltern, Geschwister, Kinder und Enkel", tvP_ancestors_d: "Alle Vorfahren, Generation für Generation nach oben", tvP_descendants_d: "Kinder, Enkel und alle danach", tvP_cousins_d: "Tanten, Onkel und ihre Kinder", tvP_everyone_d: "Der ganze Baum, alle Familien auf einmal", tvPeopleN: "{n} {n:Person|Personen|Personen}", tvNone: "Niemand weiter zu zeigen", dupHint: "Diese Person erscheint auch anderswo im Baum (in der Familie des Partners). Tippen für die Hauptkarte.", tbFindShort: "Im Baum finden", tvUpShort: "Hoch", tvDownShort: "Runter", tvCycleHint: "Klick für nächste, Umschalt für vorherige", modeClose: "Nah", modeWide: "Weiter", modeAll: "Ganzer Baum", lg_fade: "Blass: nicht mit der Auswahl verwandt", lg_rail: "Streifen links: Generationen ab der Auswahl mit Geburtsjahren (warme Farben älter, kühle jünger); antippen zeigt die ganze Generation", gen_up1: "Eltern", gen_up2: "Großeltern", gen_up3: "Urgroßeltern und älter", gen_down1: "Kinder", gen_down2: "Enkel", gen_down3: "Urenkel und jünger", gen_same0: "Gleiche Generation", gen_of: "Generation: {n}", gen_me: "Deine Generation", treeSideFather: "Väterlicherseits", treeSideMother: "Mütterlicherseits", rolesFor: "Rollen für", roleMe: "mich", roleSelected: "Auswahl",
    edit: "Bearbeiten", discard: "Verwerfen", save: "Speichern", saving: "Speichere...", checkSave: "Speichern prüfen",
    downloadDraft: "Entwurf herunterladen", suggestUpdate: "Änderung vorschlagen", review: "Prüfen", lock: "Sperren",
    hello: "Willkommen", helloName: "Hallo, {n}!", homeLede: "{p} Personen · {g} Generationen", openTree: "Baum öffnen",
    whoAreYou: "Wer bist du im Baum?", whoAreYouHint: "Wähle dich selbst, dann zeigt jedes Profil, wie ihr verwandt seid.", choose: "Auswählen…",
    soon: "Demnächst", birthdayIn: "Geburtstag in {n} T.", birthdayToday: "hat heute Geburtstag! 🎉", turns: "wird {n}",
    nothingSoon: "Keine Geburtstage in den nächsten 30 Tagen.", onThisDay: "An diesem Tag", recent: "Zuletzt angesehen",
    searchPlaceholder: "Name, Nachname, Ort, Jahr…", searchEmpty: "Keine Treffer für „{q}“.",
    searchHelp: "Die Suche ignoriert Akzente: „simic“ findet „Šimić“. Auch Orte und Jahre funktionieren.",
    groupSurname: "Nachname", groupGeneration: "Generation", groupPlace: "Ort", generation: "{n}. Generation", unknownPlace: "Unbekannter Ort",
    genderMissing: "Geschlecht fehlt", printTitle: "Drucken & PDF", tip_print: "Zum Drucken oder als PDF: im Druckfenster Drucker oder „Als PDF speichern“ wählen.", printWall: "Wandbaum (A3)", printBook: "Familienbuch", printWallTitle: "Stammbaum", printBookTitle: "Familienbuch", printPeople: "{n} Personen", printSeeAbove: "Kinder siehe oben", icsExport: "In den Kalender", icsDone: "Kalender geladen — Datei öffnen, um ihn zum Handykalender hinzuzufügen.", ics_birthday: "🎂 {n} — Geburtstag", ics_nameday: "🌼 {n} — Namenstag", ics_wedding: "💍 {n} & {p} — Hochzeitstag", ics_memorial: "🕯 {n} — Todestag", historyTitle: "Änderungsverlauf", tip_history: "Jedes Speichern mit den Änderungen. Du kannst den Baum auf den Stand vor jedem Speichern zurücksetzen.", historyShow: "Verlauf zeigen", historyLoading: "Lädt…", historyFailed: "Der Verlauf konnte nicht geladen werden.", historyEmpty: "Noch nichts gespeichert.", historyCount: "Änderungen: {n}", historyAdded: "hinzugefügt", historyRemoved: "entfernt", historyRelChanged: "geändert", historyRestore: "Stand davor wiederherstellen", historyConfirm: "Den Baum so laden, wie er vor diesem Speichern war? Er erscheint als ungespeicherte Änderung; Speichern bestätigt.", historyRestored: "Ältere Version geladen — Speichern, um sie zu behalten", editHint: "Tippe auf ein Feld, um es zu ändern. Speichern behält die Änderungen.", editedToast: "Geändert — unten Rückgängig oder Speichern", undoneToast: "Rückgängig gemacht", editCount: "Änderungen: {n}", editUndo: "Rückgängig", editSave: "Speichern", editDiscard: "Verwerfen", unionWith: "Beziehung mit:", unionStatus: "Status", unionDate: "Hochzeitsdatum", unionPlace: "Hochzeitsort", union_unknown: "nicht eingetragen", union_married: "verheiratet", union_engaged: "verlobt", union_partners: "Partner", union_divorced: "geschieden", weddingShort: "verheiratet", weddingIn: "in", missingGender: "{n} ohne Geschlecht", notYou: "Nicht {n}? Wechseln", whoWatching: "Wer schaut?", nowWatching: "Jetzt schaut: {n}", settingsMe: "Wer ich bin", language: "Sprache", textSize: "Textgröße", textNormal: "Normal", textLarge: "Groß",
    theme: "Hell oder dunkel", look: "Stil", themeAuto: "Automatisch", themeLight: "Hell", themeDark: "Dunkel",
    device: "Dieses Gerät", deviceRemembered: "Dieses Gerät ist gemerkt bis {d}.", deviceNotRemembered: "Dieses Gerät ist nicht gemerkt. Das Passwort wird jedes Mal abgefragt.",
    forgetDevice: "Gerät vergessen", rememberNow: "Gerät merken", forgot: "Gerät vergessen.", rememberedToast: "Gerät für 30 Tage gemerkt.",
    you: "Du", showInTree: "Im Baum", share: "Teilen", suggest: "Korrektur vorschlagen", close: "Schließen", openProfile: "Ganzes Profil", swipeMore: "Mehr", c_siblings: "Geschwister", c_children: "Kinder", c_grandchildren: "Enkel", c_greatGrandchildren: "Urenkel", c_auntsUncles: "Tanten/Onkel", c_cousins: "cousins", c_niecesNephews: "Nichten/Neffen", c_ancestors: "Vorfahren", c_descendants: "Nachkommen", c_married: "Verheiratet mit", whoShort: "Wer bist du?", fabMe: "Mich zeigen", fabFit: "Ganzen Baum einpassen", zoomIn: "Vergrößern", zoomOut: "Verkleinern", offline: "Kein Internet — gespeicherte Version wird gezeigt.", online: "Wieder online.", appSection: "App", install: "App installieren", installed: "Die App ist auf diesem Gerät installiert.", installIos: "Am iPhone: Teilen → Zum Home-Bildschirm.", installOther: "Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.", pickMeFirst: "Wähle zuerst unter „Ich“, wer du bist.", swipeRelease: "Loslassen zum Wechseln", swipeFurther: "Weiter ziehen · zurück zum Abbrechen", rotateTitle: "Handy drehen", rotateTree: "Nur der Baum dreht sich", rotateAll: "Alles dreht sich", f_first: "Vorname", f_last: "Nachname", f_maiden: "Geburtsname", f_nick: "Spitzname", f_gender: "Geschlecht", g_M: "männlich", g_F: "weiblich", f_born: "Geboren", f_birthPlace: "Geburtsort", f_died: "Gestorben", f_deathPlace: "Sterbeort", f_burial: "Begraben", f_age: "Alter", f_nextBday: "Nächster Geburtstag", f_residence: "Wohnt in", f_occupation: "Beruf", f_education: "Ausbildung", f_phone: "Telefon", f_email: "E-Mail", f_address: "Adresse", f_generation: "Generation", sec_personal: "Persönlich", sec_life: "Leben", sec_work: "Beruf & Schule", sec_contact: "Kontakt", sec_notes: "Notizen", noStory: "Noch keine Geschichte.", noNotes: "Keine Notizen.", missingHint: "Leere Felder (—) über Bearbeiten oder Korrektur vorschlagen ergänzen.", noOne: "keine", noPartner: "kein Partner", noSiblingSwipe: "Keine Geschwister", noPartnerSwipe: "Kein Partner", birthdaySoon: "Geburtstag", generationN: "Generation", genN: "{n}. Generation", highlightAll: "Ganzer Baum wird gezeigt", inDays: "in {n} Tagen", today: "heute",
    linkCopied: "Link kopiert.", howRelated: "Wie sind wir verwandt?", sideFather: "väterlicherseits", sideMother: "mütterlicherseits",
    born: "Geboren", died: "Gestorben", burial: "Beerdigung", occupation: "Beruf", education: "Ausbildung", livesIn: "Wohnort",
    contact: "Kontakt", birthName: "geb. {n}", story: "Geschichte", lifePath: "Lebenslauf", family: "Familie", photos: "Fotos",
    parents: "Eltern", partners: "Partner", siblings: "Geschwister", children: "Kinder",
    ageAlive: "{n} J.", ageDead: "mit {n} J.", approx: "ca.", ev_birth: "Geboren", ev_death: "Gestorben", ev_child: "Kind geboren: {n}",
    noDetails: "Noch keine weiteren Angaben. Schlag welche vor!", keyboardHint: "Tasten: / Suche · ← → Geschwister · ↑ Elternteil · ↓ Kind · P Partner · Esc schließen",
    missingBirthdaysLabel: "Geburtsdaten", missingPlacesLabel: "Geburtsorte", missingPhotosLabel: "Fotos",
    tl_birth: "Geburt", tl_child: "Kind", tl_grandchild: "Enkel", tl_parentDeath: "Tod eines Elternteils", tl_partnerDeath: "Tod des Partners", tl_death: "Tod", tl_none: "Noch keine Daten.", atAge: "mit {n}", call: "Anrufen",
    f_birthday: "Geburtsdatum", f_deathDate: "Sterbedatum", f_photoUrl: "Foto (Link)", g_Male: "Männlich", g_Female: "Weiblich", cancel: "Abbrechen", formSave: "Karte speichern", formDelete: "Person löschen", formRemoveRel: "Beziehung entfernen", formRemoveRelCancel: "Entfernen abbrechen", formAddRelative: "Verwandten hinzufügen", formToggleEdit: "Bearbeiten / sperren", formMore: "Weitere Angaben", datePlaceholder: "z. B. 1970 oder 1970-03-12", homeStatsPeople: "Personen", homeStatsGen: "Generationen", homeStatsSurnames: "Nachnamen", homeStatsPlaces: "Orte", myFamily: "Meine Familie", meetRelative: "Verwandte kennenlernen", another: "Andere", completeness: "Vollständigkeit", missingBirthdays: "{n} ohne Geburtsdatum", missingPlaces: "{n} ohne Geburtsort", missingPhotos: "{n} ohne Foto", allComplete: "Alles ist ausgefüllt!", surnamesTitle: "Nachnamen", oldest: "Älteste", youngest: "Jüngste", r_parents: "Eltern", r_partner: "Partner", r_children: "Kinder", r_siblings: "Geschwister", seeAll: "Alle",
    status_private: "Private Ansicht. Neu laden oder Sperren beendet sie.",
    status_readonly: "Nur Ansicht. Bearbeiten braucht die geschützte lokale App und erneutes Entsperren.",
    status_ready: "Bearbeiten ist bereit. Klicke Bearbeiten.", status_editing: "Karte bearbeiten, dann den ganzen Baum speichern. Entwürfe bleiben in diesem Tab.",
    status_prepare: "Die reparierte Quelle ist bereit. Klicke Speichern, um die verschlüsselte Ausgabe vorzubereiten.",
    status_saving: "Speichere und prüfe die Familiendateien...", status_saved: "Gespeichert und geprüft. Prüfe die öffentlichen Änderungen in Git vor der Veröffentlichung.",
    status_draft: "Entwurf aktualisiert. Speichere den ganzen Baum, wenn du fertig bist.", status_discarded: "Ungespeicherte Änderungen verworfen.",
    ppFilter: "Personen filtern…", pv_kin: "Verwandte", pv_surname: "Namen", pv_gen: "Generationen", pv_bday: "Geburtstage", pv_place: "Orte",
    ppOf: "{n} von {t}", ppNone: "Niemand passt zu „{q}“", ppThisMonth: "diesen Monat", ppNextMonth: "nächsten Monat", ppNoDate: "Geburtstag unbekannt",
    ppNoSurname: "Ohne Nachname", ppBorn: "geb. {s}", ppMarked: "Im Baum: {w} ({n})", ppChange: "Ändern",
    pk_self: "Du", pk_partners: "Partner", pk_parents: "Eltern", pk_children: "Kinder", pk_siblings: "Geschwister", pk_grand: "Großeltern & Vorfahren",
    pk_grandkids: "Enkel & Nachkommen", pk_aunts: "Tanten & Onkel", pk_nephews: "Nichten & Neffen", pk_cousins: "Cousins & Cousinen", pk_distant: "Entfernte Verwandte", pk_inlaw: "Angeheiratet", pk_none: "Keine bekannte Verbindung",
    pg_u1: "Generation der Eltern", pg_u2: "Generation der Großeltern", pg_u3: "Generation der Urgroßeltern", pg_uN: "{n} Generationen über dir",
    pg_d1: "Generation der Kinder", pg_d2: "Generation der Enkel", pg_d3: "Generation der Urenkel", pg_dN: "{n} Generationen unter dir",
    ppTip_kin: "Wie alle mit dir verwandt sind, die Engsten zuerst. Tippe auf eine Person für ihre Karte.",
    ppTip_surname: "Nach Nachname. Wer den Namen geändert hat, steht auch unter dem Geburtsnamen.", ppTip_generation: "Jede Generation zusammen, die Ältesten zuerst.",
    ppTip_birthday: "Geburtstage nach Monat, beginnend mit diesem.", ppTip_place: "Nach Geburtsort, die häufigsten zuerst.",
    lookVivid: "Leuchtend", lookVintage: "Vintage", lookVaporwave: "Vaporwave",
    lookVivid_d: "Reines Weiß oder Schwarz, kräftige Farben", lookVintage_d: "Garamond, Elfenbein und Bordeaux", lookVaporwave_d: "Pastellneon, weiche Formen",
    greetMorning: "Guten Morgen, {n}", greetDay: "Guten Tag, {n}", greetEvening: "Guten Abend, {n}", greetHey: "Hey, {n}!",
    pnTitle: "Datenschutz", pnText: "Was Sie hier senden, wird nur zur Prüfung von Änderungen am Stammbaum verwendet. Es wird bei Amazon Web Services in der EU (Stockholm, eu-north-1) gespeichert und {days} Tage nach dem Absenden automatisch gelöscht.",
    pnContact: "Für Auskunft oder eine frühere Löschung schreiben Sie an", pnContactNone: "Für Auskunft oder eine frühere Löschung wenden Sie sich an die Person, die diesen Stammbaum betreut.",
    pnSensitive: "Bitte senden Sie keine sensiblen Angaben über lebende Verwandte, etwa zu Gesundheit, Religion oder politischer Meinung.",
    pnConsent: "Ich willige ein, dass mein Name, meine E-Mail-Adresse (falls angegeben) und mein Vorschlag zu diesem Zweck verarbeitet werden.", pnConsentNeeded: "Bitte bestätigen Sie Ihre Einwilligung, um zu senden.",
    lookHi_vivid: "die Farben sind voll aufgedreht.", lookHi_vintage: "willkommen bei Hofe.", lookHi_vaporwave: "willkommen im Jahr 1986."
  }
};

function stored() { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } }
let current = LANGS.includes(stored()) ? stored() : "hr";
document.documentElement.lang = current;

export function getLang() { return current; }
export function setLang(lang) {
  current = LANGS.includes(lang) ? lang : "hr";
  document.documentElement.lang = current;
  try { localStorage.setItem(STORAGE_KEY, current); } catch { /* storage may be blocked */ }
}
/** Plural form index: 0 one, 1 few, 2 many. Croatian has all three (1 osoba, 2 osobe, 5 osoba, 21 osoba, 22 osobe). */
function pluralIndex(n) {
  n = Math.abs(Math.trunc(Number(n) || 0));
  if (current === "hr") {
    if (n % 10 === 1 && n % 100 !== 11) return 0;
    if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return 1;
    return 2;
  }
  return n === 1 ? 0 : 2;
}
/** "{n}" inserts a value; "{n:one|few|many}" picks the word form for that number. */
export function t(key, vars = {}) {
  const text = dict[current][key] ?? dict.en[key] ?? key;
  return text
    .replace(/\{(\w+):([^}]*)\}/g, (_, name, forms) => { const f = forms.split("|"); return f[Math.min(pluralIndex(vars[name]), f.length - 1)] ?? ""; })
    .replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
}
/** Applies data-i18n (text), data-i18n-ph (placeholder) and data-i18n-label (aria-label/title) inside root. */
export function translateDom(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll("[data-i18n-ph]")) el.placeholder = t(el.dataset.i18nPh);
  for (const el of root.querySelectorAll("[data-i18n-label]")) { el.setAttribute("aria-label", t(el.dataset.i18nLabel)); el.title = t(el.dataset.i18nLabel); }
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Accepts "YYYY", "YYYY-MM-DD", "DD.MM.YYYY", "D. M. YYYY." and "~YYYY". */
export function parseDate(text) {
  if (text === undefined || text === null) return null;
  const raw = String(text).trim();
  if (!raw) return null;
  const approx = /^(~|ca\.?|oko|c\.)\s*/i.test(raw);
  const value = raw.replace(/^(~|ca\.?|oko|c\.)\s*/i, "");
  let match = value.match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/);
  if (match) return { y: +match[1], m: match[2] ? +match[2] : null, d: match[3] ? +match[3] : null, approx };
  match = value.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/);
  if (match) return { y: +match[3], m: +match[2], d: +match[1], approx };
  match = value.match(/(\d{4})/);
  return match ? { y: +match[1], m: null, d: null, approx: true } : null;
}
export function formatDate(text) {
  const date = parseDate(text);
  if (!date) return String(text ?? "");
  let out;
  if (!date.m) out = String(date.y) + (current === "hr" ? "." : "");
  else if (!date.d) out = current === "en" ? `${MONTHS_EN[date.m - 1]} ${date.y}` : `${date.m}. ${date.y}.`;
  else if (current === "hr") out = `${date.d}. ${date.m}. ${date.y}.`;
  else if (current === "de") out = `${String(date.d).padStart(2, "0")}.${String(date.m).padStart(2, "0")}.${date.y}`;
  else out = `${date.d} ${MONTHS_EN[date.m - 1]} ${date.y}`;
  return date.approx ? t("approx") + " " + out : out;
}
