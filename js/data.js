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

  // Фоновая музыка по сезонам (если файла нет или он не загрузится — играет встроенная 8-битная мелодия!)
  backgroundMusic: null, // общая запасная песня, например: "assets/audio/bgm.mp3"
  seasonMusic: {
    winter_start: "assets/audio/winter_start.mp3", // начало года (январь–февраль)
    winter: null,                                  // запасной трек для зимы (null = 8-битная шкатулка)
    spring: "assets/audio/spring.mp3",             // весна (март–май)
    summer: "assets/audio/summer.mp3",             // лето (июнь–август)
    autumn: "assets/audio/autumn.mp3",             // осень (сентябрь–ноябрь)
    winter_end: "assets/audio/winter_end.m4a"      // финал года (декабрь и новогодняя площадь)
  },
  kartMusic: "assets/audio/mario_kart.mp3",        // трек для мини-игры «Марио Карт»

  // Настройки финала
  requireAllMonthsForFinale: false, // перед отправкой можно поменять на true
  finaleUnlockDate: "2027-01-01T00:00:00+03:00", // откроется ровно в новогоднюю ночь (МСК)
  finaleLockMessage: "Последний подарок откроется в новогоднюю ночь — возвращайся сюда после боя курантов! ♥",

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
    "Давай милушку ♥",
    "Давай любушку ♥",
    "Оля + Денис = ♥",
    "Ещё один чмок! ♥",
    "Ты — моё счастье ♥"
  ],

  // Записки из почтового ящика любви на карте
  loveNotes: [
    "Оля, ты самая нашумевшая ♥",
    "Спасибо, что с тобой никогда не скучно!",
    "Мне безумно повезло идти по жизни именно с тобой ♥",
    "Ты самая красивая, добрая и невероятная!",
    "Где бы мы ни были — мой дом всегда там, где ты ♥",
    "Обожаю твой смех — это мой любимый звук во вселенной!"
  ],

  // Предсказания из колодца желаний
  wishes: [
    "Монетка блеснула! В новом году нас ждёт незабываемое путешествие вдвоём ✨",
    "Колодец шепчет: впереди ещё сотни уютных вечеров и вкусного чая ☕",
    "Загаданное желание точно сбудется — ведь мы рядом ♥",
    "Звёзды говорят: Оля и Денис — самые пиздатые ⭐"
  ],

  // Фраза Оли, когда она подходит к хомячку Джунгарику
  hamsterPhrase: "Джунгарик меня веселит",

  // Особые медиа при нажатии на интерактивчики на карте
  catVideo: {
    src: "assets/videos/cat.mp4",
    caption: "Я тебя люблю ОЧЕНЬ сильно ♥",
    dateLabel: "нашумевшие ВК Клипы ☺"
  },
  hamsterPhoto: {
    src: "assets/photos/2026-10-20.jpg",
    caption: "Джунгарик ♥",
    dateLabel: "20 октября"
  },
  // Секретное видео при 3 нажатиях на новогоднюю ёлку в конце маршрута
  treeSecretVideo: {
    src: "assets/videos/tree_secret.mp4",
    caption: "Секрет под новогодней ёлкой! 🎄♥",
    dateLabel: "🎄 новогодняя пасхалка 🎄"
  },
  // Второй секрет под ёлкой (если нажать на неё ещё раз — до 5 нажатий!)
  treeSecretVideo2: {
    src: "assets/videos/tree_secret_2.mp4",
    caption: "Второй сюрприз под ёлкой! 🎁🎄",
    dateLabel: "🎁 пасхалка №2 🎁"
  },
  // Видео при нажатии на собачку Буча в первой зимней локации
  buchVideo: {
    src: "assets/videos/buch.mp4",
    caption: "Я еле-еле нашёл это видео...",
    dateLabel: "🐶 Буч"
  },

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
    { who: "both", text: "Скоро выйдет Чебурашка 3 🍊✨" }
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
          caption: "Вот так мы начали этот год ♥"
        },
        {
          day: 1,
          type: "photo",
          src: "assets/photos/2026-01-01_2.jpg",
          thumb: "assets/photos/thumbs/2026-01-01_2.jpg",
          caption: "А вот так мы готовились к его встрече ✨"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-01-06.jpg",
          thumb: "assets/photos/thumbs/2026-01-06.jpg",
          caption: "Встретили Чебурашку в реальной жизни 🙈"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-01-06_2.jpg",
          thumb: "assets/photos/thumbs/2026-01-06_2.jpg",
          caption: "Побывали в гостях у настоящего Деда Мороза! Ну и заодно в Котлас заглянули!"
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
          day: 8,
          type: "photo",
          src: "assets/photos/2026-02-08_2.jpg",
          thumb: "assets/photos/thumbs/2026-02-08_2.jpg",
          caption: "Ольга с Ольгой ♥ Классно провели время в Северодвинске с ребятами!"
        },
        {
          day: 8,
          type: "photo",
          src: "assets/photos/2026-02-08_1.jpg",
          thumb: "assets/photos/thumbs/2026-02-08_1.jpg",
          caption: "Я даже не знаю, как это прокомментировать)))"
        },
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-02-14_1.jpg",
          thumb: "assets/photos/thumbs/2026-02-14_1.jpg",
          caption: "Вот так началось наше 14 февраля 🩵"
        },
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-02-14_2.jpg",
          thumb: "assets/photos/thumbs/2026-02-14_2.jpg",
          caption: "Покушали в нашумевшем дорогом ресторане 😋"
        },
        {
          day: 23,
          type: "photo",
          src: "assets/photos/2026-02-23.jpg",
          thumb: "assets/photos/thumbs/2026-02-23.jpg",
          caption: "Погоняли шары 🎳"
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
          caption: "Ты обыграла всех в бильярд 🎱"
        },
        {
          day: 8,
          type: "video",
          src: "assets/videos/2026-03-08.mp4",
          caption: "Вот так ты эффектно это сделала ♥"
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
          caption: "Жалобно просилась домой 🥺"
        },
        {
          day: 23,
          type: "photo",
          src: "assets/photos/2026-04-23.jpg",
          thumb: "assets/photos/thumbs/2026-04-23.jpg",
          caption: "Первый раз посмотрели выступление Артёма 🤩"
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
          caption: "АХАХАХ самая странная фотосессия 🫣"
        },
        {
          day: 16,
          type: "photo",
          src: "assets/photos/2026-05-16.jpg",
          thumb: "assets/photos/thumbs/2026-05-16.jpg",
          caption: "Попробовали Марио-карт в реальной жизни 😎"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-05-17.jpg",
          thumb: "assets/photos/thumbs/2026-05-17.jpg",
          caption: "Стали лучшей студенческой семьей ❤️"
        },
        {
          day: 28,
          type: "photo",
          src: "assets/photos/2026-05-28.jpg",
          thumb: "assets/photos/thumbs/2026-05-28.jpg",
          caption: "Отдохнули в Беломорье ⛵"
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
          day: 13,
          type: "photo",
          src: "assets/photos/2026-06-13.jpg",
          thumb: "assets/photos/thumbs/2026-06-13.jpg",
          caption: "Слепок наших рук на память ♥"
        },
        {
          day: 13,
          type: "video",
          src: "assets/videos/2026-06-13.mp4",
          caption: "Открыли купальный сезон и классно поплавали на сапе 🏖️"
        },
        {
          day: 16,
          type: "photo",
          src: "assets/photos/2026-06-16.jpg",
          thumb: "assets/photos/thumbs/2026-06-16.jpg",
          caption: "Покорили столицу 🏙️"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-06-17.jpg",
          thumb: "assets/photos/thumbs/2026-06-17.jpg",
          caption: "Были лучшей семьей на форуме 🪆"
        },
        {
          day: 19,
          type: "video",
          src: "assets/videos/2026-06-19_1.mp4",
          caption: "Ехали домой с очень страшной собачкой 🫣"
        },
        {
          day: 19,
          type: "video",
          src: "assets/videos/2026-06-19_2.mp4",
          caption: "У меня был огромный стресс из-за этого..."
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
          caption: "Вместе с Лёшей наслаждались прекрасной погодой и напитками из GUSSI CAFE ☕"
        },
        {
          day: 12,
          type: "video",
          src: "assets/videos/2026-07-12.mp4",
          caption: "Ты устраивала мне лучшие пранки, жаль, нет видео, где ты залезла под балкон 😰"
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
          caption: "Снова поехали в Котлас с такой уже миленькой собачкой 🥹"
        },
        {
          day: 2,
          type: "photo",
          src: "assets/photos/2026-08-02.jpg",
          thumb: "assets/photos/thumbs/2026-08-02.jpg",
          caption: "Помылись в эстетик бане и наслаждались вкусным арбузом 🍉"
        },
        {
          day: 4,
          type: "photo",
          src: "assets/photos/2026-08-04.jpg",
          thumb: "assets/photos/thumbs/2026-08-04.jpg",
          caption: "Открыли для себя Сольвычегодск ☀️"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-08-06.jpg",
          thumb: "assets/photos/thumbs/2026-08-06.jpg",
          caption: "Навестили бабушек в Глазанихе 👵"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-08-06_2.jpg",
          thumb: "assets/photos/thumbs/2026-08-06_2.jpg",
          caption: "И ты влюбилась в это село ♥"
        },
        {
          day: 10,
          type: "photo",
          src: "assets/photos/2026-08-10.jpg",
          thumb: "assets/photos/thumbs/2026-08-10.jpg",
          caption: "Побывали на самом нашумевшем юбилее 🎂"
        },
        {
          day: 10,
          type: "photo",
          src: "assets/photos/2026-08-10_2.jpg",
          thumb: "assets/photos/thumbs/2026-08-10_2.jpg",
          caption: "Выгуляла новое платье ♥"
        },
        {
          day: 10,
          type: "photo",
          src: "assets/photos/2026-08-10_3.jpg",
          thumb: "assets/photos/thumbs/2026-08-10_3.jpg",
          caption: "Опять попали на фотосессию 📸"
        },
        {
          day: 22,
          type: "photo",
          src: "assets/photos/2026-08-22.jpg",
          thumb: "assets/photos/thumbs/2026-08-22.jpg",
          caption: "Тут ты уехала в экспедицию на Соловки, очень сильно ждал твоего возвращения 🏝️"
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
          caption: "Вместе с Катей сделали декор для козуль 🍪"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-09-06_1.jpg",
          thumb: "assets/photos/thumbs/2026-09-06_1.jpg",
          caption: "Сделали красивые салфеточки с помощью набойки 🦋"
        },
        {
          day: 6,
          type: "photo",
          src: "assets/photos/2026-09-06_2.jpg",
          thumb: "assets/photos/thumbs/2026-09-06_2.jpg",
          caption: "Тут видно красоту (и это я не про салфетку) ♥"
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
          caption: "Сходили на два квиза подряд. Проиграли... Но зато выиграли эту жизнь! 🤞"
        },
        {
          day: 11,
          type: "photo",
          src: "assets/photos/2026-10-11.jpg",
          thumb: "assets/photos/thumbs/2026-10-11.jpg",
          caption: "Приятно посидели с ребятами 🥂"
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
          caption: "Ты погладила лошадку 🐎"
        },
        {
          day: 14,
          type: "photo",
          src: "assets/photos/2026-11-14_2.jpg",
          thumb: "assets/photos/thumbs/2026-11-14_2.jpg",
          caption: "И покормила бы милую козочку, если бы я не рассыпал еду..."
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
          caption: "Получила заповедную стипендию 🥇"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-12-17.jpg",
          thumb: "assets/photos/thumbs/2026-12-17.jpg",
          caption: "Начали участвовать в марафоне «Сладкая зима» 🍰"
        },
        {
          day: 17,
          type: "photo",
          src: "assets/photos/2026-12-17_2.jpg",
          thumb: "assets/photos/thumbs/2026-12-17_2.jpg",
          caption: "Вот такая красивая сидела 😍"
        },
        {
          day: 19,
          type: "photo",
          src: "assets/photos/2026-12-19.jpg",
          thumb: "assets/photos/thumbs/2026-12-19.jpg",
          caption: "Устроили лучший вечер для ребят 🙈"
        },
        {
          day: 25,
          type: "photo",
          src: "assets/photos/2026-12-25.jpg",
          thumb: "assets/photos/thumbs/2026-12-25.jpg",
          caption: "Защитила экскурсию 🐋"
        },
        {
          day: 30,
          type: "photo",
          src: "assets/photos/2026-12-30.jpg",
          thumb: "assets/photos/thumbs/2026-12-30.jpg",
          caption: "Получила диплом экскурсовода! Горжусь тобой 🎓✨"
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
      "Поздравляю с Новым Годом, Любимка!!!",
      "Я знаю, что ты вообще не любишь игры, но я, как обычно, поздно подумал об этом... Поэтому держи такой сюрпризик, надеюсь, ты выжила... Специально не делал мест, где нужно прыгать в три дэ!!!",
      "В этом году я хочу пожелать тебе больше верить в себя, научиться радоваться мелочам и ценить лучшие моменты! Ну ладно, самое главное, что тебе нужно пожелать — это здоровья! В 2026 году ты очень хорошо держалась! Давай не сдавать темп, хочу, чтобы ты никогда не болела!!! Благодаря этому у нас с тобой есть так много воспоминаний!",
      "Я очень хочу, чтобы в новом году у нас было ещё больше классных событий. Давай договоримся, что в новом году мы станем смелее и сильнее, сможем выполнить все свои планы и мечты. Очень надеюсь, что новый год будет очередной белой полосой в нашей жизни, а вселенная будет так же слышать нас и подкидывать всё больше поводов для радости.",
      "Я не знаю всех сюрпризов, которые принесёт следующий год, но точно знаю, с кем хочу прожить каждый его день.",
      "Хочу сказать тебе огромное спасибо за то, что ты делаешь каждый мой день ярче и теплее (даже снег перед Новым годом растопила!). Спасибо за твою заботу, яркие улыбки и искренний смех! Я тебя очень люблю! Чмок!"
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
    { role: "СПЕЦЭФФЕКТЫ", lines: ["наши лучшие воспоминания"] },
    { role: "ОТДЕЛЬНОЕ СПАСИБО", lines: ["тебе, Оля — за то, что ты есть ♥"] }
  ]
};
