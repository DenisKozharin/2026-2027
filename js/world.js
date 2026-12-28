/* ==========================================================================
   КРАСИВАЯ ДЕТАЛИЗИРОВАННАЯ КАРТА ГОДА — ОЛЯ ♥ ДЕНИС
   - 4 сезона с плавным дизерингом, берегами рек, кувшинками, гирляндами
   - Режим «День / Вечер» (☀️ / 🌙) с тёплыми окнами, фонарями и светлячками
   - Золотые «шажки»-точки на тропинке к следующему сундуку / финалу
   - Живые диалоги Оли и Дениса при переходе между сезонами
   - Мини-полароиды у открытых сундуков + чёткая подсветка всех интерактивчиков
   ========================================================================== */

window.WorldEngine = (function () {
  const WORLD_W = 5600;
  const WORLD_H = 1480;
  const TILE = 32;

  const ZONES = [
    { id: "winter_start", name: "winter", x0: 0,    x1: 1180 },
    { id: "spring",       name: "spring", x0: 1180, x1: 2360 },
    { id: "summer",       name: "summer", x0: 2360, x1: 3540 },
    { id: "autumn",       name: "autumn", x0: 3540, x1: 4620 },
    { id: "winter_end",   name: "winter", x0: 4620, x1: 5600 }
  ];

  function roadY(x) {
    return 740 + Math.sin(x * 0.0024) * 145 + Math.cos(x * 0.0011) * 70;
  }

  const RIVERS = [
    { xBase: 1620, width: 88, amp: 55, freq: 0.0042 },
    { xBase: 4100, width: 92, amp: 60, freq: 0.0038 }
  ];

  function riverCenterX(r, y) {
    return r.xBase + Math.sin(y * r.freq) * r.amp;
  }

  function isInRiver(x, y) {
    for (const r of RIVERS) {
      const cx = riverCenterX(r, y);
      if (Math.abs(x - cx) < r.width * 0.5) {
        const bridgeY = roadY(cx);
        if (Math.abs(y - bridgeY) < 46) return false;
        return true;
      }
    }
    if (x > 2912 && x < 2968 && y > 470 && y < 560) return false;
    const dx = (x - 2940) / 160;
    const dy = (y - 430) / 96;
    if (dx * dx + dy * dy < 1) return true;
    return false;
  }

  function getZoneAt(x) {
    for (const z of ZONES) {
      if (x >= z.x0 && x < z.x1) return z;
    }
    return x >= ZONES[ZONES.length - 1].x0 ? ZONES[ZONES.length - 1] : ZONES[0];
  }

  function getSeasonAt(x) {
    return getZoneAt(x).name;
  }

  const CHEST_XS = [
    610,  980,
    1380, 1840, 2200,
    2620, 3020, 3400,
    3820, 4290, 4520,
    4870
  ];

  const FINALE_PLAZA = { x: 5270, y: roadY(5270) };

  let chests = [];
  let chestThumbs = []; // кэш картинок для мини-полароидов у открытых сундуков
  let interactives = [];
  let hamsterRef = null;
  let secrets = [];
  let props = [];
  let houses = [];
  let lamps = [];
  let particles = [];
  let nightFireflies = [];
  let burstEffects = [];
  let footprints = [];
  let butterflies = [];
  let ducks = [];
  let clickMarker = null;

  // Кэш оптимизаций рендера (чанки земли, мягкие свечения, ширины плашек, виньетка)
  const CHUNK_W = 1120;
  const terrainChunks = [];
  const glowCache = {};
  let badgeWidthCache = {};
  let vigCache = { canvas: null, w: 0, h: 0, nightBucket: -1 };

  function getGlowSprite(hexColor) {
    if (glowCache[hexColor]) return glowCache[hexColor];
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    // Convert hex to rgb
    const clean = hexColor.replace("#", "");
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const gr = (n >> 8) & 255;
    const b = n & 255;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, `rgba(${r}, ${gr}, ${b}, 1)`);
    grad.addColorStop(0.45, `rgba(${r}, ${gr}, ${b}, 0.42)`);
    grad.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    glowCache[hexColor] = c;
    return c;
  }

  function drawGlow(ctx, x, y, radius, hexColor, alpha) {
    if (alpha <= 0.01 || radius <= 0.5) return;
    const sp = getGlowSprite(hexColor);
    const prevA = ctx.globalAlpha;
    ctx.globalAlpha = prevA * Math.min(1, alpha);
    ctx.drawImage(sp, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = prevA;
  }

  function getTerrainChunk(chunkIdx) {
    if (terrainChunks[chunkIdx]) return terrainChunks[chunkIdx];
    const x0 = chunkIdx * CHUNK_W;
    const cw = Math.min(CHUNK_W, WORLD_W - x0);
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = WORLD_H;
    const g = c.getContext("2d");
    const boundaries = [1180, 2360, 3540, 4620];
    const startCol = Math.floor(x0 / TILE);
    const endCol = Math.ceil((x0 + cw) / TILE);
    const endRow = Math.ceil(WORLD_H / TILE);

    for (let ty = 0; ty < endRow; ty++) {
      const wy = ty * TILE;
      for (let tx = startCol; tx < endCol; tx++) {
        const wx = tx * TILE;
        let season = getSeasonAt(wx + TILE * 0.5);
        for (let bi = 0; bi < boundaries.length; bi++) {
          const b = boundaries[bi];
          const dist = wx - b;
          if (dist > -72 && dist < 72) {
            const hash = ((tx * 17 + ty * 31) & 15) / 15;
            season = hash < (dist + 72) / 144 ? getSeasonAt(b + 10) : getSeasonAt(b - 10);
          }
        }
        g.fillStyle = getGroundColor(season, tx, ty);
        g.fillRect(wx - x0, wy, TILE + 1, TILE + 1);

        const speck = ((tx * 911) ^ (ty * 353)) & 31;
        if (speck === 3) {
          g.fillStyle = season === "winter" ? "#ffffff" : (season === "autumn" ? "#a66c32" : "#3f8736");
          g.fillRect(wx - x0 + 10, wy + 14, 3, 5);
          g.fillRect(wx - x0 + 15, wy + 12, 3, 6);
        }
      }
    }
    terrainChunks[chunkIdx] = c;
    return c;
  }

  const him = { x: 290, y: roadY(290), dir: "right", frame: 0, stepTimer: 0, moving: false };
  const her = { x: 336, y: roadY(290) + 2, dir: "left", frame: 0, stepTimer: 0, moving: false };

  const cam = { x: 0, y: 0, zoom: 1 };
  const keys = {};
  let joystickVec = { x: 0, y: 0 };
  let walkTarget = null;
  let autoPath = [];
  let onAutoArrive = null;
  let steerSide = 0;
  let steerClearTimer = 0;
  let stuckTimer = 0;
  let lastProgressDist = Infinity;

  // Очередь диалогов (поддерживает реплики отдельно над Денисом и над Олей!)
  let speech = { text: "", who: "both", timer: 0 };
  let dialogueQueue = [];
  let lastZoneId = "winter_start";
  let triggeredSeasons = new Set(["winter_start"]);

  // Наведение мыши на интерактивные объекты
  let hoverTargetId = null;

  // День / Вечер (плавный переход nightMix: 0 = день, 1 = уютный вечер)
  let nightMode = false;
  let nightMix = 0;

  let idleHeartTimer = 0;
  let stepSoundCooldown = 0;
  let footprintCooldown = 0;
  let footStepSide = 1;
  let isInteractive = false;

  let kissTimer = 0;
  let kissCount = 0;
  let treeLightsBoost = 0;
  let campfireBoost = 0;
  let snowmanJump = 0;
  let catPurrTimer = 0;
  let duckExcitedTimer = 0;
  let hamsterJump = 0;
  let hamsterSaidNear = false;
  let bunnyJump = 0;
  let bunnyPhraseIdx = 0;
  let cheburashkaJump = 0;
  let cheburashkaPhraseIdx = 0;

  let callbacks = {
    getMonthStatus: () => ({ opened: false, viewedCount: 0, totalCount: 1 }),
    getGuideTargetX: () => CHEST_XS[0],
    onOpenChest: () => {},
    onOpenFinale: () => {},
    onInteract: () => {},
    onSecretCollected: () => {},
    onKiss: () => {},
    onProximityChange: () => {}
  };

  let lastNearTarget = null;

  function mulberry32(seed) {
    let a = seed;
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function refreshChestThumbs() {
    badgeWidthCache = {};
    const cfg = window.GAME_CONFIG;
    chestThumbs = cfg.months.map((m) => {
      const img = new Image();
      const list = m.memories || [];
      let src = null;
      // Предпочитаем настоящее фото (или видео/аудио с обложкой) из этого месяца!
      for (const mem of list) {
        if (mem.type === "photo" && (mem.thumb || mem.src)) {
          src = mem.thumb || mem.src;
          break;
        }
        if (mem.type === "video" && (mem.poster || mem.thumb)) {
          src = mem.poster || mem.thumb;
          break;
        }
        if ((mem.type === "audio" || mem.type === "voice") && (mem.cover || mem.poster || mem.thumb)) {
          src = mem.cover || mem.poster || mem.thumb;
          break;
        }
      }
      if (!src) {
        const first = list[0];
        const defArt = first && (first.type === "audio" || first.type === "voice")
          ? "voice"
          : (first && first.type === "video" ? "video" : "hearts");
        src = window.PixelSprites.getPlaceholderDataUrl((first && first.art) || defArt, m.season);
      }
      img.src = src;
      return img;
    });
  }

  function init(cbs) {
    callbacks = Object.assign(callbacks, cbs || {});
    const cfg = window.GAME_CONFIG;

    chests = cfg.months.map((m, idx) => {
      const cx = CHEST_XS[idx];
      const offsetSide = idx % 2 === 0 ? -78 : 78;
      const cy = roadY(cx) + offsetSide;
      return {
        monthIndex: idx,
        month: m,
        x: cx,
        y: cy,
        walkX: cx,
        walkY: roadY(cx) + (offsetSide < 0 ? -16 : 16)
      };
    });

    refreshChestThumbs();

    props = [];
    houses = [];
    lamps = [];
    interactives = [];
    burstEffects = [];
    footprints = [];

    const rand = mulberry32(20260417);

    props.push({ type: "sign", x: 378, y: roadY(378) - 64, solid: true, r: 16 });

    // Сезонные деревянные арки
    [
      { x: 1180, label: "ВЕСНА", color: "#ff8fab" },
      { x: 2360, label: "ЛЕТО",  color: "#69db7c" },
      { x: 3540, label: "ОСЕНЬ", color: "#ffa94d" },
      { x: 4620, label: "ЗИМА",  color: "#74c0fc" }
    ].forEach((a) => {
      props.push({ type: "arch", x: a.x, y: roadY(a.x) - 52, label: a.label, color: a.color, solid: false, r: 0 });
    });

    // Интерактивчики и лавки мини-игр (у каждого чёткий ярлык!)
    interactives = [
      { id: "mailbox",     kind: "mailbox",      x: 245,  y: roadY(245) + 66,  badge: "💌 Почта",     actionText: "💌 ПОЧИТАТЬ ЗАПИСКУ",      solid: true,  r: 14 },
      { id: "snowman",     kind: "snowman",      x: 485,  y: roadY(485) - 106, badge: "☃️ Снеговик",  actionText: "☃️ ПОПРАВИТЬ МОРКОВКУ",    solid: true,  r: 16 },
      { id: "game_cocoa",  kind: "stall_cocoa",  x: 805,  y: roadY(805) + 84,  badge: "🎮 Какао",     actionText: "🎮 ИГРАТЬ: ЛОВИ КАКАО",    solid: true,  r: 22 },
      { id: "cat",         kind: "cat",          x: 1510, y: roadY(1510) - 96, badge: "🐱 Котик",     actionText: "🐱 ПОСМОТРЕТЬ КОТИКА",     solid: false, r: 12 },
      { id: "well",        kind: "well",         x: 1965, y: roadY(1965) - 96, badge: "✨ Колодец",   actionText: "✨ БРОСИТЬ МОНЕТКУ",       solid: true,  r: 22 },
      { id: "bunny",       kind: "bunny",        x: 2060, y: roadY(2060) + 86, badge: "🐰 Зайчик",    actionText: "🐰 НАЖАТЬ НА ЗАЙЧИКА",     solid: false, r: 14 },
      { id: "game_memory", kind: "stall_memory", x: 2305, y: roadY(2305) + 86, badge: "🎮 Пары",      actionText: "🎮 ИГРАТЬ: НАЙДИ ПАРУ",    solid: true,  r: 22 },
      { id: "game_kart",   kind: "stall_kart",   x: 2485, y: roadY(2485) - 92, badge: "🏎️ Картинг",   actionText: "🏎️ ИГРАТЬ: МАРИО КАРТ",    solid: true,  r: 22 },
      { id: "ducks",       kind: "pier_sign",    x: 2940, y: 535,              badge: "🦆 Уточки",    actionText: "🦆 ПОКОРМИТЬ УТОЧЕК",      solid: false, r: 0  },
      { id: "game_flight", kind: "stall_flight", x: 3255, y: roadY(3255) + 88, badge: "🎮 Полёт",     actionText: "🎮 ИГРАТЬ: ЗВЁЗДНЫЙ ПОЛЁТ", solid: true,  r: 22 },
      { id: "campfire",    kind: "campfire",     x: 3945, y: roadY(3945) + 92, badge: "🔥 Костёр",    actionText: "🔥 ПОГРЕТЬСЯ У КОСТРА",    solid: true,  r: 18 },
      { id: "hamster",     kind: "hamster",      x: 4305, y: roadY(4305) - 86, badge: "🐹 Джунгарик", actionText: "🐹 ФОТО ДЖУНГАРИКА",       solid: false, r: 12 },
      { id: "telescope",   kind: "telescope",    x: 4725, y: roadY(4725) - 96, badge: "🔭 Телескоп",  actionText: "🔭 ПОСМОТРЕТЬ НА ЗВЁЗДЫ",  solid: true,  r: 14 },
      { id: "cheburashka", kind: "cheburashka",  x: 4970, y: roadY(4970) - 86, badge: "🍊 Чебурашка", actionText: "🍊 УГОСТИТЬСЯ АПЕЛЬСИНОМ", solid: true,  r: 22 },
      { id: "xmas_tree",   kind: "xmas_tree",    x: FINALE_PLAZA.x - 10, y: FINALE_PLAZA.y - 125, badge: "🎄 Ёлка", actionText: "🎄 ЗАПУСТИТЬ САЛЮТ", solid: true, r: 22 }
    ];
    hamsterRef = interactives.find((x) => x.id === "hamster") || null;

    const savedSec = cbs && cbs.initialCollectedSecrets ? cbs.initialCollectedSecrets : null;
    secrets = [
      { id: 0, x: 430,  y: roadY(430) - 210, collected: savedSec ? savedSec.has(0) : false },
      { id: 1, x: 1320, y: roadY(1320) + 235, collected: savedSec ? savedSec.has(1) : false },
      { id: 2, x: 2110, y: roadY(2110) - 210, collected: savedSec ? savedSec.has(2) : false },
      { id: 3, x: 2820, y: roadY(2820) + 245, collected: savedSec ? savedSec.has(3) : false },
      { id: 4, x: 3760, y: roadY(3760) - 220, collected: savedSec ? savedSec.has(4) : false },
      { id: 5, x: 4990, y: roadY(4990) - 185, collected: savedSec ? savedSec.has(5) : false }
    ];

    // Уютные домики + заборчики + клумбы
    const houseCoords = [
      { x: 235,  y: roadY(235) - 185,  season: "winter" },
      { x: 445,  y: roadY(445) + 205,  season: "winter" },
      { x: 900,  y: roadY(900) - 210,  season: "winter" },
      { x: 1470, y: roadY(1470) - 195, season: "spring" },
      { x: 2050, y: roadY(2050) + 210, season: "spring" },
      { x: 2770, y: roadY(2770) + 205, season: "summer" },
      { x: 3250, y: roadY(3250) - 205, season: "summer" },
      { x: 3920, y: roadY(3920) - 195, season: "autumn" },
      { x: 4410, y: roadY(4410) + 205, season: "autumn" },
      { x: 5050, y: roadY(5050) + 170, season: "winter" }
    ];
    houseCoords.forEach((h) => {
      houses.push(h);
      props.push({ type: "house", season: h.season, x: h.x, y: h.y, solid: true, r: 34 });
      props.push({ type: "fence", x: h.x - 58, y: h.y + 8, solid: true, r: 14 });
      props.push({ type: "fence", x: h.x + 58, y: h.y + 8, solid: true, r: 14 });
      props.push({ type: "firewood", x: h.x - 42, y: h.y + 20, solid: false, r: 0 });
    });

    // Кусты цветущей сирени весной!
    [
      { x: 1320, y: roadY(1320) - 115 },
      { x: 1555, y: roadY(1555) + 110 },
      { x: 1895, y: roadY(1895) + 115 },
      { x: 2150, y: roadY(2150) - 120 }
    ].forEach((l) => {
      props.push({ type: "lilac", x: l.x, y: l.y, solid: true, r: 15 });
    });

    // Камыши по берегам летнего озера!
    [
      { x: 2795, y: 465 },
      { x: 2820, y: 505 },
      { x: 3060, y: 495 },
      { x: 3085, y: 445 },
      { x: 2840, y: 355 }
    ].forEach((rd) => {
      props.push({ type: "reeds", x: rd.x, y: rd.y, solid: false, r: 0 });
    });

    // Новогоднее убранство финальной площади!
    // 4 праздничных фонаря вокруг площади (с гирляндами!)
    const plazaLamps = [
      { x: FINALE_PLAZA.x - 108, y: FINALE_PLAZA.y - 68 },
      { x: FINALE_PLAZA.x + 114, y: FINALE_PLAZA.y - 68 },
      { x: FINALE_PLAZA.x + 114, y: FINALE_PLAZA.y + 72 },
      { x: FINALE_PLAZA.x - 108, y: FINALE_PLAZA.y + 72 }
    ];
    plazaLamps.forEach((pl) => {
      lamps.push({ x: pl.x, y: pl.y, season: "winter", plaza: true });
      props.push({ type: "lamp", x: pl.x, y: pl.y, solid: true, r: 10 });
    });

    // Подарочки под новогодней ёлкой!
    props.push({ type: "minigift", variant: 0, x: FINALE_PLAZA.x - 42, y: FINALE_PLAZA.y - 112, solid: false, r: 0 });
    props.push({ type: "minigift", variant: 1, x: FINALE_PLAZA.x + 22, y: FINALE_PLAZA.y - 110, solid: false, r: 0 });
    props.push({ type: "minigift", variant: 2, x: FINALE_PLAZA.x - 14, y: FINALE_PLAZA.y - 102, solid: false, r: 0 });

    // Нарядный снеговик и скамейки у новогодней площади
    props.push({ type: "plaza_snowman", x: FINALE_PLAZA.x - 122, y: FINALE_PLAZA.y - 12, solid: true, r: 15 });
    props.push({ type: "bench", x: FINALE_PLAZA.x + 126, y: FINALE_PLAZA.y + 8, solid: true, r: 16 });
    props.push({ type: "bench", x: FINALE_PLAZA.x - 52, y: FINALE_PLAZA.y + 92, solid: true, r: 16 });

    props.push({ type: "picnic", x: 2060, y: roadY(2060) - 135, solid: false, r: 0 });
    props.push({ type: "samovar", x: 2060, y: roadY(2060) - 136, solid: false, r: 0 });
    props.push({ type: "bench",  x: 1270, y: roadY(1270) + 74,  solid: true,  r: 16 });
    props.push({ type: "bench",  x: 2790, y: roadY(2790) - 82,  solid: true,  r: 16 });
    props.push({ type: "bench",  x: 3700, y: roadY(3700) + 76,  solid: true,  r: 16 });

    // Фонари вдоль дороги
    for (let x = 220; x <= 5120; x += 245) {
      if (isInRiver(x, roadY(x) - 52) || isInRiver(x, roadY(x) + 52)) continue;
      const side = Math.floor(x / 245) % 2 === 0 ? -56 : 56;
      const ly = roadY(x) + side;
      const busy =
        chests.some((c) => Math.hypot(c.x - x, c.y - ly) < 76) ||
        interactives.some((it) => Math.hypot(it.x - x, it.y - ly) < 76);
      if (!busy) {
        lamps.push({ x, y: ly, season: getSeasonAt(x) });
        props.push({ type: "lamp", x, y: ly, solid: true, r: 10 });
      }
    }

    // Деревья
    for (let i = 0; i < 320; i++) {
      const tx = 70 + rand() * (WORLD_W - 140);
      const ty = 100 + rand() * (WORLD_H - 200);
      if (Math.abs(ty - roadY(tx)) < 88) continue;
      if (isInRiver(tx, ty)) continue;
      if (Math.hypot(tx - FINALE_PLAZA.x, ty - FINALE_PLAZA.y) < 168) continue;
      if (chests.some((c) => Math.hypot(c.x - tx, c.y - ty) < 92)) continue;
      if (interactives.some((it) => Math.hypot(it.x - tx, it.y - ty) < 88)) continue;
      if (secrets.some((s) => Math.hypot(s.x - tx, s.y - ty) < 58)) continue;
      if (props.some((p) => Math.hypot(p.x - tx, p.y - ty) < 58)) continue;

      props.push({
        type: "tree",
        season: getSeasonAt(tx),
        variant: Math.floor(rand() * 2),
        x: tx,
        y: ty,
        solid: true,
        r: 17
      });
    }

    // Богатый декор: цветочные кусты, грибочки, тыковки, сугробы, придорожные цветы
    for (let i = 0; i < 400; i++) {
      const dx = 45 + rand() * (WORLD_W - 90);
      const dy = 70 + rand() * (WORLD_H - 140);
      if (Math.abs(dy - roadY(dx)) < 46) continue;
      if (isInRiver(dx, dy)) continue;
      if (Math.hypot(dx - FINALE_PLAZA.x, dy - FINALE_PLAZA.y) < 130) continue;
      props.push({
        type: "deco",
        season: getSeasonAt(dx),
        kind: Math.floor(rand() * 6),
        x: dx,
        y: dy,
        solid: false,
        r: 0
      });
    }

    butterflies = [];
    for (let i = 0; i < 20; i++) {
      butterflies.push({
        x: 1250 + rand() * 2200,
        y: 340 + rand() * 780,
        phase: rand() * Math.PI * 2,
        color: i % 3 === 0 ? "#ffd43b" : (i % 3 === 1 ? "#ff8fab" : "#74c0fc")
      });
    }

    // Вечерние светлячки по всей карте
    nightFireflies = [];
    for (let i = 0; i < 65; i++) {
      nightFireflies.push({
        x: 200 + rand() * (WORLD_W - 400),
        y: 260 + rand() * (WORLD_H - 520),
        phase: rand() * Math.PI * 2,
        r: 2 + (i % 2)
      });
    }

    ducks = [
      { x: 2885, y: 425, vx: 14, dir: false, phase: 0 },
      { x: 2995, y: 448, vx: -12, dir: true, phase: 1.7 }
    ];

    particles = [];
    for (let i = 0; i < 95; i++) {
      particles.push({
        x: rand() * 1400,
        y: rand() * 900,
        vx: -10 - rand() * 18,
        vy: 18 + rand() * 26,
        size: 3 + Math.floor(rand() * 3),
        phase: rand() * Math.PI * 2
      });
    }

    him.x = 290;
    him.y = roadY(290) + 6;
    him.dir = "right";
    her.x = 336;
    her.y = roadY(290) + 6;
    her.dir = "left";
  }

  function setInteractive(val) {
    isInteractive = !!val;
    if (isInteractive && window.GAME_CONFIG.introSpeech) {
      say(window.GAME_CONFIG.introSpeech, 4.0, "him");
    }
  }

  function say(text, duration = 3.4, who = "both") {
    dialogueQueue = [];
    speech = { text, who, timer: duration };
  }

  function playDialogue(lines) {
    if (!lines || !lines.length) return;
    const [first, ...rest] = lines;
    speech = { text: first.text, who: first.who || "both", timer: 3.1 };
    dialogueQueue = rest.map((l) => ({ text: l.text, who: l.who || "both", timer: 3.2 }));
  }

  function toggleNightMode() {
    nightMode = !nightMode;
    if (nightMode) {
      say("Как уютно вечером! Смотри, зажглись огоньки ✨", 3.0, "her");
    } else {
      say("Снова солнечный день! ☀️", 2.4, "him");
    }
    return nightMode;
  }

  function isNightMode() {
    return nightMode;
  }

  /* ------------------------------------------------------------------------
     ЧМОКНУТЬ!
     ------------------------------------------------------------------------ */
  function spawnHeartBurst(cx, cy, count = 28, includeSparkles = true) {
    const colors = ["#ff4d6d", "#ff758f", "#ff2a55", "#ffb3c1", "#ffd43b"];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
      const speed = 42 + Math.random() * 115;
      burstEffects.push({
        kind: includeSparkles && i % 5 === 0 ? "star" : "heart",
        color: colors[i % colors.length],
        scale: i % 4 === 0 ? 3 : 2,
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        gravity: 38,
        life: 1.1 + Math.random() * 0.9,
        maxLife: 2.0
      });
    }
  }

  function spawnSparkBurst(cx, cy, count = 20, colors = ["#ffd43b", "#fff3bf", "#74c0fc", "#ff6b8b"]) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 110;
      burstEffects.push({
        kind: "spark",
        color: colors[i % colors.length],
        scale: 4 + (i % 3),
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        gravity: 55,
        life: 0.7 + Math.random() * 0.7,
        maxLife: 1.4
      });
    }
  }

  function triggerKiss() {
    cancelAutoWalk();
    kissTimer = 1.65;
    kissCount++;

    const midX = (him.x + her.x) * 0.5;
    const midY = (him.y + her.y) * 0.5;
    him.x = midX - 13;
    him.y = midY;
    him.dir = "right";
    him.moving = false;
    him.frame = 0;

    her.x = midX + 13;
    her.y = midY;
    her.dir = "left";
    her.moving = false;
    her.frame = 0;

    window.SoundEngine.sfxKiss();
    spawnHeartBurst(midX, midY - 42, 36, true);

    const phrases = window.GAME_CONFIG.kissPhrases || ["Чмок! ♥"];
    say(phrases[(kissCount - 1) % phrases.length], 2.8, "both");
    callbacks.onKiss(kissCount);
  }

  function triggerInteractiveEffect(id) {
    const it = interactives.find((x) => x.id === id);
    if (!it) return;
    if (id === "snowman") {
      snowmanJump = 0.85;
      window.SoundEngine.sfxSparkle();
      spawnSparkBurst(it.x, it.y - 26, 26, ["#ffffff", "#d0ebff", "#74c0fc", "#ffd43b"]);
      say("Снеговик подмигнул нам! ☃️", 3.0, "her");
    } else if (id === "cat") {
      catPurrTimer = 2.6;
      window.SoundEngine.sfxMeow();
      spawnHeartBurst(it.x, it.y - 24, 12, false);
      say("Котик мурчит: Мррр-мяу! ♥", 3.0, "her");
    } else if (id === "well") {
      window.SoundEngine.sfxSplash();
      spawnSparkBurst(it.x, it.y - 20, 28, ["#ffd43b", "#a5d8ff", "#fff9db"]);
    } else if (id === "ducks") {
      duckExcitedTimer = 3.2;
      window.SoundEngine.sfxQuack();
      spawnHeartBurst(2940, 455, 12, false);
      say("Уточки: Кря-кря! Спасибо! 🦆", 3.2, "both");
    } else if (id === "campfire") {
      campfireBoost = 3.8;
      window.SoundEngine.sfxSparkle();
      spawnSparkBurst(it.x, it.y - 18, 30, ["#ff6b1a", "#ffd43b", "#ff922b", "#fff3bf"]);
      say("Как тепло и уютно вдвоём у костра 🔥", 3.4, "him");
    } else if (id === "xmas_tree") {
      treeLightsBoost = 5.0;
      window.SoundEngine.sfxGift();
      spawnSparkBurst(it.x, it.y - 75, 48, ["#ff4d6d", "#ffd43b", "#4dabf7", "#51cf66", "#ffffff"]);
      say("Ура! Праздничный салют! 🎄✨", 3.2, "both");
    } else if (id === "hamster") {
      hamsterJump = 1.2;
      window.SoundEngine.sfxSqueak();
      spawnHeartBurst(it.x, it.y - 22, 12, true);
      say(window.GAME_CONFIG.hamsterPhrase || "Джунгарик меня веселит", 3.4, "her");
    } else if (id === "bunny") {
      bunnyJump = 0.95;
      window.SoundEngine.sfxBunnyHop();
      spawnSparkBurst(it.x, it.y - 22, 14, ["#ffffff", "#ffb3c1", "#ffd43b", "#d0bfff"]);
      const list = window.GAME_CONFIG.bunnyPhrases || [
        { who: "her", text: "Петрик" },
        { who: "him", text: "Капусточка" },
        { who: "him", text: "Петрик" },
        { who: "her", text: "Капусточка" }
      ];
      const item = list[bunnyPhraseIdx % list.length];
      bunnyPhraseIdx++;
      say(item.text, 2.8, item.who || "her");
    } else if (id === "cheburashka") {
      cheburashkaJump = 1.1;
      window.SoundEngine.sfxSparkle();
      spawnSparkBurst(it.x + 8, it.y - 24, 24, ["#ff7b00", "#ffaa33", "#ffd43b", "#69db7c", "#ffffff"]);
      const list = window.GAME_CONFIG.cheburashkaPhrases || [
        { who: "her", text: "Смотри, Чебурашка с апельсинами! 🍊" },
        { who: "him", text: "Новогодние апельсины от Чебурашки ♥" }
      ];
      const item = list[cheburashkaPhraseIdx % list.length];
      cheburashkaPhraseIdx++;
      say(item.text, 3.2, item.who || "both");
    }
  }

  function isBlocked(x, y) {
    if (x < 45 || x > WORLD_W - 45 || y < 80 || y > WORLD_H - 80) return true;
    if (isInRiver(x, y)) return true;
    for (const p of props) {
      if (!p.solid) continue;
      if (Math.hypot(x - p.x, y - p.y) < p.r) return true;
    }
    for (const it of interactives) {
      if (!it.solid) continue;
      if (Math.hypot(x - it.x, y - it.y) < it.r) return true;
    }
    return false;
  }

  function walkToMonth(monthIndex, openOnArrive = false) {
    const ch = chests[monthIndex];
    if (!ch) return;
    buildScenicPath(ch.walkX, ch.walkY, () => {
      him.dir = ch.y < him.y ? "up" : "down";
      her.dir = him.dir;
      if (openOnArrive) callbacks.onOpenChest(monthIndex);
      else if (ch.month.subtitle) say(ch.month.subtitle, 3.0, "both");
    });
  }

  function walkToInteractive(id, triggerOnArrive = true) {
    const it = interactives.find((x) => x.id === id);
    if (!it) return;
    buildScenicPath(it.x, Math.min(WORLD_H - 95, it.y + 34), () => {
      him.dir = "up";
      her.dir = "up";
      if (triggerOnArrive) callbacks.onInteract(it);
    });
  }

  function walkToFinale(openOnArrive = false) {
    buildScenicPath(FINALE_PLAZA.x - 56, FINALE_PLAZA.y + 8, () => {
      him.dir = "right";
      her.dir = "right";
      say(window.GAME_CONFIG.finaleSpeech || "Это был весь год, или нет?", 3.8, "him");
      if (openOnArrive) callbacks.onOpenFinale();
    });
  }

  function buildScenicPath(targetX, targetY, onArrive) {
    autoPath = [];
    onAutoArrive = onArrive || null;
    walkTarget = null;

    const dist = Math.hypot(targetX - him.x, targetY - him.y);
    const crossesRiver = RIVERS.some(
      (r) => (him.x < r.xBase && targetX > r.xBase) || (him.x > r.xBase && targetX < r.xBase)
    );
    if (dist < 260 && !crossesRiver) {
      autoPath.push({ x: targetX, y: targetY });
      return;
    }

    autoPath.push({ x: him.x, y: roadY(him.x) });
    const step = targetX > him.x ? 120 : -120;
    for (let x = him.x + step; step > 0 ? x < targetX : x > targetX; x += step) {
      autoPath.push({ x, y: roadY(x) });
    }
    autoPath.push({ x: targetX, y: roadY(targetX) });
    autoPath.push({ x: targetX, y: targetY });
  }

  function cancelAutoWalk() {
    autoPath = [];
    onAutoArrive = null;
    walkTarget = null;
    steerSide = 0;
    steerClearTimer = 0;
    stuckTimer = 0;
    lastProgressDist = Infinity;
  }

  function handleWorldHover(clientX, clientY, canvas) {
    if (!isInteractive) return;
    const rect = canvas.getBoundingClientRect();
    const wx = cam.x + (clientX - rect.left) / cam.zoom;
    const wy = cam.y + (clientY - rect.top) / cam.zoom;

    hoverTargetId = null;
    for (const ch of chests) {
      if (Math.hypot(wx - ch.x, wy - ch.y) < 50) {
        hoverTargetId = `chest_${ch.monthIndex}`;
        canvas.style.cursor = "pointer";
        return;
      }
    }
    for (const it of interactives) {
      const hitR = it.id === "cheburashka" ? 58 : 48;
      if (Math.hypot(wx - it.x, wy - (it.y - 18)) < hitR) {
        hoverTargetId = `int_${it.id}`;
        canvas.style.cursor = "pointer";
        return;
      }
    }
    if (Math.hypot(wx - (FINALE_PLAZA.x + 22), wy - FINALE_PLAZA.y) < 62) {
      hoverTargetId = "finale";
      canvas.style.cursor = "pointer";
      return;
    }
    canvas.style.cursor = "default";
  }

  function handleWorldPointer(clientX, clientY, canvas) {
    if (!isInteractive) return;
    const rect = canvas.getBoundingClientRect();
    const wx = cam.x + (clientX - rect.left) / cam.zoom;
    const wy = cam.y + (clientY - rect.top) / cam.zoom;

    for (const ch of chests) {
      if (Math.hypot(wx - ch.x, wy - ch.y) < 52) {
        window.SoundEngine.sfxClick();
        clickMarker = { x: ch.x, y: ch.y, timer: 0.6, maxTimer: 0.6 };
        if (Math.hypot(him.x - ch.x, him.y - ch.y) < 115) callbacks.onOpenChest(ch.monthIndex);
        else walkToMonth(ch.monthIndex, true);
        return;
      }
    }

    for (const it of interactives) {
      const hitR = it.id === "cheburashka" ? 60 : 50;
      if (Math.hypot(wx - it.x, wy - (it.y - 18)) < hitR) {
        window.SoundEngine.sfxClick();
        clickMarker = { x: it.x, y: it.y, timer: 0.6, maxTimer: 0.6 };
        if (Math.hypot(him.x - it.x, him.y - it.y) < 118) callbacks.onInteract(it);
        else walkToInteractive(it.id, true);
        return;
      }
    }

    if (Math.hypot(wx - (FINALE_PLAZA.x + 22), wy - FINALE_PLAZA.y) < 62) {
      window.SoundEngine.sfxClick();
      clickMarker = { x: FINALE_PLAZA.x + 22, y: FINALE_PLAZA.y, timer: 0.6, maxTimer: 0.6 };
      if (Math.hypot(him.x - FINALE_PLAZA.x, him.y - FINALE_PLAZA.y) < 145) callbacks.onOpenFinale();
      else walkToFinale(true);
      return;
    }

    autoPath = [];
    onAutoArrive = null;
    steerSide = 0;
    steerClearTimer = 0;
    stuckTimer = 0;
    lastProgressDist = Infinity;
    const clampedX = Math.max(50, Math.min(WORLD_W - 50, wx));
    const clampedY = Math.max(90, Math.min(WORLD_H - 90, wy));
    clickMarker = { x: clampedX, y: clampedY, timer: 0.55, maxTimer: 0.55 };

    const crossesRiver = RIVERS.some(
      (r) => (him.x < r.xBase && clampedX > r.xBase) || (him.x > r.xBase && clampedX < r.xBase)
    );
    if (crossesRiver) buildScenicPath(clampedX, clampedY, null);
    else walkTarget = { x: clampedX, y: clampedY };
  }

  function getProximityTarget() {
    if (Math.hypot(him.x - FINALE_PLAZA.x, him.y - FINALE_PLAZA.y) < 130) {
      return { type: "finale" };
    }
    let best = null;
    let bestDist = 108;
    for (const ch of chests) {
      const d = Math.hypot(him.x - ch.x, him.y - ch.y);
      if (d < bestDist) {
        bestDist = d;
        best = { type: "chest", monthIndex: ch.monthIndex, month: ch.month };
      }
    }
    for (const it of interactives) {
      const d = Math.hypot(him.x - it.x, him.y - it.y);
      if (d < Math.min(bestDist, 94)) {
        bestDist = d;
        best = { type: "interactive", interactive: it };
      }
    }
    return best;
  }

  function update(dt, viewW, viewH) {
    cam.zoom = viewW < 400 ? 0.85 : viewW < 640 ? 0.92 : viewW < 1024 ? 1.05 : 1.15;

    // Плавный переход День <-> Вечер
    const targetNight = nightMode ? 1 : 0;
    nightMix += (targetNight - nightMix) * Math.min(1, dt * 4.2);

    // Очередь диалогов
    if (speech.timer > 0) {
      speech.timer -= dt;
      if (speech.timer <= 0 && dialogueQueue.length > 0) {
        speech = dialogueQueue.shift();
      }
    }

    if (kissTimer > 0) kissTimer -= dt;
    if (treeLightsBoost > 0) treeLightsBoost -= dt;
    if (campfireBoost > 0) campfireBoost -= dt;
    if (snowmanJump > 0) snowmanJump -= dt;
    if (catPurrTimer > 0) catPurrTimer -= dt;
    if (duckExcitedTimer > 0) duckExcitedTimer -= dt;
    if (hamsterJump > 0) hamsterJump -= dt;
    if (bunnyJump > 0) bunnyJump -= dt;
    if (cheburashkaJump > 0) cheburashkaJump -= dt;
    if (clickMarker) {
      clickMarker.timer -= dt;
      if (clickMarker.timer <= 0) clickMarker = null;
    }
    if (stepSoundCooldown > 0) stepSoundCooldown -= dt;
    if (footprintCooldown > 0) footprintCooldown -= dt;

    // 1. Движение
    let dx = 0;
    let dy = 0;
    let speed = 228;

    if (isInteractive && kissTimer <= 0.35) {
      if (keys["ArrowLeft"] || keys["KeyA"]) dx -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) dx += 1;
      if (keys["ArrowUp"] || keys["KeyW"]) dy -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) dy += 1;

      if (Math.abs(joystickVec.x) > 0.1 || Math.abs(joystickVec.y) > 0.1) {
        dx = joystickVec.x;
        dy = joystickVec.y;
      }

      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        cancelAutoWalk();
      } else if (autoPath.length > 0) {
        const nextPt = autoPath[0];
        const vx = nextPt.x - him.x;
        const vy = nextPt.y - him.y;
        const d = Math.hypot(vx, vy);
        speed = autoPath.length > 2 ? 365 : 250;
        if (d < 14) {
          autoPath.shift();
          if (autoPath.length === 0 && onAutoArrive) {
            const fn = onAutoArrive;
            onAutoArrive = null;
            fn();
          }
        } else {
          dx = vx / d;
          dy = vy / d;
        }
      } else if (walkTarget) {
        const vx = walkTarget.x - him.x;
        const vy = walkTarget.y - him.y;
        const d = Math.hypot(vx, vy);
        if (d < 12) walkTarget = null;
        else { dx = vx / d; dy = vy / d; }
      }
    }

    const mag = Math.hypot(dx, dy);
    if (mag > 0.05) {
      kissTimer = 0;
      const dirX = dx / Math.max(1, mag);
      const dirY = dy / Math.max(1, mag);
      const stepLen = speed * dt;
      const nx = dirX * stepLen;
      const ny = dirY * stepLen;
      let moveX = dirX;
      let moveY = dirY;

      if (autoPath.length > 0) {
        him.x += nx;
        him.y += ny;
      } else if (!isBlocked(him.x + nx, him.y + ny)) {
        // Прямой путь свободен
        him.x += nx;
        him.y += ny;
        if (steerSide !== 0) {
          steerClearTimer += dt;
          if (steerClearTimer > 0.25) {
            steerSide = 0;
            steerClearTimer = 0;
          }
        }
      } else if (walkTarget) {
        // Умный обход препятствия при ходьбе кликом!
        steerClearTimer = 0;
        const baseAng = Math.atan2(dirY, dirX);
        const angles = [0.55, 0.95, 1.35, 1.75, 2.15];
        const lookDist = Math.max(stepLen + 14, 24);
        let chosen = null;

        // Если сторона обхода ещё не выбрана — сравниваем оба направления с небольшим просмотром вперёд
        if (steerSide === 0) {
          for (const a of angles) {
            const pAng = baseAng + a;
            const mAng = baseAng - a;
            const pFree = !isBlocked(him.x + Math.cos(pAng) * lookDist, him.y + Math.sin(pAng) * lookDist) &&
                          !isBlocked(him.x + Math.cos(pAng) * stepLen, him.y + Math.sin(pAng) * stepLen);
            const mFree = !isBlocked(him.x + Math.cos(mAng) * lookDist, him.y + Math.sin(mAng) * lookDist) &&
                          !isBlocked(him.x + Math.cos(mAng) * stepLen, him.y + Math.sin(mAng) * stepLen);
            if (pFree && mFree) {
              // Выбираем сторону ближе к цели
              const pDist = Math.hypot(walkTarget.x - (him.x + Math.cos(pAng) * 28), walkTarget.y - (him.y + Math.sin(pAng) * 28));
              const mDist = Math.hypot(walkTarget.x - (him.x + Math.cos(mAng) * 28), walkTarget.y - (him.y + Math.sin(mAng) * 28));
              steerSide = pDist <= mDist ? 1 : -1;
              break;
            } else if (pFree) {
              steerSide = 1;
              break;
            } else if (mFree) {
              steerSide = -1;
              break;
            }
          }
        }

        const sides = steerSide !== 0 ? [steerSide, -steerSide] : [1, -1];
        outer:
        for (const s of sides) {
          for (const a of angles) {
            const ang = baseAng + s * a;
            const cx = Math.cos(ang) * stepLen;
            const cy = Math.sin(ang) * stepLen;
            if (!isBlocked(him.x + cx, him.y + cy)) {
              chosen = { x: cx, y: cy, dirX: Math.cos(ang), dirY: Math.sin(ang), side: s };
              break outer;
            }
          }
        }

        if (chosen) {
          him.x += chosen.x;
          him.y += chosen.y;
          moveX = chosen.dirX;
          moveY = chosen.dirY;
          steerSide = chosen.side;
        } else {
          // Фоллбэк: скольжение по одной оси (без застревания внутри объекта)
          const canX = !isBlocked(him.x + nx, him.y);
          const canY = !isBlocked(him.x, him.y + ny);
          if (canX) him.x += nx;
          else if (canY) him.y += ny;
        }
      } else {
        // Ручное управление (WASD / стрелки / джойстик): аккуратное скольжение вдоль стенки
        if (!isBlocked(him.x + nx, him.y)) him.x += nx;
        else if (!isBlocked(him.x, him.y + ny)) him.y += ny;
      }

      // Проверка застревания для walkTarget (если кликнули прямо в озеро или внутрь дома)
      if (walkTarget) {
        const curDist = Math.hypot(walkTarget.x - him.x, walkTarget.y - him.y);
        if (curDist < lastProgressDist - 1.5) {
          lastProgressDist = curDist;
          stuckTimer = 0;
        } else {
          stuckTimer += dt;
          if (stuckTimer > 0.75) {
            walkTarget = null;
            steerSide = 0;
            stuckTimer = 0;
            lastProgressDist = Infinity;
          }
        }
      }

      him.moving = true;
      if (Math.abs(moveX) >= Math.abs(moveY)) him.dir = moveX >= 0 ? "right" : "left";
      else him.dir = moveY >= 0 ? "down" : "up";

      him.stepTimer += dt * (speed > 300 ? 11 : 7.5);
      him.frame = Math.floor(him.stepTimer) % 4;

      if (stepSoundCooldown <= 0) {
        window.SoundEngine.sfxStep();
        stepSoundCooldown = 0.28;
      }

      if (footprintCooldown <= 0 && getSeasonAt(him.x) === "winter") {
        footStepSide = -footStepSide;
        const offX = Math.abs(moveX) >= Math.abs(moveY) ? 0 : footStepSide * 4;
        const offY = Math.abs(moveX) >= Math.abs(moveY) ? footStepSide * 3 : 0;
        if (footprints.length > 60) footprints.splice(0, footprints.length - 60);
        footprints.push({ x: him.x + offX, y: him.y + 1 + offY, life: 3.6, maxLife: 3.6 });
        footprints.push({ x: her.x - offX, y: her.y + 1 - offY, life: 3.6, maxLife: 3.6 });
        footprintCooldown = 0.24;
      }
    } else {
      him.moving = false;
      him.frame = 0;
    }

    // 2. Проверка перехода через арку сезона -> музыка сезона + живой диалог!
    if (isInteractive) {
      const curZone = getZoneAt(him.x);
      if (curZone.id !== lastZoneId) {
        lastZoneId = curZone.id;
        if (window.SoundEngine && window.SoundEngine.setSeason) {
          window.SoundEngine.setSeason(curZone.name, curZone.id);
        }
        const dialogues = window.GAME_CONFIG.seasonDialogues || {};
        if (dialogues[curZone.id] && !triggeredSeasons.has(curZone.id)) {
          triggeredSeasons.add(curZone.id);
          window.SoundEngine.sfxSparkle();
          playDialogue(dialogues[curZone.id]);
        }
      }
    }

    // 3. Оля следует за Денисом
    if (kissTimer <= 0) {
      const desiredOffsetX = him.dir === "left" ? 38 : him.dir === "right" ? -38 : 36;
      const desiredOffsetY = him.dir === "up" ? 18 : him.dir === "down" ? -10 : 4;
      const targetHerX = him.moving ? him.x + desiredOffsetX : him.x + 38;
      const targetHerY = him.moving ? him.y + desiredOffsetY : him.y + 2;

      const hvx = targetHerX - her.x;
      const hvy = targetHerY - her.y;
      const hd = Math.hypot(hvx, hvy);

      if (hd > 6) {
        const followSpeed = Math.min(395, Math.max(180, hd * 4.5));
        her.x += (hvx / hd) * followSpeed * dt;
        her.y += (hvy / hd) * followSpeed * dt;
        her.moving = true;
        if (Math.abs(hvx) >= Math.abs(hvy)) her.dir = hvx >= 0 ? "right" : "left";
        else her.dir = hvy >= 0 ? "down" : "up";
        her.stepTimer += dt * 7.8;
        her.frame = Math.floor(her.stepTimer) % 4;
      } else {
        her.moving = false;
        her.frame = 0;
        if (!him.moving) {
          him.dir = "right";
          her.dir = "left";
          idleHeartTimer += dt;
          if (idleHeartTimer > 1.8) {
            idleHeartTimer = 0;
            burstEffects.push({
              kind: "heart",
              color: "#ff5c8a",
              scale: 2,
              x: (him.x + her.x) * 0.5 + (Math.random() - 0.5) * 10,
              y: Math.min(him.y, her.y) - 50,
              vx: (Math.random() - 0.5) * 12,
              vy: -24,
              gravity: 0,
              life: 1.4,
              maxLife: 1.4
            });
          }
        }
      }
    }

    // 4. Секретные звёздочки
    if (isInteractive) {
      for (const sec of secrets) {
        if (sec.collected) continue;
        if (Math.hypot(him.x - sec.x, him.y - sec.y) < 42) {
          sec.collected = true;
          window.SoundEngine.sfxSparkle();
          spawnSparkBurst(sec.x, sec.y - 10, 26, ["#ffd43b", "#fff9db", "#ff6b8b"]);
          const collectedCnt = secrets.filter((s) => s.collected).length;
          say(`Найдена секретная звёздочка! (${collectedCnt}/${secrets.length}) ⭐`, 3.2, "both");
          callbacks.onSecretCollected(collectedCnt, secrets.length, sec.id);
        }
      }

      // Авто-реакция Оли при подходе к хомячку Джунгарику!
      if (hamsterRef) {
        const dHer = Math.hypot(her.x - hamsterRef.x, her.y - hamsterRef.y);
        const dHim = Math.hypot(him.x - hamsterRef.x, him.y - hamsterRef.y);
        if (!hamsterSaidNear && (dHer < 120 || dHim < 115)) {
          hamsterSaidNear = true;
          hamsterJump = 1.2;
          window.SoundEngine.sfxSqueak();
          spawnHeartBurst(hamsterRef.x, hamsterRef.y - 22, 10, true);
          say(window.GAME_CONFIG.hamsterPhrase || "Джунгарик меня веселит", 3.4, "her");
        } else if (hamsterSaidNear && dHer > 175 && dHim > 175) {
          hamsterSaidNear = false;
        }
      }
    }

    // 5. Дымок из труб и искорки из закрытых сундуков
    if (Math.random() < dt * 4.5) {
      const h = houses[Math.floor(Math.random() * houses.length)];
      if (h && Math.abs(h.x - him.x) < 950) {
        burstEffects.push({
          kind: "smoke",
          color: "rgba(255,255,255,0.52)",
          scale: 6,
          x: h.x + 22,
          y: h.y - 60,
          vx: 8 + Math.random() * 6,
          vy: -16 - Math.random() * 8,
          gravity: -2,
          life: 2.0,
          maxLife: 2.0
        });
      }
    }

    if (Math.random() < dt * 5) {
      const ch = chests[Math.floor(Math.random() * chests.length)];
      if (ch && Math.abs(ch.x - him.x) < 600 && !callbacks.getMonthStatus(ch.monthIndex).opened) {
        burstEffects.push({
          kind: "spark",
          color: "#ffe066",
          scale: 3,
          x: ch.x + (Math.random() - 0.5) * 34,
          y: ch.y - 16,
          vx: (Math.random() - 0.5) * 10,
          vy: -22 - Math.random() * 14,
          gravity: 0,
          life: 1.0,
          maxLife: 1.0
        });
      }
    }

    // 6. Уточки
    for (const d of ducks) {
      d.phase += dt * 3;
      if (duckExcitedTimer > 0) {
        const tx = 2940 + (d.phase > 1 ? 26 : -26);
        const ty = 468;
        d.x += (tx - d.x) * dt * 1.4;
        d.y += (ty - d.y) * dt * 1.4;
        d.dir = tx < d.x;
      } else {
        d.x += d.vx * dt;
        if (d.x < 2845) { d.vx = Math.abs(d.vx); d.dir = false; }
        if (d.x > 3035) { d.vx = -Math.abs(d.vx); d.dir = true; }
      }
    }

    // 7. Эффекты, следы и погода
    for (let i = burstEffects.length - 1; i >= 0; i--) {
      const b = burstEffects[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += (b.gravity || 0) * dt;
      b.life -= dt;
      if (b.life <= 0) burstEffects.splice(i, 1);
    }

    for (let i = footprints.length - 1; i >= 0; i--) {
      footprints[i].life -= dt;
      if (footprints[i].life <= 0) footprints.splice(i, 1);
    }

    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 2.5;
      if (p.y > viewH + 20) { p.y = -15; p.x = Math.random() * (viewW + 120); }
      if (p.x < -20) p.x = viewW + 20;
    }

    // 8. Камера
    const focusX = (him.x + her.x) * 0.5;
    const focusY = (him.y + her.y) * 0.5;
    const visW = viewW / cam.zoom;
    const visH = viewH / cam.zoom;
    const desiredCamX = Math.max(0, Math.min(WORLD_W - visW, focusX - visW * 0.5));
    const desiredCamY = Math.max(0, Math.min(WORLD_H - visH, focusY - visH * 0.5));

    if (cam.x === 0 && cam.y === 0) {
      cam.x = desiredCamX;
      cam.y = desiredCamY;
    } else {
      const lerp = 1 - Math.exp(-7 * dt);
      cam.x += (desiredCamX - cam.x) * lerp;
      cam.y += (desiredCamY - cam.y) * lerp;
    }

    // 9. Проверка близости
    if (isInteractive) {
      const near = getProximityTarget();
      const key = near
        ? near.type === "finale"
          ? "finale"
          : near.type === "chest"
            ? `c_${near.monthIndex}`
            : `i_${near.interactive.id}`
        : "none";
      if (key !== lastNearTarget) {
        lastNearTarget = key;
        callbacks.onProximityChange(near);
      }
    }
  }

  /* ------------------------------------------------------------------------
     ОТРИСОВКА КАРТЫ
     ------------------------------------------------------------------------ */
  function getGroundColor(season, tx, ty) {
    const checker = (tx + ty) % 2 === 0;
    const noise = ((tx * 73856093) ^ (ty * 19349663)) & 15;
    if (season === "winter") {
      if (noise === 0) return "#f1f8fd";
      if (noise === 1) return "#c7d7ea";
      return checker ? "#d8e4f0" : "#cfdceb";
    }
    if (season === "spring") {
      if (noise === 0) return "#76c45f";
      if (noise === 1) return "#4f9442";
      return checker ? "#5ea84f" : "#559c47";
    }
    if (season === "summer") {
      if (noise === 0) return "#88d663";
      if (noise === 1) return "#5aa63c";
      return checker ? "#6ab849" : "#60ad42";
    }
    if (noise === 0) return "#ddb778";
    if (noise === 1) return "#b08448";
    return checker ? "#c89e60" : "#bd9254";
  }

  function drawWorld(ctx, viewW, viewH, time, customCam = null, options = {}) {
    const c = customCam || cam;
    const visW = viewW / c.zoom;
    const visH = viewH / c.zoom;
    const effNight = typeof options.nightMix === "number" ? options.nightMix : nightMix;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(c.zoom, c.zoom);
    ctx.translate(-c.x, -c.y);

    // 1. Земля из кэшированных чанков (вместо 1500+ fillRect каждый кадр!)
    const firstChunk = Math.max(0, Math.floor(c.x / CHUNK_W));
    const lastChunk = Math.min(Math.ceil(WORLD_W / CHUNK_W) - 1, Math.floor((c.x + visW) / CHUNK_W));
    for (let ci = firstChunk; ci <= lastChunk; ci++) {
      const chunk = getTerrainChunk(ci);
      const chunkX0 = ci * CHUNK_W;
      const sx = Math.max(0, Math.floor(c.x - chunkX0));
      const sy = Math.max(0, Math.floor(c.y));
      const sw = Math.min(chunk.width - sx, Math.ceil(c.x + visW - chunkX0) - sx + 2);
      const sh = Math.min(chunk.height - sy, Math.ceil(visH) + 2);
      if (sw > 0 && sh > 0) {
        ctx.drawImage(chunk, sx, sy, sw, sh, chunkX0 + sx, sy, sw, sh);
      }
    }

    // 2. Извилистая дорога с мягкой обочиной и камешками
    const segStart = Math.max(0, Math.floor(c.x / 20) * 20 - 40);
    const segEnd = Math.min(FINALE_PLAZA.x, Math.ceil((c.x + visW) / 20) * 20 + 40);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let x = segStart; x <= segEnd; x += 20) {
      const y = roadY(x);
      if (x === segStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(42, 48, 66, 0.3)";
    ctx.lineWidth = 68;
    ctx.stroke();
    ctx.strokeStyle = "#b4bccb";
    ctx.lineWidth = 54;
    ctx.stroke();
    ctx.strokeStyle = "#d3d9e3";
    ctx.lineWidth = 38;
    ctx.stroke();

    ctx.fillStyle = "rgba(110, 120, 140, 0.34)";
    for (let x = segStart; x <= segEnd; x += 48) {
      const ry = roadY(x);
      const off = ((x * 13) % 24) - 12;
      ctx.fillRect(x, Math.round(ry + off), 6, 4);
    }

    // 2.5 ЗОЛОТЫЕ «ШАЖКИ»-ТОЧКИ НА ТРОПИНКЕ (привязаны к координатам мира — не скользят и не мерцают!)
    if (!options.flyover && isInteractive) {
      const targetX = callbacks.getGuideTargetX();
      if (typeof targetX === "number" && Math.abs(targetX - him.x) > 110) {
        const dir = targetX > him.x ? 1 : -1;
        const step = 48;
        const minX = Math.min(him.x, targetX);
        const maxX = Math.max(him.x, targetX);
        const firstIdx = Math.ceil(Math.max(minX, c.x - 24) / step);
        const lastIdx = Math.floor(Math.min(maxX, c.x + visW + 24) / step);
        const maxDotsX = him.x + dir * 780;

        for (let idx = firstIdx; idx <= lastIdx; idx++) {
          const gx = idx * step;
          if (dir > 0 && gx > maxDotsX) continue;
          if (dir < 0 && gx < maxDotsX) continue;
          const dFromHero = Math.abs(gx - him.x);
          const dFromTarget = Math.abs(targetX - gx);
          if (dFromHero < 48 || dFromTarget < 42) continue;

          const gy = Math.round(roadY(gx));
          const heroFade = Math.min(1, (dFromHero - 48) / 56);
          const targetFade = Math.min(1, (dFromTarget - 42) / 56);
          const distFade = Math.max(0, 1 - dFromHero / 780);
          const wave = 0.55 + 0.45 * Math.sin(time * 3.6 - idx * 0.55 * dir);
          const alpha = wave * heroFade * targetFade * distFade;
          if (alpha < 0.06) continue;

          drawGlow(ctx, gx, gy, 11, "#ffe066", alpha * 0.65);
          ctx.fillStyle = `rgba(28, 24, 32, ${(alpha * 0.65).toFixed(2)})`;
          ctx.fillRect(gx - 4, gy - 4, 8, 8);
          ctx.fillStyle = `rgba(255, 224, 85, ${alpha.toFixed(2)})`;
          ctx.fillRect(gx - 3, gy - 3, 6, 6);
          ctx.fillStyle = `rgba(255, 252, 228, ${alpha.toFixed(2)})`;
          ctx.fillRect(gx - 2, gy - 2, 2, 2);
        }
      }
    }

    // Следы на снегу (плавно тают и чередуются левый/правый)
    for (let i = 0; i < footprints.length; i++) {
      const fp = footprints[i];
      if (fp.x < c.x - 16 || fp.x > c.x + visW + 16 || fp.y < c.y - 16 || fp.y > c.y + visH + 16) continue;
      const a = Math.max(0, (fp.life / (fp.maxLife || 3.6)) * 0.42);
      ctx.fillStyle = `rgba(128, 150, 182, ${a.toFixed(2)})`;
      ctx.fillRect(Math.round(fp.x - 3), Math.round(fp.y - 2), 6, 4);
    }

    // 3. Реки с берегами и деревянными мостами
    RIVERS.forEach((r) => {
      if (r.xBase + 175 < c.x || r.xBase - 175 > c.x + visW) return;
      ctx.beginPath();
      for (let y = Math.max(0, c.y - 40); y <= Math.min(WORLD_H, c.y + visH + 40); y += 24) {
        const cx = riverCenterX(r, y);
        if (y <= Math.max(0, c.y - 40)) ctx.moveTo(cx, y);
        else ctx.lineTo(cx, y);
      }
      // Песчаный бережок
      ctx.strokeStyle = "rgba(225, 200, 150, 0.55)";
      ctx.lineWidth = r.width + 26;
      ctx.stroke();
      ctx.strokeStyle = "#2b6eb5";
      ctx.lineWidth = r.width + 12;
      ctx.stroke();
      ctx.strokeStyle = "#4fa3e8";
      ctx.lineWidth = r.width;
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.42)";
      for (let y = Math.max(0, Math.floor(c.y / 44) * 44); y < Math.min(WORLD_H, c.y + visH); y += 44) {
        const cx = riverCenterX(r, y) + Math.sin(time * 2.2 + y * 0.05) * 14;
        ctx.fillRect(Math.round(cx - 12), y, 24, 4);
      }

      // Мост
      const bx = riverCenterX(r, roadY(r.xBase));
      const by = roadY(bx);
      ctx.fillStyle = "#4d2c19";
      ctx.fillRect(bx - r.width * 0.65, by - 36, r.width * 1.3, 72);
      ctx.fillStyle = "#9c6239";
      ctx.fillRect(bx - r.width * 0.62, by - 30, r.width * 1.24, 60);
      ctx.fillStyle = "#7a4724";
      for (let px = bx - r.width * 0.58; px < bx + r.width * 0.58; px += 14) {
        ctx.fillRect(px, by - 30, 3, 60);
      }
      ctx.fillStyle = "#5c341a";
      ctx.fillRect(bx - r.width * 0.65, by - 38, r.width * 1.3, 7);
      ctx.fillRect(bx - r.width * 0.65, by + 31, r.width * 1.3, 7);
    });

    // Летнее озеро + берег + кувшинки + пирс + уточки
    if (2940 + 220 > c.x && 2940 - 220 < c.x + visW) {
      ctx.fillStyle = "rgba(232, 210, 158, 0.65)";
      ctx.beginPath();
      ctx.ellipse(2940, 430, 178, 112, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2b6eb5";
      ctx.beginPath();
      ctx.ellipse(2940, 430, 166, 102, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4fa3e8";
      ctx.beginPath();
      ctx.ellipse(2940, 430, 154, 90, 0, 0, Math.PI * 2);
      ctx.fill();

      [[2835, 455], [3035, 405], [2860, 390]].forEach(([lx, ly]) => {
        ctx.fillStyle = "#2f9e44";
        ctx.fillRect(lx - 9, ly - 5, 18, 10);
        ctx.fillStyle = "#ff8fab";
        ctx.fillRect(lx - 3, ly - 3, 6, 4);
      });

      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.fillRect(2880 + Math.sin(time * 2) * 10, 412, 34, 4);
      ctx.fillRect(2955 - Math.sin(time * 1.7) * 8, 444, 28, 4);

      // Пирс
      ctx.fillStyle = "#4d2c19";
      ctx.fillRect(2918, 474, 44, 78);
      ctx.fillStyle = "#a3683b";
      ctx.fillRect(2922, 478, 36, 70);
      ctx.fillStyle = "#7a4724";
      for (let py = 486; py < 548; py += 12) {
        ctx.fillRect(2922, py, 36, 3);
      }

      // Уточки + круги на воде
      for (const d of ducks) {
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 6, 14 + Math.sin(d.phase) * 3, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        const sp = window.PixelSprites.getDuckSprite(d.dir);
        ctx.drawImage(sp, Math.round(d.x - sp.width / 2), Math.round(d.y - sp.height / 2 + Math.sin(d.phase) * 2));
      }
    }

    // 4. Финальная площадь
    if (FINALE_PLAZA.x + 155 > c.x && FINALE_PLAZA.x - 155 < c.x + visW) {
      ctx.fillStyle = "#6c768a";
      ctx.beginPath();
      ctx.ellipse(FINALE_PLAZA.x, FINALE_PLAZA.y, 128, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b8c2d1";
      ctx.beginPath();
      ctx.ellipse(FINALE_PLAZA.x, FINALE_PLAZA.y, 120, 100, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#98a4b8";
      for (let py = -84; py <= 84; py += 16) {
        for (let px = -104; px <= 104; px += 20) {
          const ox = (Math.abs(py / 16) % 2) * 10;
          if ((px + ox) * (px + ox) / (112 * 112) + py * py / (92 * 92) < 1) {
            ctx.fillRect(FINALE_PLAZA.x + px + ox - 7, FINALE_PLAZA.y + py - 5, 14, 10);
          }
        }
      }
      ctx.font = "bold 20px 'EpilepsySans', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(28, 24, 32, 0.75)";
      ctx.fillText(String(window.GAME_CONFIG.nextYear || 2027), FINALE_PLAZA.x + 23, FINALE_PLAZA.y + 49);
      ctx.fillStyle = "#ffd43b";
      ctx.fillText(String(window.GAME_CONFIG.nextYear || 2027), FINALE_PLAZA.x + 22, FINALE_PLAZA.y + 48);
    }

    // 5. Маркер клика
    if (clickMarker && !options.flyover) {
      const p = Math.max(0, Math.min(1, 1 - clickMarker.timer / (clickMarker.maxTimer || 0.6)));
      ctx.strokeStyle = `rgba(255, 212, 59, ${(1 - p).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(clickMarker.x, clickMarker.y, 10 + p * 22, 6 + p * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. Y-сортировка
    const renderList = [];
    for (const p of props) {
      if (p.x < c.x - 140 || p.x > c.x + visW + 140 || p.y < c.y - 160 || p.y > c.y + visH + 160) continue;
      renderList.push({ y: p.y, kind: "prop", data: p });
    }
    for (const ch of chests) {
      if (ch.x < c.x - 120 || ch.x > c.x + visW + 120) continue;
      renderList.push({ y: ch.y, kind: "chest", data: ch });
    }
    for (const it of interactives) {
      if (it.x < c.x - 120 || it.x > c.x + visW + 120) continue;
      renderList.push({ y: it.y, kind: "interactive", data: it });
    }
    for (const sec of secrets) {
      if (sec.collected || sec.x < c.x - 80 || sec.x > c.x + visW + 80) continue;
      renderList.push({ y: sec.y, kind: "secret", data: sec });
    }
    if (FINALE_PLAZA.x + 120 > c.x && FINALE_PLAZA.x - 120 < c.x + visW) {
      renderList.push({ y: FINALE_PLAZA.y + 8, kind: "finaleGift" });
    }
    if (!options.hideCharacters) {
      renderList.push({ y: him.y, kind: "char", who: "him", data: him });
      renderList.push({ y: her.y, kind: "char", who: "her", data: her });
    }

    renderList.sort((a, b) => a.y - b.y);

    for (const item of renderList) {
      if (item.kind === "prop") drawProp(ctx, item.data, time, effNight);
      else if (item.kind === "chest") drawChest(ctx, item.data, time, effNight, options.flyover);
      else if (item.kind === "interactive") drawInteractive(ctx, item.data, time, effNight, options.flyover);
      else if (item.kind === "secret") drawSecret(ctx, item.data, time);
      else if (item.kind === "finaleGift") drawFinaleGift(ctx, time, effNight);
      else if (item.kind === "char") drawCharacter(ctx, item.who, item.data, time);
    }

    // 7. Бабочки днём
    if (effNight < 0.7) {
      ctx.save();
      ctx.globalAlpha = 1 - effNight;
      for (const bf of butterflies) {
        if (bf.x < c.x - 40 || bf.x > c.x + visW + 40) continue;
        const bx = bf.x + Math.sin(time * 1.4 + bf.phase) * 28;
        const by = bf.y + Math.cos(time * 2.1 + bf.phase) * 16;
        const flap = Math.sin(time * 16 + bf.phase) > 0 ? 4 : 2;
        ctx.fillStyle = bf.color;
        ctx.fillRect(Math.round(bx - flap), Math.round(by), flap, 4);
        ctx.fillRect(Math.round(bx + 1), Math.round(by), flap, 4);
      }
      ctx.restore();
    }

    // 8. ВЕЧЕРНЕЕ СУМЕРЕЧНОЕ ОСВЕЩЕНИЕ (☀️ / 🌙)
    if (effNight > 0.01) {
      ctx.fillStyle = `rgba(10, 16, 48, ${(0.48 * effNight).toFixed(3)})`;
      ctx.fillRect(c.x - 20, c.y - 20, visW + 40, visH + 40);

      // Тёплый свет из окон всех домиков
      for (const h of houses) {
        if (h.x < c.x - 140 || h.x > c.x + visW + 140) continue;
        drawGlow(ctx, h.x, h.y - 14, 78, "#ffe073", 0.45 * effNight);
      }

      // Вечерние светлячки!
      for (const ff of nightFireflies) {
        if (ff.x < c.x - 40 || ff.x > c.x + visW + 40) continue;
        const fx = ff.x + Math.sin(time * 1.2 + ff.phase) * 24;
        const fy = ff.y + Math.cos(time * 1.6 + ff.phase) * 16;
        const pulse = (0.35 + 0.65 * Math.abs(Math.sin(time * 2.5 + ff.phase))) * effNight;
        drawGlow(ctx, fx, fy, 14, "#fff58c", pulse * 0.9);
        ctx.fillStyle = `rgba(255, 252, 200, ${pulse.toFixed(2)})`;
        ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), ff.r, ff.r);
      }
    }

    // 9. Свечение фонарей + зимние гирлянды (ещё ярче вечером!)
    const lampRadius = 64 + effNight * 52;
    const lampAlpha = 0.34 + effNight * 0.34;
    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      if (l.x < c.x - 140 || l.x > c.x + visW + 140) continue;
      drawGlow(ctx, l.x, l.y - 28, lampRadius, "#ffe880", lampAlpha);

      // Зимняя цветная гирлянда от фонаря к ближайшему зимнему фонарю
      const nextL = lamps[i + 1];
      if (nextL && l.season === "winter" && nextL.season === "winter" && Math.hypot(nextL.x - l.x, nextL.y - l.y) < 320) {
        ctx.save();
        ctx.strokeStyle = `rgba(28, 24, 32, ${(0.28 + effNight * 0.25).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y - 28);
        ctx.quadraticCurveTo((l.x + nextL.x) * 0.5, (l.y + nextL.y) * 0.5 - 10, nextL.x, nextL.y - 28);
        ctx.stroke();
        ctx.restore();

        const bulbCols = ["#ff4d6d", "#ffd43b", "#4dabf7", "#69db7c"];
        const steps = 7;
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          const bx = l.x + (nextL.x - l.x) * t;
          const by = l.y - 28 + (nextL.y - l.y) * t + Math.sin(t * Math.PI) * 18;
          const col = bulbCols[(s + i) % bulbCols.length];
          const tw = 0.55 + 0.45 * Math.sin(time * 4 + s * 1.3 + i);
          ctx.fillStyle = col;
          ctx.globalAlpha = (0.45 + effNight * 0.55) * tw;
          ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 5, 5);
        }
        ctx.globalAlpha = 1;
      }
    }

    // Красивая новогодняя арка гирлянд по периметру финальной площади (рисуем 1 раз, если площадь видна!)
    if (FINALE_PLAZA.x + 170 > c.x && FINALE_PLAZA.x - 170 < c.x + visW) {
      const plazaArc = [
        [FINALE_PLAZA.x - 108, FINALE_PLAZA.y - 96, FINALE_PLAZA.x - 10, FINALE_PLAZA.y - 185],
        [FINALE_PLAZA.x - 10, FINALE_PLAZA.y - 185, FINALE_PLAZA.x + 114, FINALE_PLAZA.y - 96],
        [FINALE_PLAZA.x - 108, FINALE_PLAZA.y + 44, FINALE_PLAZA.x + 114, FINALE_PLAZA.y + 44]
      ];
      const garlandCols = ["#ff4d6d", "#ffd43b", "#4dabf7", "#69db7c", "#f783ac"];
      plazaArc.forEach(([x1, y1, x2, y2], gi) => {
        ctx.strokeStyle = "rgba(28, 24, 32, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 16, x2, y2);
        ctx.stroke();
        const cnt = 9;
        for (let k = 1; k < cnt; k++) {
          const t = k / cnt;
          const bx = x1 + (x2 - x1) * t;
          const by = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 14;
          const col = garlandCols[(k + gi * 2) % garlandCols.length];
          const tw = 0.45 + 0.55 * Math.sin(time * 5.2 + k * 1.1 + gi);
          if (effNight > 0.1 || treeLightsBoost > 0) {
            drawGlow(ctx, bx, by, 13, col, tw * (0.28 + effNight * 0.55));
          }
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.65 + tw * 0.35;
          ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 5, 5);
        }
        ctx.globalAlpha = 1;
      });
    }

    // 10. Эффекты частиц и облачка речи (над конкретным говорящим!)
    for (const b of burstEffects) {
      const alpha = Math.max(0, Math.min(1, b.life / Math.min(1, b.maxLife)));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (b.kind === "heart") {
        const sp = window.PixelSprites.getHeartSprite(b.color, b.scale);
        ctx.drawImage(sp, Math.round(b.x - sp.width / 2), Math.round(b.y - sp.height / 2));
      } else if (b.kind === "star") {
        const sp = window.PixelSprites.getStarSprite(2);
        ctx.drawImage(sp, Math.round(b.x - sp.width / 2), Math.round(b.y - sp.height / 2));
      } else if (b.kind === "smoke") {
        ctx.fillStyle = b.color;
        const sz = b.scale + (1 - alpha) * 8;
        ctx.fillRect(Math.round(b.x - sz / 2), Math.round(b.y - sz / 2), Math.round(sz), Math.round(sz));
      } else {
        ctx.fillStyle = b.color;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), b.scale, b.scale);
      }
      ctx.restore();
    }

    if (!options.hideCharacters && speech.timer > 0 && speech.text) {
      let sx = (him.x + her.x) * 0.5;
      let sy = Math.min(him.y, her.y) - 78;
      if (speech.who === "him") { sx = him.x; sy = him.y - 78; }
      else if (speech.who === "her") { sx = her.x; sy = her.y - 78; }
      drawSpeechBubble(ctx, sx, sy, speech.text, speech.who, c.x, c.x + visW);
    }

    ctx.restore();

    // 11. Погодные частицы поверх экрана
    if (!options.hideParticles) {
      const centerSeason = getSeasonAt(c.x + visW * 0.5);
      drawWeatherParticles(ctx, centerSeason, time);
    }

    // 12. Мягкая уютная виньетка по краям экрана (кэшированная!)
    if (!options.flyover) {
      const nb = Math.round(effNight * 10);
      const vw = Math.round(viewW);
      const vh = Math.round(viewH);
      if (!vigCache.canvas || vigCache.w !== vw || vigCache.h !== vh || vigCache.nightBucket !== nb) {
        const vc = document.createElement("canvas");
        vc.width = Math.max(1, vw);
        vc.height = Math.max(1, vh);
        const vg = vc.getContext("2d");
        const vig = vg.createRadialGradient(
          vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.36,
          vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.72
        );
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, `rgba(8, 12, 28, ${(0.18 + (nb / 10) * 0.22).toFixed(2)})`);
        vg.fillStyle = vig;
        vg.fillRect(0, 0, vw, vh);
        vigCache = { canvas: vc, w: vw, h: vh, nightBucket: nb };
      }
      ctx.drawImage(vigCache.canvas, 0, 0, viewW, viewH);
    }
  }

  function drawInteractive(ctx, it, time, effNight, isFlyover) {
    const bob = Math.sin(time * 3.6 + it.x) * 3;
    const isGame = it.id.startsWith("game_");
    const isHovered = hoverTargetId === `int_${it.id}`;
    const isNear = Math.hypot(him.x - it.x, him.y - it.y) < 102;
    const activeGlow = isHovered || isNear;

    // 1. Понятное пульсирующее кольцо взаимодействия на земле!
    if (!isFlyover) {
      const ringPulse = 0.5 + 0.5 * Math.sin(time * 4 + it.x);
      ctx.save();
      ctx.strokeStyle = activeGlow
        ? "rgba(255, 224, 102, 0.95)"
        : (isGame ? `rgba(151, 117, 250, ${(0.45 + ringPulse * 0.35).toFixed(2)})` : `rgba(255, 232, 130, ${(0.35 + ringPulse * 0.35).toFixed(2)})`);
      ctx.lineWidth = activeGlow ? 3.5 : 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(it.x, it.y + 4, (isGame ? 36 : 28) + ringPulse * 3, (isGame ? 15 : 12) + ringPulse * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    let sp = null;
    let jumpY = 0;

    if (it.kind === "mailbox") sp = window.PixelSprites.getMailboxSprite();
    else if (it.kind === "snowman") {
      sp = window.PixelSprites.getSnowmanSprite();
      if (snowmanJump > 0) jumpY = -Math.abs(Math.sin(snowmanJump * Math.PI * 3)) * 18;
    } else if (it.kind === "cat") {
      const f = catPurrTimer > 0 ? Math.floor(time * 8) % 2 : Math.floor(time * 2) % 2;
      sp = window.PixelSprites.getCatSprite(f);
    } else if (it.kind === "hamster") {
      const f = hamsterJump > 0 ? Math.floor(time * 10) % 2 : Math.floor(time * 3.2) % 2;
      sp = window.PixelSprites.getHamsterSprite(f);
      if (hamsterJump > 0) jumpY = -Math.abs(Math.sin(hamsterJump * Math.PI * 3.5)) * 14;
    } else if (it.kind === "bunny") {
      const f = bunnyJump > 0 ? Math.floor(time * 9) % 2 : Math.floor(time * 2.2) % 2;
      sp = window.PixelSprites.getBunnySprite(f);
      if (bunnyJump > 0) jumpY = -Math.abs(Math.sin(bunnyJump * Math.PI * 2.8)) * 20;
    } else if (it.kind === "cheburashka") {
      const f = cheburashkaJump > 0 ? Math.floor(time * 8) % 2 : Math.floor(time * 2.0) % 2;
      sp = window.PixelSprites.getCheburashkaSprite(f);
      if (cheburashkaJump > 0) jumpY = -Math.abs(Math.sin(cheburashkaJump * Math.PI * 2.5)) * 12;
    } else if (it.kind === "well") sp = window.PixelSprites.getWellSprite();
    else if (it.kind === "campfire") {
      const f = Math.floor(time * (campfireBoost > 0 ? 12 : 6)) % 3;
      sp = window.PixelSprites.getCampfireSprite(f);
      const r = (campfireBoost > 0 ? 105 : 68) + effNight * 52;
      drawGlow(ctx, it.x, it.y - 12, r, "#ffa537", 0.5 + effNight * 0.32);
    } else if (it.kind === "telescope") sp = window.PixelSprites.getTelescopeSprite();
    else if (it.kind === "xmas_tree") {
      const treeFrame = Math.floor(time * (treeLightsBoost > 0 ? 7 : 3.2)) % 3;
      sp = window.PixelSprites.getChristmasTreeSprite(treeFrame);

      // Мягкое сияние всей ёлочки (из кэша!)
      const baseGlow = 0.25 + effNight * 0.52 + (treeLightsBoost > 0 ? 0.25 : 0);
      const radius = 82 + effNight * 68;
      drawGlow(ctx, it.x, it.y - 40, radius, "#ffe066", Math.min(0.85, baseGlow));
    } else if (it.kind.startsWith("stall_")) {
      sp = window.PixelSprites.getStallSprite(it.kind.replace("stall_", ""));
    }

    if (sp) {
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath();
      ctx.ellipse(it.x, it.y + 4, sp.width * 0.36, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, Math.round(it.x - sp.width / 2), Math.round(it.y - sp.height + 8 + jumpY));

      // Мигающие ореолы на огоньках и звезде новогодней ёлочки!
      if (it.kind === "xmas_tree") {
        const bulbs = [
          { dx: 0,   dy: -64, col: "#fff3b0", r: 16 + effNight * 14, ph: 0 },
          { dx: -10, dy: -46, col: "#ff4d6d", r: 10 + effNight * 10, ph: 1.2 },
          { dx: 8,   dy: -38, col: "#4dabf7", r: 10 + effNight * 10, ph: 2.5 },
          { dx: -14, dy: -26, col: "#ffd43b", r: 10 + effNight * 10, ph: 3.7 },
          { dx: 12,  dy: -22, col: "#f783ac", r: 10 + effNight * 10, ph: 4.8 },
          { dx: -2,  dy: -16, col: "#69db7c", r: 10 + effNight * 10, ph: 5.5 }
        ];
        bulbs.forEach((b) => {
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 4.5 + b.ph));
          drawGlow(ctx, it.x + b.dx, it.y + b.dy, b.r, b.col, tw * (0.38 + effNight * 0.52));
        });
      }
    } else if (it.kind === "pier_sign") {
      ctx.fillStyle = "#3d2212";
      ctx.fillRect(it.x - 2, it.y - 2, 4, 10);
      ctx.fillStyle = "#5c3419";
      ctx.fillRect(it.x - 16, it.y - 18, 32, 18);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 2;
      ctx.strokeRect(it.x - 16, it.y - 18, 32, 18);
      ctx.fillStyle = "#ffd43b";
      ctx.font = "bold 12px 'EpilepsySans', monospace";
      ctx.textAlign = "center";
      ctx.fillText("🦆", it.x, it.y - 5);
    }

    // 2. Аккуратная пиксельная плашка-маркер над каждым интерактивным объектом
    if (!isFlyover) {
      const badgeY = (sp ? it.y - sp.height : it.y - 20) - 9 + bob;
      ctx.save();
      ctx.font = "bold 14px 'EpilepsySans', monospace";
      const label = activeGlow ? `▸ ${it.badge}` : it.badge;
      let tw = badgeWidthCache[label];
      if (tw === undefined) {
        tw = ctx.measureText(label).width;
        badgeWidthCache[label] = tw;
      }
      const pw = Math.max(76, tw + 18);
      const ph = 22;
      const px = Math.round(it.x - pw / 2);
      const py = Math.round(badgeY - ph);

      // Лёгкая тень под плашкой
      ctx.fillStyle = "rgba(16, 14, 24, 0.35)";
      ctx.fillRect(px + 2, py + 3, pw, ph);

      ctx.fillStyle = activeGlow
        ? "#ffd43b"
        : (isGame ? "#5f3dc4" : "rgba(255, 250, 236, 0.96)");
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);

      ctx.fillStyle = "#1c1820";
      ctx.fillRect(Math.round(it.x - 3), py + ph, 6, 4);

      ctx.fillStyle = activeGlow ? "#1c1820" : (isGame ? "#ffd43b" : "#1c1820");
      ctx.textAlign = "center";
      ctx.fillText(label, it.x, py + 16);
      ctx.restore();
    }
  }

  function drawSecret(ctx, sec, time) {
    const bob = Math.sin(time * 4 + sec.id) * 4;
    const sp = window.PixelSprites.getStarSprite(3);
    drawGlow(ctx, sec.x, sec.y - 10 + bob, 28, "#ffe066", 0.78);
    ctx.drawImage(sp, Math.round(sec.x - sp.width / 2), Math.round(sec.y - sp.height + bob));
  }

  function drawProp(ctx, p, time) {
    if (p.type === "tree") {
      const sp = window.PixelSprites.getTreeSprite(p.season, p.variant);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, sp.width * 0.36, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 10));
    } else if (p.type === "house") {
      const sp = window.PixelSprites.getHouseSprite(p.season);
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, sp.width * 0.46, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 12));
    } else if (p.type === "fence") {
      ctx.fillStyle = "#5c3419";
      ctx.fillRect(p.x - 16, p.y - 16, 6, 18);
      ctx.fillRect(p.x + 10, p.y - 16, 6, 18);
      ctx.fillStyle = "#9c6239";
      ctx.fillRect(p.x - 18, p.y - 13, 36, 4);
      ctx.fillRect(p.x - 18, p.y - 6, 36, 4);
    } else if (p.type === "firewood") {
      const sp = window.PixelSprites.getFirewoodSprite();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 4));
    } else if (p.type === "lilac") {
      const sp = window.PixelSprites.getLilacSprite();
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 6));
    } else if (p.type === "reeds") {
      const sp = window.PixelSprites.getReedsSprite();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 4));
    } else if (p.type === "samovar") {
      const sp = window.PixelSprites.getSamovarSprite();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 2));
    } else if (p.type === "minigift") {
      const sp = window.PixelSprites.getMiniGiftSprite(p.variant);
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 4));
    } else if (p.type === "plaza_snowman") {
      const sp = window.PixelSprites.getSnowmanSprite();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 6));
    } else if (p.type === "arch") {
      ctx.fillStyle = "#4a2c18";
      ctx.fillRect(p.x - 38, p.y - 46, 8, 50);
      ctx.fillRect(p.x + 30, p.y - 46, 8, 50);
      ctx.fillStyle = "#8c542c";
      ctx.fillRect(p.x - 44, p.y - 56, 88, 24);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 44, p.y - 56, 88, 24);
      ctx.fillStyle = p.color;
      ctx.font = "bold 15px 'EpilepsySans', monospace";
      ctx.textAlign = "center";
      ctx.fillText(p.label, p.x, p.y - 39);
    } else if (p.type === "lamp") {
      const sp = window.PixelSprites.getLampSprite();
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 6));
    } else if (p.type === "sign") {
      const sp = window.PixelSprites.getSignSprite(window.GAME_CONFIG.year || 2026);
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height + 8));
    } else if (p.type === "picnic") {
      ctx.fillStyle = "#e63946";
      ctx.fillRect(p.x - 36, p.y - 22, 72, 44);
      ctx.fillStyle = "#fff1e6";
      for (let gx = -36; gx < 36; gx += 12) {
        for (let gy = -22; gy < 22; gy += 11) {
          if (((gx / 12 + gy / 11) & 1) === 0) ctx.fillRect(p.x + gx, p.y + gy, 12, 11);
        }
      }
      ctx.strokeStyle = "#1f1924";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 36, p.y - 22, 72, 44);
    } else if (p.type === "bench") {
      ctx.fillStyle = "#4a2c18";
      ctx.fillRect(p.x - 22, p.y - 12, 44, 14);
      ctx.fillStyle = "#a3683b";
      ctx.fillRect(p.x - 20, p.y - 10, 40, 10);
      ctx.fillStyle = "#2b1910";
      ctx.fillRect(p.x - 18, p.y + 2, 5, 6);
      ctx.fillRect(p.x + 13, p.y + 2, 5, 6);
    } else if (p.type === "deco") {
      if (p.season === "winter") {
        // Мягкие снежные сугробики и льдинки (без резких прямоугольных рамок!)
        ctx.fillStyle = p.kind % 2 === 0 ? "rgba(176, 198, 224, 0.72)" : "rgba(255, 255, 255, 0.86)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.beginPath();
        ctx.ellipse(p.x - 2, p.y - 2, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.season === "spring") {
        // Русская весна: одуванчики, сирень и белые цветочки!
        ctx.fillStyle = "#2f9e44";
        ctx.fillRect(p.x - 6, p.y, 12, 4);
        const cols = ["#ffd43b", "#ffffff", "#b197fc", "#ffe066"];
        ctx.fillStyle = cols[p.kind % cols.length];
        ctx.fillRect(p.x - 5, p.y - 4, 4, 4);
        ctx.fillRect(p.x + 2, p.y - 3, 4, 4);
        ctx.fillRect(p.x - 1, p.y - 6, 4, 4);
      } else if (p.season === "summer") {
        // Русское лето: ромашки и подсолнухи!
        ctx.fillStyle = "#2b8a3e";
        ctx.fillRect(p.x - 7, p.y - 1, 14, 6);
        if (p.kind % 3 === 0) {
          // Подсолнух
          ctx.fillStyle = "#ffd43b";
          ctx.fillRect(p.x - 4, p.y - 8, 8, 8);
          ctx.fillStyle = "#4f2d14";
          ctx.fillRect(p.x - 2, p.y - 6, 4, 4);
        } else {
          // Ромашка
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(p.x - 3, p.y - 5, 6, 6);
          ctx.fillStyle = "#ffd43b";
          ctx.fillRect(p.x - 1, p.y - 3, 2, 2);
        }
      } else {
        if (p.kind === 0) {
          // Грибочек
          ctx.fillStyle = "#fff4e6";
          ctx.fillRect(p.x - 2, p.y - 2, 4, 6);
          ctx.fillStyle = "#d9480f";
          ctx.fillRect(p.x - 6, p.y - 7, 12, 6);
          ctx.fillStyle = "#fff";
          ctx.fillRect(p.x - 3, p.y - 5, 2, 2);
          ctx.fillRect(p.x + 2, p.y - 6, 2, 2);
        } else if (p.kind === 1) {
          // Уютная осенняя тыковка!
          ctx.fillStyle = "#2f9e44";
          ctx.fillRect(p.x - 1, p.y - 9, 3, 4);
          ctx.fillStyle = "#f76707";
          ctx.fillRect(p.x - 6, p.y - 6, 12, 8);
          ctx.strokeStyle = "#361510";
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x - 6, p.y - 6, 12, 8);
        } else {
          ctx.fillStyle = p.kind % 2 === 0 ? "#d95b2b" : "#f2a93b";
          ctx.fillRect(p.x - 6, p.y - 3, 7, 4);
          ctx.fillRect(p.x + 1, p.y, 6, 4);
        }
      }
    }
  }

  function drawChest(ctx, ch, time, effNight, isFlyover) {
    const st = callbacks.getMonthStatus(ch.monthIndex);
    const bob = st.opened ? 0 : Math.sin(time * 3.5 + ch.monthIndex) * 3;
    const sp = window.PixelSprites.getChestSprite(st.opened);
    const hovered = hoverTargetId === `chest_${ch.monthIndex}`;

    const glowR = (st.opened ? 40 : 56) + effNight * 28 + (hovered ? 14 : 0);
    drawGlow(ctx, ch.x, ch.y - 12, glowR, st.opened ? "#ffe073" : "#ffd43b", st.opened ? 0.4 : 0.68);

    ctx.fillStyle = "rgba(25, 28, 42, 0.35)";
    ctx.beginPath();
    ctx.ellipse(ch.x, ch.y + 6, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(sp, Math.round(ch.x - sp.width / 2), Math.round(ch.y - sp.height + 8 + bob));

    // Мини-полароид рядом с открытым сундуком на карте (как в видео!)
    if (st.opened && !isFlyover) {
      const thumb = chestThumbs[ch.monthIndex];
      ctx.save();
      ctx.translate(ch.x + 34, ch.y - 8);
      ctx.rotate(0.12);
      ctx.fillStyle = "#fffdf6";
      ctx.fillRect(-15, -17, 30, 34);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -17, 30, 34);
      if (thumb && thumb.complete && thumb.naturalWidth > 0) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(thumb, -12, -14, 24, 22);
        ctx.restore();
      } else {
        ctx.fillStyle = "#3b527d";
        ctx.fillRect(-12, -14, 24, 22);
      }
      ctx.restore();
    }

    if (st.totalCount > 0 && st.viewedCount > 0 && st.viewedCount < st.totalCount) {
      ctx.fillStyle = "#c92a2a";
      ctx.fillRect(ch.x - 50, ch.y - sp.height - 16, 100, 18);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px 'EpilepsySans', monospace";
      ctx.textAlign = "center";
      ctx.fillText("НЕ ДОСМОТРЕН", ch.x, ch.y - sp.height - 3);
    } else if (st.completed) {
      ctx.fillStyle = "#2b8a3e";
      ctx.fillRect(ch.x + 14, ch.y - sp.height - 2, 18, 18);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 13px 'EpilepsySans', monospace";
      ctx.textAlign = "center";
      ctx.fillText("✓", ch.x + 23, ch.y - sp.height + 12);
    } else {
      ctx.fillStyle = "#ffd43b";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("▼", ch.x, ch.y - sp.height - 2 + bob);
    }

    ctx.font = "bold 15px 'EpilepsySans', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#1c1820";
    ctx.fillText(ch.month.name, ch.x + 1, ch.y + 25);
    ctx.fillStyle = hovered ? "#ffd43b" : "#ffffff";
    ctx.fillText(ch.month.name, ch.x, ch.y + 24);
  }

  function drawFinaleGift(ctx, time, effNight) {
    const gx = FINALE_PLAZA.x + 22;
    const gy = FINALE_PLAZA.y - 36;
    const pulse = Math.sin(time * 3.2) * 3;
    const r = 78 + effNight * 38;
    drawGlow(ctx, gx, gy + 24, r, "#ffe066", 0.78);

    window.PixelSprites.drawGiftBox(ctx, gx - 34, gy - 10 + pulse, 68, 0);
  }

  function drawCharacter(ctx, who, ch, time) {
    const kissing = kissTimer > 0;
    const hop = kissing ? -Math.abs(Math.sin(time * 12)) * 5 : 0;
    const sp = window.PixelSprites.getCharacterSprite(who, ch.dir, ch.frame, kissing);

    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.beginPath();
    ctx.ellipse(ch.x, ch.y + 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(sp, Math.round(ch.x - sp.width / 2), Math.round(ch.y - sp.height + 4 + hop));

    const label = who === "him" ? window.GAME_CONFIG.himName : window.GAME_CONFIG.herName;
    ctx.font = "bold 15px 'EpilepsySans', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20, 18, 28, 0.9)";
    ctx.fillText(label, ch.x + 1, ch.y - sp.height + 1 + hop);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, ch.x, ch.y - sp.height + hop);
  }

  function drawSpeechBubble(ctx, x, y, text, who, viewMinX = 0, viewMaxX = WORLD_W) {
    ctx.save();
    ctx.font = "bold 16px 'EpilepsySans', monospace";
    const maxW = 270;
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW - 24 && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    const bw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 26);
    const bh = lines.length * 19 + 16;
    const bx = Math.round(Math.max(viewMinX + 8, Math.min(viewMaxX - bw - 8, x - bw / 2)));
    const by = Math.round(y - bh);
    const tailX = Math.round(Math.max(bx + 14, Math.min(bx + bw - 14, x)));
    const bgCol = who === "her" ? "#fff5f8" : (who === "him" ? "#f4f8ff" : "#fffdf5");

    ctx.fillStyle = bgCol;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#1c1820";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = bgCol;
    ctx.fillRect(tailX - 5, by + bh - 2, 10, 8);
    ctx.fillStyle = "#1c1820";
    ctx.fillRect(tailX - 7, by + bh, 3, 7);
    ctx.fillRect(tailX + 4, by + bh, 3, 7);
    ctx.fillRect(tailX - 5, by + bh + 5, 10, 2);

    ctx.fillStyle = "#1c1820";
    ctx.textAlign = "center";
    lines.forEach((l, idx) => {
      ctx.fillText(l, bx + bw * 0.5, by + 20 + idx * 19);
    });
    ctx.restore();
  }

  function drawWeatherParticles(ctx, season, time) {
    for (const p of particles) {
      const sway = Math.sin(p.phase) * 8;
      if (season === "winter") {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fillRect(Math.round(p.x + sway), Math.round(p.y), p.size, p.size);
      } else if (season === "spring") {
        // Весенний яблоневый цвет и тополиный пух
        ctx.fillStyle = "rgba(255, 255, 250, 0.88)";
        ctx.fillRect(Math.round(p.x + sway * 1.5), Math.round(p.y), p.size, p.size);
      } else if (season === "summer") {
        const a = 0.35 + 0.55 * Math.abs(Math.sin(time * 2 + p.phase));
        ctx.fillStyle = `rgba(255, 240, 130, ${a.toFixed(2)})`;
        ctx.fillRect(Math.round(p.x + sway * 2), Math.round(p.y), p.size, p.size);
      } else {
        ctx.fillStyle = p.size % 2 === 0 ? "rgba(232, 122, 36, 0.88)" : "rgba(247, 193, 55, 0.88)";
        ctx.fillRect(Math.round(p.x + sway * 1.8), Math.round(p.y), p.size + 2, p.size);
      }
    }
  }

  window.addEventListener("keydown", (e) => { keys[e.code] = true; });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  window.addEventListener("blur", () => {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
  });

  return {
    WORLD_W,
    WORLD_H,
    FINALE_PLAZA,
    CHEST_XS,
    roadY,
    init,
    refreshChestThumbs,
    setInteractive,
    say,
    toggleNightMode,
    isNightMode,
    update,
    drawWorld,
    handleWorldHover,
    handleWorldPointer,
    walkToMonth,
    walkToInteractive,
    walkToFinale,
    cancelAutoWalk,
    triggerKiss,
    triggerInteractiveEffect,
    getProximityTarget,
    setJoystick: (x, y) => { joystickVec.x = x; joystickVec.y = y; },
    getChests: () => chests,
    isAutoWalking: () => autoPath.length > 0,
    getSecretsCount: () => ({ found: secrets.filter((s) => s.collected).length, total: secrets.length })
  };
})();
