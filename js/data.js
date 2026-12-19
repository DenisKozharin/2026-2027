/* ==========================================================================
   НАСТРОЙКИ ИГРЫ «ПИКСЕЛЬНЫЙ ГОД» — ОЛЯ ♥ ДЕНИС
   --------------------------------------------------------------------------
   Главный файл настроек: имена, фото/видео на любые числа любого месяца,
   голосовые, комплименты для интерактивчиков и текст финального письма!
   ========================================================================== */

window.pluralRu = function (n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
};

window.GAME_CONFIG = {
  // Имена героев (в именительном и родительном падеже для правильных склонений!)
  herName: "Оля",
  herNameGenitive: "Оли",     // «Для Оли», «от Оли»
  himName: "Денис",
  himNameGenitive: "Дениса",  // «от Дениса», «для Дениса»

  // Текст на бирке стартового подарка
  giftTagTo: "Для Оли",
  giftTagFrom: "от Дениса ♥",

  // Год, о котором эта игра
  year: 2026,
  nextYear: 2027,
  subtitle: "игра о нашем 2026",

  // Фоновая музыка (если оставить null — играет уютная встроенная 8-битная мелодия)
  backgroundMusic: null, // пример: "assets/audio/bgm.mp3"

  // Настройки финала
  requireAllMonthsForFinale: false, // перед отправкой можно поменять на true
  finaleUnlockDate: null,           // пример: "2027-01-01T00:00:00"
  finaleLockMessage: "Все 12 месяцев открыты. Последний подарок откроется в новогоднюю ночь — возвращайся сюда после боя курантов.",

  // Текст, который показывается в календаре, если в месяце совсем нет фото и видео
  // (можно также указать свой emptyNote отдельно у любого месяца!)
  defaultEmptyMonthNote: "В этом месяце мы так наслаждались моментом, что даже забыли достать камеру ♥",

  // Реплики персонажей на карте
  introSpeech: "Оля, пойдём вспоминать наш год?",
  finaleSpeech: "Это был весь год, или нет?",

  // Диалоги Оли и Дениса при переходе между сезонами (через арки)
  seasonDialogues: {
    spring: [
      { who: "him", text: "Смотри, Оля — снег растаял, цветут яблони и сирень!" },
      { who: "her", text: "А какие берёзки зелёные! Пойдём гулять дальше ♥" }
    ],
    summer: [
      { who: "her", text: "Ура, настоящее лето и ромашки! Пойдём к озеру и уточкам?" },
      { who: "him", text: "Конечно! Самое тёплое лето — рядом с тобой ♥" }
    ],
    autumn: [
      { who: "him", text: "Золотые берёзки и рябина... Давай погреемся у костра?" },
      { who: "her", text: "Идеально! Обожаю наши уютные осенние вечера ♥" }
    ],
    winter_end: [
      { who: "her", text: "Снова пушистый снег и огоньки! Мы почти прошли весь год" },
      { who: "him", text: "А впереди на площади тебя ждёт главный сюрприз ♥" }
    ]
  },

  // Фразы при нажатии на кнопку «Чмокнуть»
  kissPhrases: [
    "Чмок! ♥",
    "Люблю тебя, Оля! ♥",
    "Самая лучшая жена на свете ♥",
    "Мур-мур ♥",
    "Оля + Денис = ♥",
    "Ещё один чмок! ♥",
    "Ты — моё счастье ♥"
  ],

  // Записки из почтового ящика любви на карте
  loveNotes: [
    "Оля, твоя улыбка способна растопить даже январский снег ♥",
    "Спасибо, что каждый день рядом с тобой становится праздником!",
    "Мне безумно повезло идти по жизни именно с тобой ♥",
    "Ты самая красивая, добрая и невероятная!",
    "Секретная записка: сегодня тебя ждёт ещё минимум 100 объятий от Дениса!",
    "Где бы мы ни были — мой дом всегда там, где ты ♥",
    "Обожаю твой смех — это мой любимый звук во вселенной!"
  ],

  // Предсказания из колодца желаний
  wishes: [
    "Монетка блеснула! В новом году нас ждёт незабываемое путешествие вдвоём ✨",
    "Колодец шепчет: впереди ещё сотни уютных вечеров и вкусного какао ☕",
    "Загаданное желание точно сбудется — ведь мы рядом ♥",
    "В этом году будет столько поводов для смеха, что не хватит и нового календаря!",
    "Звёзды говорят: Оля и Денис — лучшая команда на свете ⭐"
  ],

  // Фраза Оли, когда она подходит к хомячку Джунгарику
  hamsterPhrase: "Джунгарик меня веселит",

  // Фразы Оли и Дениса при нажатии на зайчика
  bunnyPhrases: [
    { who: "her", text: "Петрик" },
    { who: "him", text: "Капусточка" },
    { who: "him", text: "Петрик" },
    { who: "her", text: "Капусточка" }
  ],

  // Фразы при встрече с Чебурашкой и апельсинами в зимней локации
  cheburashkaPhrases: [
    { who: "her", text: "Смотри, Чебурашка с апельсинами! 🍊" },
    { who: "him", text: "Новогодние апельсины от Чебурашки ♥" },
    { who: "both", text: "Пахнет мандаринами и Новым годом! 🍊✨" }
  ],

  // ========================================================================
  // 12 МЕСЯЦЕВ (ГЛАВ)
  // ------------------------------------------------------------------------
  // Можно привязать фото/видео к ЛЮБОМУ числу месяца (day: 1..31)!
  // Сайт сам сопоставит день с настоящим календарём 2026 года и поставит
  // сердечко/превью на нужное число.
  // На один и тот же день можно добавить несколько фото и видео подряд!
  //
  // Пример реального фото:
  //   { day: 14, type: "photo", src: "assets/photos/jan14.jpg", caption: "Гуляем!" }
  // Пример реального видео (можно добавить обложку poster):
  //   { day: 14, type: "video", src: "assets/videos/jan14.mp4", caption: "Смешной момент!" }
  // Пример аудиозаписи / голосового на конкретный день (можно добавить обложку cover):
  //   { day: 14, type: "audio", src: "assets/audio/jan14.mp3", caption: "Моё голосовое тебе ♥" }
  // К любому фото или видео также можно добавить voice: "assets/audio/note.mp3" !
  // ========================================================================
  months: [
    {
      id: 0,
      name: "ЯНВАРЬ",
      short: "ЯНВ",
      season: "winter",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 1,
          type: "photo",
          src: "assets/photos/2026-01-01.jpg",
          thumb: "assets/photos/thumbs/2026-01-01.jpg",
          caption: "1 января 2026 ♥"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-01-06.jpg",
          thumb: "assets/photos/thumbs/2026-01-06.jpg",
          caption: "6 января 2026 ♥"
        },
        {
          day: 16,
          type: "photo",
          src: "assets/photos/2026-01-16.jpg",
          thumb: "assets/photos/thumbs/2026-01-16.jpg",
          caption: "16 января 2026 ♥"
        }
      ]
    },
    {
      id: 1,
      name: "ФЕВРАЛЬ",
      short: "ФЕВ",
      season: "winter",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-02-14_1.jpg",
          thumb: "assets/photos/thumbs/2026-02-14_1.jpg",
          caption: "14 февраля 2026 ♥"
        },
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-02-14_2.jpg",
          thumb: "assets/photos/thumbs/2026-02-14_2.jpg",
          caption: "14 февраля 2026 ♥"
        }
      ]
    },
    {
      id: 2,
      name: "МАРТ",
      short: "МАР",
      season: "spring",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 8,
          type: "photo",
          src: "assets/photos/2026-03-08.jpg",
          thumb: "assets/photos/thumbs/2026-03-08.jpg",
          caption: "8 марта 2026 ♥"
        },
        {
          day: 8,
          type: "video",
          src: "assets/videos/2026-03-08.mp4",
          caption: "8 марта 2026 ♥"
        }
      ]
    },
    {
      id: 3,
      name: "АПРЕЛЬ",
      short: "АПР",
      season: "spring",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 4,
          type: "photo",
          src: "assets/photos/2026-04-04.jpg",
          thumb: "assets/photos/thumbs/2026-04-04.jpg",
          caption: "4 апреля 2026 ♥"
        },
        {
          day: 23,
          type: "photo",
          src: "assets/photos/2026-04-23.jpg",
          thumb: "assets/photos/thumbs/2026-04-23.jpg",
          caption: "23 апреля 2026 ♥"
        }
      ]
    },
    {
      id: 4,
      name: "МАЙ",
      short: "МАЙ",
      season: "spring",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 7,
          type: "photo",
          src: "assets/photos/2026-05-07.jpg",
          thumb: "assets/photos/thumbs/2026-05-07.jpg",
          caption: "7 мая 2026 ♥"
        },
        {
          day: 16,
          type: "photo",
          src: "assets/photos/2026-05-16.jpg",
          thumb: "assets/photos/thumbs/2026-05-16.jpg",
          caption: "16 мая 2026 ♥"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-05-17.jpg",
          thumb: "assets/photos/thumbs/2026-05-17.jpg",
          caption: "17 мая 2026 ♥"
        },
        {
          day: 28,
          type: "photo",
          src: "assets/photos/2026-05-28.jpg",
          thumb: "assets/photos/thumbs/2026-05-28.jpg",
          caption: "28 мая 2026 ♥"
        }
      ]
    },
    {
      id: 5,
      name: "ИЮНЬ",
      short: "ИЮН",
      season: "summer",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 16,
          type: "photo",
          src: "assets/photos/2026-06-16.jpg",
          thumb: "assets/photos/thumbs/2026-06-16.jpg",
          caption: "16 июня 2026 ♥"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-06-17.jpg",
          thumb: "assets/photos/thumbs/2026-06-17.jpg",
          caption: "17 июня 2026 ♥"
        },
        {
          day: 19,
          type: "video",
          src: "assets/videos/2026-06-19_1.mov",
          caption: "19 июня 2026 ♥"
        },
        {
          day: 19,
          type: "video",
          src: "assets/videos/2026-06-19_2.mov",
          caption: "19 июня 2026 ♥"
        }
      ]
    },
    {
      id: 6,
      name: "ИЮЛЬ",
      short: "ИЮЛ",
      season: "summer",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 11,
          type: "photo",
          src: "assets/photos/2026-07-11.jpg",
          thumb: "assets/photos/thumbs/2026-07-11.jpg",
          caption: "11 июля 2026 ♥"
        }
      ]
    },
    {
      id: 7,
      name: "АВГУСТ",
      short: "АВГ",
      season: "summer",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 1,
          type: "photo",
          src: "assets/photos/2026-08-01.jpg",
          thumb: "assets/photos/thumbs/2026-08-01.jpg",
          caption: "1 августа 2026 ♥"
        },
        {
          day: 2,
          type: "photo",
          src: "assets/photos/2026-08-02.jpg",
          thumb: "assets/photos/thumbs/2026-08-02.jpg",
          caption: "2 августа 2026 ♥"
        },
        {
          day: 4,
          type: "photo",
          src: "assets/photos/2026-08-04.jpg",
          thumb: "assets/photos/thumbs/2026-08-04.jpg",
          caption: "4 августа 2026 ♥"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-08-06.jpg",
          thumb: "assets/photos/thumbs/2026-08-06.jpg",
          caption: "6 августа 2026 ♥"
        },
        {
          day: 10,
          type: "photo",
          src: "assets/photos/2026-08-10.jpg",
          thumb: "assets/photos/thumbs/2026-08-10.jpg",
          caption: "10 августа 2026 ♥"
        },
        {
          day: 22,
          type: "photo",
          src: "assets/photos/2026-08-22.jpg",
          thumb: "assets/photos/thumbs/2026-08-22.jpg",
          caption: "22 августа 2026 ♥"
        }
      ]
    },
    {
      id: 8,
      name: "СЕНТЯБРЬ",
      short: "СЕН",
      season: "autumn",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 5,
          type: "photo",
          src: "assets/photos/2026-09-05.jpg",
          thumb: "assets/photos/thumbs/2026-09-05.jpg",
          caption: "5 сентября 2026 ♥"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-09-06_1.jpg",
          thumb: "assets/photos/thumbs/2026-09-06_1.jpg",
          caption: "6 сентября 2026 ♥"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-09-06_2.jpg",
          thumb: "assets/photos/thumbs/2026-09-06_2.jpg",
          caption: "6 сентября 2026 ♥"
        }
      ]
    },
    {
      id: 9,
      name: "ОКТЯБРЬ",
      short: "ОКТ",
      season: "autumn",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 8,
          type: "photo",
          src: "assets/photos/2026-10-08.jpg",
          thumb: "assets/photos/thumbs/2026-10-08.jpg",
          caption: "8 октября 2026 ♥"
        },
        {
          day: 11,
          type: "photo",
          src: "assets/photos/2026-10-11.jpg",
          thumb: "assets/photos/thumbs/2026-10-11.jpg",
          caption: "11 октября 2026 ♥"
        }
      ]
    },
    {
      id: 10,
      name: "НОЯБРЬ",
      short: "НОЯ",
      season: "autumn",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-11-14.jpg",
          thumb: "assets/photos/thumbs/2026-11-14.jpg",
          caption: "14 ноября 2026 ♥"
        }
      ]
    },
    {
      id: 11,
      name: "ДЕКАБРЬ",
      short: "ДЕК",
      season: "winter",
      subtitle: "",
      voice: null,
      memories: [
        {
          day: 3,
          type: "photo",
          src: "assets/photos/2026-12-03.jpg",
          thumb: "assets/photos/thumbs/2026-12-03.jpg",
          caption: "3 декабря 2026 ♥"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-12-17.jpg",
          thumb: "assets/photos/thumbs/2026-12-17.jpg",
          caption: "17 декабря 2026 ♥"
        }
      ]
    }
  ],

  // ========================================================================
  // ФИНАЛЬНОЕ ПИСЬМО
  // ========================================================================
  letter: {
    heading: "Спасибо за этот невероятный год, Оля!",
    voice: null, // пример: "assets/audio/final_voice.mp3"
    paragraphs: [
      "Оля, любимая моя,",
      "Я садился писать это письмо много раз, потому что хотел уместить в нём всё тепло, которое ты даришь мне каждый день.",
      "Смотреть на этот год вместе с тобой — от январского снега до летних закатов и осенних вечеров — настоящее счастье. Рядом с тобой даже самые обычные будни превращаются в воспоминания, которые хочется беречь.",
      "Спасибо за твой смех, за твою заботу, за уют в нашем доме и за то, что мы всегда на одной волне. Ты не представляешь, как сильно я тебя люблю и как горжусь тобой.",
      "Я не знаю всех сюрпризов, которые принесёт следующий год, но точно знаю, с кем хочу прожить каждый его день.",
      "Люблю тебя бесконечно. ♥"
    ],
    signature: "Твой Денис ♥"
  },

  // ========================================================================
  // ТИТРЫ В КОНЦЕ
  // ========================================================================
  credits: [
    { role: "В ГЛАВНЫХ РОЛЯХ", lines: ["Оля", "Денис"] },
    { role: "СЦЕНАРИЙ", lines: ["2026 год"] },
    { role: "ЛОКАЦИИ", lines: ["все места, где мы были вместе"] },
    { role: "САУНДТРЕК", lines: ["наш смех"] },
    { role: "СПЕЦЭФФЕКТЫ", lines: ["наши лучшие воспоминания"] },
    { role: "ОТДЕЛЬНОЕ СПАСИБО", lines: ["тебе, Оля — за то, что ты есть ♥"] }
  ]
};
