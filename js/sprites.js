/* ==========================================================================
   ДЕТАЛИЗИРОВАННЫЕ ПИКСЕЛЬНЫЕ СПРАЙТЫ ПЕРСОНАЖЕЙ (ДЕНИС И ОЛЯ) И МИРА
   ========================================================================== */

window.PixelSprites = (function () {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function drawGrid(grid, palette, scale = 1, flipX = false) {
    const h = grid.length;
    const w = grid[0].length;
    const { c, g } = makeCanvas(w * scale, h * scale);
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const col = palette[ch];
        if (!col) continue;
        g.fillStyle = col;
        const dx = flipX ? (w - 1 - x) * scale : x * scale;
        g.fillRect(dx, y * scale, scale, scale);
      }
    }
    return c;
  }

  /* ------------------------------------------------------------------------
     1. ПЕРСОНАЖ — ДЕНИС (светло-русые волосы, двухцветная терракотово-голубая
        рубашка, чёрный ремень, синие джинсы)
     ------------------------------------------------------------------------ */
  const HIM_PALETTE = {
    o: "#1c1820",
    h: "#8b6944",
    H: "#ae895e",
    d: "#63482b",
    s: "#f5cfb3",
    S: "#dfa988",
    e: "#21191a",
    c: "#f08a96",
    r: "#bf4e1e",
    R: "#8e3511",
    b: "#4c74a6",
    B: "#34547d",
    w: "#d8dee8",
    k: "#1d1d24",
    m: "#bfc6d4",
    j: "#2f5182",
    J: "#1f3961",
    u: "#2d2d36",
    U: "#e9e6df"
  };

  const HIM_FRONT_IDLE = [
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdhHdo...",
    "...ohssssssdo...",
    "...osssssssso...",
    "...osesSSseso...",
    "...oscsSSscso...",
    "....osssssso....",
    "....oorrbrro....",
    "...orrRrwbbBo...",
    "..orrrRrwbbbBo..",
    "..orrRrwbrbbBo..",
    "..osrRrwbbbbso..",
    "..osorkmkbBoso..",
    "...oojjjjjjoo...",
    "....ojjJjjjo....",
    "....ojjJjjjo....",
    "....ojjoojjo....",
    "....ojjo.jjo....",
    "....ouuo.uuo....",
    "....oUUo.UUo....",
    ".....oo...oo....",
    "................"
  ];

  const HIM_FRONT_W1 = [
    "................",
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdhHdo...",
    "...ohssssssdo...",
    "...osssssssso...",
    "...osesSSseso...",
    "...oscsSSscso...",
    "....osssssso....",
    "....oorrbrro....",
    "..oorrRrwbbBo...",
    ".osrrRrwbbbbBo..",
    "..oorRrwbrbbso..",
    "....orkmkbBoo...",
    "....ojjjjjjo....",
    "...ojjjJjjjo....",
    "...ojjooojjjo...",
    "...ojjo..ojjo...",
    "...ouuo..ojjo...",
    "...oUUo..ouuo...",
    "....oo...oUUo...",
    "..........oo....",
    "................"
  ];

  const HIM_FRONT_W2 = [
    "................",
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdhHdo...",
    "...ohssssssdo...",
    "...osssssssso...",
    "...osesSSseso...",
    "...oscsSSscso...",
    "....osssssso....",
    "....oorrbrro....",
    "...orrRrwbbBoo..",
    "..orrRrwbbbbBso.",
    "..osrRrwbrbboo..",
    "...oorkmkbBo....",
    "....ojjjjjjo....",
    "....ojjJjjjjo...",
    "...ojjjo.ojjo...",
    "...ojjo..ojjo...",
    "...ojjo..ouuo...",
    "...ouuo..oUUo...",
    "...oUUo...oo....",
    "....oo..........",
    "................"
  ];

  const HIM_SIDE_IDLE = [
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdssso...",
    "...ohddssssso...",
    "...ohdsssseso...",
    "...ohosssscso...",
    "....oossssso....",
    ".....oorrro.....",
    "....orrrbbbo....",
    "....orRbbbbBo...",
    "....orRbbbBbo...",
    "....orRbsbbbo...",
    "....orRbsbbbo...",
    ".....okmkbbo....",
    ".....ojjjjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ouuuuo.....",
    ".....oUUUUo.....",
    "......oooo......",
    "................"
  ];

  const HIM_SIDE_KISS = [
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdssso...",
    "...ohddssssso...",
    "...ohdssseeoo...",
    "...ohosssccso...",
    "....oossssso....",
    ".....oorrro.....",
    "....orrrbbbo....",
    "....orRbbbbBo...",
    "....orRbbbBbo...",
    "....orRbsbbbo...",
    "....orRbsbbbo...",
    ".....okmkbbo....",
    ".....ojjjjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ojjJjjo....",
    ".....ouuuuo.....",
    ".....oUUUUo.....",
    "......oooo......",
    "................"
  ];

  const HIM_SIDE_W1 = [
    "................",
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdssso...",
    "...ohddssssso...",
    "...ohdsssseso...",
    "...ohosssscso...",
    "....oossssso....",
    ".....oorrro.....",
    "....orrrbbbo....",
    "...orrrbbbbBo...",
    "...osrrbbbBbo...",
    "....oorbbbbso...",
    ".....okmkbbo....",
    "....ojjjjjjo....",
    "...ojjjJjjjjo...",
    "...ojjo..ojjo...",
    "..ojjo....ojjo..",
    "..ouuo....ojjo..",
    "..oUUo....ouuo..",
    "...oo.....oUUo..",
    "...........oo...",
    "................"
  ];

  const HIM_SIDE_W2 = [
    "................",
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhdssso...",
    "...ohddssssso...",
    "...ohdsssseso...",
    "...ohosssscso...",
    "....oossssso....",
    ".....oorrro.....",
    "....orrrbbbo....",
    "....orRbbbBbo...",
    "....orRbsbbbo...",
    ".....orbsbbso...",
    ".....okmkbbo....",
    ".....ojjjjjo....",
    "....ojjjjjjo....",
    "....ojjoojjo....",
    "....ojjo.ojjo...",
    "....ouuo.ouuo...",
    "....oUUo.oUUo...",
    ".....oo...oo....",
    "................",
    "................"
  ];

  const HIM_BACK_IDLE = [
    ".....oooooo.....",
    "....oHhhhhdo....",
    "...oHHhhhhddo...",
    "...oHhhhhhddo...",
    "...ohhhhhdddo...",
    "...ohhhhddddo...",
    "...oddddddsdo...",
    "....ooddddoo....",
    ".....orrrbo.....",
    "...orrrRbbBbo...",
    "..orrrRrrbbbBo..",
    "..orrrRrrbbbBo..",
    "..osrrRrrbbbso..",
    "..osokkkkkkoso..",
    "...oojjjjjjoo...",
    "....ojjJjjjo....",
    "....ojjJjjjo....",
    "....ojjoojjo....",
    "....ojjo.jjo....",
    "....ouuo.uuo....",
    "....oUUo.UUo....",
    ".....oo...oo....",
    "................",
    "................"
  ];

  /* ------------------------------------------------------------------------
     2. ПЕРСОНАЖ — ОЛЯ (золотисто-светлые волосы до плеч, солнечно-жёлтое
        платье с пышными рукавами)
     ------------------------------------------------------------------------ */
  const HER_PALETTE = {
    o: "#1c1820",
    h: "#e4c579",
    H: "#f7e5ab",
    d: "#be974b",
    s: "#f8d8c0",
    S: "#e2b699",
    e: "#21191a",
    c: "#f58598",
    y: "#f6cf3b",
    Y: "#ffe575",
    g: "#d19f1c",
    l: "#f2cdad",
    u: "#efe6d8",
    U: "#735a47"
  };

  const HER_FRONT_IDLE = [
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhsssshhdo..",
    "..oHhssssssddo..",
    "..ohssesSsesdo..",
    "..ohsscsSscsdo..",
    "..ohdssssssddo..",
    "..ohddossoddho..",
    "..oYdoyssyoYdo..",
    ".oYYyoysyyoYYyo.",
    ".oYYyoyyyyoyYYo.",
    "..oYyoYyygyoYo..",
    "..osooyygyyoso..",
    "...ooyygygyoo...",
    "...oYyyyyggyo...",
    "..oYyyyyygggyo..",
    "..oYyyyyygggyo..",
    "...ooggggggoo...",
    "....oloo.olo....",
    "....ouuo.uuo....",
    "....oUUo.UUo....",
    ".....oo...oo....",
    "................"
  ];

  const HER_FRONT_W1 = [
    "................",
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhsssshhdo..",
    "..oHhssssssddo..",
    "..ohssesSsesdo..",
    "..ohsscsSscsdo..",
    "..ohdssssssddo..",
    "..ohddossoddho..",
    ".oYYdoyssyoYdo..",
    ".oYYyoyyyyoyYYo.",
    "..osyoYyygyoYo..",
    "...ooyygyyyoso..",
    "...oYyyyyggyo...",
    "..oYyyyyygggyo..",
    "..oYyyyyygggyo..",
    "...ooggggggoo...",
    "...olo...olo....",
    "...ouuo..olo....",
    "...oUUo..ouuo...",
    "....oo...oUUo...",
    "..........oo....",
    "................"
  ];

  const HER_FRONT_W2 = [
    "................",
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhsssshhdo..",
    "..oHhssssssddo..",
    "..ohssesSsesdo..",
    "..ohsscsSscsdo..",
    "..ohdssssssddo..",
    "..ohddossoddho..",
    "..oYdoyssyoYYo..",
    ".oYYyoyyyyoyYYo.",
    "..oYyoYyygyoso..",
    "..osoyygyyyoo...",
    "...oYyyyyggyo...",
    "..oYyyyyygggyo..",
    "..oYyyyyygggyo..",
    "...ooggggggoo...",
    "....olo...olo...",
    "....olo..ouuo...",
    "...ouuo..oUUo...",
    "...oUUo...oo....",
    "....oo..........",
    "................"
  ];

  const HER_SIDE_IDLE = [
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhhddssso...",
    "..oHhhddssssso..",
    "..oHhddsssseso..",
    "..oHhddsssscso..",
    "..oHhdosssssso..",
    "..ohddooossoo...",
    "..ohdoyYYyyyo...",
    "..oddoyYYgyyo...",
    "...oooyyYgyyo...",
    ".....oyysgyyo...",
    ".....oyyggyyo...",
    "....oYyyyggyo...",
    "...oYyyyygggyo..",
    "...oYyyyygggyo..",
    "....oogggggoo...",
    ".....ollllo.....",
    ".....ollllo.....",
    ".....ouuuuo.....",
    ".....oUUUUo.....",
    "......oooo......",
    "................"
  ];

  const HER_SIDE_KISS = [
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhhddssso...",
    "..oHhhddssssso..",
    "..oHhddssseeoo..",
    "..oHhddsssccso..",
    "..oHhdosssssso..",
    "..ohddooossoo...",
    "..ohdoyYYyyyo...",
    "..oddoyYYgyyo...",
    "...oooyyYgyyo...",
    ".....oyysgyyo...",
    ".....oyyggyyo...",
    "....oYyyyggyo...",
    "...oYyyyygggyo..",
    "...oYyyyygggyo..",
    "....oogggggoo...",
    ".....ollllo.....",
    ".....ollllo.....",
    ".....ouuuuo.....",
    ".....oUUUUo.....",
    "......oooo......",
    "................"
  ];

  const HER_SIDE_W1 = [
    "................",
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhhddssso...",
    "..oHhhddssssso..",
    "..oHhddsssseso..",
    "..oHhddsssscso..",
    "..oHhdosssssso..",
    "..ohddooossoo...",
    "..ohdoyYYyyyo...",
    "..oddoYYygyyo...",
    "...oooysygyyo...",
    ".....oyyggyso...",
    "....oYyyyggyo...",
    "...oYyyyygggyo..",
    "...oYyyyygggyo..",
    "....oogggggoo...",
    "...olo....olo...",
    "..ouuo....olo...",
    "..oUUo....ouuo..",
    "...oo.....oUUo..",
    "...........oo...",
    "................"
  ];

  const HER_SIDE_W2 = [
    "................",
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhhddssso...",
    "..oHhhddssssso..",
    "..oHhddsssseso..",
    "..oHhddsssscso..",
    "..oHhdosssssso..",
    "..ohddooossoo...",
    "..ohdoyYYyyyo...",
    "..oddoyYYgyyo...",
    "...oooyysgyyo...",
    ".....oyyggyyo...",
    "....oYyyyggyo...",
    "...oYyyyygggyo..",
    "...oYyyyygggyo..",
    "....oogggggoo...",
    "....olo..olo....",
    "....ouuo.ouuo...",
    "....oUUo.oUUo...",
    ".....oo...oo....",
    "................",
    "................"
  ];

  const HER_BACK_IDLE = [
    "....oooooooo....",
    "...oHHhhhhhdo...",
    "..oHHhHhhhhddo..",
    "..oHhhhhhhhddo..",
    "..oHhhhhhhdddo..",
    "..ohhhhhhddddo..",
    "..ohhhhhhddddo..",
    "..ohhhhhhddddo..",
    "..ohddhhhdddho..",
    ".oYYddhhhhddYYo.",
    ".oYYyoyyyyoyYYo.",
    "..oYyoYyygyoYo..",
    "..osooyygyyoso..",
    "...ooyygygyoo...",
    "...oYyyyyggyo...",
    "..oYyyyyygggyo..",
    "..oYyyyyygggyo..",
    "...ooggggggoo...",
    "....oloo.olo....",
    "....ouuo.uuo....",
    "....oUUo.UUo....",
    ".....oo...oo....",
    "................",
    "................"
  ];

  function getCharacterSprite(who, dir, frame, kissing = false) {
    const key = `char_${who}_${dir}_${frame}_${kissing ? 1 : 0}`;
    if (cache[key]) return cache[key];
    const pal = who === "him" ? HIM_PALETTE : HER_PALETTE;
    let grid;
    let flip = false;
    const f = frame % 4;
    if (kissing && (dir === "left" || dir === "right")) {
      flip = dir === "left";
      grid = who === "him" ? HIM_SIDE_KISS : HER_SIDE_KISS;
    } else if (dir === "up") {
      grid = who === "him" ? HIM_BACK_IDLE : HER_BACK_IDLE;
    } else if (dir === "left" || dir === "right") {
      flip = dir === "left";
      if (f === 0 || f === 2) grid = who === "him" ? HIM_SIDE_IDLE : HER_SIDE_IDLE;
      else if (f === 1) grid = who === "him" ? HIM_SIDE_W1 : HER_SIDE_W1;
      else grid = who === "him" ? HIM_SIDE_W2 : HER_SIDE_W2;
    } else {
      if (f === 0 || f === 2) grid = who === "him" ? HIM_FRONT_IDLE : HER_FRONT_IDLE;
      else if (f === 1) grid = who === "him" ? HIM_FRONT_W1 : HER_FRONT_W1;
      else grid = who === "him" ? HIM_FRONT_W2 : HER_FRONT_W2;
    }
    cache[key] = drawGrid(grid, pal, 2, flip);
    return cache[key];
  }

  /* ------------------------------------------------------------------------
     3. ПИКСЕЛЬНЫЕ ОБЪЕКТЫ МИРА И ИНТЕРАКТИВЧИКИ
     ------------------------------------------------------------------------ */

  function getChestSprite(opened = false) {
    const key = opened ? "chest_open" : "chest_closed";
    if (cache[key]) return cache[key];
    const pal = {
      o: "#1f1510", g: "#ffd94a", G: "#f4a825", d: "#b56a12",
      w: "#8c4a1d", W: "#643111", y: "#fff6b8", i: "#2c1a12"
    };
    const closedGrid = [
      "....oooooooo....",
      "..ooggggggggoo..",
      ".ogGyyyyyyyyGgo.",
      ".ogGwwwwwwwwGgo.",
      ".ogGwwwwwwwwGgo.",
      ".oooooooooooooo.",
      ".ogGwwoggoowGgo.",
      ".ogGwwoggoowGgo.",
      ".ogGWWooooWWGgo.",
      ".ogGWWWWWWWWGgo.",
      ".odGWWWWWWWWGdo.",
      "..oooooooooooo.."
    ];
    const openGrid = [
      "..oooooooooooo..",
      ".ogGyyyyyyyyGgo.",
      ".ogGiiiiiiiiGgo.",
      ".ogGiiiiiiiiGgo.",
      ".oooooooooooooo.",
      ".ogGyyyyyyyyGgo.",
      ".ogGwwoggoowGgo.",
      ".ogGWWooooWWGgo.",
      ".ogGWWWWWWWWGgo.",
      ".ogGWWWWWWWWGgo.",
      ".odGWWWWWWWWGdo.",
      "..oooooooooooo.."
    ];
    cache[key] = drawGrid(opened ? openGrid : closedGrid, pal, 3);
    return cache[key];
  }

  function drawGiftBox(ctx, x, y, size, openProgress = 0) {
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);
    const px = (gx, gy, gw, gh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(gx * u), Math.round(gy * u), Math.ceil(gw * u), Math.ceil(gh * u));
    };

    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(8 * u, 14.8 * u, 6.2 * u, 1.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    px(2, 6, 12, 9, "#1c131d");
    px(3, 7, 10, 7, "#df2935");
    px(3, 7, 3, 7, "#f04651");
    px(11, 7, 2, 7, "#b21a26");
    px(7, 7, 2, 7, "#ffd43b");
    px(8, 7, 1, 7, "#eab308");

    ctx.save();
    ctx.translate(8 * u, 6 * u);
    ctx.translate(0, -openProgress * 4.5 * u);
    ctx.rotate(-openProgress * 0.25);
    ctx.translate(-8 * u, -6 * u);

    px(4, 1, 3, 3, "#1c131d");
    px(5, 2, 2, 2, "#ffd43b");
    px(9, 1, 3, 3, "#1c131d");
    px(9, 2, 2, 2, "#ffd43b");
    px(7, 2, 2, 2, "#f59e0b");

    px(1, 4, 14, 3, "#1c131d");
    px(2, 5, 12, 2, "#ef3340");
    px(2, 5, 4, 1, "#ff6b75");
    px(7, 4, 2, 3, "#ffd43b");

    ctx.restore();
    ctx.restore();
  }

  // Анимированная мигающая новогодняя ёлочка (3 кадра гирлянд!)
  function getChristmasTreeSprite(frame = 0) {
    const f = frame % 3;
    const key = `xmas_tree_${f}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#11201a", g: "#1e5e46", G: "#2f8563", d: "#133d2e",
      t: "#5c3b24", T: "#3d2515",
      // Огоньки перемигиваются по кадрам!
      y: f === 0 ? "#fff3b0" : "#ffd43b",
      Y: f === 1 ? "#ffffff" : "#ffe066",
      r: f === 0 ? "#ff6b81" : (f === 1 ? "#c92a2a" : "#ff4757"),
      b: f === 1 ? "#a5d8ff" : (f === 2 ? "#1c7ed6" : "#4dabf7"),
      p: f === 2 ? "#ffd6e7" : (f === 0 ? "#c2255c" : "#f783ac"),
      w: "#e7f3fa"
    };
    const pine = [
      ".......YY.......",
      "......YyyY......",
      ".......oo.......",
      "......oGgo......",
      ".....oGggdo.....",
      "....oGgrggdo....",
      ".....oGggdo.....",
      "....oGgbgGdo....",
      "...oGggggggdo...",
      "..oGgygggprgdo..",
      "....oGggggdo....",
      "...oGggbgggdo...",
      "..oGgrgggyggdo..",
      ".oGggpggbggggdo.",
      ".oGwwggggggwwdo.",
      ".oooooooooooooo.",
      "......otTo......",
      "......otTo......",
      "......oooo......"
    ];
    cache[key] = drawGrid(pine, pal, 4);
    return cache[key];
  }

  // Маленькие подарочные коробочки под новогоднюю ёлку
  function getMiniGiftSprite(variant = 0) {
    const v = variant % 3;
    const key = `minigift_${v}`;
    if (cache[key]) return cache[key];
    const colors = [
      { c: "#4c6ef5", C: "#748ffc", r: "#ffd43b" },
      { c: "#f06595", C: "#faa2c1", r: "#fff9db" },
      { c: "#37b24d", C: "#69db7c", r: "#ff4d6d" }
    ][v];
    const pal = { o: "#1c1820", c: colors.c, C: colors.C, r: colors.r };
    const grid = [
      "..oo.oo..",
      ".orrorro.",
      "ooooooooo",
      "oCCoroCCo",
      "ooooooooo",
      ".oCcrccCo",
      ".occrccco",
      ".occrccco",
      ".ooooooo."
    ];
    cache[key] = drawGrid(grid, pal, 3);
    return cache[key];
  }

  // Праздничные пиксельные 16x16 текстуры для граней 3D-подарка на стартовом экране!
  function getGiftCubeFaceDataUrl(face = "side") {
    const key = `cube_face_${face}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#24111a", // тёплый вишнёвый контур
      r: "#d61f3a", // насыщенная рубиновая обёртка
      R: "#ef3b53", // светлый блик бумаги
      d: "#9e1429", // глубокая тень коробки
      s: "#730d1d", // тень под крышкой
      k: "#ffe899", // золотые снежинки-узоры на бумаге!
      y: "#ffd43b", // атласная золотая лента
      Y: "#fff3b0", // блик ленты
      g: "#d99812", // тень ленты
      i: "#fff2bd", // тёплое золотое сияние внутри
      I: "#ff9e2c"  // янтарный отсвет внутри
    };
    let grid;
    if (face === "top") {
      grid = [
        "oooooooooooooooo",
        "oRRRRRRoYoRRRRRo",
        "oRRkrrroYoRrrkRo",
        "oRrrrrroYoRrrrro",
        "oRrrkRroYoRrRkro",
        "oRrrrrroYorrrrro",
        "oRrrrrroYorrrrdo",
        "ooooooooYooooooo",
        "oYYYYYYYYYYYYYYo",
        "oyyyyyyyyyyyyygo",
        "ooooooooYooooooo",
        "oRrrrrroyorrrrdo",
        "oRrrkrroyorrkrdo",
        "oRrrrrroyorrrrdo",
        "oRdkdddogodddkdo",
        "oooooooooooooooo"
      ];
    } else if (face === "lid_side") {
      // Перекрывающий бортик крышки с золотой лентой
      grid = [
        "oooooooooooooooo",
        "oRRRRRRoYoRRRRRo",
        "oRrrkrroYorrrkro",
        "oRdddddogodddddo",
        "oooooooooooooooo"
      ];
    } else if (face === "inside") {
      grid = [
        "IIIIIIIIIIIIIIII",
        "IiiiiiiiiiiiiiiI",
        "IiIIIIIIIIIIIIiI",
        "IiIiiiiiiiiiiIiI",
        "IiIiIIIIIIIIiIiI",
        "IiIiIiiiiiiIiIiI",
        "IiIiIiYYYYiIiIiI",
        "IiIiIiYYYYiIiIiI",
        "IiIiIiYYYYiIiIiI",
        "IiIiIiYYYYiIiIiI",
        "IiIiIiiiiiiIiIiI",
        "IiIiIIIIIIIIiIiI",
        "IiIiiiiiiiiiiIiI",
        "IiIIIIIIIIIIIIiI",
        "IiiiiiiiiiiiiiiI",
        "IIIIIIIIIIIIIIII"
      ];
    } else if (face === "bottom") {
      grid = [
        "oooooooooooooooo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oooooooooooooooo",
        "oggggggggggggggo",
        "oggggggggggggggo",
        "oooooooooooooooo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oddddddogodddddo",
        "oooooooooooooooo"
      ];
    } else {
      // Праздничная боковая грань с золотыми звёздочками-узором и атласной лентой
      grid = [
        "oooooooooooooooo",
        "ossssssoYossssso",
        "oRRkrrroYorrrkdo",
        "oRrrrrroyorrrrdo",
        "oRrrrrroyorrrrdo",
        "oRrrkrroyorrkrdo",
        "oRrrrrroyorrrrdo",
        "oRrrrrroyorrrrdo",
        "oRkrkrroyorrkrdo",
        "oRrrrrroyorrrrdo",
        "oRrrrrroyorrrrdo",
        "oRrrkrroyorrkrdo",
        "oRdddddogodddddo",
        "oRdddddogodddddo",
        "oddddddogodddddo",
        "oooooooooooooooo"
      ];
    }
    const c = drawGrid(grid, pal, 8);
    cache[key] = c.toDataURL("image/png");
    return cache[key];
  }

  function getTreeSprite(season, variant = 0) {
    const key = `tree_${season}_${variant}`;
    if (cache[key]) return cache[key];

    if (season === "winter" || season === "christmas") {
      const pal = {
        o: "#13221c", g: "#1f5a46", G: "#2e7c5f", d: "#143d30",
        w: "#e7f3fa", W: "#ffffff", t: "#5c3b24", T: "#3d2515",
        r: "#ff4757", y: "#ffd43b", b: "#4dabf7", p: "#f783ac"
      };
      const pine = season === "christmas" ? [
        ".......yy.......",
        "......yyyy......",
        ".......oo.......",
        "......oGgo......",
        ".....oGggdo.....",
        "....oGgrggdo....",
        ".....oGggdo.....",
        "....oGgbgGdo....",
        "...oGggggggdo...",
        "..oGgygggprgdo..",
        "....oGggggdo....",
        "...oGggbgggdo...",
        "..oGgrgggyggdo..",
        ".oGggpggbggggdo.",
        ".oooooooooooooo.",
        "......otTo......",
        "......otTo......",
        "......oooo......"
      ] : [
        ".......oo.......",
        "......oWWo......",
        ".....oWwwwo.....",
        "....oGggGGdo....",
        ".....oGggdo.....",
        "....oWwggwwo....",
        "...oGggggggdo...",
        "..oGggddddggdo..",
        "....oWggggwo....",
        "...oGggggggdo...",
        "..oWggddddggwo..",
        ".oGggggggggggdo.",
        ".oGdddddddddddo.",
        ".oooooooooooooo.",
        "......otTo......",
        "......otTo......",
        "......oooo......",
        "................"
      ];
      cache[key] = drawGrid(pine, pal, season === "christmas" ? 4 : 3);
      return cache[key];
    }

    // Русская берёзка (variant 0 весной, летом и осенью — белый ствол с чёрными полосками!)
    if (variant % 2 === 0) {
      let pal;
      if (season === "spring") {
        // Нежная свежая весенняя берёзка
        pal = { o: "#1a2b1c", l: "#64b84b", L: "#9be06c", d: "#3c8035", w: "#f4f7fa", W: "#cfd8e3", k: "#26232b" };
      } else if (season === "summer") {
        // Пышная летняя берёзка
        pal = { o: "#152917", l: "#3fa345", L: "#70cf5d", d: "#246e30", w: "#f4f7fa", W: "#cfd8e3", k: "#26232b" };
      } else {
        // Золотая осенняя берёзка
        pal = { o: "#331e0e", l: "#f0b429", L: "#ffe066", d: "#c47a16", w: "#f4f7fa", W: "#cfd8e3", k: "#26232b" };
      }
      const birchTree = [
        ".....oooooo.....",
        "...ooLLllldoo...",
        "..oLLllllllddo..",
        ".oLLllLLllllddo.",
        ".oLlllllllllddo.",
        ".olllLLlllllddo.",
        ".ollllllllddddo.",
        "..ollllllddddo..",
        "...ooddddddoo...",
        ".....oowWoo.....",
        "......okWo......",
        "......owko......",
        "......owWo......",
        ".....ookWko.....",
        ".....oooooo....."
      ];
      cache[key] = drawGrid(birchTree, pal, 3);
      return cache[key];
    }

    // Вторые виды русских деревьев по сезонам:
    // Весна = цветущая яблоня (зелёная крона с белыми цветочками!),
    // Лето = раскидистая липа/дуб,
    // Осень = рябина с алыми ягодами!
    let pal;
    if (season === "spring") {
      pal = { o: "#1a2b1d", l: "#4da647", L: "#7ed465", d: "#2f7832", a: "#ffffff", A: "#fff0f5", t: "#6b442a", T: "#492c19" };
    } else if (season === "summer") {
      pal = { o: "#162b1b", l: "#318244", L: "#5bb867", d: "#1f592f", a: "#78cf6b", A: "#4da358", t: "#6b442a", T: "#492c19" };
    } else {
      pal = { o: "#361710", l: "#d96523", L: "#f59d38", d: "#9c3914", a: "#e02424", A: "#ff5c5c", t: "#5c3921", T: "#3b2313" };
    }

    const russianTree = [
      ".....oooooo.....",
      "...ooLLalLdoo...",
      "..oLLlaAlllddo..",
      ".oLLllllllalddo.",
      ".oLaAlllllllddo.",
      ".ollllLLlaAlddo.",
      ".olllLllllldddo.",
      "..ollllaAllddo..",
      "...ooddddddoo...",
      ".....oottoo.....",
      "......otTo......",
      "......otTo......",
      "......otTo......",
      ".....ootToo.....",
      ".....oooooo....."
    ];
    cache[key] = drawGrid(russianTree, pal, 3);
    return cache[key];
  }

  // Уютный русский деревянный домик с резными наличниками!
  function getHouseSprite(season) {
    const key = `house_${season}`;
    if (cache[key]) return cache[key];
    const winter = season === "winter";
    const pal = {
      o: "#1f1924",
      r: winter ? "#eef6fc" : (season === "spring" ? "#3b7a57" : (season === "autumn" ? "#9c3e26" : "#3a6ea5")),
      R: winter ? "#c6d9ea" : (season === "spring" ? "#26593e" : (season === "autumn" ? "#732917" : "#254d78")),
      c: "#9e4835",
      w: "#d49b63", // бревенчатые стены
      W: "#b57c47", // стык брёвен
      n: "#74c0fc", // резные голубые наличники!
      N: "#ffffff", // белый узор наличников
      y: "#ffe375",
      Y: "#f4b43a",
      d: "#6e4021",
      D: "#4a2913",
      m: "#3b9c49",
      f: "#ffd43b"
    };
    const grid = [
      "..............oo....",
      ".............occo...",
      ".......ooooooocco...",
      ".....oorrrrrrrooo...",
      "....orrrrNyyNrrro...",
      "...orrrrrNYYNrrrro..",
      "..orrrrrRRRRRRRrrro.",
      ".oRRRRRRRRRRRRRRRRRo",
      ".ooooooooooooooooooo",
      "..oWWWWWWWWWWWWWWWo.",
      "..owwwwwwwwwwwwwwwWo",
      "..oWnnNnnWnnNnnWWWwo",
      "..owWnyynoWnyynoWWWo",
      "..oWnnYYnnWnnYYnnWwo",
      "..owwNmfNooddoNmfNwo",
      "..oWWwwwwodDdowwwWWo",
      "..owwwwwwodDdowwwwwo",
      "..ooooooooooooooooo."
    ];
    cache[key] = drawGrid(grid, pal, 4);
    return cache[key];
  }

  // Куст сирени (русская весна!)
  function getLilacSprite() {
    if (cache.lilac) return cache.lilac;
    const pal = { o: "#24192e", g: "#3a8740", G: "#5cb85c", p: "#9775fa", P: "#d0bfff", d: "#7048e8" };
    const grid = [
      "...ooooooo...",
      "..oPPppPppo..",
      ".oPpggPPppdo.",
      "oGpPPgPppddGo",
      "oGGgppggddGGo",
      ".ogGGggggGgo.",
      "..ooooooooo.."
    ];
    cache.lilac = drawGrid(grid, pal, 3);
    return cache.lilac;
  }

  // Поленница дров у домика
  function getFirewoodSprite() {
    if (cache.firewood) return cache.firewood;
    const pal = { o: "#241710", b: "#7a4c2a", l: "#e8c89b", d: "#b88a56" };
    const grid = [
      ".oooooooooo.",
      "oblloblloblo",
      "obddobddobdo",
      "oooooooooooo",
      "oblloblloblo",
      "obddobddobdo",
      ".oooooooooo."
    ];
    cache.firewood = drawGrid(grid, pal, 2);
    return cache.firewood;
  }

  // Камыши у озера
  function getReedsSprite() {
    if (cache.reeds) return cache.reeds;
    const pal = { o: "#182617", g: "#3c8c40", G: "#63b856", b: "#6e3f1d", B: "#4a2710" };
    const grid = [
      "..oo.....oo..",
      ".obBo...obBo.",
      ".obBo.g.obBo.",
      "..og.gG..og..",
      "..ogGog..og..",
      ".gGogogGgog..",
      ".gggggggggg.."
    ];
    cache.reeds = drawGrid(grid, pal, 3);
    return cache.reeds;
  }

  // Золотой русский самовар (для летнего пикника!)
  function getSamovarSprite() {
    if (cache.samovar) return cache.samovar;
    const pal = { o: "#24180c", g: "#ffd43b", G: "#e09f1f", h: "#fff9db" };
    const grid = [
      "...ooo...",
      "..ogGgo..",
      ".oohggoo.",
      ".oGhgGGo.",
      ".oGhgGGo.",
      "..oGGGo..",
      "...oGo...",
      "..ooooo.."
    ];
    cache.samovar = drawGrid(grid, pal, 2);
    return cache.samovar;
  }

  function getLampSprite() {
    if (cache.lamp) return cache.lamp;
    const pal = { o: "#1b1d29", m: "#3e465c", l: "#ffe985", L: "#fff7c9" };
    const grid = [
      "..oooo..",
      ".ommmmo.",
      ".oLllLo.",
      ".oLllLo.",
      "..oooo..",
      "...om...",
      "...om...",
      "...om...",
      "...om...",
      "...om...",
      "...om...",
      "..ommo..",
      "..oooo.."
    ];
    cache.lamp = drawGrid(grid, pal, 3);
    return cache.lamp;
  }

  function getSnowmanSprite() {
    if (cache.snowman) return cache.snowman;
    const pal = { o: "#1f2430", w: "#f5faff", s: "#cbd9e8", r: "#e03e4d", n: "#f58a27", h: "#2b2f3d" };
    const grid = [
      "...oooo...",
      "..ohhhho..",
      ".oooooooo.",
      "..owwwwo..",
      "..owowwo..",
      "..owwnso..",
      "..orrrro..",
      ".owwwrswo.",
      ".owwwwsso.",
      ".owwwwsso.",
      "..osssso..",
      "...oooo..."
    ];
    cache.snowman = drawGrid(grid, pal, 3);
    return cache.snowman;
  }

  // Почтовый ящик любви
  function getMailboxSprite() {
    if (cache.mailbox) return cache.mailbox;
    const pal = { o: "#1c1820", r: "#e03131", R: "#b01e25", w: "#fff5f5", p: "#ff6b8b", t: "#7a4c2a", T: "#52311a" };
    const grid = [
      "..oooooo..",
      ".orrrrrro.",
      ".orwppwro.",
      ".orrrrrro.",
      ".oRRRRRRo.",
      "..oooooo..",
      "....otTo..",
      "....otTo..",
      "....otTo..",
      "....otTo..",
      "...ootToo.",
      "...oooooo."
    ];
    cache.mailbox = drawGrid(grid, pal, 3);
    return cache.mailbox;
  }

  // Рыжий котик (2 кадра — виляет хвостиком!)
  function getCatSprite(frame = 0) {
    const key = `cat_${frame % 2}`;
    if (cache[key]) return cache[key];
    const pal = { o: "#241914", c: "#f08c2e", C: "#ffb85c", d: "#c96214", w: "#fff4e0", e: "#1f1b1a", p: "#ff8fab" };
    const g0 = [
      "..oo..oo....",
      ".oCcooCco...",
      ".oCCCCCCo...",
      ".oCecCeCo...",
      ".oCCpCCCo.oo",
      "..owwwwo.oco",
      "..occcco.oco",
      ".oCccccCooco",
      ".oCwwwwCcco.",
      ".ooddddodoo.",
      "..oo..oo...."
    ];
    const g1 = [
      "..oo..oo....",
      ".oCcooCco...",
      ".oCCCCCCo...",
      ".oCecCeCo...",
      ".oCCpCCCo...",
      "..owwwwo..oo",
      "..occcco.oco",
      ".oCccccCooco",
      ".oCwwwwCcco.",
      ".ooddddodoo.",
      "..oo..oo...."
    ];
    cache[key] = drawGrid(frame % 2 === 0 ? g0 : g1, pal, 3);
    return cache[key];
  }

  // Колодец желаний
  function getWellSprite() {
    if (cache.well) return cache.well;
    const pal = {
      o: "#1f1924", r: "#b84a39", R: "#8a3225", t: "#7a4c2a", T: "#52311a",
      s: "#9aa5b5", S: "#768194", w: "#4dabf7", W: "#a5d8ff"
    };
    const grid = [
      "....oooooooo....",
      "..oorrrrrrrroo..",
      ".orrrrrrrrrrrro.",
      "oRRRRRRRRRRRRRRo",
      "oooooooooooooooo",
      "..otT......tTo..",
      "..otT..oo..tTo..",
      "..otT..oo..tTo..",
      "..osssssssssso..",
      ".osWWwwwwwwWWso.",
      ".osSssSssSssSso.",
      ".osSssSssSssSso.",
      ".osSSsSSsSSsSSo.",
      "..oooooooooooo.."
    ];
    cache.well = drawGrid(grid, pal, 3);
    return cache.well;
  }

  // Уточка на воде
  function getDuckSprite(flip = false) {
    const key = `duck_${flip ? 1 : 0}`;
    if (cache[key]) return cache[key];
    const pal = { o: "#1f1c18", y: "#ffd43b", Y: "#fff099", d: "#e6a817", b: "#f76707", e: "#1c1820" };
    const grid = [
      "....oooo...",
      "...oYyyyo..",
      "...oYyeyob.",
      "...oyyyobb.",
      ".oooyyyoo..",
      "oYyyyyyyyo.",
      "oyyyddyyyo.",
      ".oooooooo.."
    ];
    cache[key] = drawGrid(grid, pal, 3, flip);
    return cache[key];
  }

  // Костёр (3 кадра пламени)
  function getCampfireSprite(frame = 0) {
    const key = `campfire_${frame % 3}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#1c1820", f: "#ff6b1a", F: "#ffd43b", r: "#e03131",
      w: "#fff3b0", t: "#7a4c2a", T: "#4f2f18", s: "#7c8594"
    };
    const flames = [
      [
        ".....o......",
        "....oFo.....",
        "...oFwFo....",
        "..orFwFro...",
        "..orFFfro...",
        ".oofrrffoo..",
        ".osotttoso..",
        "osotTTTtoso.",
        ".oossssssoo."
      ],
      [
        "......o.....",
        ".....oFo....",
        "...ooFwFo...",
        "..orFFwro...",
        "..ofrFFro...",
        ".oofrrffoo..",
        ".osotttoso..",
        "osotTTTtoso.",
        ".oossssssoo."
      ],
      [
        "....o.......",
        "...oFo.o....",
        "...oFwFfo...",
        "..orFwFro...",
        "..orfFFro...",
        ".oofrrffoo..",
        ".osotttoso..",
        "osotTTTtoso.",
        ".oossssssoo."
      ]
    ];
    cache[key] = drawGrid(flames[frame % 3], pal, 3);
    return cache[key];
  }

  // Телескоп
  function getTelescopeSprite() {
    if (cache.telescope) return cache.telescope;
    const pal = { o: "#1c1820", g: "#ffd43b", G: "#d49b1a", b: "#74c0fc", t: "#6b442a" };
    const grid = [
      "......ooo...",
      ".....obGgo..",
      "....oGGggo..",
      "...oGGggo...",
      "..oGGggo....",
      "..oGggo.....",
      "...oooo.....",
      "....ot......",
      "...otot.....",
      "..ot..ot....",
      ".oo....oo..."
    ];
    cache.telescope = drawGrid(grid, pal, 3);
    return cache.telescope;
  }

  // Хомячок Джунгарик (2 кадра — шевелит ушками и лапками!)
  function getHamsterSprite(frame = 0) {
    const f = frame % 2;
    const key = `hamster_${f}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#241d1c",
      g: "#a9aeb5", // мягкий серый мех джунгарика
      G: "#cfd4da", // светлый блик на спинке
      d: "#666b75", // фирменная тёмная полоска
      w: "#fffdf9", // пушистое белое пузико и щёчки
      c: "#f7c1ce", // нежный румянец на щёчках
      p: "#f08ea6", // розовые ушки, носик и лапки
      e: "#191518"  // глазки-бусинки
    };
    const g0 = [
      "..oo....oo..",
      ".oppo..oppo.",
      ".oGGddddGGo.",
      "oGGggddggGGo",
      "oGgweGGewgGo",
      "owwcwppwcwwo",
      "owwwwwwwwwwo",
      "oGwwwwwwwwGo",
      ".owwwwwwwwo.",
      "..op.oo.po..",
      "..oo....oo.."
    ];
    const g1 = [
      ".oo......oo.",
      "oppo....oppo",
      ".oGGddddGGo.",
      "oGGggddggGGo",
      "oGgweGGewgGo",
      "owwcwppwcwwo",
      "owwwwwwwwwwo",
      "oGwwwwwwwwGo",
      ".owwwwwwwwo.",
      "...po..op...",
      "...oo..oo..."
    ];
    cache[key] = drawGrid(f === 0 ? g0 : g1, pal, 3);
    return cache[key];
  }

  // Милый зайчик (2 кадра — шевелит длинными ушками!)
  function getBunnySprite(frame = 0) {
    const f = frame % 2;
    const key = `bunny_${f}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#221e24",
      w: "#f4f1ea", // пушистая светлая шерсть
      W: "#ffffff", // блик
      s: "#d5cfc4", // тень шерсти
      c: "#f7c1ce", // нежный румянец
      p: "#f08ea6", // розовые ушки и носик
      e: "#1c1820"  // глазки
    };
    const g0 = [
      "..oo....oo..",
      ".opwo..owpo.",
      ".opwo..owpo.",
      ".opwo..owpo.",
      "..oWWWWWWo..",
      ".oWWwwwwswo.",
      ".owwewweswo.",
      ".owwcppcswo.",
      "..oWwwwwwo..",
      ".oWWwwwwswo.",
      "oWWwwwwwswo.",
      ".owwsssswo..",
      "..op.oo.po..",
      "..oo....oo.."
    ];
    const g1 = [
      ".oo......oo.",
      "opwo....owpo",
      ".opwo..owpo.",
      ".opwo..owpo.",
      "..oWWWWWWo..",
      ".oWWwwwwswo.",
      ".owwewweswo.",
      ".owwcppcswo.",
      "..oWwwwwwo..",
      ".oWWwwwwswoo",
      "oWWwwwwwsWwo",
      ".owwsssswoo.",
      "...po..op...",
      "...oo..oo..."
    ];
    cache[key] = drawGrid(f === 0 ? g0 : g1, pal, 3);
    return cache[key];
  }

  // Чебурашка с ящиком сочных новогодних апельсинов (2 кадра — мило машет лапкой!)
  function getCheburashkaSprite(frame = 0) {
    const f = frame % 2;
    const key = `cheburashka_${f}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#2a1710", // тёплый шоколадный контур
      b: "#8f5126", // плюшевый коричневый мех
      B: "#b8743e", // мягкий светлый край меха
      d: "#663616", // тень меха
      s: "#fce6c9", // нежная светлая мордочка и животик
      S: "#e8c49a", // мягкая тень на мордочке
      e: "#1e120e", // большие добрые глазки
      w: "#ffffff", // блестящие искорки в глазках
      c: "#f59ca6", // милый румянец
      n: "#4d271a", // маленький носик-пуговка
      m: "#a65b46", // добрая улыбка
      r: "#ff7f00", // сочные апельсины
      R: "#ffbe3b", // солнечный блик на апельсинах
      q: "#cf5200", // тень на апельсинах
      g: "#3da849", // зелёный листочек
      G: "#6ed162", // светлый край листочка
      t: "#a66a38", // деревянный ящик
      T: "#78451e"  // доски ящика
    };
    const g0 = [
      "........oooooo......................",
      "......ooBBBBBBoo....................",
      "..oooobBbbbbbbBboooo................",
      ".oBBbboBssssssBobbBBo.......oo......",
      "oBBbbBssssssssssBbbBBo.....ogGo.....",
      "oBbbbBssssssssssBbbbBo....oooooo....",
      "oBbbbBsswesswessBbbbBo...oRrrrrqo...",
      "oBbbbBsseesseessBbbbBo...orrrrrqo...",
      "oBdbbBssscnnscssBbbdBo...oqrqqqqo...",
      "oBddbbssSsmmsSssbbddBo..oooooooooo..",
      ".oooobSSSssssSSSboooo..oRrrroRrrro..",
      "......oooooooooo.......orrrqorrrqo..",
      "....ooBBbssssbBBoo.....oqqqqoqqqqo..",
      "...oBBbbbssssbbbBBo....ooooooooooo..",
      "...oBdbbbssssbbbdBo....otTTTTTTTTo..",
      "...oBdbbSSSSSSbbdBo....ottttttttto..",
      "....ooobBBBBBBbooo.....otTTTTTTTTo..",
      "......obBboobBbo.......ottttttttto..",
      "......oBdboobdBo.......otTTTTTTTTo..",
      "......oBBoo.oBBo.......ottttttttto..",
      ".......oo....oo........ooooooooooo.."
    ];
    const g1 = [
      "........oooooo......................",
      "......ooBBBBBBoo....................",
      "..oooobBbbbbbbBboooo................",
      ".oBBbboBssssssBobbBBo.......oo......",
      "oBBbbBssssssssssBbbBBo.....ogGo.....",
      "oBbbbBssssssssssBbbbBo....oooooo....",
      "oBbbbBsswesswessBbbbBo...oRrrrrqo...",
      "oBbbbBsseesseessBbbbBo...orrrrrqo...",
      "oBdbbBssscnnscssBbbdBo...oqrqqqqo...",
      "oBddbbssSsmmsSssbbddBo..oooooooooo..",
      ".oooobSSSssssSSSboooo..oRrrroRrrro..",
      "...oo.oooooooooo.......orrrqorrrqo..",
      "..oBBooBbssssbBBoo.....oqqqqoqqqqo..",
      "..oBdbbobssssbbbBBo....ooooooooooo..",
      "...oobbbbssssbbbdBo....otTTTTTTTTo..",
      "....oBdbSSSSSSbbdBo....ottttttttto..",
      "....ooobBBBBBBbooo.....otTTTTTTTTo..",
      "......obBboobBbo.......ottttttttto..",
      "......oBdboobdBo.......otTTTTTTTTo..",
      "......oBBoo.oBBo.......ottttttttto..",
      ".......oo....oo........ooooooooooo.."
    ];
    cache[key] = drawGrid(f === 0 ? g0 : g1, pal, 2);
    return cache[key];
  }

  // Милый щеночек Буч (2 кадра — виляет хвостиком!)
  function getDogSprite(frame = 0) {
    const f = frame % 2;
    const key = `dog_${f}`;
    if (cache[key]) return cache[key];
    const pal = {
      o: "#231915",
      b: "#c98842", // тёплая рыже-коричневая шерсть
      B: "#e6b36e", // светлый блик
      d: "#7d4b22", // висячие ушки и кончик хвоста
      w: "#fff6e3", // кремовая мордочка и грудка
      e: "#1c1412", // глазки-бусинки
      n: "#2b1e1c", // носик
      p: "#f08080", // розовый язычок
      r: "#e03131", // красный ошейник
      g: "#ffd43b"  // золотой медальон
    };
    const g0 = [
      "...oooooooo.....",
      "..odBBBBBBdo....",
      ".odBBwBBwBBdo...",
      ".odBBeBBeBBdo...",
      ".odBwwwwwwBdo...",
      "..ooBwnnwBoo..oo",
      "...obwppwbo..obo",
      "...orrrrrgo..obo",
      "..oBBwwwwBBo.oo.",
      "..obBwwwwBbBbo..",
      "..oBbbBBbbBbbBo.",
      "..obbo.obbo.obo.",
      "..owwo.owwo.owo.",
      "...oo...oo...oo."
    ];
    const g1 = [
      "...oooooooo.....",
      "..odBBBBBBdo....",
      ".odBBwBBwBBdo...",
      ".odBBeBBeBBdo...",
      ".odBwwwwwwBdo...",
      "..ooBwnnwBoo....",
      "...obwppwbo..oo.",
      "...orrrrrgo.odbo",
      "..oBBwwwwBBo.bo.",
      "..obBwwwwBbBbo..",
      "..oBbbBBbbBbbBo.",
      "..obbo.obbo.obo.",
      "..owwo.owwo.owo.",
      "...oo...oo...oo."
    ];
    cache[key] = drawGrid(f === 0 ? g0 : g1, pal, 3);
    return cache[key];
  }

  // Лавка мини-игры (уютный киоск с полосатым навесом)
  function getStallSprite(theme = "cocoa") {
    const key = `stall_${theme}`;
    if (cache[key]) return cache[key];
    const c1 = theme === "cocoa" ? "#e03131" : (theme === "memory" ? "#f06595" : (theme === "kart" ? "#2f9e44" : "#4c6ef5"));
    const c2 = theme === "kart" ? "#ffd43b" : "#fff9db";
    const pal = { o: "#1c1820", a: c1, b: c2, t: "#8c542c", T: "#5c3419", y: "#ffd43b", w: "#f8f0dc" };
    const grid = [
      "..oooooooooooooooo..",
      ".oaabbaabbaabbaabbo.",
      "ooaabbaabbaabbaabboo",
      "oooooooooooooooooooo",
      "..otT..........tTo..",
      "..otT..yyyyyy..tTo..",
      "..otT..ywwwwy..tTo..",
      ".ootToooooooooootToo",
      ".ottttttttttttttttto",
      ".otTTTTTTTTTTTTTTTto",
      ".ottttttttttttttttto",
      ".ooooooooooooooooooo"
    ];
    cache[key] = drawGrid(grid, pal, 3);
    return cache[key];
  }

  // Табличка с годом (2026) — использует русский пиксельный шрифт
  function getSignSprite(yearText) {
    const key = `sign_${yearText}`;
    if (cache[key]) return cache[key];
    const { c, g } = makeCanvas(64, 50);
    g.fillStyle = "#2b1910";
    g.fillRect(28, 26, 8, 22);
    g.fillStyle = "#7a4c2a";
    g.fillRect(30, 26, 4, 20);
    g.fillStyle = "#2b1910";
    g.fillRect(2, 2, 60, 28);
    g.fillStyle = "#a66c3e";
    g.fillRect(4, 4, 56, 24);
    g.fillStyle = "#8a562d";
    g.fillRect(4, 23, 56, 5);
    g.fillStyle = "#fff4cf";
    g.font = "bold 18px 'EpilepsySans', monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(yearText), 32, 16);
    cache[key] = c;
    return c;
  }

  function getHeartSprite(color = "#ff4d6d", scale = 2) {
    const key = `heart_${color}_${scale}`;
    if (cache[key]) return cache[key];
    const pal = { o: "#2c1120", r: color, h: "#ffb3c1" };
    const grid = [
      ".oo.oo.",
      "ohrorro",
      "orrrrro",
      ".orrro.",
      "..oro..",
      "...o..."
    ];
    cache[key] = drawGrid(grid, pal, scale);
    return cache[key];
  }

  function getStarSprite(scale = 2) {
    const key = `star_${scale}`;
    if (cache[key]) return cache[key];
    const pal = { o: "#38240b", y: "#ffd43b", Y: "#fff9db" };
    const grid = [
      "...oo...",
      "..oYYo..",
      "oooYYooo",
      "oYYyyYYo",
      ".oyyyyo.",
      ".oyoooy.",
      ".oo..oo."
    ];
    cache[key] = drawGrid(grid, pal, scale);
    return cache[key];
  }

  /* ------------------------------------------------------------------------
     4. УЮТНЫЕ ИЛЛЮСТРАЦИИ-ЗАГЛУШКИ ДЛЯ СТАРТОВЫХ ПОЛАРОИДОВ
     ------------------------------------------------------------------------ */
  const ART_THEMES = {
    cocoa:      { bg1: "#233252", bg2: "#3b527d", icon: "☕", badge: "Зимнее какао" },
    snowwalk:   { bg1: "#2f4166", bg2: "#6b88b4", icon: "❄️", badge: "Снежная прогулка" },
    snowflakes: { bg1: "#1d2c4a", bg2: "#4f6d9e", icon: "☃️", badge: "Снежные моменты" },
    kitchen:    { bg1: "#4a2c2a", bg2: "#9c5a40", icon: "🥐", badge: "Уют на кухне" },
    hearts:     { bg1: "#5e1f3a", bg2: "#c24b73", icon: "💖", badge: "День любви" },
    tulips:       { bg1: "#2e5942", bg2: "#6eb57c", icon: "🌷", badge: "Первые цветы" },
    tea:          { bg1: "#5c422c", bg2: "#b5854e", icon: "🫖", badge: "Тёплая забота" },
    appleblossom: { bg1: "#325c42", bg2: "#8cc77e", icon: "🌿", badge: "Цветущий апрель" },
    sakura:       { bg1: "#325c42", bg2: "#8cc77e", icon: "🌿", badge: "Цветущий апрель" },
    coffee:     { bg1: "#3d2f2b", bg2: "#8f6b56", icon: "🧋", badge: "Кофе вдвоём" },
    picnic:     { bg1: "#2b613d", bg2: "#79c76b", icon: "🧺", badge: "Весенний пикник" },
    sunset:     { bg1: "#4e284f", bg2: "#f08554", icon: "🌅", badge: "Майский закат" },
    icecream:   { bg1: "#27648a", bg2: "#70c9e8", icon: "🍦", badge: "Вкус лета" },
    bike:       { bg1: "#2a694c", bg2: "#6cd498", icon: "🚲", badge: "Летний ветер" },
    lake:       { bg1: "#1b5685", bg2: "#4fb4db", icon: "🌊", badge: "У воды" },
    stars:      { bg1: "#131736", bg2: "#384182", icon: "✨", badge: "Ночь под звёздами" },
    roadtrip:   { bg1: "#30496e", bg2: "#d99252", icon: "🚗", badge: "Дорога вдвоём" },
    fireflies:  { bg1: "#1d2e3d", bg2: "#4b7565", icon: "🌙", badge: "Августовский вечер" },
    leaves:     { bg1: "#6b321b", bg2: "#d9822b", icon: "🍂", badge: "Золотая осень" },
    cafe:       { bg1: "#422b23", bg2: "#996548", icon: "🍰", badge: "Любимая кофейня" },
    umbrella:   { bg1: "#2d3b52", bg2: "#6a82a3", icon: "☂️", badge: "Под одним зонтом" },
    cinema:     { bg1: "#261d36", bg2: "#5e4380", icon: "🍿", badge: "Киновечер" },
    cozyhome:   { bg1: "#402a22", bg2: "#8a5a44", icon: "🏠", badge: "Домашние вайбы" },
    candles:    { bg1: "#361e26", bg2: "#9c4d49", icon: "🕯️", badge: "Тёплый вечер" },
    lights:     { bg1: "#192642", bg2: "#4b6294", icon: "🎄", badge: "Огоньки декабря" },
    tree:       { bg1: "#1a3d2e", bg2: "#3a7d5c", icon: "🎁", badge: "Скоро Новый год" },
    voice:      { bg1: "#241d42", bg2: "#5a468c", icon: "🎤", badge: "Аудиозапись" },
    music:      { bg1: "#241d42", bg2: "#5a468c", icon: "🎵", badge: "Аудиозапись" },
    video:      { bg1: "#1d2c4a", bg2: "#4b6b94", icon: "🎬", badge: "Видео-момент" }
  };

  function getPlaceholderDataUrl(artKey = "cocoa", season = "winter") {
    const key = `ph_${artKey}_${season}`;
    if (cache[key]) return cache[key];
    const t = ART_THEMES[artKey] || ART_THEMES.cocoa;
    const { c, g } = makeCanvas(480, 480);

    const grad = g.createLinearGradient(0, 0, 0, 480);
    grad.addColorStop(0, t.bg1);
    grad.addColorStop(1, t.bg2);
    g.fillStyle = grad;
    g.fillRect(0, 0, 480, 480);

    g.fillStyle = "rgba(255,255,255,0.22)";
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 97 + artKey.length * 31) % 440) + 20;
      const sy = ((i * 61 + artKey.charCodeAt(0) * 13) % 300) + 20;
      const sz = i % 3 === 0 ? 6 : 4;
      g.fillRect(sx, sy, sz, sz);
    }

    g.fillStyle = "rgba(0,0,0,0.18)";
    g.fillRect(0, 355, 480, 125);

    const himSp = getCharacterSprite("him", "right", 0);
    const herSp = getCharacterSprite("her", "left", 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(himSp, 162, 232, 76, 114);
    g.drawImage(herSp, 244, 232, 76, 114);

    const heart = getHeartSprite("#ff5c8a", 4);
    g.drawImage(heart, 224, 198);

    g.font = "68px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t.icon, 240, 118);

    g.fillStyle = "rgba(255,255,255,0.95)";
    g.font = "bold 28px 'EpilepsySans', monospace";
    g.fillText(t.badge, 240, 398);

    g.fillStyle = "rgba(255,255,255,0.75)";
    g.font = "20px 'EpilepsySans', monospace";
    g.fillText("место для фото, видео или аудио", 240, 442);

    const url = c.toDataURL("image/png");
    cache[key] = url;
    return url;
  }

  function clearFontCache() {
    Object.keys(cache).forEach((k) => {
      if (k.startsWith("sign_") || k.startsWith("ph_")) delete cache[k];
    });
  }

  return {
    getCharacterSprite,
    getChestSprite,
    drawGiftBox,
    getGiftCubeFaceDataUrl,
    getChristmasTreeSprite,
    getMiniGiftSprite,
    getTreeSprite,
    getHouseSprite,
    getLilacSprite,
    getFirewoodSprite,
    getReedsSprite,
    getSamovarSprite,
    getLampSprite,
    getSnowmanSprite,
    getMailboxSprite,
    getCatSprite,
    getWellSprite,
    getDuckSprite,
    getCampfireSprite,
    getTelescopeSprite,
    getHamsterSprite,
    getBunnySprite,
    getCheburashkaSprite,
    getDogSprite,
    getStallSprite,
    getSignSprite,
    getHeartSprite,
    getStarSprite,
    getPlaceholderDataUrl,
    clearFontCache
  };
})();
