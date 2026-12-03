/**
 * All learner-facing UI strings (Latvian). Edit wording here.
 * Functions are used where a string needs values inserted.
 */
export const lv = {
  nav: {
    topics: 'Tēmas',
    progress: 'Mans progress',
    survey: 'Aptauja',
    about: 'Par projektu',
    skip: 'Pāriet uz saturu',
    mainNav: 'Galvenā navigācija',
  },
  footer: {
    text: 'Pilotprojekts matemātikas centralizētā eksāmena (optimālais līmenis) sagatavošanai.',
    about: 'Par projektu un privātums',
  },
  theme: {
    toggle: 'Pārslēgt tumšo režīmu',
    light: 'Gaišs',
    dark: 'Tumšs',
    system: 'Kā ierīcē',
    current: (name: string) => `Tēma: ${name}`,
  },
  draftBanner: 'Melnraksts — saturs vēl nav pārbaudīts (redzams tikai izstrādes režīmā).',
  storageNotice: 'Tavs pārlūks neļauj saglabāt datus, tāpēc progress pēc lapas aizvēršanas netiks saglabāts.',

  landing: {
    title: 'Matemātika, kas beidzot kļūst skaidra',
    lead: 'Gatavojies matemātikas centralizētajam eksāmenam (optimālais līmenis). Katru tēmu vari apgūt trīs veidos — izvēlies to, kas der tieši tev.',
    points: [
      'Trīs skaidrojumi katrai tēmai: vizuāli, soli pa solim, ar piemēru.',
      'Priekšzināšanu karte: redzi, kas jāatkārto, pirms ķeries pie tēmas.',
      'Uzdevumi ar tūlītēju pārbaudi un padomiem par tipiskām kļūdām.',
    ],
    tryCta: 'Izmēģini',
    surveyCta: 'Aizpildi aptauju',
    topicsHeading: 'Izmēģini kādu no trim tēmām',
    pilotLabel: 'Pilota apakštēma:',
    openTopic: 'Atvērt tēmu',
  },

  surveyCta: {
    text: 'Palīdzi veidot platformu — 2 minūšu aptauja',
    button: 'Uz aptauju',
  },

  topic: {
    prereqHeading: 'Kas tev jāzina pirms šīs tēmas',
    prereqLead: 'Šīs ir priekšzināšanas no iepriekšējām klasēm. Ja kaut kas šķiet aizmirsts, atkārto to — tas aizņem tikai dažas minūtes.',
    subtopicsHeading: 'Apakštēmas',
    comingSoon: 'Drīzumā',
    pilot: 'Pieejams',
    needs: 'Priekšzināšanas:',
    diagnosticHeading: 'Nezini, ar ko sākt?',
    diagnosticLead: 'Īss tests (6 uzdevumi) parādīs, kuras priekšzināšanas vērts atkārtot.',
    diagnosticButton: 'Pildīt diagnostiku',
    statusUnknown: 'nav datu',
  },

  subtopic: {
    videoHeading: 'Īss ievads',
    explanationsHeading: 'Skaidrojums',
    explanationsLead: 'Izvēlies skaidrojumu, kas tev šķiet saprotamākais. Vari pārslēgties jebkurā brīdī.',
    exercisesHeading: 'Pamatuzdevumi',
    practiceHeading: 'Treniņš eksāmenam',
    practiceLead: 'Eksāmena stila uzdevumi par to pašu tēmu. Tie arī tiek ieskaitīti apguves līmenī.',
    backToTopic: 'Atpakaļ uz tēmu',
    prereqLead: 'Pirms sāc, pārliecinies, ka zini:',
  },

  video: {
    play: 'Atskaņot video',
    placeholder: 'Video drīzumā',
    consent: 'Video tiks ielādēts no YouTube pēc klikšķa.',
    duration: 'Īss video ievads tēmā',
  },

  tabs: {
    label: 'Skaidrojuma veidi',
    helpedQuestion: 'Vai šis skaidrojums palīdzēja?',
    yes: 'Jā, sapratu',
    no: 'Vēl neskaidri',
    thanksYes: 'Lieliski! Pārbaudi sevi uzdevumos zemāk.',
    thanksNoNext: (title: string) => `Pamēģini citu skaidrojumu: „${title}”.`,
    thanksNoAll: 'Tu esi apskatījis visus skaidrojumus. Pamēģini uzdevumus — padomi palīdzēs — vai atkārto priekšzināšanas.',
    tryIt: 'Atvērt',
  },

  exercise: {
    progress: (i: number, n: number) => `Uzdevums ${i} no ${n}`,
    inputLabel: 'Tava atbilde',
    check: 'Pārbaudīt',
    next: 'Nākamais',
    finish: 'Pabeigt',
    correct: 'Pareizi!',
    wrongGeneric: 'Pagaidām nav pareizi. Pamēģini vēlreiz.',
    invalid: 'Nesapratu ierakstu. Piemērs: 3/5 vai sqrt(3)/2',
    empty: 'Ieraksti atbildi.',
    chooseOne: 'Izvēlies vienu atbildi.',
    hint: 'Padoms',
    solution: 'Risinājums',
    showOtherExplanation: 'Skatīt citu skaidrojumu',
    reviewPrereq: (title: string) => `Atkārtot: ${title}`,
    solutionRevealed: 'Šoreiz neizdevās — apskati risinājumu un turpini.',
    keyboard: 'Matemātikas simboli',
    endHeading: 'Uzdevumi pabeigti!',
    score: (c: number, n: number) => `Ar pirmo mēģinājumu pareizi: ${c} no ${n}`,
    masteryLabel: 'Apguves līmenis',
    restart: 'Sākt no jauna',
    recommendationsHeading: 'Ko darīt tālāk',
    noRecommendations: 'Viss izskatās labi! Vari pāriet pie citas tēmas.',
    toProgress: 'Skatīt visu progresu',
    formatHelp: 'Daļu raksti kā 3/5, sakni kā sqrt(3) vai √3, decimāldaļu kā 0,5.',
    sourceLabel: 'Avots:',
    sourceViaa: 'Oriģināli uzdevumi, balstīti VIAA eksāmenu prasmēs',
    sourceOriginal: 'Oriģināli uzdevumi',
  },

  mastery: {
    noData: 'nav datu',
    review: 'Jāatkārto',
    almost: 'Gandrīz',
    mastered: 'Apgūts',
    detail: (c: number, n: number) => `${c} no ${n} pareizi`,
  },

  reasons: {
    /** A prerequisite is weak and the skill built on it is weak too. */
    prereqWeak: (skill: string, c: number, n: number, prereq: string, pc: number, pn: number) =>
      `${skill}: ${c} no ${n} pareizi. Tas balstās uz „${prereq}”, kur ${pc} no ${pn} pareizi → atkārto „${prereq}”.`,
    prereqUnknown: (skill: string, c: number, n: number, prereq: string) =>
      `${skill}: ${c} no ${n} pareizi. Tas balstās uz „${prereq}”, ko vēl neesi pārbaudījis → atkārto „${prereq}”.`,
    skillWeak: (skill: string, c: number, n: number) =>
      `${skill}: ${c} no ${n} pareizi → atkārto „${skill}” (pamēģini citu skaidrojumu un uzdevumus vēlreiz).`,
    diagnosticTitle: 'Pildi diagnostiku',
    diagnostic: (skill: string, c: number, n: number) =>
      `${skill}: ${c} no ${n} pareizi. Vēl par maz datu, lai zinātu, kuras priekšzināšanas atkārtot — īsā diagnostika (6 uzdevumi) to parādīs.`,
    misconception: (label: string, count: number, prereq: string) =>
      `Kļūdas bieži saistītas ar to, ka ${label} (${count}×) → atkārto „${prereq}”.`,
  },

  diagnostic: {
    title: (topic: string) => `Diagnostika: ${topic}`,
    lead: 'Seši īsi uzdevumi par priekšzināšanām. Padomu un risinājumu nebūs līdz beigām — vienkārši atbildi, kā proti.',
    start: 'Sākt',
    next: 'Tālāk',
    finish: 'Rezultāti',
    resultHeading: 'Tavi rezultāti',
    recommendHeading: 'Ieteicams atkārtot',
    allGood: 'Lieliski — priekšzināšanas ir kārtībā! Vari ķerties pie tēmas.',
    toSubtopic: (title: string) => `Uz tēmu: ${title}`,
    solutionsHeading: 'Risinājumi',
    yourAnswer: 'Tava atbilde',
    correctAnswer: 'Pareizā atbilde',
    retry: 'Pildīt vēlreiz',
    lastResult: (date: string) => `Pēdējais rezultāts: ${date}`,
  },

  prereq: {
    gradeLabel: 'Klase:',
    checkHeading: 'Pārbaudi sevi',
    usedIn: 'Vajadzīgs tēmās:',
  },

  progress: {
    title: 'Mans progress',
    lead: 'Progress glabājas tikai šajā pārlūkā. Nekas netiek sūtīts uz serveri.',
    skillsHeading: 'Apguve',
    subtopicsHeading: 'Apakštēmas',
    prereqsHeading: 'Priekšzināšanas',
    recommendationsHeading: 'Ieteikumi',
    noRecommendations: 'Vēl nav ieteikumu — izpildi kādus uzdevumus vai diagnostiku.',
    feedbackHeading: 'Kuri skaidrojumi palīdzēja',
    noFeedback: 'Vēl neesi novērtējis nevienu skaidrojumu.',
    helped: 'palīdzēja',
    notHelped: 'vēl neskaidri',
    diagnosticsHeading: 'Diagnostikas',
    noDiagnostics: 'Diagnostika vēl nav pildīta.',
    reset: 'Dzēst manus datus',
    resetConfirm: 'Vai tiešām dzēst visu progresu šajā pārlūkā?',
    resetDone: 'Dati dzēsti.',
    explanationMethod: 'Apguves līmenis = pareizo pirmo mēģinājumu daļa pēdējos 6 uzdevumos (vajag vismaz 2).',
  },

  survey: {
    title: 'Aptauja',
    lead: 'Palīdzi mums saprast, vai šāda platforma tev noderētu. Aptauja aizņem ~2 minūtes. Ja vēlies, atstāj e-pastu agrīnai piekļuvei.',
    notice: 'Aptauju apstrādā ārējs formu pakalpojums. Tavs progress no šīs lapas netiek nosūtīts automātiski.',
    fallback: 'Ja forma neparādās, atver to šeit:',
    openForm: 'Atvērt aptauju jaunā cilnē',
    notConfigured: 'Aptauja tiks atvērta drīzumā.',
    openFormShort: 'Atvērt aptauju',
    previewHeading: 'Ko mēs jautāsim',
    previewLead: 'Aptaujā būs šie 7 jautājumi. Tā aizņems apmēram 2 minūtes.',
    iframeTitle: 'Aptaujas forma',
  },

  about: {
    title: 'Par projektu',
  },

  notFound: {
    title: 'Lapa nav atrasta',
    text: 'Šāda lapa neeksistē.',
    home: 'Uz sākumlapu',
  },

  quadrant: {
    axis: 'uz ass',
    label: 'Ceturksnis',
  },

  unitCircle: {
    title: 'Vienības riņķis',
    slider: 'Leņķis α grādos',
    help: 'Velc punktu pa riņķi vai izmanto slīdni.',
    angle: 'Leņķis',
    approx: 'aptuveni',
    svgLabel: (deg: number, cos: string, sin: string) =>
      `Vienības riņķis. Leņķis ${deg} grādi, punkta koordinātas: x jeb kosinuss ${cos}, y jeb sinuss ${sin}.`,
  },
} as const;

export type Lv = typeof lv;
