(function () {
  "use strict";

  const KEYS = {
    words: "wordflip.words.v1",
    settings: "wordflip.settings.v1",
    meta: "wordflip.meta.v1",
    sync: "wordflip.sync.v1",
    schedule: "wordflip.schedule.v1",
    memory: "wordflip.memory.v1",
    arena: "wordflip.arena.v1",
    grammar: "wordflip.grammar.v1"
  };

  const GIST_FILE = "wordflip-data.json";
  const GIST_DESCRIPTION = "WordFlip — flashcards data";
  const FUZZY_THRESHOLD = 0.7;
  const GIST_API = "https://api.github.com";

  const SCHEDULE_INTERVALS = [0, 1, 2, 4, 7, 14, 30, 60, 180];
  const SCHEDULE_MAX_STEP = SCHEDULE_INTERVALS.length - 1;
  const SCHEDULE_DAILY_LIMIT = 300;
  const SPEECH_RATE = 0.9;
  const PUTER_TTS_VOICE = "Joanna";
  const PUTER_TTS_ENGINE = "neural";
  const PUTER_TTS_LANGUAGE = "en-US";
  const PUTER_TTS_TIMEOUT = 12000;
  // Окно входа в Puter закрывает пользователь, поэтому ему даём больше времени,
  // но не ждём вечно: иначе кнопка озвучки навсегда остаётся в «загрузке».
  const PUTER_AUTH_TIMEOUT = 60000;

  const DEMO_WORDS = [
    { english: "dream", russian: "мечта" },
    { english: "courage", russian: "смелость" }
  ];

  const SKINS = ["classic", "neon", "terminal"];

  // Заглушки для тестов: нужны, когда в колоде меньше четырёх слов.
  const DECOY_EN = [
    "lantern", "harbor", "willow", "thunder", "velvet", "meadow",
    "compass", "glacier", "marble", "orbit", "pepper", "saddle",
    "tunnel", "violet", "wander", "breeze", "cinder", "dolphin"
  ];
  const DECOY_RU = [
    "фонарь", "гавань", "ива", "гром", "бархат", "луг",
    "компас", "ледник", "мрамор", "орбита", "перец", "седло",
    "тоннель", "фиалка", "бродить", "бриз", "пепел", "дельфин"
  ];

  const SMART_MODE_LABELS = {
    meaning: "Смысл и сборка",
    assoc: "Ассоциации",
    focus: "Умный фокус"
  };

  const INTENSIVE_METHODS = [
    "Знакомство",
    "Выбор перевода",
    "Обратный выбор",
    "Сборка из букв",
    "Ручной ввод"
  ];
  const INTENSIVE_LIMIT = 20;

  const ARENA_DURATION = 60;
  const ARENA_LIVES = 3;

  const GRAMMAR_BLOCK_LABELS = {
    mix: "Микс",
    present: "Present",
    past: "Past",
    compare: "Сравнения",
    spelling: "Орфограммы"
  };

  const GRAMMAR_MODE_LABELS = {
    mix: "Все типы",
    choice: "Выбор в контексте",
    build: "Сборка предложения",
    text: "Мини-текст",
    spelling: "Орфограмма"
  };

  const GRAMMAR_TASK_KIND_LABELS = {
    choice: "Выбор в контексте",
    build: "Сборка предложения",
    text: "Мини-текст",
    spelling: "Орфограмма"
  };

  // Краткая таблица для шпаргалки «Как не перепутать времена».
  const GRAMMAR_COMPARE_TABLE = [
    {
      name: "Present Simple",
      formula: "V / V-s",
      use: "привычки, факты, расписания",
      markers: "usually, every day, on Mondays"
    },
    {
      name: "Present Continuous",
      formula: "am/is/are + V-ing",
      use: "действие сейчас, временная ситуация, договорённость",
      markers: "now, at the moment, this week, Look!"
    },
    {
      name: "Present Perfect",
      formula: "have/has + V3",
      use: "результат к настоящему, опыт, незакрытый период",
      markers: "already, just, yet, ever, since, for"
    },
    {
      name: "Present Perfect Continuous",
      formula: "have/has been + V-ing",
      use: "началось раньше и всё ещё длится, акцент на длительности",
      markers: "for two hours, since 2021, all day, how long"
    },
    {
      name: "Past Simple",
      formula: "V2",
      use: "завершённое действие с точным временем, факт в прошлом",
      markers: "yesterday, last week, in 2019, two days ago"
    },
    {
      name: "Past Continuous",
      formula: "was/were + V-ing",
      use: "процесс в момент прошлого, фон для другого действия",
      markers: "at 8 p.m., while, when, all evening"
    },
    {
      name: "Past Perfect",
      formula: "had + V3",
      use: "действие раньше другого действия в прошлом",
      markers: "by the time, before, after, already"
    },
    {
      name: "Past Perfect Continuous",
      formula: "had been + V-ing",
      use: "длительность до момента или события в прошлом",
      markers: "for an hour, since morning, before, by the time"
    }
  ];

  const GRAMMAR_COMPARE_NOTES = [
    {
      title: "Present Simple vs Present Continuous",
      left: "Simple — регулярно, всегда, по расписанию.",
      right: "Continuous — сейчас, временно или по договорённости.",
      test: "Спросите: «это происходит обычно?» — Simple. «Это происходит в этот момент/период?» — Continuous."
    },
    {
      title: "Past Simple vs Past Continuous",
      left: "Simple — короткое завершённое действие или факт.",
      right: "Continuous — процесс, который шёл в конкретный момент.",
      test: "Если действие можно «сфотографировать» в процессе — Continuous. Если это уже точка в прошлом — Simple."
    },
    {
      title: "Present Perfect vs Past Simple",
      left: "Perfect — результат сейчас, опыт без точной даты.",
      right: "Simple — конкретное завершённое время в прошлом.",
      test: "Есть yesterday/last week/in 2019? — Past Simple. Важен результат или опыт, дата не названа? — Present Perfect."
    },
    {
      title: "Past Simple vs Past Perfect",
      left: "Simple — одно событие в прошлом.",
      right: "Perfect — Earlier Past: событие произошло раньше другого.",
      test: "Смотрите на порядок: если одно действие уже завершилось до второго, для первого — had + V3."
    }
  ];

  const GRAMMAR_THEORY = {
    presentSimple: {
      title: "Present Simple",
      formula: "S + V / V-s · do/does not + V · Do/Does + S + V?",
      when: [
        "Регулярные действия и привычки: то, что происходит обычно, каждый день или по графику.",
        "Факты, законы природы и постоянные истины.",
        "Расписания и договорённости в будущем: поезда, уроки, рейсы."
      ],
      examples: [
        ["I drink coffee every morning.", "Я пью кофе каждое утро."],
        ["The train leaves at 7:15.", "Поезд отправляется в 7:15."],
        ["Water boils at 100°C.", "Вода кипит при 100°C."]
      ],
      forms: [
        { sign: "+", pattern: "S + V / V-s", example: "She works here every day." },
        { sign: "–", pattern: "S + do/does not + V", example: "He does not work here." },
        { sign: "?", pattern: "Do/Does + S + V?", example: "Do you work here?" }
      ],
      markers: [
        ["usually", "обычно"],
        ["always", "всегда"],
        ["often", "часто"],
        ["sometimes", "иногда"],
        ["never", "никогда"],
        ["every day", "каждый день"],
        ["on Mondays", "по понедельникам"]
      ]
    },
    presentContinuous: {
      title: "Present Continuous",
      formula: "am/is/are + V-ing · am/is/are not + V-ing · Am/Is/Are + S + V-ing?",
      when: [
        "Действие происходит прямо сейчас, в момент речи.",
        "Временная ситуация или период вокруг настоящего: эта неделя, этот месяц.",
        "Планы и договорённости на ближайшее будущее, обычно с указанием времени."
      ],
      examples: [
        ["I am writing an email right now.", "Я пишу письмо прямо сейчас."],
        ["She is staying with us this week.", "Она живёт у нас эту неделю."],
        ["We are meeting Anna at six.", "Мы встречаемся с Анной в шесть."]
      ],
      forms: [
        { sign: "+", pattern: "S + am/is/are + V-ing", example: "They are playing outside." },
        { sign: "–", pattern: "S + am/is/are not + V-ing", example: "They are not playing outside." },
        { sign: "?", pattern: "Am/Is/Are + S + V-ing?", example: "Are they playing outside?" }
      ],
      markers: [
        ["now", "сейчас"],
        ["right now", "прямо сейчас"],
        ["at the moment", "в данный момент"],
        ["this week", "на этой неделе"],
        ["Look!", "Посмотри!"],
        ["Listen!", "Послушай!"],
        ["tonight", "сегодня вечером"]
      ]
    },
    presentPerfect: {
      title: "Present Perfect",
      formula: "have/has + V3 · have/has not + V3 · Have/Has + S + V3?",
      when: [
        "Результат действия виден или важен сейчас, хотя действие уже завершилось.",
        "Жизненный опыт: что уже случалось или не случалось до настоящего момента.",
        "Период ещё не закончился: today, this week, this year; также since и for."
      ],
      examples: [
        ["I have lost my keys. I can't open the door.", "Я потерял ключи. Не могу открыть дверь."],
        ["She has visited Japan twice.", "Она была в Японии дважды."],
        ["We have known each other since school.", "Мы знакомы со школы."]
      ],
      forms: [
        { sign: "+", pattern: "S + have/has + V3", example: "He has finished the report." },
        { sign: "–", pattern: "S + have/has not + V3", example: "He has not finished the report." },
        { sign: "?", pattern: "Have/Has + S + V3?", example: "Has he finished the report?" }
      ],
      markers: [
        ["already", "уже"],
        ["just", "только что"],
        ["yet", "ещё / уже"],
        ["ever", "когда-нибудь"],
        ["never", "никогда"],
        ["since", "с (какого-то времени)"],
        ["for", "в течение"],
        ["recently", "недавно"]
      ]
    },
    presentPerfectContinuous: {
      title: "Present Perfect Continuous",
      formula: "have/has been + V-ing · have/has not been + V-ing · Have/Has + S + been + V-ing?",
      when: [
        "Действие началось в прошлом и всё ещё продолжается сейчас.",
        "Важна длительность процесса, а не только результат.",
        "Недавняя длительная активность, которая объясняет текущее состояние."
      ],
      examples: [
        ["I have been reading this book for two hours.", "Я читаю эту книгу уже два часа."],
        ["She has been working here since 2021.", "Она работает здесь с 2021 года."],
        ["You look tired. Have you been running?", "Ты выглядишь уставшим. Ты бегал?"]
      ],
      forms: [
        { sign: "+", pattern: "S + have/has been + V-ing", example: "They have been waiting for an hour." },
        { sign: "–", pattern: "S + have/has not been + V-ing", example: "They have not been waiting long." },
        { sign: "?", pattern: "Have/Has + S + been + V-ing?", example: "Have they been waiting long?" }
      ],
      markers: [
        ["for two hours", "два часа"],
        ["since 2021", "с 2021 года"],
        ["all day", "весь день"],
        ["all morning", "всё утро"],
        ["how long", "как долго"],
        ["lately", "в последнее время"]
      ]
    },
    pastSimple: {
      title: "Past Simple",
      formula: "V2 · did not + V · Did + S + V?",
      when: [
        "Завершённое действие в прошлом с точным или понятным временем.",
        "Исторический факт или последовательность событий в прошлом.",
        "Рассказ о том, что произошло когда-то конкретно."
      ],
      examples: [
        ["We visited Rome in 2022.", "Мы были в Риме в 2022 году."],
        ["She called me yesterday.", "Она позвонила мне вчера."],
        ["He woke up, made coffee and left.", "Он проснулся, сделал кофе и вышел."]
      ],
      forms: [
        { sign: "+", pattern: "S + V2", example: "They watched a film last night." },
        { sign: "–", pattern: "S + did not + V", example: "They did not watch a film last night." },
        { sign: "?", pattern: "Did + S + V?", example: "Did they watch a film last night?" }
      ],
      markers: [
        ["yesterday", "вчера"],
        ["last week", "на прошлой неделе"],
        ["in 2019", "в 2019 году"],
        ["two days ago", "два дня назад"],
        ["then", "затем"],
        ["when", "когда"]
      ]
    },
    pastContinuous: {
      title: "Past Continuous",
      formula: "was/were + V-ing · was/were not + V-ing · Was/Were + S + V-ing?",
      when: [
        "Процесс, который шёл в конкретный момент прошлого.",
        "Фоновое длительное действие, когда произошло короткое событие.",
        "Два параллельных процесса в прошлом; также раздражающая привычка в прошлом."
      ],
      examples: [
        ["At 8 p.m. I was cooking dinner.", "В 8 вечера я готовил ужин."],
        ["They were playing when it started to rain.", "Они играли, когда начался дождь."],
        ["While she was reading, he was washing the dishes.", "Пока она читала, он мыл посуду."]
      ],
      forms: [
        { sign: "+", pattern: "S + was/were + V-ing", example: "I was working at six." },
        { sign: "–", pattern: "S + was/were not + V-ing", example: "I was not working at six." },
        { sign: "?", pattern: "Was/Were + S + V-ing?", example: "Were you working at six?" }
      ],
      markers: [
        ["at 8 p.m. yesterday", "в 8 вечера вчера"],
        ["while", "пока, в то время как"],
        ["when", "когда"],
        ["all evening", "весь вечер"],
        ["at that moment", "в тот момент"]
      ]
    },
    pastPerfect: {
      title: "Past Perfect",
      formula: "had + V3 · had not + V3 · Had + S + V3?",
      when: [
        "Действие произошло раньше другого действия или момента в прошлом.",
        "Связки by the time, before, after, already подчёркивают порядок событий.",
        "В косвенной речи и рассказах, когда нужно показать предпрошедшее."
      ],
      examples: [
        ["When we arrived, the film had already started.", "Когда мы пришли, фильм уже начался."],
        ["She had finished the report before the meeting.", "Она закончила отчёт до встречи."],
        ["I didn't know he had moved.", "Я не знал, что он переехал."]
      ],
      forms: [
        { sign: "+", pattern: "S + had + V3", example: "She had left before we arrived." },
        { sign: "–", pattern: "S + had not + V3", example: "She had not left before we arrived." },
        { sign: "?", pattern: "Had + S + V3?", example: "Had she left before we arrived?" }
      ],
      markers: [
        ["by the time", "к тому времени как"],
        ["before", "до"],
        ["after", "после"],
        ["already", "уже"],
        ["never before", "никогда раньше"],
        ["when", "когда"]
      ]
    },
    pastPerfectContinuous: {
      title: "Past Perfect Continuous",
      formula: "had been + V-ing · had not been + V-ing · Had + S + been + V-ing?",
      when: [
        "Действие длилось в прошлом до определённого момента или другого события.",
        "Нужно показать причину состояния в прошлом через длительный процесс.",
        "Акцент на длительности до момента, а не на результате."
      ],
      examples: [
        ["She had been working there for five years before she quit.", "Она работала там пять лет, прежде чем уволилась."],
        ["They had been waiting for an hour when the bus finally came.", "Они ждали час, когда автобус всё-таки пришёл."],
        ["He was tired because he had been running.", "Он устал, потому что бегал."]
      ],
      forms: [
        { sign: "+", pattern: "S + had been + V-ing", example: "He had been working all day." },
        { sign: "–", pattern: "S + had not been + V-ing", example: "He had not been working long." },
        { sign: "?", pattern: "Had + S + been + V-ing?", example: "Had he been working all day?" }
      ],
      markers: [
        ["for an hour", "час"],
        ["since morning", "с утра"],
        ["all day", "весь день"],
        ["before", "до"],
        ["by the time", "к тому времени как"],
        ["when", "когда"]
      ]
    },
    comparePresent: {
      title: "Present Simple vs Present Continuous",
      formula: "Simple: V / V-s · Continuous: am/is/are + V-ing",
      when: [
        "Simple — привычка, факт или расписание.",
        "Continuous — действие сейчас, временная ситуация или договорённость.",
        "Маркеры решают: usually/every day → Simple; now/at the moment → Continuous."
      ],
      examples: [
        ["I usually drink coffee, but today I am drinking tea.", "Я обычно пью кофе, но сегодня я пью чай."],
        ["She works at a bank. This week she is working from home.", "Она работает в банке. На этой неделе она работает из дома."],
        ["The train leaves at seven. We are meeting friends at eight.", "Поезд отправляется в семь. Мы встречаемся с друзьями в восемь."]
      ],
      forms: [
        { sign: "Simple", pattern: "S + V / V-s", example: "He plays tennis every Sunday." },
        { sign: "Continuous", pattern: "S + am/is/are + V-ing", example: "He is playing tennis right now." },
        { sign: "Сравните", pattern: "usually ↔ now", example: "He usually plays, but now he is resting." }
      ],
      markers: [
        ["usually / every day", "обычно / каждый день"],
        ["now / at the moment", "сейчас / в данный момент"],
        ["this week", "на этой неделе"],
        ["tonight", "сегодня вечером (договорённость)"]
      ]
    },
    comparePast: {
      title: "Past Simple vs Past Continuous",
      formula: "Simple: V2 · Continuous: was/were + V-ing",
      when: [
        "Simple — завершённое действие или факт в прошлом.",
        "Continuous — процесс, который шёл в конкретный момент прошлого.",
        "Если одно действие прервало другое: длительное — Continuous, короткое — Simple."
      ],
      examples: [
        ["I was watching TV when the phone rang.", "Я смотрел телевизор, когда позвонил телефон."],
        ["We visited the museum yesterday.", "Мы посетили музей вчера."],
        ["While they were playing, it started to rain.", "Пока они играли, начался дождь."]
      ],
      forms: [
        { sign: "Simple", pattern: "S + V2", example: "She called me yesterday." },
        { sign: "Continuous", pattern: "S + was/were + V-ing", example: "She was calling me at eight." },
        { sign: "Сравните", pattern: "when + V2 ↔ while + was/were V-ing", example: "I was cooking when he came." }
      ],
      markers: [
        ["yesterday / ago", "вчера / назад"],
        ["while", "пока"],
        ["when", "когда"],
        ["at 8 p.m.", "в 8 вечера"]
      ]
    },
    comparePerfect: {
      title: "Present Perfect vs Past Simple",
      formula: "Perfect: have/has + V3 · Simple: V2",
      when: [
        "Perfect — результат к настоящему или опыт без точной даты.",
        "Simple — конкретное завершённое время в прошлом.",
        "Слова yesterday, last week, in 2019 требуют Past Simple, а уже/только что — Present Perfect."
      ],
      examples: [
        ["I have lost my keys. I can't open the door.", "Я потерял ключи. Не могу открыть дверь."],
        ["I lost my keys yesterday, but I found them later.", "Я потерял ключи вчера, но потом нашёл их."],
        ["Have you ever been to London? — Yes, I went there in 2020.", "Ты когда-нибудь был в Лондоне? — Да, я ездил туда в 2020."]
      ],
      forms: [
        { sign: "Perfect", pattern: "S + have/has + V3", example: "She has finished her homework." },
        { sign: "Simple", pattern: "S + V2", example: "She finished her homework at six." },
        { sign: "Сравните", pattern: "already/just ↔ yesterday/ago", example: "He has just left. He left an hour ago." }
      ],
      markers: [
        ["already / just / yet", "уже / только что / ещё"],
        ["ever / never", "когда-нибудь / никогда"],
        ["this week / today", "на этой неделе / сегодня (период не закрыт)"],
        ["yesterday / last week", "вчера / на прошлой неделе"]
      ]
    },
    comparePastPerfect: {
      title: "Past Simple vs Past Perfect",
      formula: "Simple: V2 · Perfect: had + V3",
      when: [
        "Simple — событие в прошлом само по себе.",
        "Perfect — событие, которое завершилось раньше другого события в прошлом.",
        "By the time, before и after помогают показать порядок действий."
      ],
      examples: [
        ["When we arrived, the film had already started.", "Когда мы пришли, фильм уже начался."],
        ["We arrived at the cinema at seven.", "Мы пришли в кино в семь."],
        ["She had finished the report before the meeting began.", "Она закончила отчёт до начала встречи."]
      ],
      forms: [
        { sign: "Simple", pattern: "S + V2", example: "He left at six." },
        { sign: "Perfect", pattern: "S + had + V3", example: "He had left before I arrived." },
        { sign: "Сравните", pattern: "V2 then V2 ↔ had + V3 before V2", example: "She cooked, then he came. She had cooked before he came." }
      ],
      markers: [
        ["by the time", "к тому времени как"],
        ["before / after", "до / после"],
        ["already", "уже"],
        ["when", "когда"]
      ]
    },
    suffixRules: {
      title: "Окончания -s / -es, -ed, -ing",
      formula: "-s/-es · consonant + y → -ies/-ied · CVC → удвоение · немая -e выпадает",
      when: [
        "Present Simple: после he/she/it добавляем -s или -es.",
        "Past Simple и V3 правильных глаголов: добавляем -ed.",
        "Формы -ing: убираем немую -e, меняем -ie на -y, удваиваем конечную согласную в коротком слоге."
      ],
      examples: [
        ["brush → brushes", "после -sh, -ch, -s, -x, -o обычно -es"],
        ["study → studies / studied", "согласная + y → -ies / -ied"],
        ["stop → stopped / running", "короткий слог с согласной на конце удваивается"],
        ["make → making", "немая -e перед -ing выпадает"]
      ],
      forms: [
        { sign: "-s/-es", pattern: "watch → watches · study → studies", example: "She watches the news every evening." },
        { sign: "-ed", pattern: "stop → stopped · try → tried", example: "They stopped at a hotel." },
        { sign: "-ing", pattern: "make → making · run → running", example: "He is making dinner." }
      ],
      markers: [
        ["s, sh, ch, x, o", "→ -es"],
        ["согласная + y", "→ -ies / -ied"],
        ["короткий слог CVC", "→ удвоение"],
        ["немая -e", "→ выпадает перед -ing"]
      ]
    },
    irregularForms: {
      title: "Неправильные глаголы и степени сравнения",
      formula: "V1 – V2 – V3 · short + -er/-est · long more/most",
      when: [
        "После have/has/had используем V3, в Past Simple — V2.",
        "Короткие прилагательные получают -er/-est, длинные — more/most.",
        "Исключения и неправильные формы нужно запоминать: go – went – gone."
      ],
      examples: [
        ["go – went – gone", "Я иду, я пошёл, я ушёл"],
        ["see – saw – seen", "видеть"],
        ["good – better – best", "хороший — лучше — лучший"],
        ["big – bigger – biggest", "большой — больше — самый большой"]
      ],
      forms: [
        { sign: "V1", pattern: "base form", example: "I go to school." },
        { sign: "V2", pattern: "Past Simple", example: "I went to school yesterday." },
        { sign: "V3", pattern: "after have/had", example: "I have gone home." }
      ],
      markers: [
        ["after have/has/had", "→ V3"],
        ["yesterday / ago", "→ V2"],
        ["than", "→ сравнительная степень"],
        ["the", "→ превосходная степень"]
      ]
    },
    confusingWords: {
      title: "Часто путаемые слова",
      formula: "their / there / they're · its / it's · affect / effect · lose / loose",
      when: [
        "Their — притяжательное «их», there — «там», they're — сокращение they are.",
        "Its — «его/её», it's — сокращение it is или it has.",
        "Affect — глагол «влиять», effect — существительное «эффект»; lose — «терять», loose — «свободный»."
      ],
      examples: [
        ["They're putting their books over there.", "Они кладут свои книги там."],
        ["The dog wagged its tail because it's happy.", "Собака виляла хвостом, потому что она счастлива."],
        ["The weather can affect your mood, but the effect is temporary.", "Погода может влиять на настроение, но эффект временный."]
      ],
      forms: [
        { sign: "their", pattern: "притяжательное «их»", example: "Their house is near the park." },
        { sign: "there", pattern: "«там» или there is/are", example: "There are two cats there." },
        { sign: "they're", pattern: "they are", example: "They're coming tonight." }
      ],
      markers: [
        ["its", "его/её (без апострофа)"],
        ["it's", "it is / it has"],
        ["affect", "глагол"],
        ["effect", "существительное"],
        ["lose", "терять"],
        ["loose", "свободный"]
      ]
    }
  };

  function gChoice(sentence, options, answer, explanation, whyNot, dialogue) {
    return {
      kind: "choice",
      sentence: sentence,
      dialogue: dialogue || null,
      options: options,
      answer: answer,
      explanation: explanation,
      whyNot: whyNot
    };
  }

  function gBuild(prompt, answer, explanation, whyNot, accept) {
    return {
      kind: "build",
      prompt: prompt,
      answer: answer,
      accept: accept || [],
      explanation: explanation,
      whyNot: whyNot
    };
  }

  function gGap(options, answer, explanation, whyNot) {
    return { options, answer, explanation, whyNot };
  }

  function gText(title, story, gaps, explanation, whyNot) {
    return {
      kind: "text",
      title: title,
      story: story,
      gaps: gaps,
      explanation: explanation,
      whyNot: whyNot
    };
  }

  function gSpell(sentence, answer, explanation, whyNot, hint, options, accept) {
    return {
      kind: "spelling",
      sentence: sentence,
      answer: answer,
      accept: accept || [],
      options: options || null,
      hint: hint || "",
      explanation: explanation,
      whyNot: whyNot
    };
  }

  function grammarTheoryRule(theory) {
    return {
      formula: theory.formula,
      examples: theory.examples.map(function (example) {
        return example[0];
      }),
      markers: theory.markers.map(function (marker) {
        return marker[0] + " — " + marker[1];
      })
    };
  }

  function gTopic(id, block, title, short, subtitle, theory, config) {
    const tasks = [];
    (config.choice || []).forEach(function (row) {
      tasks.push(gChoice(row[0], row[1], row[2], row[3], row[4], row[5]));
    });
    (config.build || []).forEach(function (row) {
      tasks.push(gBuild(row[0], row[1], row[2], row[3], row[4]));
    });
    (config.text || []).forEach(function (row) {
      tasks.push(gText(row[0], row[1], row[2], row[3], row[4]));
    });
    (config.spelling || []).forEach(function (row) {
      tasks.push(gSpell(row[0], row[1], row[2], row[3], row[4], row[5], row[6]));
    });
    return {
      id: id,
      block: block,
      title: title,
      short: short,
      subtitle: subtitle,
      theory: theory,
      rule: grammarTheoryRule(theory),
      tasks: tasks
    };
  }

  const GRAMMAR_TOPICS = [
    gTopic(
      "present-simple",
      "present",
      "Present Simple",
      "Present Simple",
      "Регулярные действия, факты и расписания",
      GRAMMAR_THEORY.presentSimple,
      {
        choice: [
          ["Anna ___ to the gym every Tuesday.", ["goes", "is going", "went", "has gone"], "goes", "«Every Tuesday» — повторяющаяся привычка, поэтому Present Simple: goes.", "Continuous — действие сейчас; Past Simple — прошлое; Present Perfect — результат к настоящему."],
          ["The Earth ___ around the Sun.", ["moves", "is moving", "moved", "has moved"], "moves", "Научный факт и постоянная истина — Present Simple: moves.", "Continuous здесь звучал бы как разовое действие; Past и Perfect не подходят для общей истины."],
          ["My train ___ at 7:15 tomorrow.", ["leaves", "is leaving", "left", "has left"], "leaves", "Расписание транспорта на будущее — Present Simple: leaves.", "Continuous возможен для личной договорённости, но здесь именно расписание; Past — уже уехал; Perfect — результат."],
          ["___ your brother play football?", ["Do", "Does", "Is", "Has"], "Does", "Вопрос в Present Simple с he/she/it: Does + подлежащее + V.", "Do — для I/you/we/they; Is — Continuous; Has — Perfect."],
          ["He ___ like spicy food.", ["does not", "is not", "did not", "has not"], "does not", "Отрицание Present Simple для he: does not + V.", "Is not — Continuous; did not — Past Simple; has not — Perfect."],
          ["— How often ___ you go to the dentist?\n— Twice a year.", ["do", "are", "did", "have"], "do", "«How often» спрашивает о регулярности, нужен Present Simple: do you go.", "Are — Continuous; did — прошлое; have — Perfect.", ["— How often ___ you go to the dentist?", "— Twice a year."]]
        ],
        build: [
          ["Я пью кофе каждое утро.", "I drink coffee every morning.", "«Каждое утро» — привычка, Present Simple: drink.", "Continuous (am drinking) — сейчас; Past (drank) — прошлое."],
          ["Она не работает по выходным.", "She does not work on weekends.", "Отрицание Present Simple для she: does not + work.", "Is not working — временная ситуация; did not work — прошлое.", ["She doesn't work on weekends."]],
          ["Поезд отправляется в 7:15.", "The train leaves at 7:15.", "Расписание — Present Simple: leaves.", "Is leaving — личная договорённость; left — уже прошлое."],
          ["Ты часто навещаешь родителей?", "Do you often visit your parents?", "Вопрос Present Simple: Do + you + often + V.", "Are you visiting — сейчас/планы; Did — прошлое."]
        ],
        text: [
          [
            "Утро Тома",
            "Every morning Tom {1} up at six. He {2} a quick shower and {3} to work by bike.",
            [
              gGap(["gets", "is getting", "got", "has got"], "gets", "«Every morning» — регулярное действие, Present Simple: gets.", "Continuous — только сейчас; Past — вчера; Perfect — результат."),
              gGap(["takes", "is taking", "took", "has taken"], "takes", "Продолжение распорядка дня: Present Simple takes.", "Continuous — временно; Past — завершено; Perfect — опыт."),
              gGap(["goes", "is going", "went", "has gone"], "goes", "Привычный маршрут: Present Simple goes.", "Continuous — сейчас; Past — вчера; Perfect — уже ушёл.")
            ],
            "Весь мини-текст описывает обычный распорядок, поэтому все три пропуска — Present Simple.",
            "Continuous показывал бы только текущий момент, Past — конкретное прошлое, Perfect — результат к настоящему."
          ],
          [
            "Расписание магазина",
            "— What time {1} the shop open?\n— It {2} at nine on weekdays, but on Sundays it {3} at ten.",
            [
              gGap(["does", "is", "did", "has"], "does", "Вопрос о расписании: What time does the shop open?", "Is — Continuous; Did — прошлое; Has — Perfect."),
              gGap(["opens", "is opening", "opened", "has opened"], "opens", "Расписание на неделе — Present Simple opens.", "Is opening — только сейчас; opened — прошлое; has opened — результат."),
              gGap(["opens", "is opening", "opened", "has opened"], "opens", "Воскресное расписание тоже регулярно: opens.", "Continuous и Past не описывают постоянное расписание; Perfect — недавний результат.")
            ],
            "Магазин работает по расписанию, поэтому нужен Present Simple во всех репликах.",
            "Continuous означал бы временное открытие, Past — только в прошлое воскресенье, Perfect — уже открылся."
          ]
        ]
      }
    ),
    gTopic(
      "present-continuous",
      "present",
      "Present Continuous",
      "Present Continuous",
      "Действие сейчас, временные ситуации и планы",
      GRAMMAR_THEORY.presentContinuous,
      {
        choice: [
          ["Look! The cat ___ on the keyboard.", ["is sleeping", "sleeps", "slept", "has slept"], "is sleeping", "«Look!» указывает на момент речи, Present Continuous: is sleeping.", "Sleeps — привычка; slept — прошлое; has slept — результат."],
          ["We ___ dinner with friends tonight. Everything is booked.", ["are having", "have", "had", "have had"], "are having", "Договорённость на вечер — Present Continuous: are having.", "Have — привычка; had — прошлое; have had — опыт."],
          ["She ___ for an exam this week, so don't call her after eight.", ["is studying", "studies", "studied", "has studied"], "is studying", "«This week» — временная ситуация, Present Continuous: is studying.", "Studies — обычно; studied — прошлое; has studied — результат."],
          ["Why ___ you wearing my jacket?", ["are", "do", "did", "have"], "are", "Вопрос Present Continuous: Why are you wearing…?", "Do — Simple; did — Past; have — Perfect."],
          ["The train ___ at 7:15, so we should leave now.", ["leaves", "is leaving", "left", "has left"], "leaves", "Расписание транспорта — Present Simple: leaves.", "Is leaving — договорённость; left — уже ушёл; has left — результат."],
          ["— What ___ you doing? — I'm packing for the trip.", ["are", "do", "did", "have"], "are", "Вопрос Present Continuous: What are you doing?", "Do — привычка; did — прошлое; have — Perfect.", ["— What ___ you doing?", "— I'm packing for the trip."]]
        ],
        build: [
          ["Я сейчас пишу письмо.", "I am writing a letter right now.", "«Сейчас» — действие в момент речи: am writing.", "I write — привычка; I wrote — прошлое."],
          ["Они не играют в футбол сегодня.", "They are not playing football today.", "Отрицание Present Continuous: are not + V-ing.", "They do not play — обычно; they did not play — прошлое.", ["They aren't playing football today."]],
          ["Что ты делаешь?", "What are you doing?", "Вопрос Present Continuous: What are you + V-ing?", "What do you do — о профессии/привычке; What did you do — прошлое."],
          ["Она живёт у нас эту неделю.", "She is staying with us this week.", "«This week» — временная ситуация: is staying.", "She stays — постоянно; she stayed — прошлое."]
        ],
        text: [
          [
            "Утро в офисе",
            "It's a busy morning in the office. Anna {1} coffee and {2} to a client. She normally {3} emails, but today she is on the phone.",
            [
              gGap(["is making", "makes", "made", "has made"], "is making", "Действие происходит в описываемый момент: is making.", "Makes — обычно; made — прошлое; has made — результат."),
              gGap(["is talking", "talks", "talked", "has talked"], "is talking", "Параллельное действие сейчас: is talking.", "Talks — привычка; talked — прошлое; has talked — результат."),
              gGap(["answers", "is answering", "answered", "has answered"], "answers", "«Normally» возвращает к привычке, Present Simple: answers.", "Is answering — сейчас; answered — прошлое; has answered — Perfect.")
            ],
            "Сейчас Анна делает кофе и говорит по телефону, но обычно она отвечает на письма — Continuous и Simple противопоставлены.",
            "Если поставить Simple в первые пропуски, описание потеряет момент «сейчас»; Perfect и Past не соответствуют сцене."
          ],
          [
            "Подготовка к экзаменам",
            "— Hi! What {1} you doing?\n— I {2} for my exams. I usually {3} at the library, but this week I'm studying at home.",
            [
              gGap(["are", "do", "did", "have"], "are", "Вопрос о действии сейчас: What are you doing?", "Do — привычка; did — прошлое; have — Perfect."),
              gGap(["am preparing", "prepare", "prepared", "have prepared"], "am preparing", "Ответ о текущем процессе: am preparing.", "Prepare — обычно; prepared — прошлое; have prepared — результат."),
              gGap(["study", "am studying", "studied", "have studied"], "study", "«Usually» — регулярная привычка, Present Simple: study.", "Am studying — только сейчас; studied — прошлое; have studied — опыт.")
            ],
            "Диалог противопоставляет обычное место подготовки и временную ситуацию этой недели.",
            "Continuous в третьем пропуске разрушил бы маркер usually; Past и Perfect не подходят к настоящему."
          ]
        ]
      }
    ),
    gTopic(
      "present-perfect",
      "present",
      "Present Perfect",
      "Present Perfect",
      "Результат к настоящему, опыт и незакрытый период",
      GRAMMAR_THEORY.presentPerfect,
      {
        choice: [
          ["I ___ my keys. I can't open the door.", ["have lost", "lost", "lose", "was losing"], "have lost", "Результат важен сейчас: ключей нет, дверь закрыта — have lost.", "Lost — конкретное прошлое; lose — привычка; was losing — процесс."],
          ["She ___ sushi twice.", ["has tried", "tried", "tries", "is trying"], "has tried", "Опыт без точной даты: has tried.", "Tried — если названо время; tries — привычка; is trying — сейчас."],
          ["They ___ here since 2020.", ["have lived", "live", "lived", "are living"], "have lived", "«Since 2020» — период до настоящего: have lived.", "Live — факт без акцента на периоде; lived — прошлое; are living — временно."],
          ["We ___ that film last night.", ["have watched", "watched", "watch", "were watching"], "watched", "«Last night» — завершённое время, нужен Past Simple: watched.", "Present Perfect не сочетается с last night; watch — привычка; were watching — процесс."],
          ["___ you finished your homework yet?", ["Have", "Did", "Do", "Are"], "Have", "«Yet» в вопросе о результате к настоящему: Have you finished?", "Did — Past Simple; Do — привычка; Are — Continuous."],
          ["He has ___ his homework, so he can play now.", ["already finished", "finished already", "yet finished", "just finish"], "already finished", "«Already» ставится перед V3: has already finished.", "Finished already — нестандартный порядок; yet — в вопросах/отрицаниях; just finish — без V3."]
        ],
        build: [
          ["Я только что закончил отчёт.", "I have just finished the report.", "«Только что» — Present Perfect: have just + V3.", "I finished — если было конкретное время; I am finishing — сейчас."],
          ["Она никогда не была в Японии.", "She has never been to Japan.", "Опыт с never: has never been (V3 от be).", "She was never — конкретное прошлое; she is — сейчас."],
          ["Мы знакомы с детства.", "We have known each other since childhood.", "«Since childhood» — период до настоящего: have known.", "We knew — прошлое; we are knowing — не употребляется."],
          ["Ты уже видел этот фильм?", "Have you seen this film yet?", "Вопрос о результате с yet: Have you seen…?", "Did you see — конкретное прошлое; Do you see — привычка."]
        ],
        text: [
          [
            "Пропавший паспорт",
            "Mia {1} her passport, so she can't fly tomorrow. She {2} it in this room before, but now it is gone. She {3} everywhere for two hours.",
            [
              gGap(["has lost", "lost", "loses", "was losing"], "has lost", "Результат важен сейчас: паспорта нет — has lost.", "Lost — конкретное прошлое; loses — привычка; was losing — процесс."),
              gGap(["has left", "left", "leaves", "was leaving"], "has left", "Опыт/результат до настоящего: has left it here before.", "Left — если названо когда; leaves — привычка; was leaving — процесс."),
              gGap(["has looked", "looked", "looks", "is looking"], "has looked", "«For two hours» и результат сейчас: has looked.", "Looked — прошлое; looks — привычка; is looking — только сейчас.")
            ],
            "История о текущем результате: паспорт потерян, поэтому нужен Present Perfect.",
            "Past Simple привязывал бы всё к конкретному прошлому, а Continuous — к моменту речи."
          ],
          [
            "Поездка в Рим",
            "— {1} you ever been to Rome?\n— Yes, I {2} there in 2022. I {3} the Colosseum and ate real Italian pizza.",
            [
              gGap(["Have", "Did", "Do", "Are"], "Have", "«Ever» — вопрос об опыте: Have you ever been?", "Did — конкретное прошлое; Do — привычка; Are — Continuous."),
              gGap(["went", "have gone", "go", "was going"], "went", "«In 2022» — точное завершённое время: went.", "Have gone — результат; go — привычка; was going — процесс."),
              gGap(["visited", "have visited", "visit", "was visiting"], "visited", "Последовательность завершённых событий в 2022: visited.", "Have visited — без точной даты; visit — привычка; was visiting — процесс.")
            ],
            "Первый вопрос — опыт (Present Perfect), дальше конкретная поездка в 2022 (Past Simple).",
            "Perfect после in 2022 звучит неестественно; Simple в вопросе об опыте не передаёт «когда-нибудь»."
          ]
        ]
      }
    ),
    gTopic(
      "present-perfect-continuous",
      "present",
      "Present Perfect Continuous",
      "Present Perfect Continuous",
      "Длительность от прошлого до сейчас",
      GRAMMAR_THEORY.presentPerfectContinuous,
      {
        choice: [
          ["I ___ this book for two hours.", ["have been reading", "have read", "am reading", "read"], "have been reading", "«For two hours» и процесс всё ещё идёт: have been reading.", "Have read — результат; am reading — без длительности; read — привычка."],
          ["She ___ here since 2021.", ["has been working", "has worked", "works", "worked"], "has been working", "Длительность с since и продолжение сейчас: has been working.", "Has worked — результат/факт; works — привычка; worked — прошлое."],
          ["You look tired. ___ you been running?", ["Have", "Are", "Do", "Did"], "Have", "Вопрос Present Perfect Continuous: Have you been running?", "Are — Continuous; Do — Simple; Did — Past."],
          ["They ___ all morning, so the house is finally clean.", ["have been cleaning", "have cleaned", "are cleaning", "clean"], "have been cleaning", "Длительная активность с результатом сейчас: have been cleaning.", "Have cleaned — просто результат; are cleaning — только сейчас; clean — привычка."],
          ["How long ___ you been learning English?", ["have", "are", "do", "did"], "have", "«How long» с длительностью до настоящего: have you been learning.", "Are — сейчас; do — привычка; did — прошлое."],
          ["It ___ for three days.", ["has been raining", "has rained", "is raining", "rained"], "has been raining", "Непрерывный процесс в течение трёх дней: has been raining.", "Has rained — результат; is raining — сейчас; rained — прошлое."]
        ],
        build: [
          ["Я читаю эту книгу уже два часа.", "I have been reading this book for two hours.", "Длительность for + процесс до сейчас: have been reading.", "I have read — уже прочитал; I am reading — без «уже два часа»."],
          ["Она работает здесь с 2021 года.", "She has been working here since 2021.", "Since + продолжение: has been working.", "She has worked — результат; she works — привычка."],
          ["Они ждут автобус уже полчаса.", "They have been waiting for the bus for half an hour.", "For half an hour + процесс: have been waiting.", "They have waited — без акцента на длительности; they are waiting — сейчас."],
          ["Как долго ты изучаешь английский?", "How long have you been learning English?", "How long + Present Perfect Continuous.", "How long do you learn — неестественно; did you learn — прошлое."]
        ],
        text: [
          [
            "Эссе Бена",
            "Ben {1} since morning and he {2} five pages. He {3} this essay for a week.",
            [
              gGap(["has been writing", "has written", "is writing", "wrote"], "has been writing", "Процесс с утра до сейчас: has been writing.", "Has written — результат; is writing — без длительности; wrote — прошлое."),
              gGap(["has written", "has been writing", "writes", "wrote"], "has written", "Результат к настоящему — пять страниц: has written.", "Has been writing — процесс; writes — привычка; wrote — прошлое."),
              gGap(["has been planning", "has planned", "is planning", "planned"], "has been planning", "Подготовка длится неделю: has been planning.", "Has planned — результат; is planning — сейчас; planned — прошлое.")
            ],
            "Текст сочетает длительный процесс (Perfect Continuous) и достигнутый результат (Perfect).",
            "Continuous без have been потерял бы связь с прошлым; Past Simple не показал бы текущий результат."
          ],
          [
            "Работа в саду",
            "— Your hands are dirty!\n— I {1} in the garden.\n— And how long {2} you been there?\n— Since lunch. I {3} three trees already.",
            [
              gGap(["have been working", "have worked", "am working", "worked"], "have been working", "Недавняя длительная активность: have been working.", "Have worked — результат; am working — сейчас; worked — прошлое."),
              gGap(["have", "are", "do", "did"], "have", "How long have you been…? — Present Perfect Continuous.", "Are — Continuous; do — Simple; did — Past."),
              gGap(["have planted", "have been planting", "plant", "planted"], "have planted", "Результат already: have planted three trees.", "Have been planting — процесс; plant — привычка; planted — прошлое.")
            ],
            "Длительность работы подчёркивает Perfect Continuous, а уже достигнутый результат — Present Perfect.",
            "Если заменить Perfect Continuous на Continuous, исчезнет «с обеда»; Perfect в первом пропуске не передаст процесс."
          ]
        ]
      }
    ),
    gTopic(
      "past-simple",
      "past",
      "Past Simple",
      "Past Simple",
      "Завершённые действия и факты в прошлом",
      GRAMMAR_THEORY.pastSimple,
      {
        choice: [
          ["We ___ Rome in 2022.", ["visited", "have visited", "were visiting", "visit"], "visited", "«In 2022» — завершённое время: visited.", "Have visited — без точной даты; were visiting — процесс; visit — привычка."],
          ["She ___ me yesterday.", ["called", "has called", "was calling", "calls"], "called", "«Yesterday» — завершённое действие: called.", "Has called — результат; was calling — процесс; calls — привычка."],
          ["___ you go to school yesterday?", ["Did", "Have", "Were", "Do"], "Did", "Вопрос Past Simple: Did you go…?", "Have — Perfect; Were — Continuous; Do — привычка."],
          ["He ___ his keys, so he couldn't open the door.", ["lost", "has lost", "was losing", "loses"], "lost", "Завершённое событие в прошлом: lost.", "Has lost — результат сейчас; was losing — процесс; loses — привычка."],
          ["They ___ to the cinema last weekend.", ["went", "have gone", "were going", "go"], "went", "«Last weekend» — Past Simple: went.", "Have gone — результат; were going — процесс; go — привычка."],
          ["— Why ___ you late? — The bus broke down.", ["were", "did", "have", "are"], "were", "Вопрос о состоянии в прошлом: Why were you late?", "Did — нужен смысловой глагол; have — Perfect; are — сейчас.", ["— Why ___ you late?", "— The bus broke down."]]
        ],
        build: [
          ["Вчера мы посетили музей.", "We visited the museum yesterday.", "«Вчера» — Past Simple: visited.", "Have visited — без даты; were visiting — процесс."],
          ["Он не пришёл на вечеринку.", "He did not come to the party.", "Отрицание Past Simple: did not + come.", "Has not come — результат; was not coming — процесс.", ["He didn't come to the party."]],
          ["Она написала письмо два дня назад.", "She wrote a letter two days ago.", "«Two days ago» — Past Simple, V2 write → wrote.", "Has written — результат; was writing — процесс."],
          ["Ты видел этот фильм в прошлом году?", "Did you see this film last year?", "Вопрос Past Simple: Did + you + see.", "Have you seen — без точной даты; Were you seeing — процесс."]
        ],
        text: [
          [
            "Суббота Эммы",
            "Last Saturday Emma {1} up early, {2} breakfast for her family and {3} them to the park.",
            [
              gGap(["woke", "was waking", "has woken", "wakes"], "woke", "Последовательность завершённых действий: woke.", "Was waking — процесс; has woken — результат; wakes — привычка."),
              gGap(["made", "was making", "has made", "makes"], "made", "Второй шаг истории — Past Simple made.", "Was making — процесс; has made — результат; makes — привычка."),
              gGap(["took", "was taking", "has taken", "takes"], "took", "Завершённое действие took them to the park.", "Was taking — процесс; has taken — результат; takes — привычка.")
            ],
            "Все события Saturday — цепочка завершённых действий, поэтому Past Simple.",
            "Continuous показывал бы процесс в моменте, Perfect — результат к сейчас, Simple Present — привычку."
          ],
          [
            "На станции",
            "— I {1} you at the station yesterday.\n— Really? I {2} my ticket online and {3} for the train.",
            [
              gGap(["didn't see", "haven't seen", "wasn't seeing", "don't see"], "didn't see", "«Yesterday» — отрицание Past Simple: didn't see.", "Haven't seen — результат; wasn't seeing — процесс; don't see — привычка."),
              gGap(["bought", "have bought", "was buying", "buy"], "bought", "Конкретное завершённое действие: bought.", "Have bought — результат; was buying — процесс; buy — привычка."),
              gGap(["waited", "have waited", "was waiting", "wait"], "waited", "Действие в прошлом: waited for the train.", "Have waited — результат; was waiting — процесс; wait — привычка.")
            ],
            "Диалог рассказывает о конкретном «вчера», поэтому Past Simple.",
            "Present Perfect не сочетается с yesterday, Continuous подчёркивал бы процесс, а не факт."
          ]
        ]
      }
    ),
    gTopic(
      "past-continuous",
      "past",
      "Past Continuous",
      "Past Continuous",
      "Процесс в момент прошлого и фон событий",
      GRAMMAR_THEORY.pastContinuous,
      {
        choice: [
          ["At 8 p.m. yesterday I ___ dinner.", ["was cooking", "cooked", "have cooked", "cook"], "was cooking", "Процесс в конкретный момент прошлого: was cooking.", "Cooked — завершённое действие; have cooked — результат; cook — привычка."],
          ["While we ___ dinner, the lights went out.", ["were having", "had", "have had", "have"], "were having", "«While» + длительный фон: were having.", "Had — Past Perfect; have had — опыт; have — сейчас."],
          ["They ___ football when it started to rain.", ["were playing", "played", "have played", "play"], "were playing", "Процесс был прерван дождём: were playing.", "Played — завершённое действие; have played — результат; play — привычка."],
          ["She ___ when the phone rang.", ["was sleeping", "slept", "has slept", "sleeps"], "was sleeping", "Фоновый процесс в момент звонка: was sleeping.", "Slept — завершённое; has slept — результат; sleeps — привычка."],
          ["What ___ you doing at midnight?", ["were", "did", "are", "have"], "were", "Вопрос Past Continuous: What were you doing?", "Did — Simple; are — сейчас; have — Perfect."],
          ["He ___ his report all morning, so he was tired.", ["was writing", "wrote", "has written", "writes"], "was writing", "«All morning» — длительный процесс в прошлом: was writing.", "Wrote — завершённое; has written — результат; writes — привычка."]
        ],
        build: [
          ["Я смотрел фильм, когда она позвонила.", "I was watching a film when she called.", "Длительный фон — Past Continuous, короткое событие — Past Simple.", "I watched — без процесса; I have watched — результат."],
          ["Они играли в футбол всё утро.", "They were playing football all morning.", "«All morning» — процесс: were playing.", "They played — завершённое действие; they have played — результат."],
          ["Что ты делал в 9 вечера?", "What were you doing at 9 p.m.?", "Вопрос о процессе в конкретный момент: were you doing.", "What did you do — о завершённом действии."],
          ["Мы не спали, когда началась буря.", "We were not sleeping when the storm started.", "Отрицание Past Continuous: were not sleeping.", "We did not sleep — факт; we have not slept — результат.", ["We weren't sleeping when the storm started."]]
        ],
        text: [
          [
            "Вечер Марии",
            "At seven o'clock yesterday Maria {1} dinner while her children {2} in the living room. The rain {3} outside, so nobody wanted to go out.",
            [
              gGap(["was cooking", "cooked", "has cooked", "cooks"], "was cooking", "Процесс в 7 вечера: was cooking.", "Cooked — завершено; has cooked — результат; cooks — привычка."),
              gGap(["were playing", "played", "have played", "play"], "were playing", "Параллельный процесс: were playing.", "Played — завершено; have played — результат; play — привычка."),
              gGap(["was falling", "fell", "has fallen", "falls"], "was falling", "Фоновый процесс дождя: was falling.", "Fell — точечное событие; has fallen — результат; falls — привычка.")
            ],
            "Сцена в конкретный момент прошлого: три длительных процесса, поэтому Past Continuous.",
            "Past Simple превратил бы фон в отдельные завершённые факты; Perfect не подходит к описанию сцены."
          ],
          [
            "Неотвеченный звонок",
            "— Why didn't you answer?\n— Sorry, I {1} a shower. My phone {2} on the table and I {3} the music.",
            [
              gGap(["was taking", "took", "have taken", "take"], "was taking", "Процесс в момент звонка: was taking a shower.", "Took — завершено; have taken — результат; take — привычка."),
              gGap(["was lying", "lay", "has lain", "lies"], "was lying", "Фоновое состояние телефона: was lying.", "Lay — завершённое; has lain — Perfect; lies — привычка."),
              gGap(["was listening", "listened", "have listened", "listen"], "was listening", "Параллельный процесс: was listening.", "Listened — завершено; have listened — результат; listen — привычка.")
            ],
            "Все три пропуска описывают обстановку в момент прошлого звонка.",
            "Past Simple сделал бы действия точечными, Present Perfect — связанными с сейчас."
          ]
        ]
      }
    ),
    gTopic(
      "past-perfect",
      "past",
      "Past Perfect",
      "Past Perfect",
      "Предпрошедшее: раньше другого события",
      GRAMMAR_THEORY.pastPerfect,
      {
        choice: [
          ["When we arrived, the film ___ already.", ["had started", "started", "has started", "was starting"], "had started", "Фильм начался раньше нашего прихода: had started.", "Started — просто прошлое; has started — к сейчас; was starting — процесс."],
          ["She ___ the report before the meeting.", ["had finished", "finished", "has finished", "was finishing"], "had finished", "Отчёт завершён раньше встречи: had finished.", "Finished — без предпрошедшего; has finished — к сейчас; was finishing — процесс."],
          ["By the time we got to the airport, the plane ___ off.", ["had taken", "took", "has taken", "was taking"], "had taken", "«By the time» + раньше другого события: had taken.", "Took — просто прошлое; has taken — результат; was taking — процесс."],
          ["I didn't know that he ___ to Paris.", ["had moved", "moved", "has moved", "was moving"], "had moved", "Переезд произошёл раньше момента, когда я узнал: had moved.", "Moved — без предпрошедшего; has moved — к сейчас; was moving — процесс."],
          ["___ you finished the project before the deadline?", ["Had", "Did", "Have", "Were"], "Had", "Вопрос Past Perfect: Had you finished…?", "Did — Past Simple; Have — Present Perfect; Were — Continuous."],
          ["He ___ the film before, so he knew the ending.", ["had seen", "saw", "has seen", "was seeing"], "had seen", "Опыт до момента в прошлом: had seen.", "Saw — без предпрошедшего; has seen — к сейчас; was seeing — процесс."]
        ],
        build: [
          ["Когда мы пришли, фильм уже начался.", "When we arrived, the film had already started.", "Начало фильма раньше прихода: had already started.", "Started — просто прошлое; has started — к настоящему."],
          ["Она закончила отчёт до встречи.", "She had finished the report before the meeting.", "Before + предпрошедшее: had finished.", "She finished — без порядка событий; has finished — результат сейчас."],
          ["Я не знал, что он переехал.", "I did not know that he had moved.", "Переезд раньше момента «не знал»: had moved.", "He moved — просто факт; he has moved — к сейчас.", ["I didn't know that he had moved."]],
          ["К тому времени, как мы прибыли, они уже ушли.", "By the time we arrived, they had already left.", "By the time + earlier past: had already left.", "They left — без предпрошедшего; they have left — результат сейчас."]
        ],
        text: [
          [
            "Разбитое окно",
            "When Jack {1} home, he found that someone {2} his window. The thief {3} before the police arrived.",
            [
              gGap(["got", "had got", "has got", "was getting"], "got", "Приход домой — точка в прошлом: got.", "Had got — раньше другого события; has got — к сейчас; was getting — процесс."),
              gGap(["had broken", "broke", "has broken", "was breaking"], "had broken", "Окно разбили раньше, чем Джек обнаружил: had broken.", "Broke — просто прошлое; has broken — к сейчас; was breaking — процесс."),
              gGap(["had escaped", "escaped", "has escaped", "was escaping"], "had escaped", "Вор ушёл раньше приезда полиции: had escaped.", "Escaped — без предпрошедшего; has escaped — к сейчас; was escaping — процесс.")
            ],
            "В рассказе важно, что разбитие окна и уход вора произошли раньше других событий — Past Perfect.",
            "Past Simple потерял бы порядок «раньше другого», Present Perfect связал бы всё с настоящим."
          ],
          [
            "Первый полёт Анны",
            "Anna was nervous because she {1} never flown before. She {2} her bags twice, and by the time the taxi arrived she {3} ready.",
            [
              gGap(["had", "has", "was", "did"], "had", "Опыт до момента в прошлом: had never flown.", "Has — к настоящему; Was — без V3; Did — Simple."),
              gGap(["had checked", "checked", "has checked", "was checking"], "had checked", "Проверка завершилась до отъезда: had checked.", "Checked — без предпрошедшего; has checked — к сейчас; was checking — процесс."),
              gGap(["had got", "got", "has got", "was getting"], "had got", "К моменту приезда такси она уже была готовa: had got ready.", "Got — без порядка; has got — к сейчас; was getting — процесс.", ["had gotten"])
            ],
            "Прошлые действия показаны как завершённые до других прошлых событий.",
            "Если использовать Past Simple, порядок событий станет неясным."
          ]
        ]
      }
    ),
    gTopic(
      "past-perfect-continuous",
      "past",
      "Past Perfect Continuous",
      "Past Perfect Continuous",
      "Длительность до момента в прошлом",
      GRAMMAR_THEORY.pastPerfectContinuous,
      {
        choice: [
          ["She ___ there for five years before she quit.", ["had been working", "had worked", "was working", "has been working"], "had been working", "Длительность до увольнения: had been working.", "Had worked — результат; was working — процесс без «до»; has been working — до сейчас."],
          ["They ___ for an hour when the bus finally came.", ["had been waiting", "had waited", "were waiting", "have been waiting"], "had been waiting", "Ожидание длилось до прихода автобуса: had been waiting.", "Had waited — результат; were waiting — без длительности; have been waiting — до сейчас."],
          ["He was tired because he ___ all day.", ["had been running", "had run", "was running", "has been running"], "had been running", "Причина усталости — длительный процесс в прошлом: had been running.", "Had run — результат; was running — без «весь день»; has been running — до сейчас."],
          ["How long ___ you been studying before the exam?", ["had", "have", "were", "did"], "had", "Длительность до момента в прошлом: had you been studying.", "Have — до сейчас; Were — Continuous; Did — Simple."],
          ["The ground was wet because it ___ all night.", ["had been raining", "had rained", "was raining", "has been raining"], "had been raining", "Длительный процесс до момента в прошлом: had been raining.", "Had rained — результат; was raining — без длительности; has been raining — до сейчас."],
          ["By the time the guests arrived, we ___ for three hours.", ["had been cooking", "had cooked", "were cooking", "have been cooking"], "had been cooking", "Процесс длился три часа до прихода гостей: had been cooking.", "Had cooked — результат; were cooking — без длительности; have been cooking — до сейчас."]
        ],
        build: [
          ["Она работала там пять лет, прежде чем уволилась.", "She had been working there for five years before she quit.", "Длительность до увольнения: had been working.", "She worked — просто факт; she has been working — до сейчас."],
          ["Они ждали час, когда автобус пришёл.", "They had been waiting for an hour when the bus came.", "Ожидание до прихода автобуса: had been waiting.", "They waited — без длительности; they have been waiting — до сейчас."],
          ["Он устал, потому что бегал всё утро.", "He was tired because he had been running all morning.", "Длительная причина состояния: had been running.", "He ran — без процесса; he has been running — до сейчас."],
          ["Мы готовили три часа, когда пришли гости.", "We had been cooking for three hours when the guests arrived.", "Длительность до момента: had been cooking.", "We cooked — результат; we have been cooking — до сейчас."]
        ],
        text: [
          [
            "Десять лет в компании",
            "Lena {1} for the company for ten years when she finally {2} promoted. She {3} for a new challenge for months.",
            [
              gGap(["had been working", "had worked", "was working", "has been working"], "had been working", "Десять лет до повышения: had been working.", "Had worked — результат; was working — без длительности; has been working — до сейчас."),
              gGap(["was", "had been", "has been", "is"], "was", "Повышение — точечное событие в прошлом: was promoted.", "Had been — Perfect Passive; Has been — к сейчас; Is — настоящее."),
              gGap(["had been looking", "had looked", "was looking", "has been looking"], "had been looking", "Поиск длился месяцами до момента: had been looking.", "Had looked — результат; was looking — без длительности; has been looking — до сейчас.")
            ],
            "Длительные процессы до прошлого события требуют Past Perfect Continuous, а само повышение — Past Simple.",
            "Past Perfect без been потерял бы длительность; Present Perfect Continuous связал бы процесс с сейчас."
          ],
          [
            "Дети в саду",
            "The children {1} in the garden since morning, so they were hungry. Their mother {2} them a big lunch, and by two o'clock they {3} everything.",
            [
              gGap(["had been playing", "had played", "were playing", "have been playing"], "had been playing", "Игра с утра до момента: had been playing.", "Had played — результат; were playing — без since morning; have been playing — до сейчас."),
              gGap(["had made", "made", "has made", "was making"], "had made", "Обед был готов до того, как дети поели: had made.", "Made — без предпрошедшего; has made — к сейчас; was making — процесс."),
              gGap(["had eaten", "ate", "have eaten", "were eating"], "had eaten", "К двум часам всё уже было съедено: had eaten.", "Ate — без предпрошедшего; have eaten — к сейчас; were eating — процесс.")
            ],
            "Сначала длительная игра, затем обед и результат к конкретному прошлому моменту.",
            "Simple не покажет «раньше другого», а Continuous без had been не передаст длительность до события."
          ]
        ]
      }
    ),
    gTopic(
      "compare-present-simple-continuous",
      "compare",
      "Present Simple vs Present Continuous",
      "Present Simple / Continuous",
      "Привычка и факт против момента и временной ситуации",
      GRAMMAR_THEORY.comparePresent,
      {
        choice: [
          ["I usually ___ coffee, but today I am drinking tea.", ["drink", "am drinking", "drank", "have drunk"], "drink", "«Usually» — привычка, Present Simple: drink.", "Am drinking — только сейчас; drank — прошлое; have drunk — результат."],
          ["Today I ___ tea because I feel cold.", ["am drinking", "drink", "drank", "have drunk"], "am drinking", "«Today» как временная ситуация: am drinking.", "Drink — обычно; drank — прошлое; have drunk — результат."],
          ["Look! The children ___ in the garden.", ["are playing", "play", "played", "have played"], "are playing", "«Look!» — действие сейчас: are playing.", "Play — привычка; played — прошлое; have played — результат."],
          ["My father ___ at 6 every morning.", ["gets up", "is getting up", "got up", "has got up"], "gets up", "«Every morning» — регулярность: gets up.", "Is getting up — сейчас; got up — прошлое; has got up — результат."],
          ["She ___ with us this week while her flat is being repaired.", ["is staying", "stays", "stayed", "has stayed"], "is staying", "«This week» — временная ситуация: is staying.", "Stays — постоянно; stayed — прошлое; has stayed — результат."],
          ["— What ___ you do? — I'm a teacher.", ["do", "are", "did", "have"], "do", "Вопрос о профессии/привычке: What do you do?", "Are — Continuous; did — прошлое; have — Perfect.", ["— What ___ you do?", "— I'm a teacher."]]
        ],
        build: [
          ["Я обычно встаю в семь, но сегодня встаю в шесть.", "I usually get up at seven, but today I am getting up at six.", "Usually → Simple, today → Continuous.", "Если оба Simple, потеряется сегодняшнее отклонение."],
          ["Она сейчас готовится к экзамену.", "She is studying for an exam right now.", "«Сейчас» — Continuous: is studying.", "She studies — привычка; she studied — прошлое."],
          ["Мы не работаем по воскресеньям.", "We do not work on Sundays.", "Регулярное расписание: do not work.", "We are not working — только сегодня; did not work — прошлое.", ["We don't work on Sundays."]],
          ["Посмотри! Идёт дождь, но я всё равно иду гулять.", "Look! It is raining, but I am still going for a walk.", "Сцена сейчас: is raining и am going.", "It rains — климатический факт; I go — привычка."]
        ],
        text: [
          [
            "Дорога на работу",
            "Every morning Sam {1} to work by car, but this week he {2} because his car is broken. He {3} the bus at the moment.",
            [
              gGap(["drives", "is driving", "drove", "has driven"], "drives", "«Every morning» — привычка: drives.", "Is driving — сейчас; drove — прошлое; has driven — результат."),
              gGap(["is walking", "walks", "walked", "has walked"], "is walking", "«This week» — временное изменение: is walking.", "Walks — обычно; walked — прошлое; has walked — результат."),
              gGap(["is waiting", "waits", "waited", "has waited"], "is waiting", "«At the moment» — действие сейчас: is waiting.", "Waits — привычка; waited — прошлое; has waited — результат.")
            ],
            "Текст противопоставляет обычную привычку Сэма и временную ситуацию этой недели.",
            "Simple во втором и третьем пропуске стёр бы разницу «обычно / сейчас»."
          ],
          [
            "Пятничный вечер",
            "— What {1} you usually do on Fridays?\n— I {2} friends. But today I {3} at home because I'm ill.",
            [
              gGap(["do", "are", "did", "have"], "do", "«Usually» — вопрос о привычке: do you usually do.", "Are — Continuous; did — прошлое; have — Perfect."),
              gGap(["visit", "am visiting", "visited", "have visited"], "visit", "Ответ о регулярном действии: visit friends.", "Am visiting — только сегодня; visited — прошлое; have visited — результат."),
              gGap(["am staying", "stay", "stayed", "have stayed"], "am staying", "«Today» и болезнь — временная ситуация: am staying.", "Stay — обычно; stayed — прошлое; have stayed — результат.")
            ],
            "Пятницы обычно одинаковые, но сегодня — исключение, поэтому Simple и Continuous чередуются.",
            "Continuous в первом ответе противоречил бы usually, а Simple в последнем — today."
          ]
        ]
      }
    ),
    gTopic(
      "compare-past-simple-continuous",
      "compare",
      "Past Simple vs Past Continuous",
      "Past Simple / Continuous",
      "Завершённое событие против процесса в прошлом",
      GRAMMAR_THEORY.comparePast,
      {
        choice: [
          ["I ___ TV when the phone rang.", ["was watching", "watched", "have watched", "watch"], "was watching", "Процесс был прерван звонком: was watching.", "Watched — завершённое; have watched — результат; watch — привычка."],
          ["She ___ her homework yesterday.", ["did", "was doing", "does", "has done"], "did", "«Yesterday» — завершённое действие: did.", "Was doing — процесс без момента; does — привычка; has done — результат."],
          ["While we ___ dinner, the lights went out.", ["were having", "had", "have", "are having"], "were having", "«While» + процесс: were having.", "Had — Past Perfect; have — сейчас; are having — настоящее."],
          ["At 8 p.m. yesterday he ___ his report.", ["was writing", "wrote", "writes", "has written"], "was writing", "Процесс в конкретный момент прошлого: was writing.", "Wrote — завершённое; writes — привычка; has written — результат."],
          ["They ___ to Paris two years ago.", ["went", "were going", "go", "have gone"], "went", "«Two years ago» — завершённое: went.", "Were going — процесс; go — привычка; have gone — результат."],
          ["— What ___ you doing at 10? — I was sleeping.", ["were", "did", "are", "have"], "were", "Вопрос Past Continuous: What were you doing?", "Did — Simple; are — сейчас; have — Perfect.", ["— What ___ you doing at 10?", "— I was sleeping."]]
        ],
        build: [
          ["Я смотрел фильм, когда она позвонила.", "I was watching a film when she called.", "Процесс + короткое событие: was watching … called.", "Если оба Simple, пропадёт фон; если оба Continuous, звонок станет процессом."],
          ["Вчера мы посетили музей.", "We visited the museum yesterday.", "Завершённое событие: visited.", "We were visiting — процесс без указания момента."],
          ["Они играли в футбол всё утро.", "They were playing football all morning.", "Длительность all morning: were playing.", "They played — без акцента на процессе."],
          ["Он не пришёл на вечеринку вчера.", "He did not come to the party yesterday.", "Отрицание Past Simple: did not come.", "He was not coming — процесс/отказ; he has not come — результат.", ["He didn't come to the party yesterday."]]
        ],
        text: [
          [
            "Разбитая тарелка",
            "Yesterday at six, while I {1} dinner, my brother {2} a plate. He {3} badly after that.",
            [
              gGap(["was cooking", "cooked", "have cooked", "cook"], "was cooking", "Длительный фон в шесть вечера: was cooking.", "Cooked — завершено; have cooked — результат; cook — привычка."),
              gGap(["dropped", "was dropping", "has dropped", "drops"], "dropped", "Короткое событие прервало процесс: dropped.", "Was dropping — процесс; has dropped — результат; drops — привычка."),
              gGap(["felt", "was feeling", "has felt", "feels"], "felt", "Состояние после события: felt.", "Was feeling — длительный процесс; has felt — результат; feels — привычка.")
            ],
            "Противопоставлены длительный процесс (was cooking) и короткое событие (dropped).",
            "Continuous для dropped сделал бы падение процессом, а Simple для cooking убрал бы фон."
          ],
          [
            "Выходные в городе",
            "Last weekend we {1} the museum and then {2} coffee in a small café. It {3} when we left.",
            [
              gGap(["visited", "were visiting", "have visited", "visit"], "visited", "Завершённое событие выходных: visited.", "Were visiting — процесс; have visited — без даты; visit — привычка."),
              gGap(["had", "were having", "have had", "have"], "had", "Второй шаг цепочки: had coffee.", "Were having — процесс; have had — результат; have — сейчас."),
              gGap(["was raining", "rained", "has rained", "rains"], "was raining", "Фоновый процесс при выходе: was raining.", "Rained — завершённый факт; has rained — результат; rains — привычка.")
            ],
            "Цепочка завершённых дел — Past Simple, погода в момент выхода — Past Continuous.",
            "Continuous для visited/had сделал бы их процессами, Simple для raining — точечным фактом."
          ]
        ]
      }
    ),
    gTopic(
      "compare-present-perfect-past-simple",
      "compare",
      "Present Perfect vs Past Simple",
      "Present Perfect / Past Simple",
      "Результат сейчас против точного прошлого",
      GRAMMAR_THEORY.comparePerfect,
      {
        choice: [
          ["I ___ my keys. I can't open the door.", ["have lost", "lost", "lose", "was losing"], "have lost", "Результат важен сейчас: have lost.", "Lost — конкретное прошлое; lose — привычка; was losing — процесс."],
          ["We ___ this film last night.", ["watched", "have watched", "watch", "were watching"], "watched", "«Last night» — Past Simple: watched.", "Present Perfect не сочетается с last night."],
          ["She ___ in London since 2020.", ["has lived", "lives", "lived", "is living"], "has lived", "Since 2020 — период до настоящего: has lived.", "Lived — прошлое; lives — привычка; is living — временно."],
          ["___ sushi before?", ["Have you eaten", "Did you eat", "Do you eat", "Were you eating"], "Have you eaten", "«Before» без даты — опыт: Have you eaten…?", "Did you eat — конкретное прошлое; Do — привычка; Were — процесс."],
          ["He ___ his homework already.", ["has finished", "finished", "finishes", "was finishing"], "has finished", "«Already» — результат к настоящему: has finished.", "Finished — без already; finishes — привычка; was finishing — процесс."],
          ["They ___ to the beach last weekend.", ["went", "have gone", "go", "were going"], "went", "«Last weekend» — Past Simple: went.", "Have gone — результат; go — привычка; were going — процесс."]
        ],
        build: [
          ["Я только что закончил отчёт.", "I have just finished the report.", "Just — Present Perfect: have just finished.", "I finished — если названо время."],
          ["Она жила в Риме в 2019 году.", "She lived in Rome in 2019.", "«In 2019» — Past Simple: lived.", "She has lived — без точной даты."],
          ["Мы никогда не были в Японии.", "We have never been to Japan.", "Опыт never — Present Perfect: have never been.", "We were never — конкретное прошлое."],
          ["Ты когда-нибудь пробовал эту еду?", "Have you ever tried this food?", "Ever — опыт: Have you ever tried…?", "Did you ever try — возможно, но без связи с сейчас."]
        ],
        text: [
          [
            "Новости о Марии",
            "— {1} you seen Maria today?\n— Yes, I {2} her at the coffee shop. She {3} a new job.",
            [
              gGap(["Have", "Did", "Do", "Are"], "Have", "«Today» ещё не закончилось, вопрос о результате: Have you seen?", "Did — конкретное прошлое; Do — привычка; Are — Continuous."),
              gGap(["saw", "have seen", "see", "was seeing"], "saw", "Конкретная встреча в кафе: saw.", "Have seen — опыт; see — привычка; was seeing — процесс."),
              gGap(["has started", "started", "starts", "was starting"], "has started", "Новость и результат к настоящему: has started.", "Started — если названо когда; starts — привычка; was starting — процесс.")
            ],
            "Вопрос и новость связаны с сейчас, а конкретная встреча — Past Simple.",
            "Если поставить Past Simple в вопрос, потеряется связь с today; Perfect в «saw» звучал бы как опыт."
          ],
          [
            "Два раза одна книга",
            "I {1} this book twice. The first time I {2} it in 2020, and last month I {3} it again.",
            [
              gGap(["have read", "read", "am reading", "was reading"], "have read", "Опыт twice без точной даты: have read.", "Read — конкретное прошлое; am reading — сейчас; was reading — процесс."),
              gGap(["read", "have read", "reads", "was reading"], "read", "«In 2020» — конкретное прошлое: read.", "Have read — без даты; reads — привычка; was reading — процесс."),
              gGap(["read", "have read", "reads", "was reading"], "read", "«Last month» — конкретное прошлое: read.", "Have read — без даты; reads — привычка; was reading — процесс.")
            ],
            "Общий опыт — Present Perfect, конкретные даты 2020 и last month — Past Simple.",
            "Perfect после конкретных дат звучит неестественно, а Simple в первом пропуске потерял бы «дважды к сейчас»."
          ]
        ]
      }
    ),
    gTopic(
      "compare-past-simple-past-perfect",
      "compare",
      "Past Simple vs Past Perfect",
      "Past Simple / Past Perfect",
      "Последовательность событий и предпрошедшее",
      GRAMMAR_THEORY.comparePastPerfect,
      {
        choice: [
          ["When we arrived, the film ___ already.", ["had started", "started", "has started", "was starting"], "had started", "Фильм начался раньше прихода: had started.", "Started — просто прошлое; has started — к сейчас; was starting — процесс."],
          ["She ___ the report before the meeting.", ["had finished", "finished", "has finished", "was finishing"], "had finished", "Отчёт завершён раньше встречи: had finished.", "Finished — без порядка; has finished — к сейчас; was finishing — процесс."],
          ["We ___ the museum yesterday.", ["visited", "had visited", "have visited", "were visiting"], "visited", "«Yesterday» — простое завершённое событие: visited.", "Had visited — раньше другого; have visited — без даты; were visiting — процесс."],
          ["By the time we got to the airport, the plane ___ off.", ["had taken", "took", "has taken", "was taking"], "had taken", "Самолёт улетел раньше нашего прибытия: had taken.", "Took — без порядка; has taken — к сейчас; was taking — процесс."],
          ["He ___ his keys, so he couldn't open the door.", ["lost", "had lost", "has lost", "was losing"], "lost", "Одно событие в прошлом: lost.", "Had lost — если бы было раньше другого; has lost — к сейчас; was losing — процесс."],
          ["I didn't know that he ___ to Paris.", ["had moved", "moved", "has moved", "was moving"], "had moved", "Переезд раньше момента «не знал»: had moved.", "Moved — без предпрошедшего; has moved — к сейчас; was moving — процесс."]
        ],
        build: [
          ["Когда мы пришли, фильм уже начался.", "When we arrived, the film had already started.", "Начало раньше прихода: had started.", "Started — просто прошлое."],
          ["Она закончила отчёт до встречи.", "She had finished the report before the meeting.", "Before — предпрошедшее: had finished.", "She finished — без порядка событий."],
          ["Вчера мы посетили музей.", "We visited the museum yesterday.", "Одно завершённое событие: visited.", "Had visited — если бы было раньше другого."],
          ["К тому времени, как мы прибыли, они уже ушли.", "By the time we arrived, they had already left.", "Уход раньше прибытия: had left.", "They left — без предпрошедшего."]
        ],
        text: [
          [
            "Поздний гость",
            "When I {1} to the party, everyone {2} home. I {3} the invitation, so I came too late.",
            [
              gGap(["got", "had got", "have got", "was getting"], "got", "Мой приход — точка в прошлом: got.", "Had got — раньше другого; have got — к сейчас; was getting — процесс."),
              gGap(["had gone", "went", "have gone", "were going"], "had gone", "Гости ушли раньше моего прихода: had gone.", "Went — без порядка; have gone — к сейчас; were going — процесс."),
              gGap(["had misread", "misread", "have misread", "was misreading"], "had misread", "Я ошибся с датой раньше прихода: had misread.", "Misread — без предпрошедшего; have misread — к сейчас; was misreading — процесс.")
            ],
            "События выстроены по порядку: сначала ошибка, потом приход, потом уход гостей.",
            "Past Simple оставил бы только факты без указания, что произошло раньше."
          ],
          [
            "Письмо",
            "She {1} the letter, {2} it and then {3} it away.",
            [
              gGap(["opened", "had opened", "has opened", "was opening"], "opened", "Первое действие цепочки — Past Simple: opened.", "Had opened — если бы было раньше другого; has opened — к сейчас; was opening — процесс."),
              gGap(["read", "had read", "has read", "was reading"], "read", "Продолжение цепочки: read.", "Had read — предпрошедшее; has read — к сейчас; was reading — процесс."),
              gGap(["threw", "had thrown", "has thrown", "was throwing"], "threw", "Последнее действие цепочки: threw.", "Had thrown — раньше другого; has thrown — к сейчас; was throwing — процесс.")
            ],
            "Здесь важна последовательность «открыла → прочитала → выбросила», поэтому Past Simple.",
            "Past Perfect использовался бы, если одно действие было раньше другого, а не просто следующим."
          ]
        ]
      }
    ),
    gTopic(
      "suffix-rules",
      "spelling",
      "Окончания -s / -es, -ed, -ing",
      "Окончания: -s, -ed, -ing",
      "Удвоение согласной, замена -y и немая -e",
      GRAMMAR_THEORY.suffixRules,
      {
        choice: [
          ["He ___ his teeth twice a day.", ["brushes", "brushs", "brushies", "brush"], "brushes", "После -sh добавляем -es: brush → brushes.", "Brushs и brushies — неверное написание; brush — без окончания 3-го лица."],
          ["She ___ in London.", ["lives", "livs", "livees", "livies"], "lives", "Live + s → lives: немая -e сохраняется перед -s.", "Livs, livees, livies — нарушают правило."],
          ["They ___ the bus every morning.", ["catches", "catchs", "catchies", "catch"], "catches", "После -ch добавляем -es: catch → catches.", "Catchs/catchies — неверно; catch — без -es."],
          ["The baby ___ at night.", ["cries", "crys", "cryes", "cry"], "cries", "Согласная + y → -ies: cry → cries.", "Crys/cryes — неверно; cry — без изменения."],
          ["We ___ a new recipe yesterday.", ["tried", "tryed", "tryied", "tryd"], "tried", "Согласная + y → -ied: try → tried.", "Tryed/tryied/tryd — неверное написание."],
          ["She is ___ a cake right now.", ["making", "makeing", "makking", "makes"], "making", "Немая -e выпадает перед -ing: make → making.", "Makeing/makking — неверно; makes — Present Simple."]
        ],
        build: [
          ["Она часто пропускает автобус.", "She often misses the bus.", "Miss + -es → misses.", "Miss без -es или с неверным удвоением — ошибка."],
          ["Он изучает английский каждый день.", "He studies English every day.", "Study → studies: согласная + y → -ies.", "Studys/studies с сохранением y — неверно."],
          ["Мы остановились в отеле.", "We stopped at a hotel.", "Stop → stopped: короткий слог, p удваивается.", "Stoped без удвоения — ошибка."],
          ["Она пишет письмо сейчас.", "She is writing a letter now.", "Write → writing: немая -e выпадает.", "Writeing с -e — ошибка."]
        ],
        spelling: [
          ["He ___ a heavy bag.", "carries", "Carry → carries: согласная + y → -ies.", "Carrys/carrys — неверное написание.", "carry → 3-е лицо"],
          ["They ___ the car near the shop.", "stopped", "Stop → stopped: конечная p удваивается.", "Stoped без удвоения — ошибка.", "stop → Past Simple"],
          ["She is ___ dinner.", "making", "Make → making: немая -e выпадает.", "Makeing с -e — ошибка.", "make → -ing"],
          ["The children ___ in the pool.", "are swimming", "Run/swim: короткий слог, m удваивается: swimming.", "Swiming без удвоения — ошибка.", "swim → Present Continuous"],
          ["He ___ the news every evening.", "watches", "Watch + -es → watches.", "Watchs — неверно.", "watch → 3-е лицо"]
        ]
      }
    ),
    gTopic(
      "irregular-forms",
      "spelling",
      "Неправильные глаголы и степени сравнения",
      "V1–V2–V3 и сравнения",
      "Три формы глагола, -er / -est и исключения",
      GRAMMAR_THEORY.irregularForms,
      {
        choice: [
          ["I have ___ to Paris twice.", ["gone", "went", "go", "going"], "gone", "После have — V3: go – went – gone.", "Went — V2; go — V1; going — V-ing."],
          ["She ___ a beautiful song yesterday.", ["sang", "sung", "sing", "singing"], "sang", "Past Simple от sing — sang (V2).", "Sung — V3; sing — V1; singing — V-ing."],
          ["This book is ___ than that one.", ["more interesting", "interesting", "most interesting", "interester"], "more interesting", "Длинное прилагательное → more + adjective.", "Most — превосходная; интереснее без more — неверно."],
          ["He is the ___ student in the class.", ["cleverest", "cleverer", "most clever", "clever"], "cleverest", "Clever + -est для превосходной степени.", "Cleverer — сравнительная; most clever — допустимо, но здесь нужна -est."],
          ["They have ___ their homework.", ["done", "did", "do", "doing"], "done", "После have — V3: do – did – done.", "Did — V2; do — V1; doing — V-ing."],
          ["This is the ___ film I have ever seen.", ["best", "better", "good", "goodest"], "best", "Good – better – best: превосходная степень best.", "Better — сравнительная; goodest — не существует."]
        ],
        build: [
          ["Я видел этот фильм вчера.", "I saw this film yesterday.", "Past Simple: see – saw – seen → saw.", "I have seen — без точного времени."],
          ["Она уже написала письмо.", "She has already written the letter.", "Present Perfect: has + V3 written.", "She wrote — если названо время."],
          ["Этот дом больше, чем тот.", "This house is bigger than that one.", "Big → bigger: конечная g удваивается.", "More big — неверно."],
          ["Он самый высокий в классе.", "He is the tallest in the class.", "Tall → the tallest.", "Taller — сравнительная, не превосходная."]
        ],
        spelling: [
          ["She has ___ all the cake.", "eaten", "V3 от eat — eaten.", "Ate — V2; eat — V1.", "eat → V3"],
          ["My bag is ___ than yours.", "heavier", "Heavy → heavier: y → -ier.", "More heavy — неверно.", "heavy → сравнительная"],
          ["They have ___ their keys.", "lost", "V3 от lose — lost.", "Losed — не существует.", "lose → V3"],
          ["He ___ to school by bus yesterday.", "went", "V2 от go — went.", "Gone — V3; goed — неверно.", "go → Past Simple"],
          ["This is the ___ pizza in town.", "best", "Good – better – best.", "Better — сравнительная.", "good → превосходная"]
        ]
      }
    ),
    gTopic(
      "confusing-words",
      "spelling",
      "Часто путаемые слова",
      "Homophones и путаница",
      "their / there / they're, its / it's, affect / effect",
      GRAMMAR_THEORY.confusingWords,
      {
        choice: [
          ["___ going to the cinema tonight.", ["They're", "Their", "There", "Theyre"], "They're", "They're = they are: они идут.", "Their — «их»; There — «там»; Theyre — без апострофа."],
          ["The dog wagged ___ tail.", ["its", "it's", "its'", "it"], "its", "Its — притяжательное «его/её».", "It's = it is / it has; its' не существует."],
          ["The weather can ___ your mood.", ["affect", "effect", "afect", "effekt"], "affect", "Affect — глагол «влиять».", "Effect — существительное; afect/effekt — ошибки."],
          ["Don't ___ your ticket.", ["lose", "loose", "loos", "loses"], "lose", "Lose — терять (глагол).", "Loose — свободный; loos — нет; loses — 3-е лицо."],
          ["She is taller ___ her brother.", ["than", "then", "that", "as"], "than", "Than — для сравнения.", "Then — «затем»; that/as — другая конструкция."],
          ["___ a beautiful day.", ["It's", "Its", "Its'", "It"], "It's", "It's = it is: «It is a beautiful day».", "Its — притяжательное; Its' — нет."]
        ],
        build: [
          ["В саду две кошки.", "There are two cats in the garden.", "There are — «там есть».", "Their are / They're are — неверно."],
          ["Они кладут свои книги на стол.", "They put their books on the table.", "Their — притяжательное «их».", "There/They're — другое значение."],
          ["Это твоя сумка?", "Is this your bag?", "Your — «твой».", "You're = you are."],
          ["Я тоже хочу пойти.", "I want to go too.", "Too — «тоже».", "To — предлог/частица; two — «два»."]
        ],
        spelling: [
          ["___ a beautiful day.", "It's", "It's = it is.", "Its — притяжательное.", "it is → сокращение"],
          ["The medicine had a strong ___ on me.", "effect", "Effect — существительное «эффект».", "Affect — глагол.", "effect / affect"],
          ["This shirt is too ___.", "loose", "Loose — свободный по размеру.", "Lose — терять.", "lose / loose"],
          ["___ books are on the table.", "Their", "Their — притяжательное «их».", "There/They're — другое.", "their / there / they're"],
          ["I have ___ finished.", "already", "Already — «уже», пишется слитно.", "All ready — «всё готово», другое значение.", "already / all ready"]
        ]
      }
    )
  ];

  const GRAMMAR_TASKS = [];
  const GRAMMAR_TASK_MAP = {};

  GRAMMAR_TOPICS.forEach(function (topic) {
    topic.tasks.forEach(function (task, index) {
      task.id = topic.id + "-" + (index + 1);
      task.topicId = topic.id;
      task.block = topic.block;
      GRAMMAR_TASKS.push(task);
      GRAMMAR_TASK_MAP[task.id] = task;
    });
  });

  const state = {
    words: [],
    mode: "en",
    skin: "classic",
    query: "",
    view: "cards",
    flipped: new Set(),
    review: {
      started: false,
      queue: [],
      learned: new Set(),
      firstTry: new Set(),
      attempted: new Set(),
      flipped: false,
      summary: null,
      summarySaved: false
    },
    schedule: {
      words: [],
      daily: null,
      updatedAt: 0,
      flipped: false,
      manageOpen: false,
      search: "",
      listLimit: 100
    },
    memory: {},
    smart: {
      mode: "meaning",
      question: null,
      answerState: "",
      selected: "",
      hintVisible: false,
      revealTranslation: false,
      build: [],
      associationDraft: "",
      session: { correct: 0, wrong: 0, streak: 0 },
      lastId: ""
    },
    arena: {
      phase: "idle",
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: ARENA_LIVES,
      timeLeft: ARENA_DURATION,
      question: null,
      locked: false,
      selected: "",
      answerState: "",
      correctCount: 0,
      totalAnswered: 0,
      paused: false,
      records: [],
      lastRecord: null,
      lastReason: ""
    },
    grammar: {
      block: "mix",
      topic: "mix",
      mode: "mix",
      mistakes: false,
      theoryOpen: false,
      phase: "intro",
      queue: [],
      index: 0,
      current: null,
      session: { correct: 0, wrong: 0, answered: 0, streak: 0, best: 0 },
      stats: createGrammarStats()
    },
    intensive: {
      phase: "home",
      words: [],
      order: [],
      stage: 0,
      index: 0,
      answerState: "",
      selected: "",
      build: [],
      letters: [],
      options: [],
      inputValue: ""
    },
    pendingImport: [],
    importStep: 1,
    sync: {
      token: "",
      gistId: "",
      enabled: false,
      lastSync: 0
    },
    updatedAt: 0,
    syncBusy: false,
    syncState: "off",
    pendingPush: false
  };

  let els = {};
  let pushTimer = null;
  let schedulePushTimer = null;
  let lastScheduleDay = "";
  let arenaTimer = null;
  let arenaNextTimer = null;
  let intensiveTimer = null;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function init() {
    cacheElements();
    loadState();
    pruneMemory();
    bindSpeechVoices();
    primePuterAuth();
    lastScheduleDay = todayKey();
    ensureDailyPlan();
    bindEvents();
    applySkin();
    renderMode();
    renderViews();
    updateDetection();
    render();
    updateSyncStatus();

    if (state.sync.enabled && hasSyncCredentials()) {
      window.setTimeout(autoSync, 700);
    }

    window.setInterval(checkScheduleDay, 60000);
  }

  /* ==========================================================
     Storage
     ========================================================== */

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      console.warn("localStorage недоступен:", error);
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn("Не удалось сохранить данные:", error);
      toast("Не удалось сохранить данные в браузере", "error");
      return false;
    }
  }

  function loadState() {
    const rawWords = storageGet(KEYS.words);
    const rawSettings = storageGet(KEYS.settings);
    const rawMeta = storageGet(KEYS.meta);
    const rawSync = storageGet(KEYS.sync);
    const rawSchedule = storageGet(KEYS.schedule);
    const rawMemory = storageGet(KEYS.memory);
    const rawArena = storageGet(KEYS.arena);
    const rawGrammar = storageGet(KEYS.grammar);

    if (rawWords === null) {
      state.words = normalizeWordList(
        DEMO_WORDS.map(function (word) {
          return { id: uid(), english: word.english, russian: word.russian };
        })
      );
      state.updatedAt = Date.now();
      persistWords();
      saveMeta();
    } else {
      try {
        state.words = normalizeWordList(JSON.parse(rawWords));
      } catch (error) {
        console.warn("Повреждённые данные слов:", error);
        state.words = [];
        toast("Сохранённые слова повреждены — список очищен", "error");
      }
    }

    if (rawSettings) {
      try {
        const settings = JSON.parse(rawSettings);
        if (settings.mode === "en" || settings.mode === "ru") {
          state.mode = settings.mode;
        }
        // Миграция со старой схемы «светлая/тёмная/системная» и удалённого
        // скина: остаёмся на тёмной базе classic.
        if (SKINS.indexOf(settings.skin) !== -1) {
          state.skin = settings.skin;
        } else if (settings.theme === "dark" || settings.theme === "light" || settings.theme === "auto" || settings.skin) {
          state.skin = "classic";
          saveSettings();
        }
      } catch (error) {
        console.warn("Повреждённые настройки:", error);
      }
    }

    if (rawMeta) {
      try {
        const meta = JSON.parse(rawMeta);
        state.updatedAt = Number(meta.updatedAt) || 0;
      } catch (error) {
        console.warn("Повреждённые метаданные:", error);
      }
    }

    if (!state.updatedAt) {
      state.updatedAt = Date.now();
      saveMeta();
    }

    if (rawSync) {
      try {
        const sync = JSON.parse(rawSync);
        state.sync.token = typeof sync.token === "string" ? sync.token : "";
        state.sync.gistId = typeof sync.gistId === "string" ? sync.gistId : "";
        state.sync.enabled = Boolean(sync.enabled);
        state.sync.lastSync = Number(sync.lastSync) || 0;
      } catch (error) {
        console.warn("Повреждённые настройки синхронизации:", error);
      }
    }

    loadScheduleState(rawSchedule);
    loadMemoryState(rawMemory);
    loadArenaState(rawArena);
    loadGrammarState(rawGrammar);
  }

  function persistWords() {
    storageSet(KEYS.words, JSON.stringify(state.words));
  }

  function saveMeta() {
    storageSet(KEYS.meta, JSON.stringify({ updatedAt: state.updatedAt }));
  }

  function saveSettings() {
    storageSet(
      KEYS.settings,
      JSON.stringify({ mode: state.mode, skin: state.skin })
    );
  }

  function saveSyncSettings() {
    storageSet(KEYS.sync, JSON.stringify(state.sync));
  }

  function saveWords(options) {
    const opts = options || {};
    state.updatedAt = Date.now();
    persistWords();
    saveMeta();
    if (opts.push !== false) {
      schedulePush();
    }
  }

  /* ==========================================================
     Models and text helpers
     ========================================================== */

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "w_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
  }

  function cleanText(value) {
    return String(value == null ? "" : value)
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalize(value) {
    return String(value == null ? "" : value)
      .toLowerCase()
      .normalize("NFKC")
      .replace(/ё/g, "е")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function pairKey(english, russian) {
    return normalize(english) + "\u0000" + normalize(russian);
  }

  function toWord(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const english = cleanText(raw.english != null ? raw.english : raw.word != null ? raw.word : raw.en);
    const russian = cleanText(raw.russian != null ? raw.russian : raw.translation != null ? raw.translation : raw.ru);
    if (!english || !russian) {
      return null;
    }
    const word = {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : uid(),
      english: english,
      russian: russian
    };

    // Необязательные подсказки карточки: показываем их в «Интенсиве»,
    // если они были в импортированных данных.
    const transcription = cleanText(
      raw.transcription != null ? raw.transcription :
        raw.transcript != null ? raw.transcript : ""
    );
    const example = cleanText(
      raw.example != null ? raw.example :
        raw.exampleEn != null ? raw.exampleEn : ""
    );
    if (transcription) {
      word.transcription = transcription;
    }
    if (example) {
      word.example = example;
    }

    return word;
  }

  function normalizeWordList(input) {
    if (!Array.isArray(input)) {
      return [];
    }
    const seenPairs = new Set();
    const seenIds = new Set();
    const result = [];

    input.forEach(function (raw) {
      const word = toWord(raw);
      if (!word) {
        return;
      }
      const key = pairKey(word.english, word.russian);
      if (seenPairs.has(key)) {
        return;
      }
      seenPairs.add(key);
      if (seenIds.has(word.id)) {
        word.id = uid();
      }
      seenIds.add(word.id);
      result.push(word);
    });

    return result;
  }

  function detectInfo(text) {
    const cyrillic = (String(text).match(/[а-яё]/gi) || []).length;
    const latin = (String(text).match(/[a-z]/gi) || []).length;
    let lang = null;
    if (cyrillic > 0 || latin > 0) {
      lang = cyrillic >= latin ? "ru" : "en";
    }
    return { cyrillic: cyrillic, latin: latin, lang: lang };
  }

  function hasCyrillic(text) {
    return /[а-яё]/i.test(String(text));
  }

  function hasLatin(text) {
    return /[a-z]/i.test(String(text));
  }

  function pairExists(english, russian) {
    const key = pairKey(english, russian);
    return state.words.some(function (word) {
      return pairKey(word.english, word.russian) === key;
    });
  }

  function sourceExists(word, lang) {
    const needle = normalize(word);
    return state.words.some(function (item) {
      return normalize(lang === "en" ? item.english : item.russian) === needle;
    });
  }

  function plural(count, one, few, many) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) {
      return one;
    }
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
      return few;
    }
    return many;
  }

  function wordPlural(count) {
    return plural(count, "слово", "слова", "слов");
  }

  /* ==========================================================
     Spaced repetition schedule
     ========================================================== */

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function parseDateKey(key) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
    if (!match) {
      return null;
    }
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  function addDaysToKey(key, days) {
    const date = parseDateKey(key) || new Date();
    date.setDate(date.getDate() + days);
    return dateKey(date);
  }

  function formatDay(key) {
    const date = parseDateKey(key);
    if (!date) {
      return String(key || "");
    }
    return date.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long"
    });
  }

  // Повторы ищутся по точному совпадению фразы (без игнорирования пробелов).
  function scheduleKey(english, russian) {
    return (
      cleanText(english).toLocaleLowerCase("ru") +
      "\u0000" +
      cleanText(russian).toLocaleLowerCase("ru")
    );
  }

  function normalizeScheduleWord(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }

    const english = cleanText(
      raw.english != null ? raw.english : raw.word != null ? raw.word : raw.en
    );
    const russian = cleanText(
      raw.russian != null
        ? raw.russian
        : raw.translation != null
          ? raw.translation
          : raw.ru
    );
    if (!english || !russian) {
      return null;
    }

    let step = Math.round(Number(raw.step));
    if (!Number.isFinite(step)) {
      step = 0;
    }
    step = Math.max(0, Math.min(SCHEDULE_MAX_STEP, step));

    let interval = Math.floor(Number(raw.interval));
    if (!Number.isFinite(interval) || interval < 0) {
      interval = SCHEDULE_INTERVALS[step];
    }

    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.dueDate || ""))
      ? raw.dueDate
      : todayKey();
    const addedAt =
      Number(raw.addedAt) || Number(raw.createdAt) || Date.now();
    const updatedAt = Number(raw.updatedAt) || addedAt;

    return {
      id:
        typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : uid(),
      english: english,
      russian: russian,
      addedAt: addedAt,
      updatedAt: updatedAt,
      step: step,
      interval: interval,
      dueDate: dueDate,
      lastReviewedOn:
        typeof raw.lastReviewedOn === "string" ? raw.lastReviewedOn : "",
      lastResult:
        raw.lastResult === "known" || raw.lastResult === "forgot"
          ? raw.lastResult
          : ""
    };
  }

  function normalizeScheduleWords(input) {
    const map = new Map();

    (Array.isArray(input) ? input : []).forEach(function (raw) {
      const word = normalizeScheduleWord(raw);
      if (!word) {
        return;
      }
      const key = scheduleKey(word.english, word.russian);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, word);
        return;
      }
      // При повторе оставляем более старое слово.
      if (word.addedAt < existing.addedAt) {
        map.set(key, word);
      }
    });

    return Array.from(map.values());
  }

  function createScheduleWord(english, russian, options) {
    const opts = options || {};
    const now = Date.now();

    return {
      id: uid(),
      english: cleanText(english),
      russian: cleanText(russian),
      addedAt: Number(opts.addedAt) || now,
      updatedAt: now,
      step: 0,
      interval: SCHEDULE_INTERVALS[0],
      dueDate: opts.dueDate || todayKey(),
      lastReviewedOn: "",
      lastResult: ""
    };
  }

  function normalizeDaily(raw) {
    if (!raw || typeof raw.date !== "string") {
      return null;
    }
    return {
      date: raw.date,
      queue: Array.isArray(raw.queue)
        ? raw.queue.filter(function (id) {
            return typeof id === "string";
          })
        : [],
      completed: Array.isArray(raw.completed)
        ? raw.completed.filter(function (id) {
            return typeof id === "string";
          })
        : []
    };
  }

  function loadScheduleState(raw) {
    if (raw === null) {
      state.schedule.words = [];
      state.schedule.daily = null;
      state.schedule.updatedAt = Date.now();
      addWordsToSchedule(state.words, { save: false });
      persistSchedule();
      return;
    }

    try {
      const data = JSON.parse(raw);
      state.schedule.words = normalizeScheduleWords(
        Array.isArray(data) ? data : data && Array.isArray(data.words) ? data.words : []
      );
      state.schedule.updatedAt =
        Number(data && data.updatedAt) || Date.now();
      state.schedule.daily = normalizeDaily(data && data.daily);
    } catch (error) {
      console.warn("Повреждённое расписание:", error);
      state.schedule.words = [];
      state.schedule.daily = null;
      state.schedule.updatedAt = Date.now();
    }
  }

  function persistSchedule() {
    storageSet(
      KEYS.schedule,
      JSON.stringify({
        version: 1,
        updatedAt: state.schedule.updatedAt,
        words: state.schedule.words,
        daily: state.schedule.daily
      })
    );
  }

  function saveSchedule(options) {
    const opts = options || {};
    state.schedule.updatedAt = Date.now();
    persistSchedule();

    if (opts.sync === false) {
      return;
    }
    markScheduleChanged();
  }

  function markScheduleChanged() {
    if (!state.sync.enabled || !hasSyncCredentials()) {
      return;
    }
    state.updatedAt = Date.now();
    saveMeta();
    queueSchedulePush();
  }

  function queueSchedulePush() {
    if (!state.sync.enabled || !hasSyncCredentials()) {
      return;
    }
    if (schedulePushTimer) {
      window.clearTimeout(schedulePushTimer);
    }
    // Серию быстрых ответов склеиваем в один запрос, как и для слов:
    // изменения уходят в gist примерно через 1,6 секунды (README).
    const wait = 1600;
    schedulePushTimer = window.setTimeout(function () {
      schedulePushTimer = null;
      syncPush(true);
    }, wait);
  }

  function addWordsToSchedule(words, options) {
    const opts = options || {};
    const existing = new Set(
      state.schedule.words.map(function (word) {
        return scheduleKey(word.english, word.russian);
      })
    );
    const baseTime = Date.now();
    let added = 0;

    (Array.isArray(words) ? words : []).forEach(function (word, index) {
      const english = cleanText(word && word.english);
      const russian = cleanText(word && word.russian);
      if (!english || !russian) {
        return;
      }

      const key = scheduleKey(english, russian);
      if (existing.has(key)) {
        return;
      }
      existing.add(key);

      const scheduled = createScheduleWord(english, russian, {
        addedAt: baseTime + index
      });
      state.schedule.words.push(scheduled);

      const daily = state.schedule.daily;
      if (
        daily &&
        daily.date === todayKey() &&
        daily.queue.length + daily.completed.length < SCHEDULE_DAILY_LIMIT
      ) {
        daily.queue.push(scheduled.id);
      }
      added += 1;
    });

    if (added && opts.save !== false) {
      saveSchedule();
    }
    return added;
  }

  function mergeScheduleWords(incoming) {
    if (!Array.isArray(incoming) || !incoming.length) {
      return 0;
    }

    const map = new Map();
    state.schedule.words.forEach(function (word) {
      map.set(scheduleKey(word.english, word.russian), word);
    });

    let changed = 0;
    incoming.forEach(function (raw) {
      const word = normalizeScheduleWord(raw);
      if (!word) {
        return;
      }

      const key = scheduleKey(word.english, word.russian);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, word);
        changed += 1;
        return;
      }

      // Идентичность и дату добавления берём у более старого слова,
      // а прогресс — у более свежей записи.
      if (word.addedAt < existing.addedAt) {
        existing.english = word.english;
        existing.russian = word.russian;
        existing.addedAt = word.addedAt;
      }
      if ((word.updatedAt || 0) > (existing.updatedAt || 0)) {
        existing.step = word.step;
        existing.interval = word.interval;
        existing.dueDate = word.dueDate;
        existing.lastReviewedOn = word.lastReviewedOn;
        existing.lastResult = word.lastResult;
        existing.updatedAt = word.updatedAt;
        changed += 1;
      }
    });

    if (changed) {
      state.schedule.words = Array.from(map.values());
    }
    return changed;
  }

  function findScheduleWord(id) {
    return state.schedule.words.find(function (word) {
      return word.id === id;
    });
  }

  function compareScheduleDue(left, right) {
    if (left.dueDate !== right.dueDate) {
      return left.dueDate < right.dueDate ? -1 : 1;
    }
    if (left.addedAt !== right.addedAt) {
      return left.addedAt - right.addedAt;
    }
    return left.english.localeCompare(right.english, "ru", {
      sensitivity: "base"
    });
  }

  function distributeOverflow(overflow, today) {
    const loads = new Map();
    state.schedule.words.forEach(function (word) {
      if (word.dueDate > today) {
        loads.set(word.dueDate, (loads.get(word.dueDate) || 0) + 1);
      }
    });

    let cursor = addDaysToKey(today, 1);
    const now = Date.now();

    overflow.forEach(function (word) {
      while ((loads.get(cursor) || 0) >= SCHEDULE_DAILY_LIMIT) {
        cursor = addDaysToKey(cursor, 1);
      }
      word.dueDate = cursor;
      word.updatedAt = now;
      loads.set(cursor, (loads.get(cursor) || 0) + 1);
    });
  }

  function buildDailyPlan(today) {
    const due = state.schedule.words
      .filter(function (word) {
        return word.dueDate <= today;
      })
      .sort(compareScheduleDue);

    const selected = due.slice(0, SCHEDULE_DAILY_LIMIT);
    const overflow = due.slice(SCHEDULE_DAILY_LIMIT);
    if (overflow.length) {
      distributeOverflow(overflow, today);
    }

    return {
      date: today,
      queue: selected.map(function (word) {
        return word.id;
      }),
      completed: []
    };
  }

  function pruneDaily(daily) {
    const ids = new Set(
      state.schedule.words.map(function (word) {
        return word.id;
      })
    );
    const seen = new Set();
    const queue = daily.queue.filter(function (id) {
      if (!ids.has(id) || seen.has(id)) {
        return false;
      }
      seen.add(id);
      return true;
    });
    const seenCompleted = new Set();
    const completed = daily.completed.filter(function (id) {
      if (!ids.has(id) || seen.has(id) || seenCompleted.has(id)) {
        return false;
      }
      seenCompleted.add(id);
      return true;
    });

    const changed =
      queue.length !== daily.queue.length ||
      completed.length !== daily.completed.length;

    return {
      daily: { date: daily.date, queue: queue, completed: completed },
      changed: changed
    };
  }

  function appendDueToDaily(daily, today) {
    const queued = new Set(daily.queue);
    const completed = new Set(daily.completed);
    let capacity =
      SCHEDULE_DAILY_LIMIT - queued.size - completed.size;

    if (capacity <= 0) {
      return false;
    }

    const candidates = state.schedule.words
      .filter(function (word) {
        return (
          word.dueDate <= today &&
          !queued.has(word.id) &&
          !completed.has(word.id)
        );
      })
      .sort(compareScheduleDue);

    if (!candidates.length) {
      return false;
    }

    candidates.slice(0, capacity).forEach(function (word) {
      daily.queue.push(word.id);
    });
    return true;
  }

  function ensureDailyPlan() {
    const today = todayKey();
    let daily = state.schedule.daily;

    if (!daily || daily.date !== today) {
      daily = buildDailyPlan(today);
      state.schedule.daily = daily;
      persistSchedule();
      return daily;
    }

    const pruned = pruneDaily(daily);
    daily = pruned.daily;
    state.schedule.daily = daily;

    if (appendDueToDaily(daily, today) || pruned.changed) {
      persistSchedule();
    }
    return daily;
  }

  function getNextScheduleInfo() {
    const today = todayKey();
    let nextDate = "";
    let count = 0;

    state.schedule.words.forEach(function (word) {
      if (word.dueDate <= today) {
        return;
      }
      if (!nextDate || word.dueDate < nextDate) {
        nextDate = word.dueDate;
        count = 1;
      } else if (word.dueDate === nextDate) {
        count += 1;
      }
    });

    return nextDate ? { date: nextDate, count: count } : null;
  }

  function checkScheduleDay() {
    const today = todayKey();
    if (today === lastScheduleDay) {
      return;
    }
    lastScheduleDay = today;
    state.schedule.flipped = false;
    ensureDailyPlan();
    updateScheduleBadge();
    if (state.view === "schedule") {
      renderSchedule({ focus: true });
    }
  }

  /* ==========================================================
     Elements and events
     ========================================================== */

  function cacheElements() {
    els = {
      modeButtons: Array.prototype.slice.call(document.querySelectorAll(".mode-switch button")),
      skinButtons: Array.prototype.slice.call(document.querySelectorAll(".skin-switch__btn")),
      syncOpen: document.getElementById("sync-open"),
      syncDot: document.querySelector(".sync-dot"),

      addForm: document.getElementById("add-form"),
      wordInput: document.getElementById("word-input"),
      translationInput: document.getElementById("translation-input"),
      detectBadge: document.getElementById("detect-badge"),

      searchInput: document.getElementById("search-input"),
      searchClear: document.getElementById("search-clear"),
      stats: document.getElementById("stats"),
      cards: document.getElementById("cards"),
      shuffleBtn: document.getElementById("shuffle-btn"),
      emptyState: document.getElementById("empty-state"),
      emptyTitle: document.getElementById("empty-title"),
      emptyText: document.getElementById("empty-text"),
      emptyAction: document.getElementById("empty-action"),

      viewTabs: Array.prototype.slice.call(
        document.querySelectorAll(".view-switch__tab")
      ),
      viewCards: document.getElementById("view-cards"),
      viewReview: document.getElementById("view-review"),
      reviewBadge: document.getElementById("review-badge"),
      reviewBar: document.getElementById("review-bar"),
      reviewStage: document.getElementById("review-stage"),
      reviewEmpty: document.getElementById("review-empty"),
      reviewEmptyAction: document.getElementById("review-empty-action"),
      reviewCount: document.getElementById("review-count"),
      reviewRemaining: document.getElementById("review-remaining"),
      reviewProgress: document.getElementById("review-progress"),
      reviewProgressBar: document.getElementById("review-progress-bar"),
      reviewRestart: document.getElementById("review-restart"),

      viewIntensive: document.getElementById("view-intensive"),
      intensiveHome: document.getElementById("intensive-home"),
      intensiveStart: document.getElementById("intensive-start"),
      intensiveHomeNote: document.getElementById("intensive-home-note"),
      intensiveSession: document.getElementById("intensive-session"),
      intensiveCount: document.getElementById("intensive-count"),
      intensiveMethod: document.getElementById("intensive-method"),
      intensiveProgress: document.getElementById("intensive-progress"),
      intensiveProgressBar: document.getElementById("intensive-progress-bar"),
      intensiveReset: document.getElementById("intensive-reset"),
      intensiveStage: document.getElementById("intensive-stage"),
      intensiveComplete: document.getElementById("intensive-complete"),
      intensiveCompleteText: document.getElementById("intensive-complete-text"),
      intensiveAgain: document.getElementById("intensive-again"),
      intensiveHomeBtn: document.getElementById("intensive-home-btn"),

      viewSchedule: document.getElementById("view-schedule"),
      scheduleBadge: document.getElementById("schedule-badge"),
      scheduleBar: document.getElementById("schedule-bar"),
      scheduleStage: document.getElementById("schedule-stage"),
      scheduleEmpty: document.getElementById("schedule-empty"),
      scheduleEmptyAction: document.getElementById("schedule-empty-action"),
      scheduleCount: document.getElementById("schedule-count"),
      scheduleRemaining: document.getElementById("schedule-remaining"),
      scheduleProgress: document.getElementById("schedule-progress"),
      scheduleProgressBar: document.getElementById("schedule-progress-bar"),
      scheduleManage: document.getElementById("schedule-manage"),
      scheduleManagePanel: document.getElementById("schedule-manage-panel"),
      scheduleManageClose: document.getElementById("schedule-manage-close"),
      scheduleStats: document.getElementById("schedule-stats"),
      scheduleForm: document.getElementById("schedule-form"),
      scheduleWord: document.getElementById("schedule-word"),
      scheduleTranslation: document.getElementById("schedule-translation"),
      scheduleSearch: document.getElementById("schedule-search"),
      scheduleList: document.getElementById("schedule-list"),
      scheduleMore: document.getElementById("schedule-more"),

      viewSmart: document.getElementById("view-smart"),
      smartBar: document.getElementById("smart-bar"),
      smartStage: document.getElementById("smart-stage"),
      smartEmpty: document.getElementById("smart-empty"),
      smartEmptyAction: document.getElementById("smart-empty-action"),
      smartCount: document.getElementById("smart-count"),
      smartSub: document.getElementById("smart-sub"),
      smartProgress: document.getElementById("smart-progress"),
      smartProgressBar: document.getElementById("smart-progress-bar"),
      smartModes: Array.prototype.slice.call(
        document.querySelectorAll("[data-smart-mode]")
      ),
      smartReset: document.getElementById("smart-reset"),

      viewArena: document.getElementById("view-arena"),
      arenaHud: document.getElementById("arena-hud"),
      arenaStage: document.getElementById("arena-stage"),
      arenaEmpty: document.getElementById("arena-empty"),
      arenaEmptyAction: document.getElementById("arena-empty-action"),
      arenaScore: document.getElementById("arena-score"),
      arenaCombo: document.getElementById("arena-combo"),
      arenaLives: document.getElementById("arena-lives"),
      arenaTimer: document.getElementById("arena-timer"),
      arenaTimerProgress: document.getElementById("arena-timer-progress"),
      arenaTimerBar: document.getElementById("arena-timer-bar"),

      viewGrammar: document.getElementById("view-grammar"),
      grammarTopicTitle: document.getElementById("grammar-topic-title"),
      grammarTopicMeta: document.getElementById("grammar-topic-meta"),
      grammarTopics: document.getElementById("grammar-topics"),
      grammarBlocks: Array.prototype.slice.call(
        document.querySelectorAll("[data-grammar-block]")
      ),
      grammarModes: Array.prototype.slice.call(
        document.querySelectorAll("[data-grammar-mode]")
      ),
      grammarMistakes: document.getElementById("grammar-mistakes"),
      grammarMistakesCount: document.getElementById("grammar-mistakes-count"),
      grammarCheatsheet: document.getElementById("grammar-cheatsheet"),
      grammarCheatsheetLabel: document.getElementById("grammar-cheatsheet-label"),
      grammarCheatsheetBody: document.getElementById("grammar-cheatsheet-body"),
      grammarTheoryBtn: document.getElementById("grammar-theory-btn"),
      grammarReset: document.getElementById("grammar-reset"),
      grammarStatStreak: document.getElementById("grammar-stat-streak"),
      grammarStatAccuracy: document.getElementById("grammar-stat-accuracy"),
      grammarStatErrors: document.getElementById("grammar-stat-errors"),
      grammarSessionLabel: document.getElementById("grammar-session-label"),
      grammarSessionMeta: document.getElementById("grammar-session-meta"),
      grammarProgress: document.getElementById("grammar-progress"),
      grammarProgressBar: document.getElementById("grammar-progress-bar"),
      grammarStage: document.getElementById("grammar-stage"),

      importOpen: document.getElementById("import-open"),
      exportBtn: document.getElementById("export-btn"),
      importJsonBtn: document.getElementById("import-json-btn"),
      clearAll: document.getElementById("clear-all"),
      jsonInput: document.getElementById("json-input"),

      importDialog: document.getElementById("import-dialog"),
      importText: document.getElementById("import-text"),
      importSubtitle: document.getElementById("import-subtitle"),
      importStepPaste: document.getElementById("import-step-paste"),
      importStepFill: document.getElementById("import-step-fill"),
      importList: document.getElementById("import-list"),
      importCount: document.getElementById("import-count"),
      importProgress: document.querySelector("#import-step-fill .progress"),
      importProgressBar: document.getElementById("import-progress-bar"),
      importBack: document.getElementById("import-back"),
      importParse: document.getElementById("import-parse"),
      importSave: document.getElementById("import-save"),

      syncDialog: document.getElementById("sync-dialog"),
      syncToken: document.getElementById("sync-token"),
      syncGist: document.getElementById("sync-gist"),
      syncStatus: document.getElementById("sync-status"),
      syncCreate: document.getElementById("sync-create"),
      syncPull: document.getElementById("sync-pull"),
      syncPush: document.getElementById("sync-push"),
      syncDisable: document.getElementById("sync-disable"),

      toasts: document.getElementById("toasts")
    };
  }

  function bindEvents() {
    els.modeButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setMode(button.dataset.mode);
      });
    });

    els.viewTabs.forEach(function (button) {
      button.addEventListener("click", function () {
        setView(button.dataset.view);
      });
    });
    document
      .querySelector(".view-switch")
      .addEventListener("keydown", handleViewTabsKeydown);

    els.shuffleBtn.addEventListener("click", shuffleDeck);
    els.reviewRestart.addEventListener("click", restartReview);
    els.reviewStage.addEventListener("click", handleReviewStageClick);
    els.reviewStage.addEventListener("keydown", handleReviewStageKeydown);
    els.reviewEmptyAction.addEventListener("click", function () {
      setView("cards");
      els.wordInput.focus();
      els.wordInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    els.scheduleManage.addEventListener("click", function () {
      setScheduleManage(!state.schedule.manageOpen);
    });
    els.scheduleManageClose.addEventListener("click", function () {
      setScheduleManage(false);
    });
    els.scheduleEmptyAction.addEventListener("click", function () {
      setScheduleManage(true);
      els.scheduleWord.focus();
    });
    els.scheduleForm.addEventListener("submit", handleScheduleAdd);
    els.scheduleSearch.addEventListener("input", function () {
      state.schedule.search = els.scheduleSearch.value;
      state.schedule.listLimit = 100;
      renderScheduleManage();
    });
    els.scheduleList.addEventListener("click", handleScheduleListClick);
    els.scheduleMore.addEventListener("click", function () {
      state.schedule.listLimit += 100;
      renderScheduleManage();
    });
    els.scheduleStage.addEventListener("click", handleScheduleStageClick);
    els.scheduleStage.addEventListener("keydown", handleScheduleStageKeydown);

    els.skinButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setSkin(button.dataset.skin);
      });
    });

    els.smartModes.forEach(function (button) {
      button.addEventListener("click", function () {
        setSmartMode(button.dataset.smartMode);
      });
    });
    els.smartReset.addEventListener("click", resetSmartProgress);
    els.smartStage.addEventListener("click", handleSmartClick);
    els.smartStage.addEventListener("submit", handleSmartSubmit);
    els.smartEmptyAction.addEventListener("click", function () {
      setView("cards");
      els.wordInput.focus();
      els.wordInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    els.arenaStage.addEventListener("click", handleArenaClick);
    els.arenaEmptyAction.addEventListener("click", function () {
      setView("cards");
      els.wordInput.focus();
      els.wordInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    els.grammarBlocks.forEach(function (button) {
      button.addEventListener("click", function () {
        setGrammarBlock(button.dataset.grammarBlock);
      });
    });
    els.grammarModes.forEach(function (button) {
      button.addEventListener("click", function () {
        setGrammarMode(button.dataset.grammarMode);
      });
    });
    els.grammarMistakes.addEventListener("change", function () {
      setGrammarMistakes(els.grammarMistakes.checked);
    });
    els.grammarReset.addEventListener("click", resetGrammarProgress);
    els.grammarTheoryBtn.addEventListener("click", function () {
      setGrammarTheory(true);
    });
    els.grammarStage.addEventListener("click", handleGrammarClick);
    els.grammarStage.addEventListener("submit", handleGrammarSubmit);

    els.intensiveStart.addEventListener("click", startIntensive);
    els.intensiveReset.addEventListener("click", function () {
      resetIntensive();
    });
    els.intensiveAgain.addEventListener("click", startIntensive);
    els.intensiveHomeBtn.addEventListener("click", function () {
      resetIntensive();
    });
    els.intensiveStage.addEventListener("click", handleIntensiveStageClick);
    els.intensiveStage.addEventListener("keydown", handleIntensiveStageKeydown);
    els.intensiveStage.addEventListener("input", handleIntensiveStageInput);

    els.wordInput.addEventListener("input", updateDetection);
    els.addForm.addEventListener("submit", handleAdd);

    els.searchInput.addEventListener("input", function () {
      state.query = els.searchInput.value;
      els.searchClear.hidden = !state.query.trim();
      render();
    });

    els.searchClear.addEventListener("click", function () {
      clearSearch();
      els.searchInput.focus();
    });

    els.cards.addEventListener("click", handleCardsClick);
    els.cards.addEventListener("keydown", handleCardsKeydown);
    els.emptyAction.addEventListener("click", handleEmptyAction);

    els.importOpen.addEventListener("click", openImport);
    els.importParse.addEventListener("click", parseImport);
    els.importBack.addEventListener("click", function () {
      showImportStep(1);
    });
    els.importSave.addEventListener("click", saveImport);
    els.importList.addEventListener("input", handleImportInput);
    els.importList.addEventListener("click", handleImportListClick);
    els.importList.addEventListener("keydown", handleImportListKeydown);
    els.importDialog.addEventListener("close", resetImport);

    els.exportBtn.addEventListener("click", exportJson);
    els.importJsonBtn.addEventListener("click", function () {
      els.jsonInput.click();
    });
    els.jsonInput.addEventListener("change", importJsonFile);
    els.clearAll.addEventListener("click", clearAllWords);

    els.syncOpen.addEventListener("click", openSyncDialog);
    els.syncCreate.addEventListener("click", createSyncGist);
    els.syncPull.addEventListener("click", pullFromGist);
    els.syncPush.addEventListener("click", function () {
      syncPush(false);
    });
    els.syncDisable.addEventListener("click", disableSync);

    document.querySelectorAll("[data-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        const dialog = button.closest("dialog");
        if (dialog) {
          dialog.close();
        }
      });
    });

    [els.importDialog, els.syncDialog].forEach(function (dialog) {
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
          dialog.close();
        }
      });
    });

    window.addEventListener("online", function () {
      if (state.sync.enabled && hasSyncCredentials()) {
        autoSync();
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        pauseArena();
        if (schedulePushTimer) {
          window.clearTimeout(schedulePushTimer);
          schedulePushTimer = null;
          syncPush(true);
        }
        return;
      }
      if (state.view === "arena") {
        resumeArena();
      }
      if (state.sync.enabled && hasSyncCredentials()) {
        autoSync();
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.newValue === null) {
        return;
      }

      if (event.key === KEYS.settings) {
        try {
          const settings = JSON.parse(event.newValue);
          if (settings.mode === "en" || settings.mode === "ru") {
            state.mode = settings.mode;
            renderMode();
          }
          if (SKINS.indexOf(settings.skin) !== -1) {
            state.skin = settings.skin;
            applySkin();
          } else if (settings.skin) {
            state.skin = "classic";
            applySkin();
            saveSettings();
          }
          render();
        } catch (error) {
          console.warn("Не удалось обновить настройки из другой вкладки:", error);
        }
        return;
      }

      if (event.key === KEYS.schedule) {
        try {
          loadScheduleState(event.newValue);
          render();
          if (state.view === "schedule") {
            renderSchedule();
          }
        } catch (error) {
          console.warn("Не удалось обновить расписание из другой вкладки:", error);
        }
        return;
      }

      if (event.key === KEYS.memory) {
        loadMemoryState(event.newValue);
        if (state.view === "smart") {
          renderSmart();
        }
        return;
      }

      if (event.key === KEYS.arena) {
        loadArenaState(event.newValue);
        if (state.view === "arena" && state.arena.phase !== "playing") {
          renderArena();
        }
        return;
      }

      if (event.key === KEYS.grammar) {
        loadGrammarState(event.newValue);
        if (state.view === "grammar") {
          renderGrammar();
        }
        return;
      }

      if (event.key !== KEYS.words) {
        return;
      }

      try {
        state.words = normalizeWordList(JSON.parse(event.newValue));
        state.flipped.clear();
        pruneMemory();

        const metaRaw = storageGet(KEYS.meta);
        if (metaRaw) {
          const meta = JSON.parse(metaRaw);
          state.updatedAt = Number(meta.updatedAt) || state.updatedAt;
        }

        render();
        updateSyncStatus();
      } catch (error) {
        console.warn("Не удалось обновить слова из другой вкладки:", error);
      }
    });
  }

  /* ==========================================================
     Theme and mode
     ========================================================== */

  function setMode(mode) {
    if ((mode !== "en" && mode !== "ru") || state.mode === mode) {
      return;
    }
    state.mode = mode;
    state.flipped.clear();
    state.review.flipped = false;
    state.schedule.flipped = false;
    saveSettings();
    renderMode();
    render();
  }

  function renderMode() {
    els.modeButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
    });
  }

  function setSkin(skin) {
    if (SKINS.indexOf(skin) === -1 || state.skin === skin) {
      return;
    }
    state.skin = skin;
    applySkin();
    saveSettings();
    // Перерисовываем активный вид: у скинов разная плотность теней/скруглений.
    if (state.view === "smart") {
      renderSmart();
    } else if (state.view === "arena") {
      renderArena();
    } else if (state.view === "grammar") {
      renderGrammar();
    }
  }

  function applySkin() {
    const skin = SKINS.indexOf(state.skin) === -1 ? "classic" : state.skin;
    const root = document.documentElement;
    root.setAttribute("data-skin", skin);

    els.skinButtons.forEach(function (button) {
      const active = button.dataset.skin === skin;
      button.setAttribute("aria-pressed", String(active));
    });

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      const colors = {
        classic: "#0a0c13",
        neon: "#050914",
        terminal: "#050805"
      };
      themeColor.setAttribute("content", colors[skin] || colors.classic);
    }
  }

  /* ==========================================================
     Views, shuffle and review session
     ========================================================== */

  function renderViews() {
    els.viewCards.hidden = state.view !== "cards";
    els.viewReview.hidden = state.view !== "review";
    els.viewIntensive.hidden = state.view !== "intensive";
    els.viewSchedule.hidden = state.view !== "schedule";
    els.viewSmart.hidden = state.view !== "smart";
    els.viewArena.hidden = state.view !== "arena";
    els.viewGrammar.hidden = state.view !== "grammar";

    els.viewTabs.forEach(function (button) {
      const selected = button.dataset.view === state.view;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
  }

  function setView(view) {
    if (["cards", "review", "intensive", "schedule", "smart", "arena", "grammar"].indexOf(view) === -1) {
      return;
    }

    if (state.view === "arena" && view !== "arena") {
      pauseArena();
    }

    // Уход с вкладки «Интенсив» всегда прерывает текущую сессию:
    // при возврате пользователь увидит главный экран.
    if (state.view === "intensive" && view !== "intensive") {
      resetIntensive({ silent: true });
    }

    state.view = view;
    renderViews();

    if (view === "review") {
      ensureReviewStarted();
      reconcileReview();
      renderReview();
    } else if (view === "intensive") {
      renderIntensive();
    } else if (view === "schedule") {
      state.schedule.flipped = false;
      renderSchedule();
    } else if (view === "smart") {
      renderSmart();
    } else if (view === "arena") {
      renderArena();
      resumeArena();
    } else if (view === "grammar") {
      renderGrammar();
    }
  }

  function handleViewTabsKeydown(event) {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (keys.indexOf(event.key) === -1) {
      return;
    }

    const tabs = els.viewTabs;
    const current = tabs.indexOf(document.activeElement);
    if (current === -1) {
      return;
    }

    event.preventDefault();
    let next = current;
    if (event.key === "ArrowRight") {
      next = (current + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      next = (current - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else {
      next = tabs.length - 1;
    }

    setView(tabs[next].dataset.view);
    tabs[next].focus();
  }

  function shuffleArray(list) {
    const result = list.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const temporary = result[index];
      result[index] = result[randomIndex];
      result[randomIndex] = temporary;
    }
    return result;
  }

  function shuffleDeck() {
    if (state.words.length < 2) {
      toast("Недостаточно карточек для перемешивания", "info");
      return;
    }

    state.words = shuffleArray(state.words);
    state.flipped.clear();
    // Порядок колоды — часть синхронизируемых данных, поэтому обновляем
    // updatedAt и ставим отправку в gist, а не просто пишем localStorage.
    saveWords();
    render();
    toast("Карточки перемешаны", "info");
  }

  function ensureReviewStarted() {
    if (state.review.started) {
      return;
    }

    const deckIds = state.words.map(function (word) {
      return word.id;
    });
    const queue = shuffleArray(deckIds);

    // Страховка: очередь повторения не должна совпадать с порядком колоды,
    // даже если случайное перемешивание вернуло исходный порядок.
    const deckOrder =
      queue.length === deckIds.length &&
      queue.every(function (id, index) {
        return id === deckIds[index];
      });
    if (deckOrder && queue.length > 1) {
      queue.push(queue.shift());
    }

    state.review.started = true;
    state.review.queue = queue;
    state.review.learned = new Set();
    state.review.firstTry = new Set();
    state.review.attempted = new Set();
    state.review.flipped = false;
    state.review.summary = null;
    state.review.summarySaved = false;
  }

  function reconcileReview() {
    const review = state.review;
    if (!review.started) {
      return;
    }

    const deckIds = state.words.map(function (word) {
      return word.id;
    });
    const deckSet = new Set(deckIds);
    const queued = new Set(review.queue);

    const filtered = review.queue.filter(function (id) {
      return deckSet.has(id);
    });
    if (filtered.length !== review.queue.length) {
      review.queue = filtered;

      // Удалённые слова не должны оставаться в уже показанных итогах сессии.
      if (review.summary) {
        const live = new Set(
          state.words.map(function (word) {
            return pairKey(word.english, word.russian);
          })
        );
        review.summary = review.summary.filter(function (item) {
          return live.has(item.key);
        });
      }
    }

    Array.from(review.learned).forEach(function (id) {
      if (!deckSet.has(id)) {
        review.learned.delete(id);
      }
    });

    Array.from(review.firstTry).forEach(function (id) {
      if (!deckSet.has(id)) {
        review.firstTry.delete(id);
      }
    });

    Array.from(review.attempted).forEach(function (id) {
      if (!deckSet.has(id)) {
        review.attempted.delete(id);
      }
    });

    const additions = deckIds.filter(function (id) {
      return !queued.has(id);
    });
    if (additions.length) {
      // Новые слова (например, после загрузки с GitHub) встают в конец
      // невыученных, но до первой выученной карточки и в случайном порядке.
      const boundary = review.queue.findIndex(function (id) {
        return review.learned.has(id);
      });
      const insertAt = boundary === -1 ? review.queue.length : boundary;
      review.queue.splice.apply(
        review.queue,
        [insertAt, 0].concat(shuffleArray(additions))
      );
    }
  }

  function updateReviewBadge() {
    if (!els.reviewBadge) {
      return;
    }

    const remaining = state.review.started
      ? Math.max(0, state.review.queue.length - state.review.learned.size)
      : 0;

    if (state.review.started && remaining > 0) {
      els.reviewBadge.hidden = false;
      els.reviewBadge.textContent = String(remaining);
    } else {
      els.reviewBadge.hidden = true;
      els.reviewBadge.textContent = "";
    }
  }

  function renderReview(options) {
    const opts = options || {};
    ensureReviewStarted();
    const review = state.review;

    const total = review.queue.length;
    const learned = review.learned.size;
    const remaining = Math.max(0, total - learned);
    const percent = total ? Math.round((learned / total) * 100) : 0;

    els.reviewCount.textContent = "Выучено: " + learned + " из " + total;
    els.reviewRemaining.textContent = remaining
      ? "Осталось: " + remaining + " " + wordPlural(remaining)
      : "Готово";
    els.reviewProgressBar.style.width = percent + "%";
    els.reviewProgress.setAttribute("aria-valuenow", String(percent));

    if (!state.words.length) {
      els.reviewBar.hidden = true;
      els.reviewStage.hidden = true;
      els.reviewStage.replaceChildren();
      els.reviewEmpty.hidden = false;
      updateReviewBadge();
      return;
    }

    els.reviewEmpty.hidden = true;
    els.reviewBar.hidden = false;
    els.reviewStage.hidden = false;

    if (!remaining) {
      if (!review.summarySaved) {
        review.summary = buildFirstTrySummary();
        review.summarySaved = true;
      }
      renderReviewDone(total);
      if (opts.focus) {
        const restart = els.reviewStage.querySelector(
          '[data-review-action="restart"]'
        );
        if (restart) {
          restart.focus({ preventScroll: true });
        }
      }
    } else {
      if (review.summarySaved) {
        review.summary = null;
        review.summarySaved = false;
      }
      renderReviewCard();
      if (opts.focus) {
        const card = els.reviewStage.querySelector(".card--review");
        if (card) {
          card.focus({ preventScroll: true });
        }
      }
    }

    updateReviewBadge();
  }

  function renderReviewCard() {
    const id = state.review.queue[0];
    const word = state.words.find(function (item) {
      return item.id === id;
    });

    if (!word) {
      state.review.queue.shift();
      renderReview();
      return;
    }

    const promptLang = state.mode;
    const answerLang = state.mode === "en" ? "ru" : "en";
    const prompt = promptLang === "en" ? word.english : word.russian;
    const answer = answerLang === "en" ? word.english : word.russian;
    const isFlipped = state.review.flipped;

    const card = document.createElement("article");
    card.className = "card card--review" + (isFlipped ? " is-flipped" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", String(isFlipped));
    card.setAttribute(
      "aria-label",
      prompt + ". " + (isFlipped ? "Перевод показан" : "Показать перевод")
    );

    const inner = document.createElement("div");
    inner.className = "card__inner";

    const front = createCardFace(
      "front",
      promptLang.toUpperCase(),
      prompt,
      "Нажмите, чтобы увидеть перевод"
    );
    const back = createCardFace(
      "back",
      answerLang.toUpperCase(),
      answer,
      "Нажмите, чтобы скрыть перевод"
    );

    setFaceHidden(front, isFlipped);
    setFaceHidden(back, !isFlipped);

    inner.append(front, back);
    card.append(inner);

    const cardWrap = document.createElement("div");
    cardWrap.className = "review-card";
    cardWrap.append(card);

    const actions = document.createElement("div");
    actions.className = "review-actions";
    actions.hidden = !isFlipped;
    actions.append(createReviewButton("forgot"), createReviewButton("known"));

    els.reviewStage.replaceChildren(cardWrap, actions);
  }

  function createReviewButton(kind) {
    const known = kind === "known";

    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "btn review-action " +
      (known ? "review-action--known" : "review-action--forgot");
    button.dataset.reviewAction = kind;
    button.setAttribute("aria-label", known ? "Знаю" : "Не знаю / Забыл");

    const icon = document.createElement("span");
    icon.className = "review-action__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = known ? "✓" : "✕";

    const label = document.createElement("span");
    label.textContent = known ? "Знаю" : "Не знаю";

    button.append(icon, label);
    return button;
  }

  function renderReviewDone(total) {
    const panel = document.createElement("div");
    panel.className = "review-done";
    panel.setAttribute("role", "status");

    const icon = document.createElement("div");
    icon.className = "review-done__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "✓";

    const title = document.createElement("h2");
    title.textContent = "Все слова повторены!";

    const text = document.createElement("p");
    text.textContent = total
      ? "Выучено " +
        total +
        " " +
        wordPlural(total) +
        ". Отличная работа — можно пройти колоду ещё раз."
      : "Добавьте слова, чтобы начать повторение.";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn--primary";
    button.dataset.reviewAction = "restart";
    button.textContent = "Перезапуск";

    panel.append(icon, title, text);

    if (state.review.summary) {
      panel.append(createFirstTrySection(state.review.summary));
    }

    panel.append(button);
    els.reviewStage.replaceChildren(panel);
  }

  function buildFirstTrySummary() {
    const review = state.review;
    const items = [];

    review.firstTry.forEach(function (id) {
      const word = state.words.find(function (item) {
        return item.id === id;
      });
      if (!word) {
        return;
      }
      items.push({
        key: pairKey(word.english, word.russian),
        label: word.english + " — " + word.russian
      });
    });

    items.sort(function (left, right) {
      return left.label.localeCompare(right.label, "ru", { sensitivity: "base" });
    });

    return items;
  }

  function createFirstTrySection(items) {
    const section = document.createElement("div");
    section.className = "review-summary";

    const title = document.createElement("p");
    title.className = "review-summary__title";
    title.textContent =
      "С первого раза: " + items.length + " " + wordPlural(items.length);

    const hint = document.createElement("p");
    hint.className = "review-summary__hint";
    hint.textContent = items.length
      ? "Эти слова вы ответили правильно с первой попытки."
      : "В этой сессии не было слов, отвеченных правильно с первой попытки.";

    section.append(title, hint);

    if (items.length) {
      const list = document.createElement("ul");
      list.className = "review-words";

      items.forEach(function (item) {
        const entry = document.createElement("li");
        entry.className = "review-word";
        entry.textContent = item.label;
        list.append(entry);
      });

      section.append(list);
    }

    return section;
  }

  function toggleReviewFlip() {
    const card = els.reviewStage.querySelector(".card--review");
    if (!card) {
      return;
    }

    const isFlipped = !state.review.flipped;
    state.review.flipped = isFlipped;

    card.classList.toggle("is-flipped", isFlipped);
    card.setAttribute("aria-pressed", String(isFlipped));

    const front = card.querySelector(".card__face--front");
    const back = card.querySelector(".card__face--back");
    if (front) {
      setFaceHidden(front, isFlipped);
    }
    if (back) {
      setFaceHidden(back, !isFlipped);
    }

    const word = state.words.find(function (item) {
      return item.id === state.review.queue[0];
    });
    if (word) {
      const prompt = state.mode === "en" ? word.english : word.russian;
      card.setAttribute(
        "aria-label",
        prompt + ". " + (isFlipped ? "Перевод показан" : "Показать перевод")
      );
    }

    const actions = els.reviewStage.querySelector(".review-actions");
    if (actions) {
      actions.hidden = !isFlipped;
    }
  }

  function handleReviewStageClick(event) {
    const action = event.target.closest("[data-review-action]");
    if (action) {
      const value = action.dataset.reviewAction;
      if (value === "known") {
        answerReview(true);
      } else if (value === "forgot") {
        answerReview(false);
      } else if (value === "restart") {
        restartReview();
      }
      return;
    }

    if (event.target.closest(".card--review")) {
      toggleReviewFlip();
    }
  }

  function handleReviewStageKeydown(event) {
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") {
      return;
    }
    if (
      event.target.closest("[data-review-action]") ||
      event.target.closest(".speak-btn")
    ) {
      return;
    }

    const card = event.target.closest(".card--review");
    if (!card) {
      return;
    }

    event.preventDefault();
    toggleReviewFlip();
  }

  function answerReview(known) {
    const review = state.review;
    if (!review.started || !review.queue.length) {
      return;
    }

    const id = review.queue.shift();
    if (!id) {
      return;
    }

    // «С первого раза» — только если самый первый ответ по карточке был
    // «Знаю». Последующие повторы уже не считаются.
    const firstAttempt = !review.attempted.has(id);
    review.attempted.add(id);

    if (known) {
      if (firstAttempt) {
        review.firstTry.add(id);
      }
      review.learned.add(id);
      review.queue.push(id);
    } else {
      review.learned.delete(id);
      // Первая выученная карточка — граница, за которую нельзя вставлять.
      const boundary = review.queue.findIndex(function (item) {
        return review.learned.has(item);
      });
      const unlearned = boundary === -1 ? review.queue.length : boundary;
      review.queue.splice(pickReinsertionIndex(unlearned), 0, id);
    }

    review.flipped = false;
    renderReview({ focus: true });
  }

  function pickReinsertionIndex(unlearnedCount) {
    if (unlearnedCount <= 0) {
      return 0;
    }

    // Мало невыученных — выбираем позицию внутри всего оставшегося отрезка.
    if (unlearnedCount < 30) {
      return 1 + Math.floor(Math.random() * unlearnedCount);
    }

    // Иначе возвращаем карточку на 10–30-е место, но до первой выученной.
    return 9 + Math.floor(Math.random() * 21);
  }

  function restartReview() {
    state.review.started = true;
    state.review.queue = shuffleArray(
      state.words.map(function (word) {
        return word.id;
      })
    );
    state.review.learned = new Set();
    state.review.firstTry = new Set();
    state.review.attempted = new Set();
    state.review.flipped = false;
    state.review.summary = null;
    state.review.summarySaved = false;

    if (!state.words.length) {
      renderReview();
      return;
    }

    renderReview({ focus: true });
    toast("Колода перемешана — начинаем заново", "info");
  }

  /* ==========================================================
     Schedule view
     ========================================================== */

  function renderSchedule(options) {
    const opts = options || {};
    const daily = ensureDailyPlan();
    const done = daily.completed.length;
    const total = done + daily.queue.length;
    const remaining = daily.queue.length;
    const percent = total ? Math.round((done / total) * 100) : 0;

    els.scheduleCount.textContent = "Сегодня: " + done + " из " + total;
    els.scheduleRemaining.textContent = remaining
      ? "Осталось: " + remaining + " " + wordPlural(remaining)
      : "Готово";
    els.scheduleProgressBar.style.width = percent + "%";
    els.scheduleProgress.setAttribute("aria-valuenow", String(percent));
    els.scheduleManage.textContent = "Слова (" + state.schedule.words.length + ")";

    if (!state.schedule.words.length) {
      els.scheduleBar.hidden = true;
      els.scheduleStage.hidden = true;
      els.scheduleStage.replaceChildren();
      els.scheduleEmpty.hidden = false;
      updateScheduleBadge();
      if (state.schedule.manageOpen) {
        renderScheduleManage();
      }
      return;
    }

    els.scheduleEmpty.hidden = true;
    els.scheduleBar.hidden = false;
    els.scheduleStage.hidden = false;

    if (!remaining) {
      renderScheduleDone(total);
      if (opts.focus) {
        const action = els.scheduleStage.querySelector("[data-schedule-action]");
        if (action) {
          action.focus({ preventScroll: true });
        }
      }
    } else {
      renderScheduleCard();
      if (opts.focus) {
        const card = els.scheduleStage.querySelector(".card--review");
        if (card) {
          card.focus({ preventScroll: true });
        }
      }
    }

    updateScheduleBadge();
    if (state.schedule.manageOpen) {
      renderScheduleManage();
    }
  }

  function updateScheduleBadge() {
    if (!els.scheduleBadge) {
      return;
    }
    const daily = state.schedule.daily;
    const remaining =
      daily && daily.date === todayKey() ? daily.queue.length : 0;

    if (remaining > 0) {
      els.scheduleBadge.hidden = false;
      els.scheduleBadge.textContent = String(remaining);
    } else {
      els.scheduleBadge.hidden = true;
      els.scheduleBadge.textContent = "";
    }
  }

  function renderScheduleCard() {
    const id = state.schedule.daily.queue[0];
    const word = findScheduleWord(id);
    if (!word) {
      state.schedule.daily.queue.shift();
      renderSchedule();
      return;
    }

    const promptLang = state.mode;
    const answerLang = state.mode === "en" ? "ru" : "en";
    const prompt = promptLang === "en" ? word.english : word.russian;
    const answer = answerLang === "en" ? word.english : word.russian;
    const isFlipped = state.schedule.flipped;

    const card = document.createElement("article");
    card.className = "card card--review" + (isFlipped ? " is-flipped" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", String(isFlipped));
    card.setAttribute(
      "aria-label",
      prompt + ". " + (isFlipped ? "Перевод показан" : "Показать перевод")
    );

    const inner = document.createElement("div");
    inner.className = "card__inner";

    const front = createCardFace(
      "front",
      promptLang.toUpperCase(),
      prompt,
      "Нажмите, чтобы увидеть перевод"
    );
    const back = createCardFace(
      "back",
      answerLang.toUpperCase(),
      answer,
      "Нажмите, чтобы скрыть перевод"
    );

    setFaceHidden(front, isFlipped);
    setFaceHidden(back, !isFlipped);

    inner.append(front, back);
    card.append(inner);

    const cardWrap = document.createElement("div");
    cardWrap.className = "review-card";
    cardWrap.append(card);

    const actions = document.createElement("div");
    actions.className = "review-actions";
    actions.hidden = !isFlipped;
    actions.append(
      createScheduleButton("forgot"),
      createScheduleButton("known")
    );

    els.scheduleStage.replaceChildren(cardWrap, actions);
  }

  function createScheduleButton(kind) {
    const known = kind === "known";

    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "btn review-action " +
      (known ? "review-action--known" : "review-action--forgot");
    button.dataset.scheduleAction = kind;
    button.setAttribute("aria-label", known ? "Знаю" : "Не знаю / Забыл");

    const icon = document.createElement("span");
    icon.className = "review-action__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = known ? "✓" : "✕";

    const label = document.createElement("span");
    label.textContent = known ? "Знаю" : "Не знаю";

    button.append(icon, label);
    return button;
  }

  function renderScheduleDone(total) {
    const panel = document.createElement("div");
    panel.className = "review-done";
    panel.setAttribute("role", "status");

    const icon = document.createElement("div");
    icon.className = "review-done__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "✓";

    const title = document.createElement("h2");
    title.textContent = total ? "На сегодня всё!" : "Сегодня повторений нет";

    const text = document.createElement("p");
    if (total) {
      text.textContent =
        "Повторено " +
        total +
        " " +
        wordPlural(total) +
        ". Прогресс сохранён.";
    } else {
      text.textContent = "Загляните позже — слова появятся по расписанию.";
    }

    const next = getNextScheduleInfo();
    if (next) {
      text.textContent +=
        " Следующее повторение: " +
        formatDay(next.date) +
        " — " +
        next.count +
        " " +
        wordPlural(next.count) +
        ".";
    }

    const note = document.createElement("p");
    note.className = "schedule-done__note";
    note.textContent =
      "Лимит — " +
      SCHEDULE_DAILY_LIMIT +
      " слов в день, просроченные переносятся на следующие дни.";

    const actions = document.createElement("div");
    actions.className = "schedule-done__actions";

    const manage = document.createElement("button");
    manage.type = "button";
    manage.className = "btn btn--ghost";
    manage.dataset.scheduleAction = "manage";
    manage.textContent = "Слова в расписании";

    const cards = document.createElement("button");
    cards.type = "button";
    cards.className = "btn btn--primary";
    cards.dataset.scheduleAction = "cards";
    cards.textContent = "К карточкам";

    actions.append(manage, cards);
    panel.append(icon, title, text, note, actions);
    els.scheduleStage.replaceChildren(panel);
  }

  function toggleScheduleFlip() {
    const card = els.scheduleStage.querySelector(".card--review");
    if (!card) {
      return;
    }

    const isFlipped = !state.schedule.flipped;
    state.schedule.flipped = isFlipped;

    card.classList.toggle("is-flipped", isFlipped);
    card.setAttribute("aria-pressed", String(isFlipped));

    const front = card.querySelector(".card__face--front");
    const back = card.querySelector(".card__face--back");
    if (front) {
      setFaceHidden(front, isFlipped);
    }
    if (back) {
      setFaceHidden(back, !isFlipped);
    }

    const word = findScheduleWord(state.schedule.daily.queue[0]);
    if (word) {
      const prompt = state.mode === "en" ? word.english : word.russian;
      card.setAttribute(
        "aria-label",
        prompt + ". " + (isFlipped ? "Перевод показан" : "Показать перевод")
      );
    }

    const actions = els.scheduleStage.querySelector(".review-actions");
    if (actions) {
      actions.hidden = !isFlipped;
    }
  }

  function handleScheduleStageClick(event) {
    const action = event.target.closest("[data-schedule-action]");
    if (action) {
      const value = action.dataset.scheduleAction;
      if (value === "known") {
        answerSchedule(true);
      } else if (value === "forgot") {
        answerSchedule(false);
      } else if (value === "manage") {
        setScheduleManage(true);
      } else if (value === "cards") {
        setView("cards");
      }
      return;
    }

    if (event.target.closest(".card--review")) {
      toggleScheduleFlip();
    }
  }

  function handleScheduleStageKeydown(event) {
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") {
      return;
    }
    if (
      event.target.closest("[data-schedule-action]") ||
      event.target.closest(".speak-btn")
    ) {
      return;
    }

    const card = event.target.closest(".card--review");
    if (!card) {
      return;
    }

    event.preventDefault();
    toggleScheduleFlip();
  }

  function answerSchedule(known) {
    const daily = state.schedule.daily;
    if (!daily || !daily.queue.length) {
      return;
    }

    const id = daily.queue.shift();
    const word = findScheduleWord(id);
    if (!word) {
      renderSchedule();
      return;
    }

    const today = todayKey();

    if (known) {
      word.step = Math.min(word.step + 1, SCHEDULE_MAX_STEP);
      word.interval = SCHEDULE_INTERVALS[word.step];
    } else {
      word.step = Math.max(0, word.step - 1);
      word.interval = Math.max(0, Math.floor(word.interval / 2));
    }

    word.dueDate = addDaysToKey(today, word.interval);
    word.lastReviewedOn = today;
    word.lastResult = known ? "known" : "forgot";
    word.updatedAt = Date.now();

    // «Не знаю» снижает уровень, но слово считается пройденным на сегодня
    // и не возвращается в текущую очередь даже при минимальном интервале.
    if (daily.completed.indexOf(id) === -1) {
      daily.completed.push(id);
    }

    state.schedule.flipped = false;
    saveSchedule();
    renderSchedule({ focus: true });

    if (!daily.queue.length) {
      toast("На сегодня всё — расписание сохранено", "success");
    }
  }

  function setScheduleManage(open) {
    state.schedule.manageOpen = Boolean(open);
    els.scheduleManage.setAttribute(
      "aria-expanded",
      String(state.schedule.manageOpen)
    );
    els.scheduleManagePanel.hidden = !state.schedule.manageOpen;

    if (state.schedule.manageOpen) {
      renderScheduleManage();
    }
  }

  function getScheduleDueLabel(word) {
    const today = todayKey();
    if (word.dueDate < today) {
      return "просрочено";
    }
    if (word.dueDate === today) {
      return "сегодня";
    }
    if (word.dueDate === addDaysToKey(today, 1)) {
      return "завтра";
    }
    return formatDay(word.dueDate);
  }

  function getFilteredScheduleWords() {
    const query = normalize(state.schedule.search);
    return state.schedule.words
      .filter(function (word) {
        if (!query) {
          return true;
        }
        return (
          normalize(word.english).indexOf(query) !== -1 ||
          normalize(word.russian).indexOf(query) !== -1
        );
      })
      .sort(compareScheduleDue);
  }

  function renderScheduleManage() {
    const total = state.schedule.words.length;
    const daily = state.schedule.daily;
    const remaining = daily && daily.date === todayKey() ? daily.queue.length : 0;
    els.scheduleStats.textContent =
      "Всего: " + total + " " + wordPlural(total) + " · осталось сегодня: " + remaining;

    const filtered = getFilteredScheduleWords();
    const visible = filtered.slice(0, state.schedule.listLimit);
    const fragment = document.createDocumentFragment();

    if (!visible.length) {
      const empty = document.createElement("li");
      empty.className = "schedule-item schedule-item--empty";
      empty.textContent = total
        ? "Ничего не найдено по запросу «" + state.schedule.search.trim() + "»."
        : "Пока пусто. Добавьте первое слово.";
      fragment.append(empty);
    } else {
      visible.forEach(function (word) {
        const today = todayKey();
        const item = document.createElement("li");
        item.className = "schedule-item";

        const text = document.createElement("div");
        text.className = "schedule-item__text";

        const pair = document.createElement("span");
        pair.className = "schedule-item__pair";
        pair.textContent = word.english + " — " + word.russian;

        const meta = document.createElement("span");
        meta.className = "schedule-item__meta";
        meta.textContent =
          "Ступень " +
          (word.step + 1) +
          " из " +
          (SCHEDULE_MAX_STEP + 1) +
          " · " +
          getScheduleDueLabel(word);
        if (word.dueDate <= today) {
          meta.classList.add("is-due");
        }

        text.append(pair, meta);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "schedule-item__delete";
        remove.dataset.scheduleId = word.id;
        remove.setAttribute(
          "aria-label",
          "Удалить слово " + word.english + " из расписания"
        );
        remove.title = "Удалить из расписания";
        remove.textContent = "×";

        item.append(text, remove);
        fragment.append(item);
      });
    }

    els.scheduleList.replaceChildren(fragment);
    els.scheduleMore.hidden = filtered.length <= state.schedule.listLimit;
  }

  function handleScheduleListClick(event) {
    const button = event.target.closest("[data-schedule-id]");
    if (!button) {
      return;
    }
    deleteScheduleWord(button.dataset.scheduleId);
  }

  function handleScheduleAdd(event) {
    event.preventDefault();

    const first = cleanText(els.scheduleWord.value);
    const second = cleanText(els.scheduleTranslation.value);

    if (!first || !second) {
      toast("Заполните слово и перевод", "error");
      (first ? els.scheduleTranslation : els.scheduleWord).focus();
      return;
    }

    const info = detectInfo(first);
    if (!info.lang) {
      toast("Введите слово буквами", "error");
      els.scheduleWord.focus();
      return;
    }

    if (normalize(first) === normalize(second)) {
      toast("Слово и перевод не должны совпадать", "error");
      els.scheduleTranslation.focus();
      return;
    }

    const translationInfo = detectInfo(second);
    if (!translationInfo.lang) {
      toast("Перевод должен содержать буквы", "error");
      els.scheduleTranslation.focus();
      return;
    }

    if (translationInfo.lang === info.lang) {
      toast(
        "Перевод должен быть на " +
          (info.lang === "ru" ? "английском" : "русском") +
          " языке",
        "error"
      );
      els.scheduleTranslation.focus();
      return;
    }

    const english = info.lang === "ru" ? second : first;
    const russian = info.lang === "ru" ? first : second;

    if (
      state.schedule.words.some(function (word) {
        return scheduleKey(word.english, word.russian) === scheduleKey(english, russian);
      })
    ) {
      toast("Такое слово уже есть в расписании", "error");
      els.scheduleWord.focus();
      els.scheduleWord.select();
      return;
    }

    const added = addWordsToSchedule(
      [{ english: english, russian: russian }],
      { save: false }
    );
    if (!added) {
      toast("Не удалось добавить слово", "error");
      return;
    }

    saveSchedule();
    renderSchedule();
    els.scheduleForm.reset();
    els.scheduleWord.focus();
    toast("Слово добавлено в расписание", "success");
  }

  function deleteScheduleWord(id) {
    const word = findScheduleWord(id);
    if (!word) {
      return;
    }

    const approved = window.confirm(
      "Удалить «" + word.english + " — " + word.russian + "» из расписания?"
    );
    if (!approved) {
      return;
    }

    state.schedule.words = state.schedule.words.filter(function (item) {
      return item.id !== id;
    });

    if (state.schedule.daily) {
      state.schedule.daily.queue = state.schedule.daily.queue.filter(function (item) {
        return item !== id;
      });
      state.schedule.daily.completed = state.schedule.daily.completed.filter(function (item) {
        return item !== id;
      });
    }

    state.schedule.flipped = false;
    saveSchedule();
    renderSchedule();
    toast("Слово удалено из расписания", "info");
  }

  /* ==========================================================
     Add word
     ========================================================== */

  function updateDetection() {
    const value = els.wordInput.value.trim();
    if (!value) {
      els.detectBadge.hidden = true;
      els.detectBadge.className = "detect-badge";
      els.detectBadge.textContent = "";
      return;
    }

    const info = detectInfo(value);
    els.detectBadge.hidden = false;
    els.detectBadge.className = "detect-badge";

    if (!info.lang) {
      els.detectBadge.classList.add("is-warning");
      els.detectBadge.textContent = "Не удалось определить язык — используйте буквы";
      return;
    }

    const mixed = info.cyrillic > 0 && info.latin > 0;
    if (mixed) {
      els.detectBadge.classList.add("is-warning");
      els.detectBadge.textContent =
        "Смешанный текст · обработаем как " +
        (info.lang === "ru" ? "русское слово" : "английское слово");
      return;
    }

    if (info.lang === "ru") {
      els.detectBadge.classList.add("is-ru");
      els.detectBadge.textContent = "Определено: русское слово · сохраним в Russian";
    } else {
      els.detectBadge.classList.add("is-en");
      els.detectBadge.textContent = "Определено: английское слово · сохраним в English";
    }
  }

  function handleAdd(event) {
    event.preventDefault();

    const first = cleanText(els.wordInput.value);
    const second = cleanText(els.translationInput.value);

    if (!first || !second) {
      toast("Заполните слово и перевод", "error");
      (first ? els.translationInput : els.wordInput).focus();
      return;
    }

    const info = detectInfo(first);
    if (!info.lang) {
      toast("Введите слово буквами", "error");
      els.wordInput.focus();
      return;
    }

    if (normalize(first) === normalize(second)) {
      toast("Слово и перевод не должны совпадать", "error");
      els.translationInput.focus();
      return;
    }

    const translationInfo = detectInfo(second);
    if (!translationInfo.lang) {
      toast("Перевод должен содержать буквы", "error");
      els.translationInput.focus();
      return;
    }

    if (translationInfo.lang === info.lang) {
      toast(
        "Перевод должен быть на " +
          (info.lang === "ru" ? "английском" : "русском") +
          " языке",
        "error"
      );
      els.translationInput.focus();
      return;
    }

    let english;
    let russian;
    if (info.lang === "ru") {
      english = second;
      russian = first;
    } else {
      english = first;
      russian = second;
    }

    if (pairExists(english, russian)) {
      toast("Такая пара уже есть в словаре", "error");
      return;
    }

    const word = { id: uid(), english: english, russian: russian };
    state.words.unshift(word);
    addWordsToSchedule([word]);
    saveWords();
    render();

    els.addForm.reset();
    updateDetection();
    els.wordInput.focus();
    toast("Слово добавлено", "success");
  }

  /* ==========================================================
     Cards
     ========================================================== */

  function getVisibleWords() {
    const query = state.query.trim();
    if (!query) {
      return state.words.map(function (word) {
        return { word: word, score: 1 };
      });
    }

    const results = [];
    state.words.forEach(function (word) {
      const englishScore = scoreField(query, word.english);
      const russianScore = scoreField(query, word.russian);
      const best = Math.max(englishScore, russianScore);
      if (best >= FUZZY_THRESHOLD - 1e-9) {
        results.push({ word: word, score: best });
      }
    });

    results.sort(function (a, b) {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      const left = state.mode === "en" ? a.word.english : a.word.russian;
      const right = state.mode === "en" ? b.word.english : b.word.russian;
      return left.localeCompare(right, "ru", { sensitivity: "base" });
    });

    return results;
  }

  function render() {
    const results = getVisibleWords();
    renderCards(results);
    renderStats(results.length);
    renderEmptyState(results);
    els.searchClear.hidden = !state.query.trim();
    els.shuffleBtn.disabled = state.words.length < 2;
    reconcileReview();
    updateReviewBadge();
    updateScheduleBadge();

    if (state.view === "review") {
      renderReview();
    } else if (state.view === "intensive") {
      renderIntensive();
    } else if (state.view === "schedule") {
      renderSchedule();
    } else if (state.view === "smart") {
      renderSmart();
    } else if (state.view === "arena") {
      if (state.arena.phase === "playing") {
        updateArenaHud();
      } else {
        renderArena();
      }
    }
  }

  function renderCards(results) {
    els.cards.replaceChildren();

    if (!results.length) {
      els.cards.hidden = true;
      return;
    }

    els.cards.hidden = false;
    const fragment = document.createDocumentFragment();
    const promptLang = state.mode;
    const answerLang = state.mode === "en" ? "ru" : "en";
    const promptBadge = promptLang.toUpperCase();
    const answerBadge = answerLang.toUpperCase();

    results.forEach(function (result) {
      const word = result.word;
      const prompt = promptLang === "en" ? word.english : word.russian;
      const answer = answerLang === "en" ? word.english : word.russian;
      const isFlipped = state.flipped.has(word.id);

      const card = document.createElement("article");
      card.className = "card" + (isFlipped ? " is-flipped" : "");
      card.dataset.id = word.id;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", String(isFlipped));
      card.setAttribute(
        "aria-label",
        prompt + ". " + (isFlipped ? "Перевод показан" : "Показать перевод")
      );

      const inner = document.createElement("div");
      inner.className = "card__inner";

      const front = createCardFace(
        "front",
        promptBadge,
        prompt,
        "Нажмите, чтобы увидеть перевод"
      );
      const back = createCardFace(
        "back",
        answerBadge,
        answer,
        "Нажмите, чтобы скрыть перевод"
      );

      setFaceHidden(front, isFlipped);
      setFaceHidden(back, !isFlipped);

      inner.append(front, back);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "card__delete";
      deleteButton.setAttribute("aria-label", "Удалить слово " + word.english);
      deleteButton.title = "Удалить";
      deleteButton.textContent = "×";

      card.append(inner, deleteButton);
      fragment.append(card);
    });

    els.cards.append(fragment);
  }

  /* ==========================================================
     Pronunciation (Puter.js + локальный Web Speech API)
     ========================================================== */

  let speechVoices = [];
  let speechTimer = null;
  let speechFallbackTimer = null;
  let pendingSpeech = null;
  let puterAudio = null;
  let puterRequest = 0;
  let puterSignedIn = null;
  let puterSignInPromise = null;
  let puterAuthDeclined = false;
  let puterLoadingButton = null;
  let puterFallbackNotified = false;

  function hasPuterSpeech() {
    return Boolean(
      window.puter &&
        window.puter.ai &&
        typeof window.puter.ai.txt2speech === "function"
    );
  }

  function hasPuterAuth() {
    return Boolean(
      window.puter &&
        window.puter.auth &&
        typeof window.puter.auth.isSignedIn === "function" &&
        typeof window.puter.auth.signIn === "function"
    );
  }

  // Puter работает по модели «платит пользователь» и может попросить вход.
  // Статус проверяется один раз при загрузке, чтобы не открывать попап зря.
  function primePuterAuth() {
    if (!hasPuterSpeech() || !hasPuterAuth()) {
      return;
    }

    try {
      puterSignedIn = Boolean(window.puter.auth.isSignedIn());
    } catch (error) {
      console.warn("Не удалось проверить вход в Puter:", error);
    }
  }

  function stopPuterAudio() {
    if (!puterAudio) {
      return;
    }

    try {
      puterAudio.pause();
      puterAudio.currentTime = 0;
    } catch (error) {
      console.warn("Не удалось остановить озвучку Puter:", error);
    }
    puterAudio = null;
  }

  function setSpeakLoading(button, loading) {
    if (!button) {
      return;
    }

    if (loading) {
      // Индикация всегда только на одной кнопке: при переходе к другому
      // слову старая кнопка не должна остаться «крутиться».
      if (puterLoadingButton && puterLoadingButton !== button) {
        setSpeakLoading(puterLoadingButton, false);
      }
      puterLoadingButton = button;
    } else if (puterLoadingButton === button) {
      puterLoadingButton = null;
    }

    button.classList.toggle("is-loading", Boolean(loading));
    button.setAttribute("aria-busy", String(Boolean(loading)));
  }

  function describePuterAuthError(error) {
    const code = error && (error.error || error.code);

    if (code === "auth_window_closed") {
      return "Вход в Puter отменён — озвучиваем системным голосом";
    }
    if (code === "popup_blocked") {
      return "Браузер заблокировал окно входа в Puter — озвучиваем системным голосом";
    }
    if (code === "unsupported_origin") {
      return "Для Puter нужен адрес http(s), а не файл с диска";
    }
    if (error && error.message === "Puter auth timeout") {
      return "Вход в Puter не завершён — озвучиваем системным голосом";
    }
    return "Не удалось войти в Puter — озвучиваем системным голосом";
  }

  function fallbackToLocalVoice(text, message) {
    const spoke = speakWithLocalVoice(text);

    if (!spoke) {
      toast(
        "Не удалось озвучить слово. Проверьте интернет и попробуйте ещё раз.",
        "error"
      );
      return;
    }

    if (message && !puterFallbackNotified) {
      puterFallbackNotified = true;
      toast(message, "info");
    }
  }

  // Puter может не ответить вовсе (например, если попап входа закрыт),
  // поэтому запрос ограничен по времени — кнопка не зависнет в загрузке.
  function puterTextToSpeech(text) {
    return new Promise(function (resolve, reject) {
      let settled = false;
      const timer = window.setTimeout(function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(new Error("Puter TTS timeout"));
      }, PUTER_TTS_TIMEOUT);

      window.puter.ai
        .txt2speech(text, {
          voice: PUTER_TTS_VOICE,
          engine: PUTER_TTS_ENGINE,
          language: PUTER_TTS_LANGUAGE
        })
        .then(
          function (audio) {
            if (settled) {
              // Ответ пришёл после таймаута — не играем его.
              try {
                audio.pause();
              } catch (error) {
                // ignore
              }
              return;
            }
            settled = true;
            window.clearTimeout(timer);
            resolve(audio);
          },
          function (error) {
            if (settled) {
              return;
            }
            settled = true;
            window.clearTimeout(timer);
            reject(error);
          }
        );
    });
  }

  // Ожидание окна входа ограничено по времени: попап могут заблокировать или
  // просто не закрыть, а кнопка озвучки не должна зависать в «загрузке».
  function waitPuterSignIn(promise) {
    return new Promise(function (resolve, reject) {
      let settled = false;
      const timer = window.setTimeout(function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(new Error("Puter auth timeout"));
      }, PUTER_AUTH_TIMEOUT);

      Promise.resolve(promise).then(
        function (value) {
          if (settled) {
            return;
          }
          settled = true;
          window.clearTimeout(timer);
          resolve(value);
        },
        function (error) {
          if (settled) {
            return;
          }
          settled = true;
          window.clearTimeout(timer);
          reject(error);
        }
      );
    });
  }

  function requestPuterSpeech(text, button, requestId) {
    setSpeakLoading(button, true);

    puterTextToSpeech(text)
      .then(function (audio) {
        // Пока шёл запрос, могли нажать другое слово — старый ответ не играем.
        if (requestId !== puterRequest) {
          try {
            audio.pause();
          } catch (error) {
            // ignore
          }
          return;
        }

        setSpeakLoading(button, false);
        puterAudio = audio;

        try {
          audio.playbackRate = SPEECH_RATE;
        } catch (error) {
          console.warn("Не удалось изменить скорость озвучки:", error);
        }

        const forget = function () {
          if (puterAudio === audio) {
            puterAudio = null;
          }
        };
        audio.addEventListener("ended", forget);
        audio.addEventListener("pause", forget);

        const playing = audio.play();
        if (playing && typeof playing.catch === "function") {
          playing.catch(function (error) {
            console.warn("Не удалось воспроизвести озвучку:", error);
            toast("Не удалось воспроизвести озвучку", "error");
          });
        }
      })
      .catch(function (error) {
        if (requestId !== puterRequest) {
          return;
        }

        setSpeakLoading(button, false);
        console.warn("Puter TTS недоступен:", error);
        fallbackToLocalVoice(
          text,
          "Puter не ответил — включена системная озвучка"
        );
      });
  }

  function speakEnglish(word, button) {
    const text = cleanText(word);
    if (!text) {
      return;
    }

    const requestId = ++puterRequest;
    stopPuterAudio();
    clearSpeechTimers();
    pendingSpeech = null;

    // Если Puter.js не загрузился, остаётся системный английский голос.
    if (!hasPuterSpeech()) {
      speakWithLocalVoice(text);
      return;
    }

    if (hasPuterAuth() && puterSignedIn === false) {
      // Пользователь уже отказался от входа — не открываем попап повторно.
      if (puterAuthDeclined) {
        fallbackToLocalVoice(
          text,
          "Без входа в Puter озвучка идёт системным голосом"
        );
        return;
      }

      // Попап входа можно открыть только из обработчика клика.
      setSpeakLoading(button, true);

      let signing = puterSignInPromise;
      if (!signing) {
        try {
          signing = window.puter.auth.signIn();
        } catch (error) {
          signing = Promise.reject(error);
        }
      }

      puterSignInPromise = waitPuterSignIn(signing).then(
        function () {
          puterSignInPromise = null;
          puterSignedIn = true;
        },
        function (error) {
          puterSignInPromise = null;
          puterAuthDeclined = true;
          throw error;
        }
      );

      puterSignInPromise.then(
        function () {
          if (requestId !== puterRequest) {
            return;
          }
          requestPuterSpeech(text, button, requestId);
        },
        function (error) {
          if (requestId !== puterRequest) {
            return;
          }
          setSpeakLoading(button, false);
          console.warn("Вход в Puter не выполнен:", error);
          fallbackToLocalVoice(text, describePuterAuthError(error));
        }
      );
      return;
    }

    requestPuterSpeech(text, button, requestId);
  }

  function canSpeak() {
    return (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis === "object" &&
      window.speechSynthesis !== null &&
      typeof window.SpeechSynthesisUtterance === "function"
    );
  }

  function bindSpeechVoices() {
    if (!canSpeak()) {
      return;
    }

    const synth = window.speechSynthesis;
    refreshSpeechVoices();

    // В Chrome и Firefox голоса подгружаются асинхронно: на первом клике
    // список может быть пустым, поэтому ждём voiceschanged и озвучиваем.
    synth.onvoiceschanged = function () {
      refreshSpeechVoices();

      if (!pendingSpeech || !speechVoices.length) {
        return;
      }

      const voice = pickEnglishVoice(speechVoices);
      clearSpeechTimers();

      const utterance = pendingSpeech;
      pendingSpeech = null;

      if (voice) {
        utterance.voice = voice;
        synth.speak(utterance);
        return;
      }

      warnMissingEnglishVoice(speechVoices);
      toast("В системе не найден английский голос", "error");
    };
  }

  function refreshSpeechVoices() {
    if (!canSpeak() || typeof window.speechSynthesis.getVoices !== "function") {
      return speechVoices;
    }

    const voices = window.speechSynthesis.getVoices();
    if (Array.isArray(voices) && voices.length) {
      speechVoices = voices;
    }
    return speechVoices;
  }

  function clearSpeechTimers() {
    if (speechTimer) {
      window.clearTimeout(speechTimer);
      speechTimer = null;
    }
    if (speechFallbackTimer) {
      window.clearTimeout(speechFallbackTimer);
      speechFallbackTimer = null;
    }
  }

  // Приоритет: en-US → en-GB → любой голос с lang, начинающимся на «en».
  function pickEnglishVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) {
      return null;
    }

    const entries = voices.map(function (voice) {
      return {
        voice: voice,
        lang: String(voice.lang || "").replace(/_/g, "-").toLowerCase()
      };
    });

    const us = entries.find(function (entry) {
      return entry.lang === "en-us";
    });
    if (us) {
      return us.voice;
    }

    const gb = entries.find(function (entry) {
      return entry.lang === "en-gb";
    });
    if (gb) {
      return gb.voice;
    }

    const anyEnglish = entries.find(function (entry) {
      return entry.lang.indexOf("en") === 0;
    });
    return anyEnglish ? anyEnglish.voice : null;
  }

  function warnMissingEnglishVoice(voices) {
    const list = (Array.isArray(voices) ? voices : []).map(function (voice) {
      return voice.name + " (" + voice.lang + ")";
    });

    console.warn(
      "Английский голос не найден. Доступные голоса:",
      list.length ? list : "список пуст"
    );
  }

  function startSpeech(utterance, synth) {
    const voice = pickEnglishVoice(refreshSpeechVoices());

    if (voice) {
      utterance.voice = voice;
      synth.speak(utterance);
      return;
    }

    if (!speechVoices.length) {
      // Голоса ещё не загрузились — дождёмся onvoiceschanged.
      pendingSpeech = utterance;
      speechFallbackTimer = window.setTimeout(function () {
        speechFallbackTimer = null;
        if (pendingSpeech !== utterance) {
          return;
        }
        pendingSpeech = null;
        warnMissingEnglishVoice(refreshSpeechVoices());
        toast("В системе не найден английский голос", "error");
      }, 1000);
      return;
    }

    warnMissingEnglishVoice(speechVoices);
    toast("В системе не найден английский голос", "error");
  }

  function speakWithLocalVoice(word) {
    const text = cleanText(word);
    if (!text) {
      return false;
    }

    if (!canSpeak()) {
      toast(
        "Браузер не поддерживает озвучивание речи. Попробуйте Chrome, Edge или Safari.",
        "error"
      );
      return false;
    }

    const synth = window.speechSynthesis;
    refreshSpeechVoices();
    clearSpeechTimers();
    pendingSpeech = null;

    try {
      // Перед новой озвучкой всегда останавливаем предыдущую.
      synth.cancel();
    } catch (error) {
      console.warn("Не удалось остановить озвучку:", error);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = SPEECH_RATE;

    utterance.onerror = function (event) {
      if (
        event &&
        (event.error === "canceled" || event.error === "interrupted")
      ) {
        return;
      }
      console.warn("Ошибка озвучки:", event && event.error);
    };

    // Chrome: speak() сразу после cancel() может быть отменён,
    // поэтому запускаем озвучку с небольшой задержкой.
    speechTimer = window.setTimeout(function () {
      speechTimer = null;
      startSpeech(utterance, synth);
    }, 50);

    return true;
  }

  function createSpeakButton(word) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "speak-btn";
    button.setAttribute("aria-label", "Произнести «" + word + "»");
    button.title = "Произнести";

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "🔊";
    button.append(icon);

    button.addEventListener("click", function (event) {
      // Кнопка находится внутри карточки: не даём клику перевернуть её.
      event.stopPropagation();
      speakEnglish(word, button);
    });

    return button;
  }

  // Скрытая сторона карточки не должна попадать в Tab-навигацию.
  function setFaceHidden(face, hidden) {
    face.setAttribute("aria-hidden", String(hidden));
    face.querySelectorAll(".speak-btn").forEach(function (button) {
      button.tabIndex = hidden ? -1 : 0;
    });
  }

  function createCardFace(kind, badge, word, hint) {
    const face = document.createElement("div");
    face.className = "card__face card__face--" + kind;

    const lang = document.createElement("span");
    lang.className = "card__lang";
    lang.textContent = badge;

    const text = document.createElement("span");
    text.className = "card__word";
    text.textContent = word;

    let content = text;
    if (badge === "EN") {
      content = document.createElement("span");
      content.className = "card__word-line";
      content.append(text, createSpeakButton(word));
    }

    const note = document.createElement("span");
    note.className = "card__hint";
    note.textContent = hint;

    face.append(lang, content, note);
    return face;
  }

  function renderStats(foundCount) {
    const total = state.words.length;
    if (state.query.trim()) {
      els.stats.textContent =
        "Найдено " +
        foundCount +
        " из " +
        total +
        " " +
        plural(total, "слова", "слов", "слов");
    } else {
      els.stats.textContent = total + " " + wordPlural(total);
    }
  }

  function renderEmptyState(results) {
    if (results.length) {
      els.emptyState.hidden = true;
      return;
    }

    els.emptyState.hidden = false;

    if (!state.words.length) {
      els.emptyTitle.textContent = "Пока пусто";
      els.emptyText.textContent =
        "Добавьте первое слово или импортируйте готовый список.";
      els.emptyAction.textContent = "Добавить слово";
      els.emptyAction.dataset.action = "add";
    } else {
      els.emptyTitle.textContent = "Ничего не найдено";
      els.emptyText.textContent =
        "По запросу «" +
        state.query.trim() +
        "» нет совпадений. Попробуйте изменить запрос или очистить поиск.";
      els.emptyAction.textContent = "Сбросить поиск";
      els.emptyAction.dataset.action = "clear";
    }
  }

  function handleCardsClick(event) {
    const deleteButton = event.target.closest(".card__delete");
    if (deleteButton) {
      event.stopPropagation();
      const card = deleteButton.closest(".card");
      if (card) {
        deleteWord(card.dataset.id);
      }
      return;
    }

    const card = event.target.closest(".card");
    if (card) {
      activateCard(card);
    }
  }

  function handleCardsKeydown(event) {
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") {
      return;
    }
    if (
      event.target.closest(".card__delete") ||
      event.target.closest(".speak-btn")
    ) {
      return;
    }
    const card = event.target.closest(".card");
    if (!card) {
      return;
    }
    event.preventDefault();
    activateCard(card);
  }

  function activateCard(card) {
    const id = card.dataset.id;
    const word = state.words.find(function (item) {
      return item.id === id;
    });
    if (!word) {
      return;
    }

    const isFlipped = state.flipped.has(id);
    if (isFlipped) {
      state.flipped.delete(id);
    } else {
      state.flipped.add(id);
    }

    card.classList.toggle("is-flipped", !isFlipped);
    card.setAttribute("aria-pressed", String(!isFlipped));

    const front = card.querySelector(".card__face--front");
    const back = card.querySelector(".card__face--back");
    if (front) {
      setFaceHidden(front, !isFlipped);
    }
    if (back) {
      setFaceHidden(back, isFlipped);
    }

    const prompt = state.mode === "en" ? word.english : word.russian;
    card.setAttribute(
      "aria-label",
      prompt + ". " + (!isFlipped ? "Перевод показан" : "Показать перевод")
    );
  }

  function deleteWord(id) {
    const word = state.words.find(function (item) {
      return item.id === id;
    });
    if (!word) {
      return;
    }

    const approved = window.confirm(
      "Удалить «" + word.english + " — " + word.russian + "»?"
    );
    if (!approved) {
      return;
    }

    state.words = state.words.filter(function (item) {
      return item.id !== id;
    });
    state.flipped.delete(id);
    if (state.memory[id]) {
      delete state.memory[id];
      saveMemory();
    }
    if (state.smart.question && state.smart.question.id === id) {
      state.smart.question = null;
    }
    if (state.arena.question && state.arena.question.id === id) {
      state.arena.question = null;
    }
    saveWords();
    render();
    toast("Слово удалено", "info");
  }

  /* ==========================================================
     Clear all
     ========================================================== */

  // Полный сброс колоды и расписания необратим, поэтому подтверждаем трижды.
  const CLEAR_ALL_PROMPTS = [
    "Вы уверены, что хотите удалить ВСЕ слова? Это действие нельзя отменить",
    "Удалить также всё расписание и прогресс повторений? Восстановить можно только из экспорта JSON",
    "Последнее подтверждение: колода и прогресс будут стёрты безвозвратно. Удалить?"
  ];

  function clearAllWords() {
    const hasWords = state.words.length > 0;
    const hasSchedule =
      state.schedule.words.length > 0 || Boolean(state.schedule.daily);

    if (!hasWords && !hasSchedule) {
      toast("Список уже пуст", "info");
      return;
    }

    for (let index = 0; index < CLEAR_ALL_PROMPTS.length; index += 1) {
      if (!window.confirm(CLEAR_ALL_PROMPTS[index])) {
        return;
      }
    }

    state.words = [];
    state.flipped.clear();
    state.pendingImport = [];

    state.review.started = false;
    state.review.queue = [];
    state.review.learned = new Set();
    state.review.firstTry = new Set();
    state.review.attempted = new Set();
    state.review.flipped = false;
    state.review.summary = null;
    state.review.summarySaved = false;

    state.schedule.words = [];
    state.schedule.daily = null;
    state.schedule.flipped = false;
    state.schedule.search = "";
    state.schedule.listLimit = 100;
    els.scheduleSearch.value = "";

    state.memory = {};
    state.smart.question = null;
    state.smart.answerState = "";
    state.smart.selected = "";
    state.smart.build = [];
    state.smart.session = { correct: 0, wrong: 0, streak: 0 };
    state.smart.lastId = "";
    state.arena.records = [];
    resetArenaRound("idle");
    stopArenaTimers();
    saveMemory();
    saveArena();

    // Пишем пустые списки, а не удаляем ключи: иначе при следующей загрузке
    // приложение снова подставит демонстрационную колоду.
    saveWords({ push: false });
    saveSchedule();

    render();
    toast("Все слова, прогресс и расписание удалены", "info");
  }

  function handleEmptyAction() {
    if (els.emptyAction.dataset.action === "clear") {
      clearSearch();
      els.searchInput.focus();
      return;
    }
    els.wordInput.focus();
    els.wordInput.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function clearSearch() {
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    render();
  }

  /* ==========================================================
     Fuzzy search
     ========================================================== */

  function scoreField(query, target) {
    const q = normalize(query);
    const t = normalize(target);
    if (!q || !t) {
      return 0;
    }

    let best = baseScore(q, t);

    if (q.indexOf(" ") !== -1) {
      const queryParts = q.split(" ");
      const targetParts = t.split(" ");
      let minimum = 1;
      queryParts.forEach(function (part) {
        let partBest = 0;
        targetParts.forEach(function (token) {
          partBest = Math.max(partBest, baseScore(part, token));
        });
        minimum = Math.min(minimum, partBest);
      });
      best = Math.max(best, minimum);
    }

    return best;
  }

  function baseScore(q, t) {
    if (!q || !t) {
      return 0;
    }
    if (q === t) {
      return 1;
    }
    if (t.startsWith(q)) {
      return 0.95;
    }
    if (t.indexOf(q) !== -1) {
      return 0.85;
    }

    let best = 0;
    t.split(" ").forEach(function (token) {
      if (!token) {
        return;
      }
      if (token === q) {
        best = Math.max(best, 0.96);
      } else if (token.startsWith(q)) {
        best = Math.max(best, 0.92);
      } else if (token.indexOf(q) !== -1) {
        best = Math.max(best, 0.82);
      }
    });

    const maxLength = Math.max(q.length, t.length);
    if (maxLength > 0) {
      const lengthGap = Math.abs(q.length - t.length) / maxLength;
      if (lengthGap <= 1 - FUZZY_THRESHOLD) {
        const similarity = 1 - levenshtein(q, t) / maxLength;
        best = Math.max(best, similarity);
      }
    }

    return best;
  }

  function levenshtein(left, right) {
    const a = String(left);
    const b = String(right);
    if (!a.length) {
      return b.length;
    }
    if (!b.length) {
      return a.length;
    }

    let previous = new Array(b.length + 1);
    let current = new Array(b.length + 1);
    for (let index = 0; index <= b.length; index += 1) {
      previous[index] = index;
    }

    for (let row = 1; row <= a.length; row += 1) {
      current[0] = row;
      for (let column = 1; column <= b.length; column += 1) {
        current[column] = Math.min(
          previous[column] + 1,
          current[column - 1] + 1,
          previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1)
        );
      }
      const swap = previous;
      previous = current;
      current = swap;
    }

    return previous[b.length];
  }

  /* ==========================================================
     Bulk import
     ========================================================== */

  function openImport() {
    resetImport();
    els.importDialog.showModal();
    els.importText.focus();

    if (navigator.clipboard && typeof navigator.clipboard.readText === "function") {
      navigator.clipboard
        .readText()
        .then(function (text) {
          if (
            els.importDialog.open &&
            !els.importText.value.trim() &&
            text &&
            text.trim()
          ) {
            els.importText.value = text.trim();
            toast("Текст из буфера вставлен", "info");
          }
        })
        .catch(function () {
          /* доступ к буферу не выдан — пользователь вставит вручную */
        });
    }
  }

  function resetImport() {
    state.pendingImport = [];
    els.importText.value = "";
    els.importList.replaceChildren();
    showImportStep(1);
    updateImportFooter();
  }

  function showImportStep(step) {
    state.importStep = step;
    const isPaste = step === 1;

    els.importStepPaste.hidden = !isPaste;
    els.importStepFill.hidden = isPaste;
    els.importParse.hidden = !isPaste;
    els.importBack.hidden = isPaste;
    els.importSave.hidden = isPaste;
    els.importSubtitle.textContent = isPaste
      ? "Вставьте слова — по одному в строке"
      : "Допишите переводы и сохраните";

    if (!isPaste && els.importDialog.open) {
      renderImportList();
    }
    if (isPaste && els.importDialog.open) {
      els.importText.focus();
    }
  }

  function parseImportLines(text) {
    const lines = String(text).split(/\r?\n/);
    const items = [];
    const seenSources = new Set();
    const skipped = { total: 0, exists: 0, duplicate: 0, unrecognized: 0 };

    const skip = function (reason) {
      skipped.total += 1;
      skipped[reason] += 1;
    };

    lines.forEach(function (rawLine) {
      let line = rawLine.trim();
      if (!line) {
        return;
      }

      line = line.replace(/^\s*(?:[-*•·–—]|\d+[.)])\s*/, "").trim();
      if (!line) {
        return;
      }

      let left = line;
      let right = "";
      const match = line.match(
        /^(.+?)\s*(?:\t+|\s*[—–―−]\s*|\s+-\s+|\s*[|｜]\s*|\s*=\s*|\s*:\s*|\s*;\s*|\s*,\s*)\s*(.+)$/
      );
      if (match) {
        left = match[1].trim();
        right = match[2].trim();
      }

      left = cleanText(left);
      right = cleanText(right);
      if (!left) {
        return;
      }

      const info = detectInfo(left);
      if (!info.lang) {
        skip("unrecognized");
        return;
      }

      const sourceKey = normalize(left);
      if (seenSources.has(sourceKey)) {
        skip("duplicate");
        return;
      }
      seenSources.add(sourceKey);

      if (sourceExists(left, info.lang)) {
        skip("exists");
        return;
      }

      items.push({
        id: uid(),
        word: left,
        lang: info.lang,
        translation: right
      });
    });

    return { items: items, skipped: skipped };
  }

  function describeImportSkipped(skipped) {
    const parts = [];
    if (skipped.exists) {
      parts.push("уже есть в словаре: " + skipped.exists);
    }
    if (skipped.duplicate) {
      parts.push("повторяются в списке: " + skipped.duplicate);
    }
    if (skipped.unrecognized) {
      parts.push("не распознаны: " + skipped.unrecognized);
    }
    if (skipped.invalid) {
      parts.push("проверьте перевод: " + skipped.invalid);
    }

    return "Пропущено " +
      skipped.total +
      " " +
      wordPlural(skipped.total) +
      " (" +
      parts.join(", ") +
      ")";
  }

  function parseImport() {
    const parsed = parseImportLines(els.importText.value);
    if (!parsed.items.length) {
      if (parsed.skipped.total) {
        toast(
          parsed.skipped.exists === parsed.skipped.total
            ? "Все эти слова уже есть в словаре"
            : describeImportSkipped(parsed.skipped),
          parsed.skipped.exists === parsed.skipped.total ? "info" : "error"
        );
      } else {
        toast("Вставьте хотя бы одно слово", "error");
      }
      return;
    }

    state.pendingImport = parsed.items;
    showImportStep(2);
    updateImportFooter();

    if (parsed.skipped.total) {
      els.importSubtitle.textContent =
        "Новых слов: " + parsed.items.length + " · " + describeImportSkipped(parsed.skipped);
      toast(describeImportSkipped(parsed.skipped), "info");
    }

    window.requestAnimationFrame(function () {
      const firstInput = els.importList.querySelector("input");
      if (firstInput) {
        firstInput.focus();
      }
    });
  }

  function renderImportList() {
    els.importList.replaceChildren();

    if (!state.pendingImport.length) {
      const empty = document.createElement("div");
      empty.className = "import-empty";
      empty.textContent =
        "Все строки убраны. Вернитесь назад и вставьте список заново.";
      els.importList.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();

    state.pendingImport.forEach(function (item) {
      const row = document.createElement("div");
      row.className = "import-row";
      row.dataset.id = item.id;

      const wordWrap = document.createElement("div");
      wordWrap.className = "import-row__word";

      const tag = document.createElement("span");
      tag.className = "lang-tag";
      tag.textContent = item.lang.toUpperCase();

      const wordText = document.createElement("span");
      wordText.textContent = item.word;

      wordWrap.append(tag, wordText);

      const input = document.createElement("input");
      input.type = "text";
      input.value = item.translation;
      input.maxLength = 80;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.placeholder =
        item.lang === "en" ? "Перевод на русский" : "English translation";
      input.setAttribute(
        "aria-label",
        "Перевод для слова " + item.word
      );

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "import-row__remove";
      remove.setAttribute("aria-label", "Убрать слово " + item.word);
      remove.title = "Убрать";
      remove.textContent = "×";

      row.append(wordWrap, input, remove);
      fragment.append(row);
    });

    els.importList.append(fragment);
  }

  function handleImportInput(event) {
    const input = event.target.closest(".import-row input");
    if (!input) {
      return;
    }
    const row = input.closest(".import-row");
    const item = state.pendingImport.find(function (entry) {
      return entry.id === row.dataset.id;
    });
    if (item) {
      item.translation = input.value;
    }
    updateImportFooter();
  }

  function handleImportListClick(event) {
    const remove = event.target.closest(".import-row__remove");
    if (!remove) {
      return;
    }
    const row = remove.closest(".import-row");
    state.pendingImport = state.pendingImport.filter(function (item) {
      return item.id !== row.dataset.id;
    });
    renderImportList();
    updateImportFooter();
  }

  function handleImportListKeydown(event) {
    if (event.key !== "Enter" || event.target.tagName !== "INPUT") {
      return;
    }
    event.preventDefault();
    const inputs = Array.prototype.slice.call(
      els.importList.querySelectorAll("input")
    );
    const index = inputs.indexOf(event.target);
    if (index >= 0 && index < inputs.length - 1) {
      inputs[index + 1].focus();
    } else {
      event.target.blur();
    }
  }

  function updateImportFooter() {
    const total = state.pendingImport.length;
    let filled = 0;
    state.pendingImport.forEach(function (item) {
      if (item.translation.trim()) {
        filled += 1;
      }
    });

    const percent = total ? Math.round((filled / total) * 100) : 0;
    els.importCount.textContent = "Заполнено " + filled + " из " + total;
    els.importProgressBar.style.width = percent + "%";
    if (els.importProgress) {
      els.importProgress.setAttribute("aria-valuenow", String(percent));
    }

    els.importSave.textContent = filled ? "Сохранить (" + filled + ")" : "Сохранить";
    els.importSave.disabled = filled === 0;
  }

  function saveImport() {
    const added = [];
    const skipped = { total: 0, exists: 0, duplicate: 0, invalid: 0 };

    const skip = function (reason) {
      skipped.total += 1;
      skipped[reason] += 1;
    };

    state.pendingImport.forEach(function (item) {
      const translation = cleanText(item.translation);
      const source = cleanText(item.word);
      if (!translation || !source) {
        // Строка без перевода не добавляется — но и молча исчезать не должна:
        // показываем её в итоговом сообщении как «проверьте перевод».
        skip("invalid");
        return;
      }

      const english = item.lang === "en" ? source : translation;
      const russian = item.lang === "ru" ? source : translation;

      if (!english || !russian || normalize(english) === normalize(russian)) {
        skip("invalid");
        return;
      }

      // Перевод должен быть на другом языке. Раньше здесь сравнивалось
      // соотношение букв, и переводы вроде «видеть (saw, seen)» ошибочно
      // считались английскими и пропускались.
      const translationLangOk =
        item.lang === "en" ? hasCyrillic(translation) : hasLatin(translation);
      if (!translationLangOk) {
        skip("invalid");
        return;
      }

      if (sourceExists(source, item.lang)) {
        skip("exists");
        return;
      }

      const duplicateInBatch = added.some(function (word) {
        return (
          normalize(item.lang === "en" ? word.english : word.russian) ===
          normalize(source)
        );
      });
      if (duplicateInBatch) {
        skip("duplicate");
        return;
      }

      added.push({ id: uid(), english: english, russian: russian });
    });

    if (!added.length) {
      toast(
        skipped.total && skipped.exists === skipped.total
          ? "Ничего не добавлено: эти слова уже есть в словаре"
          : "Ничего не добавлено: проверьте переводы",
        "error"
      );
      return;
    }

    state.words = added.concat(state.words);
    addWordsToSchedule(added);
    saveWords();
    render();
    els.importDialog.close();

    toast(
      "Добавлено " +
        added.length +
        " " +
        wordPlural(added.length) +
        (skipped.total ? " · " + describeImportSkipped(skipped) : ""),
      "success"
    );
  }

  /* ==========================================================
     JSON export/import
     ========================================================== */

  function exportJson() {
    const data = JSON.stringify(
      {
        app: "WordFlip",
        version: 2,
        exportedAt: new Date().toISOString(),
        words: state.words,
        schedule: state.schedule.words
      },
      null,
      2
    );
    const blob = new Blob([data], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = "wordflip-" + date + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    toast(
      "Экспортировано " +
        state.words.length +
        " " +
        wordPlural(state.words.length) +
        " и расписание",
      "success"
    );
  }

  function importJsonFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    file
      .text()
      .then(function (text) {
        const data = JSON.parse(text);
        const array = Array.isArray(data)
          ? data
          : data && Array.isArray(data.words)
            ? data.words
            : [];
        const scheduleArray =
          data && !Array.isArray(data) && data.schedule
            ? Array.isArray(data.schedule)
              ? data.schedule
              : Array.isArray(data.schedule.words)
                ? data.schedule.words
                : []
            : [];

        if (!Array.isArray(data) && !(data && Array.isArray(data.words)) && !scheduleArray.length) {
          throw new Error("Неверный формат файла");
        }

        const incoming = normalizeWordList(array);
        const existing = new Set(
          state.words.map(function (word) {
            return pairKey(word.english, word.russian);
          })
        );
        // normalizeWordList чинит дубли id только внутри файла: id из файла
        // может совпасть с уже существующим словом. Тогда две карточки делят
        // один data-id — переворот и удаление срабатывают сразу на обеих.
        const usedIds = new Set(
          state.words.map(function (word) {
            return word.id;
          })
        );
        const fresh = [];

        incoming.forEach(function (word) {
          const key = pairKey(word.english, word.russian);
          if (!existing.has(key)) {
            existing.add(key);
            if (usedIds.has(word.id)) {
              word.id = uid();
            }
            usedIds.add(word.id);
            fresh.push(word);
          }
        });

        const scheduleChanged = scheduleArray.length
          ? mergeScheduleWords(normalizeScheduleWords(scheduleArray))
          : 0;

        if (!fresh.length && !scheduleChanged) {
          toast("Все слова из файла уже есть", "info");
          return;
        }

        if (fresh.length) {
          state.words = fresh.concat(state.words);
          addWordsToSchedule(fresh, { save: false });
          saveWords();
        }

        if (fresh.length || scheduleChanged) {
          saveSchedule();
        }
        render();

        const parts = [];
        if (fresh.length) {
          parts.push(
            "добавлено " + fresh.length + " " + wordPlural(fresh.length)
          );
        }
        if (scheduleChanged) {
          parts.push("расписание обновлено");
        }
        toast(parts.join(", "), "success");
      })
      .catch(function (error) {
        console.warn("Ошибка импорта JSON:", error);
        toast("Не удалось прочитать JSON-файл", "error");
      })
      .finally(function () {
        els.jsonInput.value = "";
      });
  }

  /* ==========================================================
     Smart recall trainer

     Active recall + mnemonics + adaptive weighting. Progress is
     stored separately from the deck so export/sync stay unchanged.
     ========================================================== */

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text != null) {
      node.textContent = text;
    }
    return node;
  }

  function createMemoryEntry() {
    return {
      correct: 0,
      wrong: 0,
      streak: 0,
      best: 0,
      lastSeen: 0,
      learned: false,
      association: ""
    };
  }

  function loadMemoryState(raw) {
    state.memory = {};
    if (!raw) {
      return;
    }
    try {
      const data = JSON.parse(raw);
      const words =
        data && data.words && typeof data.words === "object" ? data.words : data;
      if (!words || typeof words !== "object" || Array.isArray(words)) {
        return;
      }
      Object.keys(words).forEach(function (id) {
        const item = words[id];
        if (!item || typeof item !== "object") {
          return;
        }
        state.memory[id] = {
          correct: Math.max(0, Math.floor(Number(item.correct) || 0)),
          wrong: Math.max(0, Math.floor(Number(item.wrong) || 0)),
          streak: Math.max(0, Math.floor(Number(item.streak) || 0)),
          best: Math.max(0, Math.floor(Number(item.best) || 0)),
          lastSeen: Number(item.lastSeen) || 0,
          learned: Boolean(item.learned),
          association: cleanText(item.association).slice(0, 200)
        };
      });
    } catch (error) {
      console.warn("Повреждённые данные умного запоминания:", error);
    }
  }

  function saveMemory() {
    storageSet(
      KEYS.memory,
      JSON.stringify({ version: 1, words: state.memory })
    );
  }

  function ensureMemory(id) {
    if (!state.memory[id]) {
      state.memory[id] = createMemoryEntry();
    }
    return state.memory[id];
  }

  function pruneMemory() {
    const ids = new Set(
      state.words.map(function (word) {
        return word.id;
      })
    );
    let changed = false;
    Object.keys(state.memory).forEach(function (id) {
      if (!ids.has(id)) {
        delete state.memory[id];
        changed = true;
      }
    });
    if (changed) {
      saveMemory();
    }
    return changed;
  }

  function recordSmartAnswer(id, correct) {
    const memory = ensureMemory(id);
    memory.lastSeen = Date.now();
    if (correct) {
      memory.correct += 1;
      memory.streak += 1;
      memory.best = Math.max(memory.best, memory.streak);
      if (memory.streak >= 4 && memory.correct >= 4) {
        memory.learned = true;
      }
    } else {
      memory.wrong += 1;
      memory.streak = 0;
      memory.learned = false;
    }
    saveMemory();
    return memory;
  }

  function resetSmartProgress() {
    const hasProgress =
      Object.keys(state.memory).length > 0 &&
      Object.keys(state.memory).some(function (id) {
        const memory = state.memory[id];
        return memory.correct || memory.wrong || memory.learned;
      });
    if (!hasProgress) {
      toast("Прогресс умного запоминания уже пуст", "info");
      return;
    }
    if (
      !window.confirm(
        "Сбросить освоение и статистику умного запоминания? Личные ассоциации сохранятся."
      )
    ) {
      return;
    }
    Object.keys(state.memory).forEach(function (id) {
      const memory = state.memory[id];
      memory.correct = 0;
      memory.wrong = 0;
      memory.streak = 0;
      memory.best = 0;
      memory.lastSeen = 0;
      memory.learned = false;
    });
    state.smart.session = { correct: 0, wrong: 0, streak: 0 };
    saveMemory();
    state.smart.question = null;
    resetSmartAnswer();
    renderSmart();
    toast("Прогресс сброшен — все слова снова в игре", "info");
  }

  function wordValue(word, lang) {
    return lang === "en" ? word.english : word.russian;
  }

  function smartWeight(word) {
    const memory = ensureMemory(word.id);
    const errorWeight = memory.wrong * 2.6;
    const successDiscount = Math.min(memory.correct, 5) * 0.25;
    const staleDays = memory.lastSeen
      ? (Date.now() - memory.lastSeen) / 86400000
      : 0;
    const staleWeight = memory.lastSeen ? Math.min(2, staleDays * 0.35) : 1.5;
    const unfinished = memory.streak > 0 ? 0 : 0.35;
    return Math.max(
      0.2,
      1 + errorWeight + staleWeight + unfinished - successDiscount
    );
  }

  function pickWeightedWord(pool) {
    if (!pool.length) {
      return null;
    }
    let total = 0;
    const weighted = pool.map(function (word) {
      const weight = smartWeight(word);
      total += weight;
      return { word: word, weight: weight };
    });
    let cursor = Math.random() * total;
    for (let index = 0; index < weighted.length; index += 1) {
      cursor -= weighted[index].weight;
      if (cursor <= 0) {
        return weighted[index].word;
      }
    }
    return weighted[weighted.length - 1].word;
  }

  function getSmartEligibleWords() {
    return state.words.filter(function (word) {
      return !ensureMemory(word.id).learned;
    });
  }

  function getFocusWords() {
    return getSmartEligibleWords()
      .slice()
      .sort(function (left, right) {
        return smartWeight(right) - smartWeight(left);
      })
      .slice(0, Math.max(3, Math.ceil(getSmartEligibleWords().length * 0.6)));
  }

  function buildSmartOptions(target, answerLang) {
    const answer = wordValue(target, answerLang);
    const seen = new Set([normalize(answer)]);
    const distractors = [];

    state.words.forEach(function (word) {
      if (word.id === target.id) {
        return;
      }
      const value = wordValue(word, answerLang);
      const key = normalize(value);
      if (value && !seen.has(key)) {
        seen.add(key);
        distractors.push(value);
      }
    });

    const fallback = answerLang === "en" ? DECOY_EN : DECOY_RU;
    shuffleArray(fallback).forEach(function (value) {
      if (distractors.length >= 3) {
        return;
      }
      const key = normalize(value);
      if (!seen.has(key)) {
        seen.add(key);
        distractors.push(value);
      }
    });

    return shuffleArray([answer].concat(distractors.slice(0, 3)));
  }

  function detectPartOfSpeech(word) {
    const text = String(word || "").toLowerCase().trim();
    if (!text) {
      return "слово";
    }
    if (/ly$/.test(text)) {
      return "наречие";
    }
    if (/(ing|ed)$/.test(text)) {
      return "глагол или причастие";
    }
    if (/(tion|sion|ment|ness|ity|ance|ence|ism|ship|hood)$/.test(text)) {
      return "существительное";
    }
    if (/(ous|ful|ive|able|ible|al|ic|less|ish)$/.test(text)) {
      return "прилагательное";
    }
    return "слово";
  }

  function buildSmartHint(word) {
    const memory = ensureMemory(word.id);
    const parts = [
      "первая буква «" + word.english.charAt(0).toUpperCase() + "»",
      word.english.length +
        " " +
        plural(word.english.length, "буква", "буквы", "букв") +
        " в английском",
      detectPartOfSpeech(word.english)
    ];
    if (memory.association) {
      parts.push("ваша ассоциация: " + memory.association);
    }
    return parts.join(" · ");
  }

  function createSmartQuestion() {
    let pool = getSmartEligibleWords();
    if (!pool.length) {
      return null;
    }
    if (state.smart.mode === "focus") {
      pool = getFocusWords();
    }

    let candidates = pool;
    if (pool.length > 1 && state.smart.lastId) {
      candidates = pool.filter(function (word) {
        return word.id !== state.smart.lastId;
      });
      if (!candidates.length) {
        candidates = pool;
      }
    }

    const target = pickWeightedWord(candidates);
    if (!target) {
      return null;
    }

    let promptLang;
    if (state.smart.mode === "meaning") {
      promptLang = "ru";
    } else if (state.smart.mode === "assoc") {
      promptLang = "en";
    } else {
      promptLang = Math.random() < 0.5 ? "en" : "ru";
    }
    const answerLang = promptLang === "en" ? "ru" : "en";
    const answer = wordValue(target, answerLang);

    let type = "choice";
    if (state.smart.mode === "assoc") {
      type = "recall";
    } else if (
      answerLang === "en" &&
      /^[a-z]+$/i.test(answer) &&
      answer.length <= 12
    ) {
      type = Math.random() < 0.55 ? "build" : "choice";
    }

    const question = {
      id: target.id,
      word: target,
      mode: state.smart.mode,
      type: type,
      promptLang: promptLang,
      answerLang: answerLang,
      prompt: wordValue(target, promptLang),
      answer: answer,
      options: type === "choice" ? buildSmartOptions(target, answerLang) : [],
      hint: buildSmartHint(target),
      letters: type === "build" ? shuffleArray(answer.split("")) : []
    };

    // Для сборки иногда перемешивание возвращает исходный порядок.
    if (
      type === "build" &&
      question.letters.join("") === answer &&
      question.letters.length > 1
    ) {
      question.letters.push(question.letters.shift());
    }

    return question;
  }

  function resetSmartAnswer() {
    state.smart.answerState = "";
    state.smart.selected = "";
    state.smart.build = [];
    state.smart.hintVisible = false;
    state.smart.revealTranslation = false;
    const question = state.smart.question;
    state.smart.associationDraft = question
      ? ensureMemory(question.id).association
      : "";
  }

  function ensureSmartQuestion(force) {
    if (!state.words.length) {
      state.smart.question = null;
      return null;
    }

    const current = state.smart.question;
    const live =
      current &&
      state.words.find(function (word) {
        return word.id === current.id;
      });

    // Если ответ уже показан, не подменяем карточку, даже когда слово стало
    // освоенным: пользователь должен увидеть обратную связь и нажать «Дальше».
    if (!live && !getSmartEligibleWords().length) {
      state.smart.question = null;
      return null;
    }

    if (force || !live) {
      state.smart.question = createSmartQuestion();
      resetSmartAnswer();
    } else {
      current.word = live;
    }
    return state.smart.question;
  }

  function setSmartMode(mode) {
    if (!SMART_MODE_LABELS[mode] || state.smart.mode === mode) {
      return;
    }
    state.smart.mode = mode;
    state.smart.question = null;
    state.smart.lastId = "";
    state.smart.answerState = "";
    state.smart.selected = "";
    state.smart.build = [];
    renderSmart();
  }

  function advanceSmart() {
    const current = state.smart.question;
    state.smart.lastId = current ? current.id : state.smart.lastId;
    state.smart.question = null;
    ensureSmartQuestion(true);
    renderSmart();
  }

  function answerSmart(value) {
    const question = state.smart.question;
    if (!question || state.smart.answerState) {
      return;
    }
    const correct = normalize(value) === normalize(question.answer);
    state.smart.selected = value;
    state.smart.answerState = correct ? "correct" : "wrong";
    state.smart.lastId = question.id;
    recordSmartAnswer(question.id, correct);
    if (correct) {
      state.smart.session.correct += 1;
      state.smart.session.streak += 1;
    } else {
      state.smart.session.wrong += 1;
      state.smart.session.streak = 0;
    }
    renderSmart();
  }

  function rateAssociation(known) {
    const question = state.smart.question;
    if (!question || state.smart.answerState) {
      return;
    }
    state.smart.revealTranslation = true;
    state.smart.answerState = known ? "correct" : "wrong";
    state.smart.lastId = question.id;
    recordSmartAnswer(question.id, known);
    if (known) {
      state.smart.session.correct += 1;
      state.smart.session.streak += 1;
    } else {
      state.smart.session.wrong += 1;
      state.smart.session.streak = 0;
    }
    renderSmart();
  }

  function handleSmartClick(event) {
    const letter = event.target.closest(".letter-tile");
    if (letter && !letter.disabled) {
      const question = state.smart.question;
      if (!question || state.smart.answerState) {
        return;
      }
      const index = Number(letter.dataset.letterIndex);
      if (state.smart.build.indexOf(index) !== -1) {
        return;
      }
      state.smart.build.push(index);
      const built = state.smart.build
        .map(function (position) {
          return question.letters[position];
        })
        .join("");
      if (built.length >= question.answer.length) {
        answerSmart(built);
      } else {
        renderSmart();
      }
      return;
    }

    const option = event.target.closest(".trainer-option");
    if (option && !option.disabled) {
      answerSmart(option.dataset.value);
      return;
    }

    const action = event.target.closest("[data-smart-action]");
    if (!action) {
      return;
    }

    switch (action.dataset.smartAction) {
      case "next":
        advanceSmart();
        break;
      case "hint":
        state.smart.hintVisible = true;
        renderSmart();
        break;
      case "reveal":
        state.smart.revealTranslation = true;
        renderSmart();
        break;
      case "known":
        rateAssociation(true);
        break;
      case "forgot":
        rateAssociation(false);
        break;
      case "back":
        state.smart.build.pop();
        renderSmart();
        break;
      case "clear-build":
        state.smart.build = [];
        renderSmart();
        break;
      case "reset":
        resetSmartProgress();
        break;
      default:
        break;
    }
  }

  function handleSmartSubmit(event) {
    const form = event.target.closest(".trainer__association-form");
    if (!form) {
      return;
    }
    event.preventDefault();
    const question = state.smart.question;
    if (!question) {
      return;
    }
    const input = form.querySelector("input");
    const value = cleanText(input ? input.value : "").slice(0, 200);
    const memory = ensureMemory(question.id);
    memory.association = value;
    question.hint = buildSmartHint(question.word);
    state.smart.associationDraft = value;
    saveMemory();
    toast(value ? "Ассоциация сохранена" : "Ассоциация удалена", "success");
    renderSmart();
  }

  function renderAssociationForm(word) {
    const memory = ensureMemory(word.id);
    const wrap = makeEl("div", "trainer__association");
    const label = makeEl("label", "", "Ваша ассоциация / мнемоника");
    label.setAttribute("for", "smart-association-input");

    const form = makeEl("form", "trainer__association-form");
    form.autocomplete = "off";
    const input = makeEl("input");
    input.id = "smart-association-input";
    input.type = "text";
    input.maxLength = 200;
    input.value = memory.association;
    input.placeholder = "Например: «apple — яблоко падает на голову»";
    input.setAttribute("aria-label", "Ассоциация для слова " + word.english);

    const save = makeEl("button", "btn", "Сохранить");
    save.type = "submit";

    form.append(input, save);
    wrap.append(label, form);
    wrap.append(
      makeEl(
        "p",
        "trainer__association-hint",
        "Чем ярче и личнее образ, тем крепче связь. Ассоциация появляется в подсказках и не синхронизируется с GitHub."
      )
    );
    return wrap;
  }

  function renderSmartCompletion() {
    const panel = makeEl("div", "smart-complete");
    panel.setAttribute("role", "status");
    panel.append(makeEl("div", "smart-complete__icon", "✓"));
    panel.append(makeEl("h2", "", "Все слова освоены!"));
    const total = state.words.length;
    panel.append(
      makeEl(
        "p",
        "",
        "Вы уверенно прошли " +
          total +
          " " +
          wordPlural(total) +
          ". Добавьте новые слова или сбросьте прогресс, чтобы повторить колоду с нуля."
      )
    );
    const reset = makeEl("button", "btn btn--primary", "Начать заново");
    reset.type = "button";
    reset.dataset.smartAction = "reset";
    panel.append(reset);

    const cards = makeEl("button", "btn btn--ghost", "К карточкам");
    cards.type = "button";
    cards.dataset.smartAction = "next";
    cards.addEventListener("click", function () {
      setView("cards");
    });
    panel.append(cards);
    return panel;
  }

  function renderFocusBoard() {
    const focus = getFocusWords();
    if (!focus.length) {
      return null;
    }

    const board = makeEl("section", "focus-board");
    const head = makeEl("div", "focus-board__head");
    head.append(makeEl("h3", "", "Умный фокус"));
    head.append(
      makeEl(
        "p",
        "",
        "Слова с ошибками и редкими повторениями поднимаются выше."
      )
    );
    board.append(head);

    const list = makeEl("ol", "focus-list");
    focus.slice(0, 6).forEach(function (word, index) {
      const memory = ensureMemory(word.id);
      const item = makeEl("li", "focus-item");
      item.append(makeEl("span", "focus-item__rank", String(index + 1)));

      const text = makeEl("span", "focus-item__text");
      text.append(makeEl("span", "focus-item__word", word.english));
      text.append(makeEl("span", "focus-item__translation", word.russian));
      item.append(text);

      const errors = memory.wrong;
      item.append(
        makeEl(
          "span",
          "focus-item__meta",
          errors ? "ошибок: " + errors : "ждёт повтора"
        )
      );
      list.append(item);
    });
    board.append(list);
    return board;
  }

  function renderSmartFeedback(question) {
    if (!state.smart.answerState) {
      return null;
    }
    const correct = state.smart.answerState === "correct";
    const box = makeEl(
      "div",
      "trainer__feedback " +
        (correct ? "trainer__feedback--correct" : "trainer__feedback--wrong")
    );
    box.append(
      makeEl(
        "p",
        "trainer__feedback-title",
        correct ? "Верно! +1 к серии" : "Пока не точно"
      )
    );

    const pair = question.word.english + " — " + question.word.russian;
    let text = correct
      ? "Связка закрепляется. " + pair
      : "Правильный ответ: " + pair;
    const memory = ensureMemory(question.id);
    if (memory.learned) {
      text += " · Слово переведено в освоенные и больше не попадает в выдачу.";
    } else if (!correct) {
      text += " · Слово вернётся чаще: ошибки повышают его вес.";
    }
    box.append(makeEl("p", "trainer__feedback-text", text));

    const next = makeEl("button", "btn btn--primary", "Дальше →");
    next.type = "button";
    next.dataset.smartAction = "next";
    box.append(next);
    return box;
  }

  function renderTrainerChoice(question) {
    const grid = makeEl("div", "trainer__options");
    const stateValue = state.smart.answerState;
    question.options.forEach(function (option) {
      const button = makeEl("button", "trainer-option", option);
      button.type = "button";
      button.dataset.value = option;
      if (stateValue) {
        button.disabled = true;
        if (normalize(option) === normalize(question.answer)) {
          button.classList.add("is-correct");
        } else if (normalize(option) === normalize(state.smart.selected)) {
          button.classList.add("is-wrong");
        } else {
          button.classList.add("is-muted");
        }
      }
      grid.append(button);
    });
    return grid;
  }

  function renderTrainerBuild(question) {
    const wrap = makeEl("div", "trainer__build");
    const answerBox = makeEl("div", "build-answer");
    answerBox.setAttribute("aria-live", "polite");
    for (let index = 0; index < question.answer.length; index += 1) {
      const slot = makeEl("span", "build-answer__slot");
      const position = state.smart.build[index];
      if (position != null) {
        slot.textContent = question.letters[position];
        slot.classList.add("is-filled");
      } else {
        slot.textContent = "·";
      }
      answerBox.append(slot);
    }
    wrap.append(answerBox);

    const letters = makeEl("div", "build-letters");
    question.letters.forEach(function (letter, index) {
      const button = makeEl("button", "letter-tile", letter);
      button.type = "button";
      button.dataset.letterIndex = String(index);
      button.setAttribute("aria-label", "Буква " + letter);
      if (
        state.smart.answerState ||
        state.smart.build.indexOf(index) !== -1
      ) {
        button.disabled = true;
      }
      letters.append(button);
    });
    wrap.append(letters);

    const actions = makeEl("div", "trainer__actions");
    const back = makeEl("button", "btn btn--ghost", "← Стереть");
    back.type = "button";
    back.dataset.smartAction = "back";
    const clear = makeEl("button", "btn btn--ghost", "Очистить");
    clear.type = "button";
    clear.dataset.smartAction = "clear-build";
    const hint = makeEl("button", "btn btn--ghost", "Подсказка");
    hint.type = "button";
    hint.dataset.smartAction = "hint";
    actions.append(back, clear, hint);
    wrap.append(actions);
    return wrap;
  }

  function renderTrainerRecall(question) {
    const wrap = makeEl("div", "trainer__build");

    if (state.smart.revealTranslation) {
      const reveal = makeEl("div", "trainer__reveal");
      reveal.append(makeEl("p", "trainer__caption", "Перевод"));
      reveal.append(makeEl("p", "trainer__reveal-word", question.answer));
      const memory = ensureMemory(question.id);
      if (memory.association) {
        reveal.append(
          makeEl(
            "p",
            "trainer__association-hint",
            "Ассоциация: " + memory.association
          )
        );
      }
      wrap.append(reveal);
    } else {
      const actions = makeEl("div", "trainer__actions");
      const reveal = makeEl("button", "btn btn--primary", "Показать перевод");
      reveal.type = "button";
      reveal.dataset.smartAction = "reveal";
      const hint = makeEl("button", "btn btn--ghost", "Подсказка");
      hint.type = "button";
      hint.dataset.smartAction = "hint";
      actions.append(reveal, hint);
      wrap.append(actions);
    }

    if (state.smart.revealTranslation && !state.smart.answerState) {
      const self = makeEl("div", "trainer__self");
      const forgot = makeEl("button", "btn trainer__self-forgot", "✕ Не помню");
      forgot.type = "button";
      forgot.dataset.smartAction = "forgot";
      const known = makeEl("button", "btn trainer__self-known", "✓ Помню");
      known.type = "button";
      known.dataset.smartAction = "known";
      self.append(forgot, known);
      wrap.append(self);
    }

    wrap.append(renderAssociationForm(question.word));
    return wrap;
  }

  function renderSmartStage() {
    els.smartStage.replaceChildren();
    const question = state.smart.question;

    if (!question) {
      if (!getSmartEligibleWords().length) {
        els.smartStage.append(renderSmartCompletion());
      }
      return;
    }

    const card = makeEl("section", "panel trainer");
    card.dataset.mode = question.mode;
    const top = makeEl("div", "trainer__top");
    top.append(
      makeEl(
        "span",
        "trainer__eyebrow",
        SMART_MODE_LABELS[question.mode] +
          (question.type === "build" ? " · сборка" : "")
      )
    );
    top.append(
      makeEl(
        "span",
        "trainer__streak",
        "Серия: " + state.smart.session.streak
      )
    );
    card.append(top);

    const prompt = makeEl("div", "trainer__prompt");
    let caption = "";
    if (question.type === "build") {
      caption = "Соберите английское слово по переводу";
    } else if (question.type === "recall") {
      caption = "Вспомните перевод — подсказка только по кнопке";
    } else {
      caption =
        question.promptLang === "en"
          ? "Выберите перевод"
          : "Выберите английское слово";
    }
    prompt.append(makeEl("p", "trainer__caption", caption));
    prompt.append(
      makeEl(
        "p",
        "trainer__word" + (question.type === "recall" ? "" : ""),
        question.prompt
      )
    );

    if (state.smart.hintVisible) {
      prompt.append(makeEl("p", "trainer__hint", question.hint));
    }
    card.append(prompt);

    if (question.type === "choice") {
      card.append(renderTrainerChoice(question));
    } else if (question.type === "build") {
      card.append(renderTrainerBuild(question));
    } else {
      card.append(renderTrainerRecall(question));
    }

    const feedback = renderSmartFeedback(question);
    if (feedback) {
      card.append(feedback);
    } else if (question.type === "choice") {
      const actions = makeEl("div", "trainer__actions");
      const hint = makeEl("button", "btn btn--ghost", "Подсказка");
      hint.type = "button";
      hint.dataset.smartAction = "hint";
      actions.append(hint);
      card.append(actions);
    }

    els.smartStage.append(card);

    if (state.smart.mode === "focus") {
      const board = renderFocusBoard();
      if (board) {
        els.smartStage.append(board);
      }
    }
  }

  function renderSmart() {
    const total = state.words.length;
    const learned = state.words.filter(function (word) {
      return ensureMemory(word.id).learned;
    }).length;
    const percent = total ? Math.round((learned / total) * 100) : 0;

    els.smartModes.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.smartMode === state.smart.mode)
      );
    });

    if (!total) {
      els.smartBar.hidden = true;
      els.smartStage.hidden = true;
      els.smartStage.replaceChildren();
      els.smartEmpty.hidden = false;
      return;
    }

    els.smartBar.hidden = false;
    els.smartStage.hidden = false;
    els.smartEmpty.hidden = true;

    els.smartCount.textContent = "Освоено: " + learned + " из " + total;
    els.smartProgressBar.style.width = percent + "%";
    els.smartProgress.setAttribute("aria-valuenow", String(percent));

    const eligible = getSmartEligibleWords().length;
    const session = state.smart.session;
    const showingFeedback = Boolean(
      state.smart.question && state.smart.answerState
    );
    let subtitle =
      SMART_MODE_LABELS[state.smart.mode] +
      " · серия " +
      session.streak +
      " · ошибок " +
      session.wrong;
    if (!eligible && !showingFeedback) {
      subtitle = "Все слова освоены — можно сбросить прогресс";
    } else {
      subtitle += " · в работе " + eligible + " " + wordPlural(eligible);
    }
    els.smartSub.textContent = subtitle;

    if (!eligible && !showingFeedback) {
      state.smart.question = null;
      renderSmartStage();
      return;
    }

    ensureSmartQuestion(false);
    renderSmartStage();
  }

  /* ==========================================================
     Arena — Word Sprint
     ========================================================== */

  function loadArenaState(raw) {
    state.arena.records = [];
    if (!raw) {
      return;
    }
    try {
      const data = JSON.parse(raw);
      const records = Array.isArray(data)
        ? data
        : data && Array.isArray(data.records)
          ? data.records
          : [];
      state.arena.records = records
        .filter(function (record) {
          return record && Number(record.score) >= 0;
        })
        .map(function (record) {
          return {
            score: Math.max(0, Math.floor(Number(record.score) || 0)),
            combo: Math.max(0, Math.floor(Number(record.combo) || 0)),
            correct: Math.max(0, Math.floor(Number(record.correct) || 0)),
            total: Math.max(0, Math.floor(Number(record.total) || 0)),
            date: Number(record.date) || 0
          };
        })
        .sort(function (left, right) {
          return right.score - left.score;
        })
        .slice(0, 10);
    } catch (error) {
      console.warn("Повреждённые рекорды арены:", error);
    }
  }

  function saveArena() {
    storageSet(
      KEYS.arena,
      JSON.stringify({ version: 1, records: state.arena.records })
    );
  }

  function stopArenaTimers() {
    if (arenaTimer) {
      window.clearInterval(arenaTimer);
      arenaTimer = null;
    }
    if (arenaNextTimer) {
      window.clearTimeout(arenaNextTimer);
      arenaNextTimer = null;
    }
  }

  function arenaMultiplier(combo) {
    if (combo >= 6) {
      return 3;
    }
    if (combo >= 3) {
      return 2;
    }
    return 1;
  }

  function resetArenaRound(phase) {
    stopArenaTimers();
    state.arena.phase = phase || "idle";
    state.arena.score = 0;
    state.arena.combo = 0;
    state.arena.maxCombo = 0;
    state.arena.lives = ARENA_LIVES;
    state.arena.timeLeft = ARENA_DURATION;
    state.arena.question = null;
    state.arena.locked = false;
    state.arena.selected = "";
    state.arena.answerState = "";
    state.arena.correctCount = 0;
    state.arena.totalAnswered = 0;
    state.arena.paused = false;
    state.arena.lastRecord = null;
    state.arena.lastReason = "";
  }

  function startArena() {
    if (!state.words.length) {
      resetArenaRound("idle");
      renderArena();
      return;
    }
    const records = state.arena.records;
    resetArenaRound("playing");
    state.arena.records = records;
    nextArenaQuestion();
    arenaTimer = window.setInterval(arenaTick, 1000);
    renderArena();
  }

  function nextArenaQuestion() {
    if (state.arena.phase !== "playing") {
      return;
    }
    if (!state.words.length) {
      endArena("empty");
      return;
    }

    const previous = state.arena.question;
    let pool = state.words;
    if (pool.length > 1 && previous && previous.id) {
      const filtered = pool.filter(function (word) {
        return word.id !== previous.id;
      });
      if (filtered.length) {
        pool = filtered;
      }
    }
    const target = pool[Math.floor(Math.random() * pool.length)];
    const promptLang = Math.random() < 0.5 ? "en" : "ru";
    const answerLang = promptLang === "en" ? "ru" : "en";

    state.arena.question = {
      id: target.id,
      promptLang: promptLang,
      answerLang: answerLang,
      prompt: wordValue(target, promptLang),
      answer: wordValue(target, answerLang),
      options: buildSmartOptions(target, answerLang)
    };
    state.arena.locked = false;
    state.arena.selected = "";
    state.arena.answerState = "";
    renderArena();
  }

  function arenaTick() {
    if (state.arena.phase !== "playing" || state.arena.paused) {
      return;
    }
    state.arena.timeLeft -= 1;
    if (state.arena.timeLeft <= 0) {
      state.arena.timeLeft = 0;
      updateArenaHud();
      endArena("time");
      return;
    }
    updateArenaHud();
  }

  function updateArenaHud() {
    const arena = state.arena;
    if (els.arenaScore) {
      els.arenaScore.textContent = String(arena.score);
    }
    if (els.arenaCombo) {
      els.arenaCombo.textContent = "×" + arenaMultiplier(arena.combo);
    }
    if (els.arenaLives) {
      els.arenaLives.textContent =
        "♥".repeat(Math.max(0, arena.lives)) +
        "♡".repeat(Math.max(0, ARENA_LIVES - arena.lives));
      els.arenaLives.setAttribute(
        "aria-label",
        "Жизни: " + arena.lives + " из " + ARENA_LIVES
      );
    }
    if (els.arenaTimer) {
      els.arenaTimer.textContent = String(arena.timeLeft);
    }
    if (els.arenaStage) {
      const round = els.arenaStage.querySelector(".arena-round");
      if (round && arena.phase === "playing") {
        round.textContent =
          "Раунд · " + (arena.totalAnswered + 1) + " · " + arena.timeLeft + " сек";
      }
    }
    const percent = Math.round((arena.timeLeft / ARENA_DURATION) * 100);
    if (els.arenaTimerBar) {
      els.arenaTimerBar.style.width = percent + "%";
    }
    if (els.arenaTimerProgress) {
      els.arenaTimerProgress.setAttribute("aria-valuenow", String(arena.timeLeft));
      els.arenaTimerProgress.classList.toggle("is-low", arena.timeLeft <= 10);
    }
  }

  function answerArena(value) {
    const arena = state.arena;
    const question = arena.question;
    if (arena.phase !== "playing" || arena.locked || !question) {
      return;
    }

    arena.locked = true;
    arena.selected = value;
    arena.totalAnswered += 1;
    const correct = normalize(value) === normalize(question.answer);

    if (correct) {
      const multiplier = arenaMultiplier(arena.combo);
      arena.combo += 1;
      arena.maxCombo = Math.max(arena.maxCombo, arena.combo);
      arena.score += 10 * multiplier;
      arena.correctCount += 1;
      arena.answerState = "correct";
      updateArenaHud();
      renderArena();
      if (els.arenaScore) {
        els.arenaScore.classList.remove("is-bump");
        // Перезапуск CSS-анимации без layout thrash.
        void els.arenaScore.offsetWidth;
        els.arenaScore.classList.add("is-bump");
      }
      arenaNextTimer = window.setTimeout(function () {
        arenaNextTimer = null;
        if (arena.phase === "playing") {
          nextArenaQuestion();
        }
      }, 380);
      return;
    }

    arena.combo = 0;
    arena.lives -= 1;
    arena.answerState = "wrong";
    updateArenaHud();
    renderArena();

    if (arena.lives <= 0) {
      arenaNextTimer = window.setTimeout(function () {
        arenaNextTimer = null;
        endArena("lives");
      }, 780);
      return;
    }

    arenaNextTimer = window.setTimeout(function () {
      arenaNextTimer = null;
      if (arena.phase === "playing") {
        nextArenaQuestion();
      }
    }, 900);
  }

  function endArena(reason) {
    if (state.arena.phase !== "playing") {
      return;
    }
    stopArenaTimers();
    const arena = state.arena;
    arena.phase = "over";
    arena.lastReason = reason || "time";
    arena.paused = false;

    const previousBest = arena.records.length ? arena.records[0].score : 0;
    if (arena.score > 0 && arena.totalAnswered > 0) {
      const record = {
        score: arena.score,
        combo: arena.maxCombo,
        correct: arena.correctCount,
        total: arena.totalAnswered,
        date: Date.now()
      };
      arena.records.push(record);
      arena.records.sort(function (left, right) {
        return right.score - left.score;
      });
      arena.records = arena.records.slice(0, 10);
      arena.lastRecord = arena.score > previousBest ? record : null;
      saveArena();
    }

    renderArena();
    const best = arena.records.length ? arena.records[0].score : 0;
    toast(
      arena.lastRecord
        ? "Новый личный рекорд: " + arena.score + " очков!"
        : "Игра окончена: " + arena.score + " очков. Рекорд — " + best + ".",
      arena.lastRecord ? "success" : "info"
    );
  }

  function pauseArena() {
    if (state.arena.phase !== "playing" || state.arena.paused) {
      return;
    }
    state.arena.paused = true;
    if (arenaTimer) {
      window.clearInterval(arenaTimer);
      arenaTimer = null;
    }
    if (arenaNextTimer) {
      window.clearTimeout(arenaNextTimer);
      arenaNextTimer = null;
    }
  }

  function resumeArena() {
    if (state.arena.phase !== "playing" || !state.arena.paused) {
      return;
    }
    if (document.hidden) {
      return;
    }
    state.arena.paused = false;
    if (!arenaTimer) {
      arenaTimer = window.setInterval(arenaTick, 1000);
    }
    // Пауза могла прервать таймер перехода к следующему вопросу.
    if (state.arena.locked && state.arena.answerState) {
      if (state.arena.lives <= 0) {
        endArena("lives");
        return;
      }
      arenaNextTimer = window.setTimeout(function () {
        arenaNextTimer = null;
        if (state.arena.phase === "playing") {
          nextArenaQuestion();
        }
      }, 280);
    }
    updateArenaHud();
  }

  function renderArenaRecords() {
    const wrap = makeEl("div", "arena-records");
    wrap.append(makeEl("p", "arena-records__title", "Личные рекорды"));
    if (!state.arena.records.length) {
      wrap.append(
        makeEl("p", "trainer__association-hint", "Пока пусто — сыграйте первый раунд.")
      );
      return wrap;
    }

    const list = makeEl("ol", "arena-records__list");
    state.arena.records.slice(0, 5).forEach(function (record, index) {
      const item = makeEl(
        "li",
        "arena-record" + (index === 0 ? " arena-record--best" : "")
      );
      item.append(makeEl("span", "arena-record__rank", String(index + 1)));
      item.append(
        makeEl(
          "span",
          "arena-record__score",
          record.score + " очков · комбо " + record.combo
        )
      );
      item.append(
        makeEl(
          "span",
          "arena-record__date",
          record.date ? formatDate(record.date) : "—"
        )
      );
      item.append(
        makeEl(
          "span",
          "arena-chip",
          record.correct + "/" + record.total
        )
      );
      list.append(item);
    });
    wrap.append(list);
    return wrap;
  }

  function renderArenaIntro() {
    const panel = makeEl("section", "arena-intro");
    panel.append(makeEl("span", "arena-intro__badge", "Спринт · 60 секунд"));
    panel.append(makeEl("h2", "", "Словесный спринт"));
    panel.append(
      makeEl(
        "p",
        "",
        "Выбирайте правильный перевод на скорость. Серия правильных ответов усиливает множитель, ошибки сбрасывают комбо и отнимают жизнь."
      )
    );

    const rules = makeEl("ul", "arena-rules");
    [
      ["60 секунд", "Один раунд — один рывок"],
      ["3 жизни", "Ошибка отнимает сердце"],
      ["×2 и ×3", "Комбо после 3 и 6 ответов"]
    ].forEach(function (rule) {
      const item = makeEl("li");
      item.append(makeEl("strong", "", rule[0]));
      item.append(document.createTextNode(rule[1]));
      rules.append(item);
    });
    panel.append(rules);

    const start = makeEl("button", "btn btn--primary arena-start", "Начать спринт");
    start.type = "button";
    start.dataset.arenaAction = "start";
    panel.append(start);

    panel.append(renderArenaRecords());
    return panel;
  }

  function renderArenaQuestion() {
    const arena = state.arena;
    const question = arena.question;
    if (!question) {
      return null;
    }

    const panel = makeEl("section", "panel arena-question");
    const top = makeEl("div", "arena-question__top");
    top.append(
      makeEl(
        "span",
        "arena-round",
        "Раунд · " + (arena.totalAnswered + 1) + " · " + arena.timeLeft + " сек"
      )
    );
    const multiplier = arenaMultiplier(arena.combo);
    const pill = makeEl(
      "span",
      "arena-combo-pill" + (multiplier > 1 ? " is-hot" : ""),
      multiplier > 1 ? "Комбо ×" + multiplier : "Комбо ×1"
    );
    top.append(pill);
    panel.append(top);

    const prompt = makeEl("div", "arena-prompt");
    prompt.append(
      makeEl(
        "span",
        "arena-prompt__lang",
        question.promptLang === "en" ? "English" : "Русский"
      )
    );
    prompt.append(makeEl("p", "arena-prompt__word", question.prompt));
    panel.append(prompt);

    const options = makeEl("div", "arena-options");
    question.options.forEach(function (option) {
      const button = makeEl("button", "arena-option", option);
      button.type = "button";
      button.dataset.value = option;
      if (arena.answerState) {
        button.disabled = true;
        if (normalize(option) === normalize(question.answer)) {
          button.classList.add("is-correct");
        } else if (normalize(option) === normalize(arena.selected)) {
          button.classList.add("is-wrong");
        } else {
          button.classList.add("is-muted");
        }
      }
      options.append(button);
    });
    panel.append(options);

    if (arena.answerState) {
      const correct = arena.answerState === "correct";
      const feedback = makeEl(
        "p",
        "arena-feedback " + (correct ? "is-correct" : "is-wrong"),
        correct
          ? "Точно! Ещё один шаг к комбо."
          : "Правильно: " +
            question.answer +
            ". Комбо сброшено, жизнь потеряна."
      );
      panel.append(feedback);
    }

    return panel;
  }

  function renderArenaResult() {
    const arena = state.arena;
    const panel = makeEl("section", "arena-result");

    const title =
      arena.lastReason === "lives"
        ? "Жизни закончились"
        : arena.lastReason === "time"
          ? "Время вышло!"
          : "Раунд завершён";
    panel.append(makeEl("h2", "", title));
    panel.append(makeEl("p", "arena-result__score", String(arena.score)));

    if (arena.lastRecord) {
      panel.append(
        makeEl("span", "arena-intro__badge", "Новый личный рекорд!")
      );
    }

    const stats = makeEl("div", "arena-result__stats");
    stats.append(
      makeEl(
        "span",
        "arena-chip",
        "Правильно: " + arena.correctCount + " из " + arena.totalAnswered
      )
    );
    stats.append(makeEl("span", "arena-chip", "Макс. комбо: " + arena.maxCombo));
    const accuracy = arena.totalAnswered
      ? Math.round((arena.correctCount / arena.totalAnswered) * 100)
      : 0;
    stats.append(makeEl("span", "arena-chip", "Точность: " + accuracy + "%"));
    panel.append(stats);

    const again = makeEl("button", "btn btn--primary play-again", "Играть снова");
    again.type = "button";
    again.dataset.arenaAction = "start";
    panel.append(again);
    panel.append(renderArenaRecords());
    return panel;
  }

  function renderArena() {
    const total = state.words.length;
    if (!total) {
      resetArenaRound("idle");
      els.arenaHud.hidden = true;
      els.arenaEmpty.hidden = false;
      els.arenaStage.replaceChildren();
      return;
    }

    els.arenaEmpty.hidden = true;
    els.arenaHud.hidden = false;
    updateArenaHud();

    if (state.arena.phase === "playing") {
      if (!state.arena.question) {
        nextArenaQuestion();
        return;
      }
      els.arenaStage.replaceChildren(renderArenaQuestion() || renderArenaIntro());
      return;
    }

    if (state.arena.phase === "over") {
      els.arenaStage.replaceChildren(renderArenaResult());
      return;
    }

    els.arenaStage.replaceChildren(renderArenaIntro());
  }

  function handleArenaClick(event) {
    const action = event.target.closest("[data-arena-action]");
    if (action) {
      if (action.dataset.arenaAction === "start") {
        startArena();
      }
      return;
    }

    const option = event.target.closest(".arena-option");
    if (option && !option.disabled) {
      answerArena(option.dataset.value);
    }
  }

  /* ==========================================================
     Intensive — 5 learning methods in one session
     ========================================================== */

  function clearIntensiveTimer() {
    if (intensiveTimer) {
      window.clearTimeout(intensiveTimer);
      intensiveTimer = null;
    }
  }

  function resetIntensive(options) {
    const opts = options || {};
    clearIntensiveTimer();

    const intensive = state.intensive;
    intensive.phase = "home";
    intensive.words = [];
    intensive.order = [];
    intensive.stage = 0;
    intensive.index = 0;
    intensive.answerState = "";
    intensive.selected = "";
    intensive.build = [];
    intensive.letters = [];
    intensive.options = [];
    intensive.inputValue = "";

    if (!opts.silent) {
      renderIntensive();
    }
  }

  function startIntensive() {
    clearIntensiveTimer();

    const intensive = state.intensive;
    intensive.words = shuffleArray(state.words).slice(0, INTENSIVE_LIMIT);

    if (!intensive.words.length) {
      resetIntensive();
      return;
    }

    intensive.phase = "playing";
    intensive.stage = 0;
    intensive.order = shuffleArray(intensive.words);
    intensive.index = 0;
    prepareIntensiveQuestion();
    renderIntensive();
  }

  function currentIntensiveWord() {
    const intensive = state.intensive;
    return intensive.order[intensive.index] || null;
  }

  function createIntensiveLetters(word) {
    return shuffleArray(
      Array.from(String(word || "")).map(function (char, index) {
        return { id: "letter-" + index + "-" + char, char: char };
      })
    );
  }

  function prepareIntensiveQuestion() {
    const intensive = state.intensive;
    const word = currentIntensiveWord();

    intensive.answerState = "";
    intensive.selected = "";
    intensive.build = [];
    intensive.inputValue = "";
    intensive.letters = word ? createIntensiveLetters(word.english) : [];
    intensive.options = [];

    if (word && (intensive.stage === 1 || intensive.stage === 2)) {
      const field = intensive.stage === 1 ? "russian" : "english";
      const decoys = intensive.stage === 1 ? DECOY_RU : DECOY_EN;
      const correct = field === "russian" ? word.russian : word.english;
      intensive.options = buildIntensiveOptions(correct, field, decoys);
    }
  }

  function renderIntensive() {
    if (!els.viewIntensive) {
      return;
    }

    const intensive = state.intensive;
    els.intensiveHome.hidden = intensive.phase !== "home";
    els.intensiveSession.hidden = intensive.phase !== "playing";
    els.intensiveComplete.hidden = intensive.phase !== "complete";

    if (intensive.phase === "home") {
      renderIntensiveHome();
    } else if (intensive.phase === "playing") {
      renderIntensiveStage();
    } else {
      renderIntensiveComplete();
    }
  }

  function renderIntensiveHome() {
    const count = state.words.length;
    els.intensiveStart.disabled = count === 0;

    if (count === 0) {
      els.intensiveHomeNote.textContent =
        "В базе пока нет слов. Добавьте их во вкладке «Карточки», чтобы начать тренировку.";
    } else if (count < INTENSIVE_LIMIT) {
      els.intensiveHomeNote.textContent =
        "В базе " + count + " " + plural(count, "слово", "слова", "слов") +
        " — в тренировку войдут все доступные.";
    } else {
      els.intensiveHomeNote.textContent =
        "Будет выбрано 20 случайных слов без повторов. Каждый этап перемешивает порядок заново.";
    }
  }

  function renderIntensiveComplete() {
    const count = state.intensive.words.length;
    els.intensiveCompleteText.textContent = "Изучено слов: " + count;
  }

  function renderIntensiveStage() {
    const intensive = state.intensive;
    const word = currentIntensiveWord();

    if (!word) {
      completeIntensive();
      return;
    }

    const total = intensive.words.length;
    const done = intensive.stage * total + intensive.index;
    const percent = total ? Math.round((done / (total * INTENSIVE_METHODS.length)) * 100) : 0;

    els.intensiveCount.textContent =
      "Этап " + (intensive.stage + 1) + "/" + INTENSIVE_METHODS.length +
      " • Слово " + (intensive.index + 1) + "/" + total;
    els.intensiveMethod.textContent = INTENSIVE_METHODS[intensive.stage];
    els.intensiveProgress.setAttribute("aria-valuenow", String(percent));
    els.intensiveProgressBar.style.width = percent + "%";

    els.intensiveStage.replaceChildren(renderIntensiveStageCard(word));

    // На этапах 1 и 2 английское слово видно сразу — озвучиваем его.
    if (!intensive.answerState && (intensive.stage === 0 || intensive.stage === 1)) {
      autoSpeakIntensive(word.english);
    }
  }

  function intensiveEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text != null) {
      node.textContent = text;
    }
    return node;
  }

  function createIntensiveSpeakLine(word) {
    const line = intensiveEl("div", "intensive-word-line");
    line.append(
      intensiveEl("p", "trainer__word", word),
      createSpeakButton(word)
    );
    return line;
  }

  function createIntensiveAction(label, action, modifier) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn " + (modifier || "btn--ghost");
    button.dataset.intensiveAction = action;
    button.textContent = label;
    return button;
  }

  function createIntensiveTop() {
    const intensive = state.intensive;
    const top = intensiveEl("div", "trainer__top");
    top.append(
      intensiveEl(
        "span",
        "trainer__eyebrow",
        "Этап " + (intensive.stage + 1) + " · " + INTENSIVE_METHODS[intensive.stage]
      ),
      intensiveEl(
        "span",
        "trainer__streak",
        "Слово " + (intensive.index + 1) + " из " + intensive.words.length
      )
    );
    return top;
  }

  function renderIntensiveStageCard(word) {
    const intensive = state.intensive;
    const card = intensiveEl("div", "panel trainer intensive-card");
    card.append(createIntensiveTop());

    if (intensive.stage === 0) {
      return renderIntensiveIntro(card, word);
    }
    if (intensive.stage === 1) {
      return renderIntensiveChoice(card, word, "russian", DECOY_RU, "Выберите перевод");
    }
    if (intensive.stage === 2) {
      return renderIntensiveChoice(card, word, "english", DECOY_EN, "Выберите английское слово");
    }
    if (intensive.stage === 3) {
      return renderIntensiveBuild(card, word);
    }
    return renderIntensiveInput(card, word);
  }

  function renderIntensiveIntro(card, word) {
    const prompt = intensiveEl("div", "trainer__prompt");
    prompt.append(
      intensiveEl("p", "trainer__caption", "Английское слово"),
      createIntensiveSpeakLine(word.english)
    );

    const transcription = cleanText(
      word.transcription != null ? word.transcription :
        word.transcript != null ? word.transcript : ""
    );
    const example = cleanText(
      word.example != null ? word.example :
        word.exampleEn != null ? word.exampleEn : ""
    );

    if (transcription) {
      prompt.append(intensiveEl("p", "trainer__hint", transcription));
    }
    if (example) {
      prompt.append(intensiveEl("p", "trainer__hint", "Пример: " + example));
    }

    const pair = intensiveEl("p", "trainer__pair");
    pair.append(
      intensiveEl("span", null, "Перевод: "),
      intensiveEl("strong", null, word.russian)
    );
    prompt.append(pair);

    const actions = intensiveEl("div", "trainer__actions");
    actions.append(createIntensiveAction("Дальше", "next", "btn--primary"));

    card.append(prompt, actions);
    return card;
  }

  function buildIntensiveOptions(correct, field, decoys) {
    const values = [correct];
    const seen = new Set([normalize(correct)]);
    const pool = shuffleArray(
      state.words
        .map(function (word) {
          return word[field];
        })
        .filter(function (value) {
          return cleanText(value) && !seen.has(normalize(value));
        })
    );

    pool.forEach(function (value) {
      if (values.length >= 4 || seen.has(normalize(value))) {
        return;
      }
      seen.add(normalize(value));
      values.push(value);
    });

    shuffleArray(decoys).forEach(function (value) {
      if (values.length >= 4 || seen.has(normalize(value))) {
        return;
      }
      seen.add(normalize(value));
      values.push(value);
    });

    return shuffleArray(values);
  }

  function renderIntensiveChoice(card, word, field, decoys, caption) {
    const intensive = state.intensive;
    const correct = field === "russian" ? word.russian : word.english;
    const prompt = intensiveEl("div", "trainer__prompt");
    prompt.append(intensiveEl("p", "trainer__caption", caption));

    if (field === "russian") {
      prompt.append(createIntensiveSpeakLine(word.english));
    } else {
      prompt.append(intensiveEl("p", "trainer__word", word.russian));
    }

    const options = intensiveEl("div", "trainer__options intensive-options");
    intensive.options.forEach(function (value) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "trainer-option";
      option.dataset.intensiveOption = value;
      option.textContent = value;

      if (intensive.answerState) {
        option.disabled = true;
        if (normalize(value) === normalize(correct)) {
          option.classList.add("is-correct");
        } else if (
          intensive.answerState === "wrong" &&
          normalize(value) === normalize(intensive.selected)
        ) {
          option.classList.add("is-wrong");
        } else {
          option.classList.add("is-muted");
        }
      }

      options.append(option);
    });

    card.append(prompt, options);

    if (intensive.answerState) {
      card.append(renderIntensiveFeedback(word, intensive.answerState === "correct"));
      card.append(renderIntensiveNextActions());
    }

    return card;
  }

  function renderIntensiveReveal(word) {
    const reveal = intensiveEl("div", "intensive-answer");
    reveal.append(
      intensiveEl("span", "intensive-answer__label", "Правильный ответ:"),
      intensiveEl("strong", "intensive-answer__word", word.english),
      createSpeakButton(word.english)
    );
    return reveal;
  }

  function renderIntensiveFeedback(word, correct) {
    const intensive = state.intensive;
    const box = intensiveEl(
      "div",
      "trainer__feedback intensive-feedback " +
        (correct ? "trainer__feedback--correct" : "trainer__feedback--wrong")
    );
    box.append(
      intensiveEl("p", "trainer__feedback-title", correct ? "Верно!" : "Неверно"),
      intensiveEl(
        "p",
        "trainer__feedback-text",
        (correct ? "Правильный ответ: " : "Правильный ответ: ") +
          word.english + " — " + word.russian
      ),
      renderIntensiveReveal(word)
    );

    if (!correct && intensive.selected) {
      box.append(
        intensiveEl(
          "p",
          "intensive-feedback__chosen",
          "Ваш ответ: " + intensive.selected
        )
      );
    }

    return box;
  }

  function renderIntensiveNextActions() {
    const actions = intensiveEl("div", "trainer__actions");
    actions.append(createIntensiveAction("Далее", "next", "btn--primary"));
    return actions;
  }

  function renderIntensiveBuild(card, word) {
    const intensive = state.intensive;
    const prompt = intensiveEl("div", "trainer__prompt");
    prompt.append(
      intensiveEl("p", "trainer__caption", "Соберите английское слово по переводу"),
      intensiveEl("p", "trainer__word", word.russian)
    );
    card.append(prompt);

    const build = intensiveEl(
      "div",
      "build-answer intensive-build" +
        (intensive.answerState === "correct" ? " is-correct" : "") +
        (intensive.answerState === "wrong" ? " is-wrong" : "")
    );
    build.setAttribute("aria-live", "polite");

    if (!intensive.build.length) {
      build.append(
        intensiveEl("span", "intensive-build__hint", "Нажмите на буквы ниже")
      );
    } else {
      intensive.build.forEach(function (id) {
        const tile = intensive.letters.find(function (letter) {
          return letter.id === id;
        });
        if (!tile) {
          return;
        }
        const slot = intensiveEl(
          "span",
          "build-answer__slot is-filled" + (tile.char === " " ? " is-space" : ""),
          tile.char === " " ? "" : tile.char
        );
        build.append(slot);
      });
    }

    const letters = intensiveEl("div", "build-letters intensive-letters");
    intensive.letters.forEach(function (letter) {
      const used = intensive.build.indexOf(letter.id) !== -1;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "letter-tile" + (used ? " is-used" : "");
      tile.dataset.intensiveLetter = letter.id;
      tile.textContent = letter.char === " " ? "␣" : letter.char;
      tile.disabled = Boolean(intensive.answerState) || used;
      tile.setAttribute(
        "aria-label",
        letter.char === " " ? "Пробел" : "Буква " + letter.char
      );
      letters.append(tile);
    });

    card.append(build, letters);

    if (!intensive.answerState) {
      const actions = intensiveEl("div", "trainer__actions");
      const cancel = createIntensiveAction("Отменить букву", "cancel-letter");
      const clear = createIntensiveAction("Очистить", "clear-build");
      const check = createIntensiveAction("Проверить", "check-build", "btn--primary");
      cancel.disabled = !intensive.build.length;
      clear.disabled = !intensive.build.length;
      check.disabled = !intensive.build.length;
      actions.append(cancel, clear, check);
      card.append(actions);
    } else {
      card.append(renderIntensiveFeedback(word, intensive.answerState === "correct"));
      card.append(renderIntensiveNextActions());
    }

    return card;
  }

  function renderIntensiveInput(card, word) {
    const intensive = state.intensive;
    const prompt = intensiveEl("div", "trainer__prompt");
    prompt.append(
      intensiveEl("p", "trainer__caption", "Введите слово на английском"),
      intensiveEl("p", "trainer__word", word.russian)
    );
    card.append(prompt);

    const row = intensiveEl("div", "intensive-input-row");
    const input = document.createElement("input");
    input.type = "text";
    input.className = "intensive-input";
    input.placeholder = "Например, dream";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.value = intensive.inputValue;
    input.disabled = Boolean(intensive.answerState);
    input.setAttribute("aria-label", "Введите английское слово");
    row.append(input);

    if (!intensive.answerState) {
      row.append(createIntensiveAction("Проверить", "check-input", "btn--primary"));
      card.append(row, intensiveEl("p", "intensive-input-hint", "Нажмите Enter или «Проверить»."));
    } else {
      card.append(row);
      card.append(renderIntensiveFeedback(word, intensive.answerState === "correct"));
      card.append(renderIntensiveNextActions());
    }

    return card;
  }

  function autoSpeakIntensive(text) {
    if (!cleanText(text) || !canSpeak()) {
      return;
    }
    // Автопроизношение не должно открывать окно входа Puter и не должно
    // показывать предупреждение на каждом слове, если голоса ещё не загрузились.
    // Поэтому запускаем системный голос только когда английский голос доступен.
    if (!pickEnglishVoice(refreshSpeechVoices())) {
      return;
    }
    speakWithLocalVoice(text);
  }

  function finishIntensiveAnswer(correct) {
    const intensive = state.intensive;
    if (intensive.phase !== "playing" || intensive.answerState) {
      return;
    }

    clearIntensiveTimer();
    intensive.answerState = correct ? "correct" : "wrong";
    const word = currentIntensiveWord();

    renderIntensive();

    if (word) {
      autoSpeakIntensive(word.english);
    }

    if (correct) {
      intensiveTimer = window.setTimeout(function () {
        intensiveTimer = null;
        if (state.intensive.phase === "playing") {
          advanceIntensive();
        }
      }, 800);
    }
  }

  function chooseIntensiveOption(value) {
    const intensive = state.intensive;
    const word = currentIntensiveWord();
    if (!word || intensive.answerState) {
      return;
    }

    intensive.selected = value;
    const correct =
      intensive.stage === 1 ? word.russian : word.english;
    finishIntensiveAnswer(normalize(value) === normalize(correct));
  }

  function addIntensiveLetter(id) {
    const intensive = state.intensive;
    if (intensive.answerState || intensive.build.indexOf(id) !== -1) {
      return;
    }
    if (!intensive.letters.some(function (letter) { return letter.id === id; })) {
      return;
    }
    intensive.build.push(id);
    renderIntensiveStage();
  }

  function collectIntensiveBuild() {
    return state.intensive.build
      .map(function (id) {
        const tile = state.intensive.letters.find(function (letter) {
          return letter.id === id;
        });
        return tile ? tile.char : "";
      })
      .join("");
  }

  function checkIntensiveBuild() {
    const word = currentIntensiveWord();
    if (!word || !state.intensive.build.length || state.intensive.answerState) {
      return;
    }
    const built = collectIntensiveBuild();
    state.intensive.selected = built;
    finishIntensiveAnswer(
      normalizeIntensiveAnswer(built) === normalizeIntensiveAnswer(word.english)
    );
  }

  function normalizeIntensiveAnswer(value) {
    return cleanText(value).toLowerCase();
  }

  function checkIntensiveInput() {
    const intensive = state.intensive;
    const word = currentIntensiveWord();
    if (!word || intensive.answerState) {
      return;
    }

    const input = els.intensiveStage.querySelector(".intensive-input");
    if (input) {
      intensive.inputValue = input.value;
    }

    const value = intensive.inputValue;
    if (!cleanText(value)) {
      if (input) {
        input.focus();
      }
      return;
    }

    intensive.selected = value;
    finishIntensiveAnswer(
      normalizeIntensiveAnswer(value) === normalizeIntensiveAnswer(word.english)
    );
  }

  function advanceIntensive() {
    clearIntensiveTimer();
    const intensive = state.intensive;
    if (intensive.phase !== "playing") {
      return;
    }

    if (intensive.index < intensive.order.length - 1) {
      intensive.index += 1;
      prepareIntensiveQuestion();
      renderIntensive();
      return;
    }

    if (intensive.stage < INTENSIVE_METHODS.length - 1) {
      intensive.stage += 1;
      intensive.order = shuffleArray(intensive.words);
      intensive.index = 0;
      prepareIntensiveQuestion();
      renderIntensive();
      return;
    }

    completeIntensive();
  }

  function completeIntensive() {
    clearIntensiveTimer();
    state.intensive.phase = "complete";
    renderIntensive();

    intensiveTimer = window.setTimeout(function () {
      intensiveTimer = null;
      resetIntensive();
    }, 2800);
  }

  function handleIntensiveStageClick(event) {
    const intensive = state.intensive;
    if (intensive.phase !== "playing") {
      return;
    }

    const action = event.target.closest("[data-intensive-action]");
    if (action) {
      const value = action.dataset.intensiveAction;
      if (value === "next") {
        advanceIntensive();
      } else if (value === "cancel-letter") {
        if (!intensive.answerState && intensive.build.length) {
          intensive.build.pop();
          renderIntensiveStage();
        }
      } else if (value === "clear-build") {
        if (!intensive.answerState) {
          intensive.build = [];
          renderIntensiveStage();
        }
      } else if (value === "check-build") {
        checkIntensiveBuild();
      } else if (value === "check-input") {
        checkIntensiveInput();
      }
      return;
    }

    const option = event.target.closest("[data-intensive-option]");
    if (option && !option.disabled) {
      chooseIntensiveOption(option.dataset.intensiveOption);
      return;
    }

    const letter = event.target.closest("[data-intensive-letter]");
    if (letter && !letter.disabled) {
      addIntensiveLetter(letter.dataset.intensiveLetter);
    }
  }

  function handleIntensiveStageKeydown(event) {
    if (event.key !== "Enter") {
      return;
    }
    if (!event.target.classList || !event.target.classList.contains("intensive-input")) {
      return;
    }
    event.preventDefault();
    checkIntensiveInput();
  }

  function handleIntensiveStageInput(event) {
    if (event.target.classList && event.target.classList.contains("intensive-input")) {
      state.intensive.inputValue = event.target.value;
    }
  }

  /* ==========================================================
     Grammar trainer
     ========================================================== */

  function createGrammarStats() {
    return {
      version: 1,
      topics: {},
      tasks: {},
      streak: 0,
      bestStreak: 0,
      totalCorrect: 0,
      totalWrong: 0,
      updatedAt: 0
    };
  }

  function grammarStatEntry(raw, keepBest) {
    const source = raw && typeof raw === "object" ? raw : {};
    const correct = Math.max(0, Math.floor(Number(source.correct) || 0));
    const wrong = Math.max(0, Math.floor(Number(source.wrong) || 0));
    const result =
      source.lastResult === "wrong"
        ? "wrong"
        : source.lastResult === "correct"
          ? "correct"
          : "";
    return {
      correct: correct,
      wrong: wrong,
      streak: Math.max(0, Math.floor(Number(source.streak) || 0)),
      best: keepBest ? Math.max(0, Math.floor(Number(source.best) || 0)) : 0,
      lastSeen: Number(source.lastSeen) || 0,
      lastResult: result
    };
  }

  function loadGrammarState(raw) {
    const stats = createGrammarStats();
    state.grammar.stats = stats;

    if (!raw) {
      return;
    }

    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return;
      }

      const topics = data.topics && typeof data.topics === "object" ? data.topics : {};
      const tasks = data.tasks && typeof data.tasks === "object" ? data.tasks : {};

      Object.keys(topics).forEach(function (id) {
        if (grammarTopic(id)) {
          stats.topics[id] = grammarStatEntry(topics[id], true);
        }
      });
      Object.keys(tasks).forEach(function (id) {
        if (GRAMMAR_TASK_MAP[id]) {
          stats.tasks[id] = grammarStatEntry(tasks[id], true);
        }
      });

      stats.streak = Math.max(0, Math.floor(Number(data.streak) || 0));
      stats.bestStreak = Math.max(
        stats.streak,
        Math.floor(Number(data.bestStreak) || 0)
      );
      stats.totalCorrect = Math.max(0, Math.floor(Number(data.totalCorrect) || 0));
      stats.totalWrong = Math.max(0, Math.floor(Number(data.totalWrong) || 0));
      stats.updatedAt = Number(data.updatedAt) || 0;
    } catch (error) {
      console.warn("Повреждённый прогресс грамматики:", error);
    }
  }

  function saveGrammar() {
    state.grammar.stats.updatedAt = Date.now();
    storageSet(KEYS.grammar, JSON.stringify(state.grammar.stats));
  }

  function grammarTopic(id) {
    for (let index = 0; index < GRAMMAR_TOPICS.length; index += 1) {
      if (GRAMMAR_TOPICS[index].id === id) {
        return GRAMMAR_TOPICS[index];
      }
    }
    return null;
  }

  function grammarTask(id) {
    return GRAMMAR_TASK_MAP[id] || null;
  }

  function grammarTaskStats(taskId) {
    return state.grammar.stats.tasks[taskId] || null;
  }

  function isGrammarProblemTask(task) {
    const stats = grammarTaskStats(task.id);
    return Boolean(stats && stats.wrong > 0 && stats.streak < 2);
  }

  function grammarProblemTasks() {
    return GRAMMAR_TASKS.filter(isGrammarProblemTask);
  }

  function grammarPool(ignoreMistakes) {
    const block = state.grammar.block;
    const topic = state.grammar.topic;
    const mode = state.grammar.mode;

    return GRAMMAR_TASKS.filter(function (task) {
      if (block !== "mix" && task.block !== block) {
        return false;
      }
      if (topic !== "mix" && task.topicId !== topic) {
        return false;
      }
      if (mode !== "mix" && task.kind !== mode) {
        return false;
      }
      if (!ignoreMistakes && state.grammar.mistakes && !isGrammarProblemTask(task)) {
        return false;
      }
      return true;
    });
  }

  function grammarPickQueue(pool) {
    const limit = Math.min(
      pool.length,
      state.grammar.topic === "mix" ? 15 : 12
    );
    // Fisher-Yates: каждое задание получает равный шанс, ответы не заучиваются по кругу.
    return shuffleArray(pool).slice(0, limit).map(function (task) {
      return task.id;
    });
  }

  function grammarResetSession() {
    state.grammar.phase = "intro";
    state.grammar.queue = [];
    state.grammar.index = 0;
    state.grammar.current = null;
    state.grammar.session = {
      correct: 0,
      wrong: 0,
      answered: 0,
      streak: 0,
      best: 0
    };
  }

  function grammarBuildTokens(task) {
    if (!task || task.kind !== "build") {
      return [];
    }
    return shuffleArray(
      task.answer.split(/\s+/).map(function (text, index) {
        return { id: "t" + index, text: text };
      })
    );
  }

  // Fisher–Yates shuffle: перемешиваем поверхностную копию, чтобы не менять
  // исходные массивы вариантов из базы заданий.
  function shuffleFisherYates(list) {
    const result = [...list];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const temporary = result[index];
      result[index] = result[randomIndex];
      result[randomIndex] = temporary;
    }
    return result;
  }

  // Сначала фиксируем текст и правильность варианта, затем перемешиваем список.
  function grammarShuffleOptionList(options, answer) {
    const items = (options || []).map(function (option) {
      return {
        text: option,
        isCorrect:
          grammarNormalizeAnswer(option) === grammarNormalizeAnswer(answer)
      };
    });
    return shuffleFisherYates(items);
  }

  // Перемешивание выполняется один раз при создании текущего задания:
  // для «Выбора в контексте» — один список, для «Мини-текста» — отдельно
  // для каждого пропуска.
  function grammarShuffleTaskOptions(task) {
    if (!task) {
      return { choiceOptions: [], textOptions: [] };
    }
    if (task.kind === "choice") {
      return {
        choiceOptions: grammarShuffleOptionList(task.options, task.answer),
        textOptions: []
      };
    }
    if (task.kind === "text") {
      return {
        choiceOptions: [],
        textOptions: task.gaps.map(function (gap) {
          return grammarShuffleOptionList(gap.options, gap.answer);
        })
      };
    }
    return { choiceOptions: [], textOptions: [] };
  }

  function grammarNewCurrent(taskId) {
    const task = grammarTask(taskId);
    const shuffled = grammarShuffleTaskOptions(task);
    return {
      id: taskId,
      status: "",
      selected: "",
      build: [],
      tokens: grammarBuildTokens(task),
      textAnswers: {},
      // Сохранённый порядок не меняется при перерисовке после клика.
      choiceOptions: shuffled.choiceOptions,
      textOptions: shuffled.textOptions
    };
  }

  function grammarCurrentTask() {
    if (!state.grammar.current) {
      return null;
    }
    return grammarTask(state.grammar.current.id);
  }

  function grammarStartSession() {
    const pool = grammarPool(false);
    if (!pool.length) {
      toast("По текущему фильтру нет заданий", "info");
      renderGrammar();
      return;
    }

    const queue = grammarPickQueue(pool);
    state.grammar.phase = "playing";
    state.grammar.queue = queue;
    state.grammar.index = 0;
    state.grammar.theoryOpen = false;
    state.grammar.session = {
      correct: 0,
      wrong: 0,
      answered: 0,
      streak: 0,
      best: 0
    };
    state.grammar.current = grammarNewCurrent(queue[0]);
    renderGrammar();
  }

  function grammarNext() {
    const current = state.grammar.current;
    if (!current || !current.status) {
      return;
    }

    if (state.grammar.index + 1 >= state.grammar.queue.length) {
      state.grammar.phase = "done";
      state.grammar.current = null;
      renderGrammar();
      return;
    }

    state.grammar.index += 1;
    state.grammar.current = grammarNewCurrent(
      state.grammar.queue[state.grammar.index]
    );
    renderGrammar();
  }

  function grammarNormalizeAnswer(value) {
    return String(value == null ? "" : value)
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  function grammarIsCorrect(task, value) {
    const normalized = grammarNormalizeAnswer(value);
    const candidates = [task.answer].concat(task.accept || []);
    return candidates.some(function (candidate) {
      return grammarNormalizeAnswer(candidate) === normalized;
    });
  }

  function grammarFillGaps(text, values) {
    return String(text || "").replace(/\{(\d+)\}/g, function (match, number) {
      const value = values[Number(number) - 1];
      return value == null ? "___" : value;
    });
  }

  function grammarSpeechText(task) {
    if (!task) {
      return "";
    }
    if (task.kind === "build") {
      return cleanText(task.answer);
    }
    if (task.kind === "text") {
      const values = task.gaps.map(function (gap) {
        return gap.answer;
      });
      return cleanText(grammarFillGaps(task.story, values));
    }
    const value = task.answer === "—" ? "" : task.answer;
    return cleanText(task.sentence.replace(/___/g, value));
  }

  function grammarDisplayAnswer(task) {
    if (task.kind === "text") {
      return task.gaps.map(function (gap) {
        return gap.answer;
      }).join(" · ");
    }
    return task.answer === "—" ? "— (без артикля)" : task.answer;
  }

  function grammarRecordAnswer(task, correct) {
    const stats = state.grammar.stats;
    const taskStats = grammarStatEntry(stats.tasks[task.id], true);
    const topicStats = grammarStatEntry(stats.topics[task.topicId], true);
    const session = state.grammar.session;

    taskStats.streak = correct ? taskStats.streak + 1 : 0;
    taskStats.best = Math.max(taskStats.best, taskStats.streak);
    taskStats.lastSeen = Date.now();
    taskStats.lastResult = correct ? "correct" : "wrong";
    if (correct) {
      taskStats.correct += 1;
      topicStats.correct += 1;
      topicStats.streak += 1;
      stats.totalCorrect += 1;
      session.correct += 1;
      session.streak += 1;
    } else {
      taskStats.wrong += 1;
      topicStats.wrong += 1;
      topicStats.streak = 0;
      stats.totalWrong += 1;
      session.wrong += 1;
      session.streak = 0;
    }
    topicStats.best = Math.max(topicStats.best, topicStats.streak);
    topicStats.lastSeen = Date.now();
    topicStats.lastResult = correct ? "correct" : "wrong";
    session.best = Math.max(session.best, session.streak);
    session.answered += 1;

    stats.tasks[task.id] = taskStats;
    stats.topics[task.topicId] = topicStats;
    stats.streak = correct ? stats.streak + 1 : 0;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    saveGrammar();
  }

  function grammarFinishAnswer(task, correct, selected) {
    const current = state.grammar.current;
    if (!current || current.status) {
      return;
    }

    current.status = correct ? "correct" : "wrong";
    current.selected = selected || "";
    grammarRecordAnswer(task, correct);

    if (task.kind === "spelling" || task.kind === "text") {
      grammarSpeak(grammarSpeechText(task));
    }

    renderGrammar();
    grammarFocusNext();
  }

  function grammarSpeak(text, button) {
    const value = cleanText(text);
    if (!value) {
      return;
    }
    speakEnglish(value, button || null);
  }

  function grammarFocusNext() {
    const next = els.grammarStage.querySelector("[data-grammar-action='next']");
    if (!next) {
      return;
    }
    try {
      next.focus({ preventScroll: true });
    } catch (error) {
      next.focus();
    }
  }

  function setGrammarBlock(block) {
    if (!GRAMMAR_BLOCK_LABELS[block] || state.grammar.block === block) {
      return;
    }
    state.grammar.block = block;
    state.grammar.topic = "mix";
    grammarResetSession();
    renderGrammar();
  }

  function setGrammarTopic(topicId) {
    const topic = grammarTopic(topicId);
    if (
      topicId !== "mix" &&
      (!topic || topic.block !== state.grammar.block)
    ) {
      return;
    }
    if (state.grammar.topic === topicId) {
      return;
    }
    state.grammar.topic = topicId;
    grammarResetSession();
    renderGrammar();
  }

  function setGrammarMode(mode) {
    if (!GRAMMAR_MODE_LABELS[mode] || state.grammar.mode === mode) {
      return;
    }
    state.grammar.mode = mode;
    grammarResetSession();
    renderGrammar();
  }

  function setGrammarMistakes(on) {
    const next = Boolean(on);
    if (state.grammar.mistakes === next) {
      return;
    }
    state.grammar.mistakes = next;
    grammarResetSession();
    renderGrammar();
  }

  function setGrammarTheory(open) {
    state.grammar.theoryOpen = Boolean(open);
    renderGrammar();
  }

  function grammarTheoryTopic() {
    if (state.grammar.topic !== "mix") {
      return grammarTopic(state.grammar.topic);
    }
    if (state.grammar.phase === "playing") {
      const task = grammarCurrentTask();
      if (task) {
        return grammarTopic(task.topicId);
      }
    }
    return null;
  }

  function resetGrammarProgress() {
    if (!window.confirm("Сбросить статистику грамматики, серию и список ошибок?")) {
      return;
    }
    state.grammar.stats = createGrammarStats();
    saveGrammar();
    grammarResetSession();
    renderGrammar();
    toast("Прогресс грамматики сброшен", "info");
  }

  function grammarSelectionTitle() {
    if (state.grammar.topic !== "mix") {
      const topic = grammarTopic(state.grammar.topic);
      if (topic) {
        return topic.title;
      }
    }
    if (state.grammar.block === "mix") {
      return "Микс: все темы";
    }
    return GRAMMAR_BLOCK_LABELS[state.grammar.block] + ": все темы";
  }

  function grammarCheatTopic() {
    if (state.grammar.topic !== "mix") {
      return grammarTopic(state.grammar.topic);
    }
    const task = grammarCurrentTask();
    if (task) {
      return grammarTopic(task.topicId);
    }
    return null;
  }

  function renderGrammar() {
    els.grammarBlocks.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.grammarBlock === state.grammar.block)
      );
    });
    els.grammarModes.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.grammarMode === state.grammar.mode)
      );
    });
    els.grammarMistakes.checked = state.grammar.mistakes;

    renderGrammarTopics();
    renderGrammarHeader();
    renderGrammarCheatSheet();
    renderGrammarStage();
  }

  function renderGrammarTopics() {
    els.grammarTopics.replaceChildren();

    if (state.grammar.block === "mix") {
      els.grammarTopics.append(
        makeEl(
          "span",
          "grammar-topic-note",
          "Все " + GRAMMAR_TOPICS.length + " тем вперемешку"
        )
      );
      return;
    }

    const blockTopics = GRAMMAR_TOPICS.filter(function (topic) {
      return topic.block === state.grammar.block;
    });

    const mix = makeEl("button", "grammar-topic", "Микс раздела");
    mix.type = "button";
    mix.dataset.grammarTopic = "mix";
    mix.setAttribute("aria-pressed", String(state.grammar.topic === "mix"));
    mix.addEventListener("click", function () {
      setGrammarTopic("mix");
    });
    els.grammarTopics.append(mix);

    blockTopics.forEach(function (topic) {
      const button = makeEl("button", "grammar-topic", topic.short);
      button.type = "button";
      button.dataset.grammarTopic = topic.id;
      button.setAttribute(
        "aria-pressed",
        String(state.grammar.topic === topic.id)
      );
      button.addEventListener("click", function () {
        setGrammarTopic(topic.id);
      });
      els.grammarTopics.append(button);
    });
  }

  function renderGrammarHeader() {
    const stats = state.grammar.stats;
    const totalAnswers = stats.totalCorrect + stats.totalWrong;
    const accuracy = totalAnswers
      ? Math.round((stats.totalCorrect / totalAnswers) * 100)
      : 0;
    const problems = grammarProblemTasks().length;
    const pool = grammarPool(false);

    els.grammarStatStreak.textContent = String(stats.streak);
    els.grammarStatAccuracy.textContent = totalAnswers ? accuracy + "%" : "—";
    els.grammarStatErrors.textContent = String(problems);
    els.grammarMistakesCount.textContent = String(problems);

    els.grammarTopicTitle.textContent = grammarSelectionTitle();

    let meta = GRAMMAR_BLOCK_LABELS[state.grammar.block] + " · " + GRAMMAR_MODE_LABELS[state.grammar.mode];
    meta += " · " + pool.length + " " + plural(pool.length, "задание", "задания", "заданий");
    if (state.grammar.mistakes) {
      meta += " · только ошибки";
    }
    els.grammarTopicMeta.textContent = meta;

    const session = state.grammar.session;
    const questionTotal = state.grammar.queue.length;
    let label = "Готов к старту";
    let sessionMeta = pool.length
      ? "Доступно " + pool.length + " " + plural(pool.length, "задание", "задания", "заданий")
      : "Нет заданий по фильтру";

    if (state.grammar.phase === "playing" && state.grammar.current) {
      label = "Задание " + (state.grammar.index + 1) + " из " + questionTotal;
      sessionMeta =
        "Серия: " + session.streak + " · Ошибки: " + session.wrong;
    } else if (state.grammar.phase === "done") {
      label = "Сессия завершена";
      sessionMeta =
        "Верно: " + session.correct + " из " + session.answered;
    }

    els.grammarSessionLabel.textContent = label;
    els.grammarSessionMeta.textContent = sessionMeta;

    const percent = questionTotal
      ? Math.round((session.answered / questionTotal) * 100)
      : 0;
    els.grammarProgressBar.style.width = percent + "%";
    els.grammarProgress.setAttribute("aria-valuenow", String(percent));
  }

  function renderGrammarCheatSheet() {
    const topic = grammarCheatTopic();
    els.grammarCheatsheetBody.replaceChildren();

    if (!topic) {
      els.grammarCheatsheetLabel.textContent = "Шпаргалка по правилу";
      els.grammarCheatsheetBody.append(
        makeEl(
          "p",
          "grammar-cheatsheet__hint",
          "Выберите тему или начните тренировку — формула появится здесь под текущим заданием."
        )
      );
      return;
    }

    els.grammarCheatsheetLabel.textContent = "Шпаргалка: " + topic.short;
    els.grammarCheatsheetBody.append(
      makeEl("p", "grammar-rule__name", topic.title)
    );
    els.grammarCheatsheetBody.append(
      makeEl("p", "grammar-rule__formula", topic.rule.formula)
    );

    const examples = makeEl("ul", "grammar-rule__examples");
    topic.rule.examples.forEach(function (example) {
      examples.append(makeEl("li", "", example));
    });
    els.grammarCheatsheetBody.append(examples);

    topic.rule.markers.forEach(function (marker) {
      const line = makeEl("p", "grammar-rule__markers");
      line.append(makeEl("strong", "", "Маркеры: "));
      line.append(document.createTextNode(marker));
      els.grammarCheatsheetBody.append(line);
    });
  }

  function renderGrammarStage() {
    els.grammarStage.replaceChildren();

    if (state.grammar.theoryOpen) {
      els.grammarStage.append(renderGrammarTheory());
      return;
    }

    if (state.grammar.phase === "playing") {
      const question = renderGrammarQuestion();
      if (question) {
        els.grammarStage.append(question);
      }
      return;
    }

    if (state.grammar.phase === "done") {
      els.grammarStage.append(renderGrammarSummary());
      return;
    }

    els.grammarStage.append(renderGrammarIntro());
  }

  function renderGrammarIntro() {
    const pool = grammarPool(false);
    const panel = makeEl("section", "panel grammar-intro");
    panel.append(makeEl("p", "grammar-eyebrow", "Интерактивная практика"));
    panel.append(makeEl("h2", "", grammarSelectionTitle()));

    let lead = "Задания идут потоком и перемешиваются, а после каждого ответа есть разбор на русском.";
    if (state.grammar.block === "present") {
      lead = "Четыре времени Present: привычка, процесс, результат и длительность — в живых контекстах.";
    } else if (state.grammar.block === "past") {
      lead = "Четыре времени Past: завершённое событие, процесс, предпрошедшее и его длительность.";
    } else if (state.grammar.block === "compare") {
      lead = "Сравнительные тренажёры: учимся выбирать время по смыслу и словам-маркерам.";
    } else if (state.grammar.block === "spelling") {
      lead = "Окончания, три формы глагола и слова, которые легко перепутать.";
    }
    if (state.grammar.topic !== "mix") {
      const topic = grammarTopic(state.grammar.topic);
      if (topic) {
        lead = topic.subtitle;
      }
    }
    if (state.grammar.mistakes) {
      lead = "Включён фильтр ошибок: в сессию попадут только задания, где вы ошибались и ещё не закрепили результат двумя верными ответами.";
    }
    panel.append(makeEl("p", "", lead));

    const badges = makeEl("div", "grammar-intro__badges");
    badges.append(
      makeEl("span", "grammar-badge", GRAMMAR_BLOCK_LABELS[state.grammar.block])
    );
    badges.append(
      makeEl("span", "grammar-badge grammar-badge--mode", GRAMMAR_MODE_LABELS[state.grammar.mode])
    );
    badges.append(
      makeEl(
        "span",
        "grammar-badge",
        pool.length + " " + plural(pool.length, "задание", "задания", "заданий")
      )
    );
    panel.append(badges);

    const theoryTopic = grammarTheoryTopic();
    if (theoryTopic) {
      panel.append(renderGrammarTheoryPreview(theoryTopic));
    }

    if (!pool.length) {
      const note = makeEl(
        "p",
        "",
        state.grammar.mistakes
          ? "В этом срезе нет неотработанных ошибок. Выключите фильтр или закрепите другой раздел."
          : "Для выбранного сочетания темы и режима нет заданий. Попробуйте «Все типы» или другой раздел."
      );
      panel.append(note);

      const actions = makeEl("div", "grammar-actions");
      const theory = makeEl(
        "button",
        "btn btn--ghost",
        "Теория и шпаргалка"
      );
      theory.type = "button";
      theory.dataset.grammarAction = "theory-open";
      actions.append(theory);
      if (state.grammar.mistakes) {
        const clear = makeEl("button", "btn btn--primary", "Показать все задания");
        clear.type = "button";
        clear.dataset.grammarAction = "clear-filter";
        actions.append(clear);
      }
      panel.append(actions);
      return panel;
    }

    const notes = makeEl("ul", "grammar-intro__notes");
    notes.append(
      makeEl("li", "", "После каждого ответа — разбор на русском: почему верно и почему не подходят другие варианты.")
    );
    notes.append(
      makeEl("li", "", "Теория и шпаргалка открываются перед практикой и во время тренировки.")
    );
    notes.append(
      makeEl("li", "", "Две верные попытки подряд убирают задание из фильтра ошибок.")
    );
    panel.append(notes);

    const actions = makeEl("div", "grammar-actions");
    const theory = makeEl("button", "btn btn--ghost", "Теория и шпаргалка");
    theory.type = "button";
    theory.dataset.grammarAction = "theory-open";
    const problems = grammarProblemTasks().length;
    if (problems && !state.grammar.mistakes) {
      const mistakes = makeEl(
        "button",
        "btn btn--ghost",
        "Отработать ошибки (" + problems + ")"
      );
      mistakes.type = "button";
      mistakes.dataset.grammarAction = "mistakes-start";
      actions.append(theory, mistakes);
    } else {
      actions.append(theory);
    }
    const start = makeEl("button", "btn btn--primary", "Начать тренировку");
    start.type = "button";
    start.dataset.grammarAction = "start";
    actions.append(start);
    panel.append(actions);
    return panel;
  }

  function renderGrammarTheoryPreview(topic) {
    if (!topic || !topic.theory) {
      return document.createDocumentFragment();
    }
    const theory = topic.theory;
    const box = makeEl("div", "grammar-theory-preview");
    box.append(makeEl("p", "grammar-theory-preview__label", "Теория перед практикой"));
    box.append(makeEl("h3", "grammar-theory-preview__title", theory.title));
    box.append(makeEl("p", "grammar-rule__formula", theory.formula));

    const when = makeEl("ul", "grammar-theory-list");
    theory.when.slice(0, 2).forEach(function (line) {
      when.append(makeEl("li", "", line));
    });
    box.append(when);

    if (theory.examples.length) {
      const example = theory.examples[0];
      const line = makeEl("p", "grammar-theory-preview__example");
      line.append(makeEl("strong", "", example[0]));
      line.append(document.createTextNode(" — " + example[1]));
      box.append(line);
    }

    return box;
  }

  function renderGrammarTheory() {
    const topic = grammarTheoryTopic();
    const panel = makeEl("section", "panel grammar-theory");
    const top = makeEl("div", "grammar-theory__top");
    top.append(makeEl("p", "grammar-eyebrow", "Теория и шпаргалка"));
    top.append(
      makeEl("h2", "", topic ? topic.theory.title : "Как не перепутать времена")
    );
    const practice = makeEl("button", "btn btn--primary", "К практике");
    practice.type = "button";
    practice.dataset.grammarAction = "theory-close";
    top.append(practice);
    panel.append(top);

    if (topic && topic.theory) {
      const theory = topic.theory;
      panel.append(makeEl("p", "grammar-theory__tagline", topic.subtitle));

      const when = makeEl("section", "grammar-theory__section");
      when.append(makeEl("h3", "", "Когда используется"));
      const whenList = makeEl("ul", "grammar-theory-list");
      theory.when.forEach(function (line) {
        whenList.append(makeEl("li", "", line));
      });
      when.append(whenList);
      panel.append(when);

      const examples = makeEl("section", "grammar-theory__section");
      examples.append(makeEl("h3", "", "Живые примеры"));
      const exampleList = makeEl("ul", "grammar-theory-examples");
      theory.examples.forEach(function (pair) {
        const item = makeEl("li", "");
        item.append(makeEl("strong", "", pair[0]));
        item.append(makeEl("span", "grammar-theory-examples__ru", pair[1]));
        exampleList.append(item);
      });
      examples.append(exampleList);
      panel.append(examples);

      const forms = makeEl("section", "grammar-theory__section");
      forms.append(makeEl("h3", "", "Формулы образования"));
      const formTable = makeEl("table", "grammar-table grammar-table--forms");
      const formHead = makeEl("thead", "");
      const formHeadRow = makeEl("tr", "");
      ["", "Формула", "Пример"].forEach(function (label) {
        formHeadRow.append(makeEl("th", "", label));
      });
      formHead.append(formHeadRow);
      formTable.append(formHead);
      const formBody = makeEl("tbody", "");
      theory.forms.forEach(function (row) {
        const tr = makeEl("tr", "");
        const sign = makeEl("td", "");
        sign.append(makeEl("span", "grammar-form-sign", row.sign));
        tr.append(sign);
        tr.append(makeEl("td", "", row.pattern));
        tr.append(makeEl("td", "grammar-table__example", row.example));
        formBody.append(tr);
      });
      formTable.append(formBody);
      forms.append(formTable);
      panel.append(forms);

      const markers = makeEl("section", "grammar-theory__section");
      markers.append(makeEl("h3", "", "Слова-маркеры"));
      const markerList = makeEl("div", "grammar-theory-markers");
      theory.markers.forEach(function (pair) {
        const chip = makeEl("span", "grammar-marker");
        chip.append(makeEl("strong", "", pair[0]));
        chip.append(document.createTextNode(" — " + pair[1]));
        markerList.append(chip);
      });
      markers.append(markerList);
      panel.append(markers);

      if (topic.block !== "spelling") {
        panel.append(renderGrammarCompareTable(false));
      }
    } else {
      panel.append(
        makeEl(
          "p",
          "grammar-theory__tagline",
          "Выберите тему слева, чтобы увидеть её правило целиком. Ниже — общая таблица времён и четыре подсказки, как их различать."
        )
      );
      panel.append(renderGrammarCompareTable(true));
    }

    panel.append(
      makeEl(
        "p",
        "grammar-theory__hint",
        "Объяснения в заданиях опираются на смысл ситуации и слова-маркеры: usually, now, yesterday, while, by the time."
      )
    );
    return panel;
  }

  function renderGrammarCompareTable(withNotes) {
    const wrap = makeEl("section", "grammar-theory__section grammar-compare");
    wrap.append(makeEl("h3", "", "Как не перепутать времена"));
    wrap.append(
      makeEl(
        "p",
        "grammar-theory__hint",
        "Короткая сравнительная таблица: формула, смысл и слова-маркеры."
      )
    );

    const table = makeEl("table", "grammar-table grammar-compare__table");
    const head = makeEl("thead", "");
    const headRow = makeEl("tr", "");
    ["Время", "Формула", "Когда", "Маркеры"].forEach(function (label) {
      headRow.append(makeEl("th", "", label));
    });
    head.append(headRow);
    table.append(head);
    const body = makeEl("tbody", "");
    GRAMMAR_COMPARE_TABLE.forEach(function (row) {
      const tr = makeEl("tr", "");
      tr.append(makeEl("td", "grammar-table__tense", row.name));
      tr.append(makeEl("td", "grammar-table__formula", row.formula));
      tr.append(makeEl("td", "", row.use));
      tr.append(makeEl("td", "grammar-table__markers", row.markers));
      body.append(tr);
    });
    table.append(body);
    wrap.append(table);

    if (withNotes) {
      const notes = makeEl("div", "grammar-compare__notes");
      GRAMMAR_COMPARE_NOTES.forEach(function (note) {
        const card = makeEl("article", "grammar-compare__note");
        card.append(makeEl("h4", "", note.title));
        const list = makeEl("ul", "");
        list.append(makeEl("li", "", note.left));
        list.append(makeEl("li", "", note.right));
        list.append(makeEl("li", "grammar-compare__test", note.test));
        card.append(list);
        notes.append(card);
      });
      wrap.append(notes);
    }
    return wrap;
  }

  function renderGrammarSummary() {
    const session = state.grammar.session;
    const total = session.answered;
    const accuracy = total ? Math.round((session.correct / total) * 100) : 0;
    const problems = grammarProblemTasks().length;
    const panel = makeEl("section", "panel grammar-summary");
    panel.append(makeEl("div", "grammar-summary__icon", "✓"));
    panel.append(makeEl("h2", "", "Сессия завершена"));
    panel.append(
      makeEl(
        "p",
        "",
        "Верно " +
          session.correct +
          " из " +
          total +
          " · точность " +
          accuracy +
          "%. Серия и ошибки сохранены в этом браузере."
      )
    );

    const stats = makeEl("div", "grammar-summary__stats");
    stats.append(makeEl("span", "grammar-chip", "Верно: " + session.correct));
    stats.append(makeEl("span", "grammar-chip", "Ошибки: " + session.wrong));
    stats.append(
      makeEl("span", "grammar-chip", "Лучшая серия: " + session.best)
    );
    stats.append(
      makeEl(
        "span",
        "grammar-chip",
        "Всего в базе: " + GRAMMAR_TASKS.length
      )
    );
    panel.append(stats);

    if (problems) {
      panel.append(
        makeEl(
          "p",
          "",
          "Осталось " +
            problems +
            " " +
            plural(problems, "задание", "задания", "заданий") +
            " для отработки ошибок."
        )
      );
    } else {
      panel.append(
        makeEl(
          "p",
          "",
          "Неотработанных ошибок нет. Можно выбрать другую тему или повторить эту сессию."
        )
      );
    }

    const actions = makeEl("div", "grammar-summary__actions");
    const again = makeEl("button", "btn btn--primary", "Ещё раз");
    again.type = "button";
    again.dataset.grammarAction = "start";
    actions.append(again);

    if (problems) {
      const mistakes = makeEl("button", "btn btn--ghost", "Отработать ошибки");
      mistakes.type = "button";
      mistakes.dataset.grammarAction = "mistakes-start";
      actions.append(mistakes);
    }

    const settings = makeEl("button", "btn btn--ghost", "Сменить настройки");
    settings.type = "button";
    settings.dataset.grammarAction = "intro";
    actions.append(settings);
    panel.append(actions);
    return panel;
  }

  function grammarClozeNode(text, fill, answered, className) {
    const node = makeEl("p", className || "grammar-sentence");
    const pieces = String(text || "").split("___");

    pieces.forEach(function (piece, index) {
      if (index > 0) {
        node.append(
          makeEl(
            "span",
            "grammar-gap" + (answered ? " grammar-gap--filled" : ""),
            fill
          )
        );
      }
      if (piece) {
        node.append(document.createTextNode(piece));
      }
    });

    return node;
  }

  function grammarSentenceNode(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const fill = answered
      ? task.answer === "—"
        ? "—"
        : task.answer
      : "___";
    return grammarClozeNode(task.sentence, fill, answered);
  }

  function grammarDialogueNode(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const fill = answered ? task.answer : "___";
    const wrap = makeEl("div", "grammar-dialogue");
    task.dialogue.forEach(function (line) {
      wrap.append(
        grammarClozeNode(line, fill, answered, "grammar-dialogue__line")
      );
    });
    return wrap;
  }

  function grammarTextStoryNode(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const node = makeEl("p", "grammar-sentence grammar-story");
    const source = String(task.story || "");
    const pattern = /\{(\d+)\}/g;
    let lastIndex = 0;
    let match = pattern.exec(source);

    while (match) {
      if (match.index > lastIndex) {
        node.append(document.createTextNode(source.slice(lastIndex, match.index)));
      }
      const gapIndex = Number(match[1]) - 1;
      const value = answered
        ? task.gaps[gapIndex].answer
        : current && current.textAnswers[gapIndex]
          ? current.textAnswers[gapIndex]
          : "___";
      node.append(
        makeEl(
          "span",
          "grammar-gap" + (value !== "___" ? " grammar-gap--filled" : ""),
          value
        )
      );
      lastIndex = pattern.lastIndex;
      match = pattern.exec(source);
    }

    if (lastIndex < source.length) {
      node.append(document.createTextNode(source.slice(lastIndex)));
    }
    return node;
  }

  function renderGrammarQuestion() {
    const task = grammarCurrentTask();
    if (!task) {
      return null;
    }

    const topic = grammarTopic(task.topicId);
    const panel = makeEl("section", "panel grammar-question");

    const top = makeEl("div", "grammar-question__top");
    const badges = makeEl("div", "grammar-question__badges");
    badges.append(
      makeEl("span", "grammar-badge", topic ? topic.short : "Грамматика")
    );
    badges.append(
      makeEl(
        "span",
        "grammar-badge grammar-badge--mode",
        GRAMMAR_TASK_KIND_LABELS[task.kind]
      )
    );
    top.append(badges);
    top.append(
      makeEl(
        "span",
        "grammar-streak",
        "Серия: " + state.grammar.session.streak
      )
    );
    panel.append(top);

    let instruction = "Выберите правильный вариант";
    if (task.kind === "build") {
      instruction = "Соберите английское предложение по переводу";
    } else if (task.kind === "spelling") {
      instruction = task.options
        ? "Выберите верное написание"
        : "Впишите пропущенную форму";
    } else if (task.kind === "text") {
      instruction = "Заполните пропуски в мини-тексте";
    }
    panel.append(makeEl("p", "grammar-instruction", instruction));

    const prompt = makeEl("div", "grammar-prompt");
    if (task.kind === "build") {
      prompt.append(makeEl("p", "grammar-sentence", task.prompt));
      prompt.append(
        makeEl(
          "p",
          "grammar-translation",
          "Слова можно добавлять по одному, а клик по слову в ответе отменяет выбор."
        )
      );
    } else if (task.kind === "text") {
      prompt.append(makeEl("p", "grammar-story-title", task.title));
      prompt.append(grammarTextStoryNode(task));
    } else if (task.dialogue) {
      prompt.append(grammarDialogueNode(task));
      if (task.hint) {
        prompt.append(
          makeEl("p", "grammar-translation", "Подсказка: " + task.hint)
        );
      }
    } else {
      prompt.append(grammarSentenceNode(task));
      if (task.hint) {
        prompt.append(
          makeEl("p", "grammar-translation", "Подсказка: " + task.hint)
        );
      }
    }
    panel.append(prompt);

    if (task.kind === "choice") {
      panel.append(renderGrammarChoice(task));
    } else if (task.kind === "build") {
      panel.append(renderGrammarBuild(task));
    } else if (task.kind === "text") {
      panel.append(renderGrammarText(task));
    } else if (task.options) {
      panel.append(renderGrammarChoice(task));
    } else {
      panel.append(renderGrammarSpelling(task));
    }

    const feedback = renderGrammarFeedback(task);
    if (feedback) {
      panel.append(feedback);
    }

    return panel;
  }

  function renderGrammarChoice(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const grid = makeEl("div", "grammar-options");
    const options =
      current &&
      Array.isArray(current.choiceOptions) &&
      current.choiceOptions.length
        ? current.choiceOptions
        : (task.options || []).map(function (option) {
            return {
              text: option,
              isCorrect:
                grammarNormalizeAnswer(option) ===
                grammarNormalizeAnswer(task.answer)
            };
          });

    options.forEach(function (optionState) {
      const option = optionState.text;
      const button = makeEl(
        "button",
        "trainer-option grammar-option",
        option
      );
      button.type = "button";
      button.dataset.value = option;

      if (answered) {
        button.disabled = true;
        if (optionState.isCorrect) {
          button.classList.add("is-correct");
        } else if (
          grammarNormalizeAnswer(option) ===
          grammarNormalizeAnswer(current.selected)
        ) {
          button.classList.add("is-wrong");
        } else {
          button.classList.add("is-muted");
        }
      }
      grid.append(button);
    });

    return grid;
  }

  function renderGrammarBuild(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const wrap = makeEl("div", "grammar-build");
    const answerBox = makeEl("div", "build-answer grammar-build-answer");
    answerBox.setAttribute("aria-live", "polite");

    const byId = {};
    current.tokens.forEach(function (token) {
      byId[token.id] = token;
    });

    current.build.forEach(function (id) {
      const token = byId[id];
      if (!token) {
        return;
      }
      const button = makeEl(
        "button",
        "grammar-token grammar-token--placed",
        token.text
      );
      button.type = "button";
      button.dataset.grammarToken = id;
      button.dataset.grammarPlace = "answer";
      button.setAttribute("aria-label", "Убрать слово " + token.text);
      button.title = "Убрать слово";
      if (answered) {
        button.disabled = true;
      }
      answerBox.append(button);
    });

    if (!current.build.length) {
      answerBox.append(
        makeEl(
          "span",
          "grammar-build__hint",
          "Нажимайте на карточки слов — они появятся здесь."
        )
      );
    }
    wrap.append(answerBox);

    const tokens = makeEl("div", "grammar-tokens");
    current.tokens.forEach(function (token) {
      const used = current.build.indexOf(token.id) !== -1;
      const button = makeEl("button", "grammar-token", token.text);
      button.type = "button";
      button.dataset.grammarToken = token.id;
      button.setAttribute("aria-label", "Добавить слово " + token.text);
      if (used || answered) {
        button.disabled = true;
      }
      tokens.append(button);
    });
    wrap.append(tokens);

    const actions = makeEl("div", "grammar-actions");
    const remove = makeEl("button", "btn btn--ghost", "← Убрать слово");
    remove.type = "button";
    remove.dataset.grammarAction = "remove-last";
    if (!current.build.length || answered) {
      remove.disabled = true;
    }
    const clear = makeEl("button", "btn btn--ghost", "Очистить");
    clear.type = "button";
    clear.dataset.grammarAction = "clear-build";
    if (!current.build.length || answered) {
      clear.disabled = true;
    }
    const check = makeEl("button", "btn btn--primary", "Проверить");
    check.type = "button";
    check.dataset.grammarAction = "check-build";
    if (answered || current.build.length !== current.tokens.length) {
      check.disabled = true;
    }
    actions.append(remove, clear, check);
    wrap.append(actions);
    return wrap;
  }

  function renderGrammarText(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const wrap = makeEl("div", "grammar-text");

    task.gaps.forEach(function (gap, gapIndex) {
      const chosen = current.textAnswers[gapIndex] || "";
      const locked = Boolean(chosen) || answered;
      const correct =
        Boolean(chosen) &&
        grammarNormalizeAnswer(chosen) === grammarNormalizeAnswer(gap.answer);
      const block = makeEl("div", "grammar-text-gap");
      block.append(
        makeEl("p", "grammar-text-gap__label", "Пропуск " + (gapIndex + 1))
      );

      const options = makeEl("div", "grammar-text-gap__options");
      const gapOptions =
        current &&
        Array.isArray(current.textOptions) &&
        Array.isArray(current.textOptions[gapIndex])
          ? current.textOptions[gapIndex]
          : [];
      gapOptions.forEach(function (optionState) {
        const option = optionState.text;
        const button = makeEl(
          "button",
          "trainer-option grammar-option grammar-text-option",
          option
        );
        button.type = "button";
        button.dataset.grammarGap = String(gapIndex);
        button.dataset.value = option;

        if (locked) {
          button.disabled = true;
          if (optionState.isCorrect) {
            button.classList.add("is-correct");
          } else if (
            grammarNormalizeAnswer(option) ===
            grammarNormalizeAnswer(chosen)
          ) {
            button.classList.add("is-wrong");
          } else {
            button.classList.add("is-muted");
          }
        }
        options.append(button);
      });
      block.append(options);

      if (locked) {
        const result = makeEl(
          "p",
          "grammar-text-gap__result " +
            (correct
              ? "trainer__feedback--correct"
              : "trainer__feedback--wrong"),
          correct ? "Верно" : "Неверно — правильный ответ: " + gap.answer
        );
        block.append(result);
        block.append(
          makeEl("p", "grammar-text-gap__explain", gap.explanation)
        );
        if (gap.whyNot) {
          block.append(
            makeEl("p", "grammar-text-gap__why", "Почему не другие: " + gap.whyNot)
          );
        }
      }
      wrap.append(block);
    });

    return wrap;
  }

  function renderGrammarSpelling(task) {
    const current = state.grammar.current;
    const answered = Boolean(current && current.status);
    const form = makeEl("form", "grammar-input-form");
    form.dataset.grammarForm = "spelling";
    form.autocomplete = "off";
    form.noValidate = true;

    const input = makeEl("input", "grammar-input");
    input.type = "text";
    input.name = "answer";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = "Впишите слово или форму";
    input.setAttribute("aria-label", "Пропущенная форма");

    if (answered) {
      input.value = current.selected || task.answer;
      input.disabled = true;
      input.classList.add(
        current.status === "correct" ? "is-correct" : "is-wrong"
      );
    }

    const submit = makeEl("button", "btn btn--primary", "Проверить");
    submit.type = "submit";
    if (answered) {
      submit.disabled = true;
    }

    form.append(input, submit);
    return form;
  }

  function createGrammarSpeakButton(text) {
    const button = makeEl("button", "speak-btn grammar-speak", "🔊");
    button.type = "button";
    button.dataset.grammarAction = "speak";
    button.dataset.text = text;
    button.setAttribute("aria-label", "Прослушать правильное предложение");
    button.title = "Прослушать предложение";
    return button;
  }

  function renderGrammarFeedback(task) {
    const current = state.grammar.current;
    if (!current || !current.status) {
      return null;
    }

    const correct = current.status === "correct";
    const box = makeEl(
      "div",
      "trainer__feedback grammar-feedback " +
        (correct
          ? "trainer__feedback--correct"
          : "trainer__feedback--wrong")
    );
    box.setAttribute("role", "status");

    const head = makeEl("div", "grammar-feedback__head");
    head.append(
      makeEl(
        "p",
        "trainer__feedback-title",
        correct ? "Верно! +1 к серии" : "Почти! Разбираем правило"
      )
    );
    head.append(createGrammarSpeakButton(grammarSpeechText(task)));
    box.append(head);

    const answer = makeEl("p", "grammar-feedback__answer");
    answer.append(makeEl("span", "grammar-feedback__answer-label", "Правильно: "));
    answer.append(makeEl("strong", "", grammarDisplayAnswer(task)));
    box.append(answer);

    if (task.kind !== "build") {
      box.append(
        makeEl("p", "grammar-feedback__sentence", grammarSpeechText(task))
      );
    }

    box.append(makeEl("p", "trainer__feedback-text", task.explanation));
    if (task.whyNot) {
      box.append(
        makeEl(
          "p",
          "trainer__feedback-why grammar-feedback__why",
          "Почему не другие варианты: " + task.whyNot
        )
      );
    }

    const actions = makeEl("div", "grammar-feedback__actions");
    const next = makeEl(
      "button",
      "btn btn--primary grammar-next",
      state.grammar.index + 1 >= state.grammar.queue.length
        ? "Итоги →"
        : "Дальше →"
    );
    next.type = "button";
    next.dataset.grammarAction = "next";
    actions.append(next);
    box.append(actions);

    return box;
  }

  function answerGrammarChoice(value) {
    const task = grammarCurrentTask();
    if (!task || !state.grammar.current || state.grammar.current.status) {
      return;
    }
    grammarFinishAnswer(task, grammarIsCorrect(task, value), value);
  }

  function answerGrammarTextGap(gapIndex, value) {
    const task = grammarCurrentTask();
    const current = state.grammar.current;
    if (
      !task ||
      !current ||
      current.status ||
      task.kind !== "text" ||
      current.textAnswers[gapIndex] != null
    ) {
      return;
    }

    current.textAnswers[gapIndex] = value;
    const complete = task.gaps.every(function (gap, index) {
      return current.textAnswers[index] != null;
    });

    if (!complete) {
      renderGrammarStage();
      return;
    }

    const correct = task.gaps.every(function (gap, index) {
      return (
        grammarNormalizeAnswer(current.textAnswers[index]) ===
        grammarNormalizeAnswer(gap.answer)
      );
    });
    const selected = task.gaps
      .map(function (gap, index) {
        return current.textAnswers[index];
      })
      .join(" ");
    grammarFinishAnswer(task, correct, selected);
  }

  function grammarCheckBuild() {
    const task = grammarCurrentTask();
    const current = state.grammar.current;
    if (!task || !current || current.status) {
      return;
    }
    if (current.build.length !== current.tokens.length) {
      toast("Сначала используйте все карточки слов", "info");
      return;
    }

    const byId = {};
    current.tokens.forEach(function (token) {
      byId[token.id] = token;
    });
    const selected = current.build
      .map(function (id) {
        return byId[id] ? byId[id].text : "";
      })
      .join(" ");
    grammarFinishAnswer(task, grammarIsCorrect(task, selected), selected);
  }

  function submitGrammarSpelling(value) {
    const task = grammarCurrentTask();
    if (!task || !state.grammar.current || state.grammar.current.status) {
      return;
    }
    const answer = String(value == null ? "" : value).trim();
    if (!answer) {
      toast("Впишите пропущенную форму", "info");
      const input = els.grammarStage.querySelector(".grammar-input");
      if (input) {
        input.focus();
      }
      return;
    }
    grammarFinishAnswer(task, grammarIsCorrect(task, answer), answer);
  }

  function handleGrammarClick(event) {
    const actionEl = event.target.closest("[data-grammar-action]");
    if (actionEl) {
      const action = actionEl.dataset.grammarAction;
      if (action === "start") {
        grammarStartSession();
      } else if (action === "next") {
        grammarNext();
      } else if (action === "speak") {
        grammarSpeak(actionEl.dataset.text, actionEl);
      } else if (action === "clear-filter") {
        setGrammarMistakes(false);
      } else if (action === "mistakes-start") {
        setGrammarMistakes(true);
        if (state.grammar.mistakes) {
          grammarStartSession();
        }
      } else if (action === "intro") {
        grammarResetSession();
        renderGrammar();
      } else if (action === "theory-open") {
        setGrammarTheory(true);
      } else if (action === "theory-close") {
        setGrammarTheory(false);
      } else if (action === "remove-last") {
        if (state.grammar.current && !state.grammar.current.status) {
          state.grammar.current.build.pop();
          renderGrammarStage();
        }
      } else if (action === "clear-build") {
        if (state.grammar.current && !state.grammar.current.status) {
          state.grammar.current.build = [];
          renderGrammarStage();
        }
      } else if (action === "check-build") {
        grammarCheckBuild();
      }
      return;
    }

    const token = event.target.closest("[data-grammar-token]");
    if (token) {
      const current = state.grammar.current;
      if (!current || current.status) {
        return;
      }
      const id = token.dataset.grammarToken;
      if (token.dataset.grammarPlace === "answer") {
        current.build = current.build.filter(function (value) {
          return value !== id;
        });
      } else if (current.build.indexOf(id) === -1) {
        current.build.push(id);
      }
      renderGrammarStage();
      return;
    }

    const textOption = event.target.closest(".grammar-text-option");
    if (textOption && !textOption.disabled) {
      answerGrammarTextGap(
        Number(textOption.dataset.grammarGap),
        textOption.dataset.value
      );
      return;
    }

    const option = event.target.closest(".grammar-option");
    if (option && !option.disabled) {
      answerGrammarChoice(option.dataset.value);
    }
  }

  function handleGrammarSubmit(event) {
    const form = event.target.closest("[data-grammar-form='spelling']");
    if (!form) {
      return;
    }
    event.preventDefault();
    const input = form.querySelector("input");
    submitGrammarSpelling(input ? input.value : "");
  }

  /* ==========================================================
     GitHub Gist sync
     ========================================================== */

  function hasSyncCredentials() {
    return Boolean(state.sync.token && state.sync.gistId);
  }

  function parseGistId(value) {
    const raw = String(value || "").trim();
    if (!raw) {
      return "";
    }

    // Ссылку принимаем и без схемы: gist.github.com/user/abc123, и с хвостом
    // raw/revisions — id всегда первый hex-сегмент после имени пользователя.
    const linkMatch = raw.match(
      /^(?:https?:\/\/)?(?:www\.)?gist\.github\.com\/(?:[^/?#]+\/)?([0-9a-f]+)/i
    );
    if (linkMatch) {
      return linkMatch[1];
    }

    let result = raw;
    if (/^https?:\/\//i.test(result)) {
      try {
        const url = new URL(result);
        const parts = url.pathname.split("/").filter(Boolean);
        result = parts.length ? parts[parts.length - 1] : "";
      } catch (error) {
        /* оставляем строку как есть */
      }
    }
    return result.split(/[?#]/)[0].replace(/\/+$/, "");
  }

  function readSyncCredentials(requireGist) {
    const token = els.syncToken.value.trim();
    if (!token) {
      toast("Введите GitHub token", "error");
      els.syncToken.focus();
      return null;
    }

    const gistId = parseGistId(els.syncGist.value);
    if (requireGist && !gistId) {
      toast("Введите ID или ссылку на gist", "error");
      els.syncGist.focus();
      return null;
    }

    state.sync.token = token;
    if (gistId) {
      state.sync.gistId = gistId;
      els.syncGist.value = gistId;
    }
    saveSyncSettings();
    return { token: token, gistId: gistId };
  }

  function openSyncDialog() {
    els.syncToken.value = state.sync.token;
    els.syncGist.value = state.sync.gistId;
    updateSyncStatus();
    els.syncDialog.showModal();

    window.setTimeout(function () {
      if (state.sync.token) {
        els.syncGist.focus();
      } else {
        els.syncToken.focus();
      }
    }, 30);
  }

  async function githubRequest(path, options) {
    const opts = options || {};
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + state.sync.token,
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (opts.body) {
      headers["Content-Type"] = "application/json";
    }

    let response;
    try {
      response = await fetch(GIST_API + path, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body
      });
    } catch (error) {
      throw new Error("Нет соединения с GitHub");
    }

    if (!response.ok) {
      let message = "";
      try {
        const payload = await response.json();
        message = payload && payload.message ? payload.message : "";
      } catch (error) {
        /* тело ответа не JSON */
      }

      if (response.status === 401) {
        message = "Неверный или просроченный токен GitHub";
      } else if (response.status === 404) {
        message = "Gist не найден или у токена нет доступа";
      } else if (response.status === 403) {
        message = message || "Доступ запрещён — проверьте scope gist";
      } else if (!message) {
        message = "Ошибка GitHub (" + response.status + ")";
      }

      throw new Error(message);
    }

    if (response.status === 204) {
      return null;
    }
    return response.json();
  }

  function gistPayload(updatedAt) {
    return JSON.stringify(
      {
        app: "WordFlip",
        version: 2,
        updatedAt: updatedAt,
        scheduleUpdatedAt: state.schedule.updatedAt,
        words: state.words,
        schedule: {
          updatedAt: state.schedule.updatedAt,
          words: state.schedule.words
        }
      },
      null,
      2
    );
  }

  async function patchGist(updatedAt) {
    return githubRequest("/gists/" + encodeURIComponent(state.sync.gistId), {
      method: "PATCH",
      body: JSON.stringify({
        files: {
          [GIST_FILE]: {
            content: gistPayload(updatedAt)
          }
        }
      })
    });
  }

  async function fetchGist() {
    if (!hasSyncCredentials()) {
      throw new Error("Синхронизация не настроена");
    }

    const gist = await githubRequest(
      "/gists/" + encodeURIComponent(state.sync.gistId)
    );
    const file = gist && gist.files ? gist.files[GIST_FILE] : null;
    if (!file) {
      throw new Error("В gist нет файла " + GIST_FILE);
    }

    let content = file.content;
    if (file.truncated && file.raw_url) {
      const rawResponse = await fetch(file.raw_url);
      if (!rawResponse.ok) {
        throw new Error("Не удалось прочитать файл из gist");
      }
      content = await rawResponse.text();
    }

    let data;
    try {
      data = JSON.parse(content);
    } catch (error) {
      throw new Error("Файл в gist повреждён");
    }

    const incoming = Array.isArray(data)
      ? data
      : data && Array.isArray(data.words)
        ? data.words
        : [];
    const incomingSchedule =
      data && !Array.isArray(data) && data.schedule
        ? Array.isArray(data.schedule)
          ? data.schedule
          : Array.isArray(data.schedule.words)
            ? data.schedule.words
            : []
        : [];

    const updatedAt =
      Number(data && data.updatedAt) ||
      Date.parse(gist.updated_at || "") ||
      Date.now();

    return {
      words: normalizeWordList(incoming),
      schedule: normalizeScheduleWords(incomingSchedule),
      scheduleUpdatedAt:
        Number(data && data.schedule && data.schedule.updatedAt) ||
        Number(data && data.scheduleUpdatedAt) ||
        0,
      updatedAt: updatedAt
    };
  }

  function applyRemote(remote) {
    state.words = remote.words;
    state.updatedAt = remote.updatedAt || Date.now();
    state.flipped.clear();
    persistWords();
    saveMeta();

    // Сначала накладываем прогресс из gist: mergeScheduleWords сам добавит
    // отсутствующие записи вместе со ступенью и датой повтора. Если сделать
    // наоборот, addWordsToSchedule создаст слова с updatedAt = сейчас, и мердж
    // уже не сможет применить более старый (но верный) прогресс.
    if (remote.schedule && remote.schedule.length) {
      mergeScheduleWords(remote.schedule);
    }

    addWordsToSchedule(state.words, { save: false });

    state.schedule.updatedAt = Math.max(
      state.schedule.updatedAt,
      remote.scheduleUpdatedAt || 0
    );
    persistSchedule();

    render();
  }

  async function createSyncGist() {
    const credentials = readSyncCredentials(false);
    if (!credentials) {
      return;
    }
    if (!window.confirm("Создать новый секретный gist с текущими словами?")) {
      return;
    }
    if (state.syncBusy) {
      toast("Дождитесь завершения текущей операции", "info");
      return;
    }

    setSyncBusy(true);
    setSyncState("syncing");

    try {
      const now = Date.now();
      state.updatedAt = now;
      saveMeta();

      const gist = await githubRequest("/gists", {
        method: "POST",
        body: JSON.stringify({
          description: GIST_DESCRIPTION,
          public: false,
          files: {
            [GIST_FILE]: {
              content: gistPayload(now)
            }
          }
        })
      });

      state.sync.gistId = gist.id;
      state.sync.enabled = true;
      state.sync.lastSync = Date.now();
      saveSyncSettings();
      els.syncGist.value = gist.id;
      setSyncState("ok");
      toast("Gist создан — синхронизация включена", "success");
    } catch (error) {
      setSyncState("error");
      toast("Не удалось создать gist: " + error.message, "error");
    } finally {
      setSyncBusy(false);
    }
  }

  async function pullFromGist() {
    const credentials = readSyncCredentials(true);
    if (!credentials) {
      return;
    }
    if (!window.confirm("Заменить локальные слова данными из GitHub?")) {
      return;
    }
    if (state.syncBusy) {
      toast("Дождитесь завершения текущей операции", "info");
      return;
    }

    setSyncBusy(true);
    setSyncState("syncing");

    try {
      const remote = await fetchGist();
      applyRemote(remote);

      state.sync.enabled = true;
      state.sync.lastSync = Date.now();
      saveSyncSettings();
      setSyncState("ok");
      toast(
        "Загружено " + state.words.length + " " + wordPlural(state.words.length) + " с GitHub",
        "success"
      );
    } catch (error) {
      setSyncState("error");
      toast("Не удалось загрузить: " + error.message, "error");
    } finally {
      setSyncBusy(false);
    }
  }

  async function syncPush(auto) {
    if (auto) {
      if (!state.sync.enabled || !hasSyncCredentials()) {
        return;
      }
      if (state.syncBusy) {
        state.pendingPush = true;
        return;
      }
    } else {
      const credentials = readSyncCredentials(true);
      if (!credentials) {
        return;
      }
      if (
        !window.confirm(
          "Загрузить локальные слова на GitHub? Данные в gist будут заменены."
        )
      ) {
        return;
      }
      if (state.syncBusy) {
        toast("Дождитесь завершения текущей операции", "info");
        return;
      }
    }

    setSyncBusy(true);
    setSyncState("syncing");

    try {
      const now = Date.now();
      state.updatedAt = now;
      saveMeta();
      await patchGist(now);

      state.sync.enabled = true;
      state.sync.lastSync = Date.now();
      saveSyncSettings();
      setSyncState("ok");

      if (!auto) {
        toast(
          "Сохранено " +
            state.words.length +
            " " +
            wordPlural(state.words.length) +
            " на GitHub",
          "success"
        );
      }
    } catch (error) {
      setSyncState("error");
      if (!auto) {
        toast("Не удалось сохранить: " + error.message, "error");
      } else {
        console.warn("Автосохранение в gist не удалось:", error);
      }
    } finally {
      setSyncBusy(false);
    }
  }

  async function autoSync() {
    if (!state.sync.enabled || !hasSyncCredentials() || state.syncBusy) {
      return;
    }

    setSyncBusy(true);
    setSyncState("syncing");

    try {
      const remote = await fetchGist();

      if (remote.updatedAt > state.updatedAt + 1500) {
        applyRemote(remote);
        state.sync.lastSync = Date.now();
        saveSyncSettings();
        setSyncState("ok");
        toast("Загружены изменения с GitHub", "success");
      } else {
        if (state.updatedAt > remote.updatedAt + 1500) {
          const now = Date.now();
          state.updatedAt = now;
          saveMeta();
          await patchGist(now);
        }
        state.sync.lastSync = Date.now();
        saveSyncSettings();
        setSyncState("ok");
      }
    } catch (error) {
      console.warn("Автосинхронизация не удалась:", error);
      setSyncState("error");
    } finally {
      setSyncBusy(false);
    }
  }

  function schedulePush() {
    if (!state.sync.enabled || !hasSyncCredentials()) {
      return;
    }
    if (pushTimer) {
      window.clearTimeout(pushTimer);
    }
    pushTimer = window.setTimeout(function () {
      pushTimer = null;
      syncPush(true);
    }, 1600);
  }

  function disableSync() {
    if (!state.sync.enabled && !state.sync.token && !state.sync.gistId) {
      toast("Синхронизация уже отключена", "info");
      return;
    }

    const approved = window.confirm(
      "Отключить синхронизацию и удалить токен из этого браузера? Данные в gist останутся на GitHub."
    );
    if (!approved) {
      return;
    }

    state.sync.enabled = false;
    state.sync.token = "";
    saveSyncSettings();
    els.syncToken.value = "";
    setSyncState("off");
    toast("Синхронизация отключена", "info");
  }

  function setSyncBusy(busy) {
    state.syncBusy = busy;
    [els.syncCreate, els.syncPull, els.syncPush].forEach(function (button) {
      if (button) {
        button.disabled = busy;
      }
    });
    updateSyncStatus();

    if (!busy && state.pendingPush) {
      state.pendingPush = false;
      window.setTimeout(function () {
        syncPush(true);
      }, 300);
    }
  }

  function setSyncState(next) {
    state.syncState = next;
    updateSyncStatus();
  }

  function updateSyncStatus() {
    if (!els.syncStatus) {
      return;
    }

    let text;
    let kind;

    if (state.syncBusy || state.syncState === "syncing") {
      text = "Синхронизация…";
      kind = "syncing";
    } else if (state.syncState === "error") {
      text = "Ошибка синхронизации. Проверьте токен и подключение.";
      kind = "error";
    } else if (state.sync.enabled && hasSyncCredentials()) {
      text = state.sync.lastSync
        ? "Включена · последняя синхронизация " + formatDate(state.sync.lastSync)
        : "Включена";
      kind = "ok";
    } else {
      text = "Синхронизация отключена";
      kind = "";
    }

    els.syncStatus.textContent = text;
    els.syncStatus.dataset.state = kind;
    els.syncDot.dataset.state = kind;
    els.syncOpen.setAttribute("title", "Синхронизация с GitHub. " + text);
    els.syncOpen.setAttribute(
      "aria-label",
      "Синхронизация с GitHub. " + text
    );

    els.syncDisable.disabled =
      !state.sync.enabled && !state.sync.token && !state.sync.gistId;
    [els.syncCreate, els.syncPull, els.syncPush].forEach(function (button) {
      if (button) {
        button.disabled = state.syncBusy;
      }
    });
  }

  function formatDate(timestamp) {
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(timestamp));
    } catch (error) {
      return "только что";
    }
  }

  /* ==========================================================
     Toasts
     ========================================================== */

  function toast(message, type) {
    if (!els.toasts) {
      return;
    }

    const toastType = type || "info";
    const item = document.createElement("div");
    item.className = "toast toast--" + toastType;
    item.setAttribute("role", "status");
    item.textContent = message;

    els.toasts.append(item);
    while (els.toasts.children.length > 4) {
      els.toasts.firstElementChild.remove();
    }

    window.setTimeout(function () {
      item.classList.add("is-leaving");
      window.setTimeout(function () {
        item.remove();
      }, 240);
    }, 3400);
  }
})();
