(() => {
  "use strict";
  const task = (kind, title, instruction, answer, hints, extra = {}) => ({ kind, title, instruction, answer, hints, ...extra });
  const prologue = "Vitaj, Samuel. Pred dvadsiatimi šiestimi rokmi sa v Čadci narodil človek, ktorý mal zmeniť svet. Svet sa odvtedy zmenil. Samuel však stále nemá auto. Dnes ťa čaká skúška väčšia než kúpa automobilu, splatenie úveru aj vysvetľovanie rodičom, že si dobrý človek. Prejdi labyrintom svojho života a vyhraj desať futbalových zápasov. Veľa šťastia, Štrkac.";
  const gateVoice = "Zvládol si detstvo, taliansku katastrofu, Jakubove technické problémy, život v Brne aj herný bezpečnostný systém. Teraz nastal čas splniť si svoj detský sen a stať sa futbalovou legendou.";
  const quotes = [
    "GÁBOR GÁBOR GÁBOR!", "Celkom rád odpisujem vodomery.", "Jebem ti egreše.", "MAROOOOOŠ! CHOĎ GRCAŤ INDE!", "JOŽKOVAJDA!", "Výborne, synak.", "V krbe sa mi zjavil Robo Kazík.",
  ];
  const stats = [["Programovanie", 99], ["Kamarátstvo", 99], ["Frflanie", 97], ["Schopnosť získať úver", 100], ["Jazda šalinou", 100], ["Tolerancia voči CS2", 12], ["Vlastníctvo automobilu", 0]];
  const room = (id, tag, title, letter, achievement, door, art, tint, narration, story, clues, tasks, outcome) =>
    ({ id, tag, title, letter, achievement, door, art, tint, narration, story, clues, tasks, outcome });
  const rooms = [
    room("hlinene", "DETSKÁ IZBA / HLINENÉ", "Návrat do Hlineného", "Š", "Prežil príšeru zo šatníka", "wardrobe", "lab-hlinene.webp", "#e7b679",
      "Píše sa obdobie, keď Samuel ešte nemal úver, nepotreboval auto a každé dievča bolo jeho priateľkou. Akurát o tom väčšinou nevedelo.",
      "Samo sa narodil v Čadci a vyrastal na Záhone v Staškove. S Jakubom sa spoznali v Hlinenom, približne v štyroch rokoch. Bolo tam miesto na vojačikov, zimné iglu, mačku aj šatník, v ktorom podľa nich niečo bývalo. Samo bol šikovný v škole a sníval o profesionálnom futbale.",
      [["throwback.webp", "Staršia fotka", "Túto fotku máme z neskoršieho obdobia. V Hlinenom však býval aj štvornohý majster bojových umení."], ["watch.webp", "Samo a Jakub", "Jeho meno malo dve časti: Kung-fu a Prco. Šatník nebol jeho obľúbený súper."]],
      [
        task("objects", "Čo patrí do tejto izby?", "Ťukni na päť predmetov, ktoré patria k spomienkam. Predmet môžeš znova odznačiť.", ["soldiers","wardrobe","igloo","cat","ball"], ["Brno, úver aj monitor môžu počkať.", "Spomeň si na zimnú stavbu, zviera, hračky, futbal a jednu skriňu."], { options:[["soldiers","♟","Vojačikovia"],["wardrobe","▥","Starý šatník"],["igloo","◒","Iglu"],["cat","✶","Mačka"],["ball","◎","Futbalová lopta"],["loan","▤","Úverová zmluva"],["pc","▣","Herný monitor"]] }),
        task("text", "Legendárny štvornohý obyvateľ", "Ako sa volal? Zadaj jeho celé meno.", "kungfuprco", ["Ovládal bojové umenia. Aspoň podľa mena.", "Otvor spoločnú fotku. Meno je zapísané pri nej."], { solution:"Kung-fu Prco", placeholder:"Meno mačky" }),
      ], "Príšera zo šatníka je pod dohľadom. Mačka by ti pogratulovala, keby nemala tréning."),
    room("garaz", "PODZEMIE / PRÁZDNY BOX", "Garáž finančných rozhodnutí", "T", "Majster garáže bez automobilu", "shutter", "lab-garaz.webp", "#e5bf74",
      "Približne rok a pol čakania na automobil. Samuel, Bazoš funguje dvadsaťštyri hodín denne.",
      "Mazda, Seat, Octavia. Medzitým vozí Samuela Jakub. Občas vraj nebol čas na Bazoš, inokedy chýbal prechodný pobyt v Česku. Úverová zmluva je paródia. Parkovacie miesto je skutočne prázdne.",
      [["tram.webp","Predbežný spôsob dopravy","Vysnívané je BMW M5. Plán je Škoda Octavia tretej alebo štvrtej generácie."],["portrait.webp","Fotka na klubovej kartičke","Mamin červený Peugeot nesie model 208. Samovo číslo je 13."]],
      [
        task("objects","Ktoré auto mala mamina?","Vyber jeden automobil z plagátov.",["peugeot"],["Hľadaj červený automobil.","Je to Peugeot 208."],{options:[["peugeot","◆","Červený Peugeot 208"],["mazda","◆","Modrá Mazda 3"],["seat","◆","Čierny Seat Leon"],["octavia","◆","Biela Škoda Octavia"]]}),
        task("parking","Rozparkuj sen a realitu","Ťukni na auto a potom na miesto. Na počítači ho môžeš aj potiahnuť.",["bmw","skoda"],["Na realitu je pripravená Octavia.","Do SNA patrí BMW M5, do REALITY Octavia."],{ options:[["bmw","BMW M5"],["seat","Seat Leon"],["skoda","Škoda Octavia"]], spots:["SEN","REALITA"] }),
        task("keypad","Odomkni trezor","Model maminho auta + tvoje šťastné číslo.","20813",["Najprv tri číslice modelu, potom dve číslice z dresu.","Spoj 208 a 13 bez medzery."]),
      ], "Prístup povolený. Vozidlo nenájdené. Úver evidujeme. V trezore je jediný lístok na šalinu."),
    room("podpora", "NÚDZOVÁ LINKA / JAKUB", "Technologická katastrofa", "R", "Zachránil ryšavého používateľa", "scanner", "watch.webp", "#94dfbb",
      "Samo, prosím ťa, asi mi niekto hackol Spotify. Stále mi tam hrajú nejaké divné pesničky.",
      "Jakubova priateľka upravila len poradie prehrávania. Kým to Jakub zistil, plánoval už servis počítača. Samo programoval pre Cisco, teraz má viac času aj na hry. Podporu ryšavého trpaslíka s riedkymi vlasmi však zatiaľ nikomu nedelegoval.",
      [["thinking.webp","Technická podpora","Nepotrebuješ meniť počítač. Otvor Poradie prehrávania a odstráň skladby pridané ako žart."]],
      [task("queue","Diagnostikuj prehrávač","Nájdi poradie a odstráň dve podozrivé skladby. Rozpočúvanú jemnú anglickú skladbu nechaj na mieste.",["polka","alarm"],["Nerieš hardvér. Ide o sekciu mimo hlavného prehrávača.","Otvor Poradie prehrávania a odober Polku a Budík."],{options:[["soft","Jemná anglická skladba","Pôvodný výber"],["polka","Polka pre pokročilých","Pridané bez Jakubovho vedomia"],["alarm","Budík o štvrtej","Pridané bez Jakubovho vedomia"]]})],
      "Ďakujeme. Ryšavý používateľ bol opäť zachránený pred modernými technológiami."),
    room("dovolenka", "CHORVÁTSKO / TALIANSKO", "Dovolenková kríza", "K", "Certifikovaný PEPCO mechanik", "safe", "lab-chorvatsko.webp", "#8ddadc",
      "Dovolenka má dve dejstvá. V Chorvátsku pohár a angličtina. V Ríme okno a obraz z Pépca. Aspoň nikto nemusí skladať nábytok z kufra.",
      "V Chorvátsku Samo vysvetľoval majiteľke domu, že rozbil pohár. V Ríme niekto vykradol dodávku a rozbil okno. Provizórnu opravu vymysleli Jakub a Ľubo. Vďaka plastu z obrazu sme sa dostali domov počas búrky.",
      [["beach.webp","Spomienka od mora","Majiteľke stačí jednoduchá veta. Použi I, BROKE, A a GLASS v prirodzenom poradí."],["camp.webp","Partia improvizuje","Jakub a Ľubo z obrazu vybrali plast. O rám okna ho upevnili lepiacou páskou."]],
      [
        task("order","Chorvátsko · prípad rozbitého pohára","Poskladaj krátku anglickú vetu pre majiteľku.",["i","broke","a","glass"],["Začni zámenom I. Rozbitý bol pohár.","I BROKE A GLASS."],{options:[["glass","GLASS"],["we","WE"],["broke","BROKE"],["i","I"],["a","A"],["window","WINDOW"],["drove","DROVE"]], miss:"Cambridge momentálne prehodnocuje existenciu anglického jazyka."}),
        task("objects","Rím · oprav okno dodávky","Nájdi presne dva predmety, ktoré nahradia sklo a udržia provizórne okno.",["plastic","tape"],["Potrebujeme priehľadnú výplň a niečo lepkavé.","Plast z obrazu a lepiaca páska."],{art:"escape-rim.webp",options:[["burger","◉","Hamburger"],["plastic","▧","Plast z obrazu"],["jersey","★","Futbalový dres"],["cola","●","Coca-Cola"],["knife","◆","Herný nôž"],["tape","◎","Lepiaca páska"],["credit","▤","Žiadosť o úver"]]}),
      ], "Oprava drží. Jakub a Ľubo hlásia odchod z Ríma. Smer Slovensko, dážď v cene."),
    room("byt", "BRNO / DOMÁCA ARCHEOLÓGIA", "Tajomstvo brnianskeho bytu", "A", "Archeológ roka – objavil Braník", "apartment", "lab-byt.webp", "#e9c2ed",
      "V Brne sa býva od dvadsiatky. Spať sa ide okolo druhej ráno. Vstáva sa približne vtedy, keď hrozí, že niekto pohne fľašou Braníka.",
      "Coca-Cola, Plzeň aj Radegast sú spotrebný materiál. Samo zvládne špagety, palacinky aj rizoto. Raz sa vyhovoril, že ho na rande nepustí frajerka. Bola taká diskrétna, že ani neexistovala.",
      [["sofa.webp","Obývačka","Starý Braník sa schováva v skrinke. Vek sa nedá presne určiť."],["karaoke.webp","Spomienka na Indiánov","Partia chodí na pivo v pondelok. V objednávke chce wrap, burger, Cheese King omáčku a Coca-Colu."]],
      [
        task("discover","Otvor skrinky a nájdi poklad","Prezri skrinku, stôl, chladničku alebo počítač. Keď nájdeš správny predmet, klikni naň.", "branik", ["V chladničke by bol príliš čerstvý.","Otvor skrinku a ťukni na Braník."],{ places:[["fridge","Chladnička",[["cola","Coca-Cola"]]],["desk","Stôl",[["pizza","Krabica od pizze"],["keys","Kľúče od neexistujúceho auta"]]],["cupboard","Skrinka",[["shirt","Futbalový dres"],["branik","Plastová fľaša Braníka"]]],["pc","Počítač",[["receipt","Rozrobená objednávka"]]]] }),
        task("objects","Poskladaj objednávku","Vyber štyri veci, ktoré patria na tácku z McDonald’s.",["wrap","burger","cheese","cola"],["Dve jedlá, jedna omáčka, jeden nápoj.","Wrap, burger, Cheese King omáčka a Coca-Cola."],{options:[["wrap","▰","Wrap"],["burger","◉","Burger"],["cheese","▣","Cheese King omáčka"],["cola","●","Coca-Cola"],["water","◈","Voda"],["sundae","✿","Zmrzlina"]]}),
        task("objects","Kedy sa konajú Indiáni?","Vyber pravidelný deň, keď ide partia v Brne na pivo.",["mon"],["Týždeň sa ich stretnutím začína.","Indiáni sa konajú v pondelok."],{options:[["fri","▪","Piatok"],["mon","▪","Pondelok"],["sun","▪","Nedeľa"]]}),
      ], "Bol objavený vzácny archeologický artefakt z doby pred kúpou automobilu. Jeho presný vek sa vedcom zatiaľ nepodarilo určiť."),
    room("sud", "FIKTÍVNY HERNÝ SÚD / SPIS XIII", "VAC: Súdny proces", "C", "Overený dobrý človek", "scanner", "marble-fade.webp", "#f79a79",
      "Samo je obvinený z toho, že chce hrať s kamarátmi a dovolil si byť dobrý človek. Verdikt závisí od osoby, ktorá sa ním sama označuje.",
      "Spis uvádza hlasné dýchanie do mikrofónu, pohľad na súpera, pekný nôž, Jakuba a návrat na Discord po sľube o singleplayeri. Samcik mal Premier okolo 18 000, hrával Mirage a Inferno, FIFA aj Farming Simulator. Keď ho hra vytočí, ozve sa jeho „Do piče!“",
      [["serious.webp","Herný profil · monitor","Historický stav pri vytvorení hry: 2 435 hodín. Nick Samcik. Zostava: AK-47 a Flip Knife Marble Fade."],["marble-fade.webp","Inventár a zápis zo súdu","Podľa Samovho kamarátskeho podpichovania je najslabší hráč Ľubo. Porota ho k výsluchu nevolala."]],
      [
        task("identity","Over hernú identitu","Zadaj prezývku a označ správne položky spisu.",{nick:"samcik",weapon:"ak",knife:"flip",friend:"lubo"},["Údaje sú v hernom profile pri fotke.","Samcik, AK-47, Flip Knife Marble Fade, Ľubo."],{fields:[["nick","Prezývka"],["weapon","Zbraň",[["m4","M4A1-S"],["ak","AK-47"]]],["knife","Nôž",[["flip","Flip Knife Marble Fade"],["butterfly","Butterfly Knife"]]],["friend","Podľa Sama je najslabší",[["jakub","Jakub"],["lubo","Ľubo"],["tono","Tono"]]]]}),
        task("keypad","Zadaj počet hodín","Zadaj historický údaj z virtuálneho monitora bez medzery.","2435",["Monitor je prvá interaktívna fotka.","Použi kód 2435."]),
        task("objects","Samuel, si dobrý človek?","Zaznamenaj oficiálne sebahodnotenie.",["ano"],["Hra pozná tvoju najobľúbenejšiu vetu.","Potvrď, že áno."],{options:[["ano","✓","Áno"],["nie","×","Nie"]],miss:"Kritická chyba. Samuel sa pokúsil poprieť vlastnú identitu."}),
      ], "Systém zaznamenal sebahodnotenie hráča. Nezávislé overenie zatiaľ neprebehlo. Prístup však výnimočne povoľujeme."),
  ];
  const gate = task("password","Zlož tajné heslo","Presuň písmená ťuknutím alebo napíš prezývku. Diakritika je voliteľná.","strkac",
    ["Písmená sa dajú prečítať v poradí prejdených miestností.","Heslo je prezývka Štrkac."],{solution:"ŠTRKAC"});
  const voiced = Object.fromEntries([
    ["prolog",prologue],["gate",gateVoice],...rooms.flatMap(r=>[[r.id,r.narration],[r.id+"-win",r.outcome]]),
    ["branik","Bol objavený vzácny archeologický artefakt z doby pred kúpou automobilu. Jeho presný vek sa vedcom zatiaľ nepodarilo určiť."],
    ["finale","Misia splnená. Samuel, si dobrý človek. Tentoraz je to overené. Všetko najlepšie."],
  ]);
  globalThis.SadoXIII.labData = { rooms, gate, prologue, gateVoice, quotes, stats, voiced };
})();
