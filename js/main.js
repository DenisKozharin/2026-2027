/* ==========================================================================
   ГЛАВНЫЙ КОНТРОЛЛЕР ИГРЫ «ПИКСЕЛЬНЫЙ ГОД» — ОЛЯ ♥ ДЕНИС
   ========================================================================== */

(function () {
  const STORAGE_KEY = "pixel_year_progress_v2";
  const cfg = window.GAME_CONFIG;

  let viewedMemories = new Set();
  let openedMonths = new Set();
  let collectedSecrets = new Set();
  let navFocusMonth = 0;
  let nearTarget = null;
  let gameStarted = false;
  let noteIdx = 0;
  let wishIdx = 0;
  let treeClickCount = 0;

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.viewed)) viewedMemories = new Set(data.viewed);
      if (Array.isArray(data.opened)) openedMonths = new Set(data.opened);
      if (Array.isArray(data.secrets)) collectedSecrets = new Set(data.secrets);
    } catch (_) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          viewed: Array.from(viewedMemories),
          opened: Array.from(openedMonths),
          secrets: Array.from(collectedSecrets)
        })
      );
    } catch (_) {}
  }

  function getMonthStatus(monthIndex) {
    const m = cfg.months[monthIndex];
    const totalCount = m && Array.isArray(m.memories) ? m.memories.length : 0;
    let viewedCount = 0;
    for (let i = 0; i < totalCount; i++) {
      if (viewedMemories.has(`${monthIndex}_${i}`)) viewedCount++;
    }
    const opened = openedMonths.has(monthIndex) || viewedCount > 0;
    // Если в месяце 0 фото — считаем его полностью просмотренным сразу после открытия сундука!
    const completed = totalCount === 0 ? opened : viewedCount >= totalCount;
    return { opened, viewedCount, totalCount, completed };
  }

  function getOpenedMonthsCount() {
    let cnt = 0;
    for (let i = 0; i < cfg.months.length; i++) {
      if (getMonthStatus(i).opened) cnt++;
    }
    return cnt;
  }

  function getNextUnopenedMonth() {
    for (let i = 0; i < cfg.months.length; i++) {
      if (!getMonthStatus(i).completed) return i;
    }
    return -1;
  }

  /* ------------------------------------------------------------------------
     0. ПОЛНАЯ ПРЕДЗАГРУЗКА (ШРИФТЫ, ВСЕ ФОТО, ВСЯ МУЗЫКА И ВИДЕО)
     ------------------------------------------------------------------------ */
  const isIOS = /iP(ad|hone|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const isSafariOrIOS = isIOS || isSafari;

  const preloadedImages = new Map();
  const preloadedVideos = new Map();
  window.MediaCache = {
    images: preloadedImages,
    videos: preloadedVideos,
    isSafariOrIOS,
    // На iOS/Safari AVPlayer ненадёжно играет blob: URL (особенно в инкогнито) — всегда отдаём прямой H.264 +faststart!
    getVideoSrc: (src) => (!isSafariOrIOS && preloadedVideos.get(src)) || src
  };

  function preloadImage(src, timeoutMs = 10000) {
    if (!src) return Promise.resolve(false);
    if (preloadedImages.has(src)) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const img = new Image();
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (ok) preloadedImages.set(src, img);
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = src;
    });
  }

  function preloadVideoBlob(src, onProgress, timeoutMs = 40000) {
    if (!src || isSafariOrIOS || preloadedVideos.has(src) || location.protocol === "file:" || typeof fetch !== "function") {
      if (onProgress) onProgress(1);
      return Promise.resolve(false);
    }
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = setTimeout(() => {
      if (controller) controller.abort();
    }, timeoutMs);
    return (async () => {
      try {
        const res = await fetch(src, controller ? { signal: controller.signal } : undefined);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const total = parseInt(res.headers.get("content-length") || "0", 10);
        let blob;
        if (res.body && typeof res.body.getReader === "function") {
          const reader = res.body.getReader();
          const chunks = [];
          let loaded = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              if (onProgress) {
                if (total > 0) onProgress(Math.min(0.99, loaded / total));
                else onProgress(Math.min(0.95, 1 - Math.exp(-loaded / (3 * 1024 * 1024))));
              }
            }
          }
          blob = new Blob(chunks, { type: res.headers.get("content-type") || "video/mp4" });
        } else {
          blob = await res.blob();
        }
        clearTimeout(timer);
        if (blob && blob.size > 0) {
          preloadedVideos.set(src, URL.createObjectURL(blob));
          if (onProgress) onProgress(1);
          return true;
        }
        if (onProgress) onProgress(1);
        return false;
      } catch (_) {
        clearTimeout(timer);
        if (onProgress) onProgress(1);
        return false;
      }
    })();
  }

  function collectMediaSets() {
    const sm = cfg.seasonMusic || {};
    const allThumbs = new Set();
    const allPhotos = new Set();
    const allTracks = [];
    const allVideos = [];

    const addUnique = (arr, val) => {
      if (val && !arr.includes(val)) arr.push(val);
    };

    // Все сезонные треки + Марио Карт загружаем сразу в память (Web Audio ArrayBuffer — работает даже в инкогнито iOS!)
    [sm.winter_start, sm.spring, cfg.kartMusic, sm.summer, sm.autumn, sm.winter_end, sm.winter, cfg.backgroundMusic].forEach((t) => {
      addUnique(allTracks, t);
    });

    // Все фото, превью, видео и голосовые из 12 месяцев
    (cfg.months || []).forEach((m) => {
      (m.memories || []).forEach((mem) => {
        if (mem.type === "photo" || (!mem.type && mem.src && /\.(jpe?g|png|webp|gif)$/i.test(mem.src))) {
          if (mem.thumb) allThumbs.add(mem.thumb);
          if (mem.src) allPhotos.add(mem.src);
        } else if (mem.type === "video" && mem.src) {
          if (mem.poster) allThumbs.add(mem.poster);
          addUnique(allVideos, mem.src);
        } else if (mem.type === "audio" && mem.src) {
          addUnique(allTracks, mem.src);
        }
        if (mem.voice) addUnique(allTracks, mem.voice);
      });
      if (m.voice) addUnique(allTracks, m.voice);
    });

    // Особые интерактивчики
    if (cfg.hamsterPhoto && cfg.hamsterPhoto.src) allPhotos.add(cfg.hamsterPhoto.src);
    if (cfg.catVideo && cfg.catVideo.src) addUnique(allVideos, cfg.catVideo.src);
    if (cfg.buchVideo && cfg.buchVideo.src) addUnique(allVideos, cfg.buchVideo.src);
    if (cfg.treeSecretVideo && cfg.treeSecretVideo.src) addUnique(allVideos, cfg.treeSecretVideo.src);
    if (cfg.treeSecretVideo2 && cfg.treeSecretVideo2.src) addUnique(allVideos, cfg.treeSecretVideo2.src);
    if (cfg.letter && cfg.letter.voice) addUnique(allTracks, cfg.letter.voice);

    return {
      allThumbs: Array.from(allThumbs),
      allPhotos: Array.from(allPhotos),
      allTracks,
      allVideos
    };
  }

  async function runWithConcurrency(items, limit, worker) {
    let idx = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (idx < items.length) {
        const cur = items[idx++];
        try {
          await worker(cur);
        } catch (_) {}
      }
    });
    await Promise.all(runners);
  }

  function startBackgroundCache(sets) {
    // Если пользователь нажал «пропустить» или что-то не докачалось — догружаем тихо в фоне
    const start = async () => {
      await runWithConcurrency(sets.allThumbs, 3, (src) => preloadImage(src, 12000));
      await runWithConcurrency(sets.allPhotos, 2, (src) => preloadImage(src, 18000));
      for (const track of sets.allTracks) {
        if (!window.SoundEngine.isTrackLoaded(track)) {
          await window.SoundEngine.preloadTrack(track, null, 30000);
        }
      }
      if (!isSafariOrIOS) {
        for (const vid of sets.allVideos) {
          if (!preloadedVideos.has(vid)) await preloadVideoBlob(vid, null, 45000);
        }
      }
    };
    setTimeout(() => { start().catch(() => {}); }, 400);
  }

  function runGiftPreloader(sets, onReady) {
    const loaderEl = document.getElementById("gift-loader");
    const fillEl = document.getElementById("gift-loader-fill");
    const textEl = document.getElementById("gift-loader-text");
    const subEl = document.getElementById("gift-loader-sub");
    const skipEl = document.getElementById("gift-skip-loader");
    const hintEl = document.getElementById("gift-hint");
    const btnEl = document.getElementById("gift-box-btn");

    const fontTask = { kind: "fonts", src: "fonts", weight: 4, progress: 0 };
    const thumbTasks = sets.allThumbs.map((src) => ({ kind: "thumb", src, weight: 0.4, progress: 0 }));
    const photoTasks = sets.allPhotos.map((src) => ({ kind: "photo", src, weight: 1.5, progress: 0 }));
    const trackTasks = sets.allTracks.map((src) => ({ kind: "track", src, weight: 14, progress: 0 }));
    const videoTasks = isSafariOrIOS
      ? []
      : sets.allVideos.map((src) => ({ kind: "video", src, weight: 10, progress: 0 }));

    const tasks = [fontTask, ...thumbTasks, ...photoTasks, ...trackTasks, ...videoTasks];
    const totalWeight = tasks.reduce((s, t) => s + t.weight, 0) || 1;

    let displayPct = 0;
    let done = false;
    let stageLabel = "загружаем шрифты и фото...";

    const finishAll = () => {
      if (done) return;
      done = true;
      tasks.forEach((t) => { t.progress = 1; });
      if (skipEl) skipEl.classList.add("hidden");
    };

    const getTargetPct = () => {
      const sum = tasks.reduce((s, t) => s + t.weight * t.progress, 0);
      return Math.min(100, (sum / totalWeight) * 100);
    };

    // Если сеть совсем медленная — через 18 сек показываем аккуратную кнопку пропуска
    const skipTimer = setTimeout(() => {
      if (!done && skipEl) skipEl.classList.remove("hidden");
    }, 18000);
    if (skipEl) {
      skipEl.onclick = () => {
        clearTimeout(safetyTimer);
        clearTimeout(skipTimer);
        finishAll();
      };
    }

    const uiTimer = setInterval(() => {
      const target = done ? 100 : getTargetPct();
      if (displayPct < target) {
        displayPct = Math.min(target, displayPct + Math.max(0.8, (target - displayPct) * 0.25));
      }
      const rounded = Math.round(displayPct);
      if (fillEl) fillEl.style.width = `${displayPct.toFixed(1)}%`;
      if (textEl) {
        textEl.textContent = done && rounded >= 100
          ? "готово! ✨"
          : `готовим подарок... ${rounded}%`;
      }
      if (subEl) {
        subEl.textContent = done
          ? "можно открывать!"
          : stageLabel;
      }
      if (done && displayPct >= 99.6) {
        clearInterval(uiTimer);
        clearTimeout(skipTimer);
        if (fillEl) fillEl.style.width = "100%";
        if (textEl) textEl.textContent = "готово! ✨";
        setTimeout(() => {
          if (loaderEl) loaderEl.classList.add("fade-out");
          setTimeout(() => {
            if (loaderEl) loaderEl.classList.add("hidden");
            if (hintEl) hintEl.classList.remove("hidden");
            if (btnEl) btnEl.classList.remove("is-loading");
            onReady();
          }, 260);
        }, 220);
      }
    }, 50);

    // Общая страховка на случай пропавшего интернета
    const safetyTimer = setTimeout(finishAll, 60000);

    (async () => {
      // 1) Шрифты
      stageLabel = "загружаем шрифты...";
      if (document.fonts && document.fonts.load) {
        const specs = [
          "400 24px 'EpilepsySans'",
          "700 24px 'EpilepsySans'",
          "400 28px 'SorbonneZirkular'"
        ];
        let doneCnt = 0;
        const timeout = new Promise((res) => setTimeout(res, 8000));
        const loader = Promise.all(
          specs.map((spec) =>
            document.fonts.load(spec, "Оля и Денис 2026 ♥")
              .catch(() => {})
              .then(() => {
                doneCnt++;
                fontTask.progress = Math.max(fontTask.progress, doneCnt / specs.length);
              })
          )
        );
        await Promise.race([loader, timeout]);
      }
      fontTask.progress = 1;

      // 2) Все превью и фотографии (аккуратно по 3 параллельно, чтобы не душить iPhone)
      stageLabel = "загружаем фотографии...";
      await runWithConcurrency([...thumbTasks, ...photoTasks], 3, async (task) => {
        if (done) return;
        await preloadImage(task.src, 15000);
        task.progress = 1;
      });

      // 3) Вся музыка (включая Марио Карт!) — по 2 трека параллельно в Web Audio кеш
      stageLabel = "загружаем музыку...";
      await runWithConcurrency(trackTasks, 2, async (task) => {
        if (done) return;
        await window.SoundEngine.preloadTrack(task.src, (p) => {
          if (p > task.progress) task.progress = p;
        }, 30000);
        task.progress = 1;
      });

      // 4) Видео (на ПК/Android — в blob-кеш; на iOS/Safari видео идут прямым H.264 потоком без багов!)
      if (videoTasks.length > 0 && !done) {
        stageLabel = "загружаем видео...";
        await runWithConcurrency(videoTasks, 2, async (task) => {
          if (done) return;
          await preloadVideoBlob(task.src, (p) => {
            if (p > task.progress) task.progress = p;
          }, 40000);
          task.progress = 1;
        });
      }

      clearTimeout(safetyTimer);
      clearTimeout(skipTimer);
      finishAll();
    })();
  }

  /* ------------------------------------------------------------------------
     1. ЭКРАН 3D-ПОДАРКА (КРУТИТСЯ В 3D И ВЗРЫВАЕТСЯ ПРИ НАЖАТИИ!)
     ------------------------------------------------------------------------ */
  function initGiftScreen() {
    document.getElementById("gift-tag-to").textContent = cfg.giftTagTo || `Для ${cfg.herNameGenitive || cfg.herName}`;
    document.getElementById("gift-tag-from").textContent = cfg.giftTagFrom || `от ${cfg.himNameGenitive || cfg.himName} ♥`;

    // Накладываем праздничные 16x16 пиксель-арт текстуры на основание, крышку и портал!
    const sideTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("side")}")`;
    const lidSideTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("lid_side")}")`;
    const topTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("top")}")`;
    const insideTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("inside")}")`;
    const bottomTex = `url("${window.PixelSprites.getGiftCubeFaceDataUrl("bottom")}")`;
    document.querySelectorAll(".cube-front, .cube-back, .cube-right, .cube-left").forEach((el) => {
      el.style.backgroundImage = sideTex;
    });
    document.querySelectorAll(".lid-rim").forEach((el) => {
      el.style.backgroundImage = lidSideTex;
    });
    const topFace = document.querySelector(".lid-top");
    const insideFace = document.getElementById("gift-cube-inside");
    const botFace = document.querySelector(".cube-bottom");
    if (topFace) topFace.style.backgroundImage = topTex;
    if (insideFace) insideFace.style.backgroundImage = insideTex;
    if (botFace) botFace.style.backgroundImage = bottomTex;

    const starsCanvas = document.getElementById("gift-stars-canvas");
    const sCtx = starsCanvas.getContext("2d");
    const sparkleGlowCache = {};
    let giftBgCache = null;
    let giftBgW = 0;
    let giftBgH = 0;
    function getSparkleGlow(hex) {
      if (sparkleGlowCache[hex]) return sparkleGlowCache[hex];
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const g = c.getContext("2d");
      const n = parseInt(hex.replace("#", ""), 16);
      const grad = g.createRadialGradient(24, 24, 1, 24, 24, 24);
      grad.addColorStop(0, `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 1)`);
      grad.addColorStop(1, "rgba(255, 212, 92, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 48, 48);
      sparkleGlowCache[hex] = c;
      return c;
    }
    const stars = Array.from({ length: 110 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      s: i % 4 === 0 ? 3 : 2,
      gold: i % 6 === 0,
      p: Math.random() * Math.PI * 2
    }));

    let shards = [];
    let rings = [];
    let burstGlow = 0;
    let giftReady = false;
    let opening = false;
    let active = true;
    let prevNow = performance.now();

    function spawnExplosion() {
      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.48;
      const maxR = Math.max(window.innerWidth, window.innerHeight) * 0.58;
      burstGlow = 1;

      // Два плавных расходящихся световых кольца
      rings = [
        { x: cx, y: cy, r: 22, maxR: maxR * 0.78, speed: 640, alpha: 0.9, delay: 0, width: 4 },
        { x: cx, y: cy, r: 10, maxR: maxR * 0.56, speed: 500, alpha: 0.75, delay: 0.14, width: 2.5 }
      ];

      // Нежное сияние: золотые звёздочки, пылинки света и тёплые пиксельные сердечки
      const starCols = ["#fff9db", "#ffe066", "#ffd43b", "#ffc9e3", "#ffffff"];
      const heartCols = ["#ff5c8a", "#ff8fab", "#ffd43b", "#ff4d6d"];

      // 1) 4-лучевые золотые искры (плавно тормозят и парят!)
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const spd = 160 + Math.random() * 340;
        shards.push({
          kind: "sparkle",
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 5 + Math.random() * 7,
          color: starCols[i % starCols.length],
          phase: Math.random() * Math.PI * 2,
          life: 1.0 + Math.random() * 0.55,
          maxLife: 1.55
        });
      }

      // 2) Мягкие пиксельные сердечки, вылетающие вверх веером
      for (let i = 0; i < 16; i++) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
        const spd = 110 + Math.random() * 230;
        shards.push({
          kind: "heart",
          x: cx + (Math.random() - 0.5) * 34,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          scale: i % 3 === 0 ? 3 : 2,
          color: heartCols[i % heartCols.length],
          sway: Math.random() * Math.PI * 2,
          life: 1.15 + Math.random() * 0.45,
          maxLife: 1.6
        });
      }

      // 3) Мелкая мерцающая золотая пыльца
      for (let i = 0; i < 55; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 280;
        shards.push({
          kind: "mote",
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 2 + Math.floor(Math.random() * 3),
          color: i % 3 === 0 ? "#ffffff" : "#ffe066",
          phase: Math.random() * Math.PI * 2,
          life: 0.9 + Math.random() * 0.7,
          maxLife: 1.6
        });
      }
    }

    function drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
      ctx.closePath();
      ctx.fill();
    }

    const btn = document.getElementById("gift-box-btn");
    const scene = document.getElementById("gift-3d-scene");
    const cube = document.getElementById("gift-3d-cube");
    const lid = document.getElementById("gift-3d-lid");
    const shadow = document.querySelector(".gift-3d-shadow");
    const tag = document.getElementById("gift-tag");
    const hint = document.getElementById("gift-hint");
    const flash = document.getElementById("gift-flash");
    const sunburst = document.getElementById("gift-sunburst");

    let rotY = 30;
    let rotX = -22;
    let floatY = 0;
    let hovering = false;
    let openElapsed = 0;
    let startRotY = 0;
    let targetRotY = 0;
    let startFloatY = 0;
    let burstDone = false;
    let flashDone = false;

    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const easeInCubic = (x) => x * x * x;
    const clamp01 = (x) => Math.max(0, Math.min(1, x));

    btn.addEventListener("pointerenter", () => { hovering = true; });
    btn.addEventListener("pointerleave", () => { hovering = false; });

    function renderGift(now) {
      if (!active) return;
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;

      if (starsCanvas.width !== window.innerWidth || starsCanvas.height !== window.innerHeight) {
        starsCanvas.width = window.innerWidth;
        starsCanvas.height = window.innerHeight;
      }
      const w = starsCanvas.width;
      const h = starsCanvas.height;

      if (!giftBgCache || giftBgW !== w || giftBgH !== h) {
        giftBgW = w;
        giftBgH = h;
        giftBgCache = sCtx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        giftBgCache.addColorStop(0, "#16204a");
        giftBgCache.addColorStop(1, "#070c22");
      }
      sCtx.fillStyle = giftBgCache;
      sCtx.fillRect(0, 0, w, h);

      const t = now * 0.002;
      for (const st of stars) {
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t + st.p));
        sCtx.fillStyle = st.gold ? `rgba(255, 224, 102, ${a.toFixed(2)})` : `rgba(255, 245, 220, ${a.toFixed(2)})`;
        sCtx.fillRect(Math.round(st.x * w), Math.round(st.y * h), st.s, st.s);
      }

      // Непрерывная плавная 3D-анимация коробки в едином rAF-цикле (без рывков и зависших граней!)
      if (!opening) {
        rotY = (rotY + (hovering ? 68 : 42) * dt) % 360000;
        const phase = now * 0.0022;
        floatY = Math.sin(phase) * 10;
        const shScale = 0.88 - Math.sin(phase) * 0.14;
        const shAlpha = 0.72 - Math.sin(phase) * 0.22;

        scene.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0)`;
        cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY.toFixed(2)}deg)`;
        lid.style.transform = `translate3d(0, 0, 0) rotateX(0deg)`;
        if (shadow) {
          shadow.style.transform = `scale(${shScale.toFixed(3)})`;
          shadow.style.opacity = shAlpha.toFixed(2);
        }
      } else {
        openElapsed += dt;

        // Фаза 1 (0 -> 0.36s): плавный доворот вперёд (по кратчайшему ходу) и лёгкий наклон
        const pTurn = easeOutCubic(clamp01(openElapsed / 0.36));
        const curRotY = startRotY + (targetRotY - startRotY) * pTurn;
        const curFloatY = startFloatY * (1 - pTurn);

        // Фаза 2 (0.32s -> 1.05s): крышка мягко взмывает вверх и чуть отклоняется, открывая золотой свет
        const pLid = easeOutCubic(clamp01((openElapsed - 0.32) / 0.72));
        const lidY = -pLid * 128;
        const lidTilt = pLid * 22;
        const lidScale = 1 - pLid * 0.1;

        if (!burstDone && openElapsed >= 0.34) {
          burstDone = true;
          sunburst.classList.add("burst");
          spawnExplosion();
        }

        // Фаза 3 (0.78s -> 1.58s): плавное приближение к сияющей коробке + тёплое растворение в свет
        const pZoom = easeInCubic(clamp01((openElapsed - 0.78) / 0.8));
        const sceneScale = 1 + pZoom * 1.45;
        const curRotX = -22 - pTurn * 8 - pZoom * 18;
        const sceneOpacity = 1 - easeInOutCubic(clamp01((openElapsed - 1.05) / 0.48));

        scene.style.transform = `translate3d(0, ${(curFloatY + pZoom * 16).toFixed(2)}px, 0) scale(${sceneScale.toFixed(3)})`;
        scene.style.opacity = sceneOpacity.toFixed(3);
        cube.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        lid.style.transform = `translate3d(0, ${lidY.toFixed(2)}px, 0) rotateX(${lidTilt.toFixed(2)}deg) scale(${lidScale.toFixed(3)})`;

        if (shadow) {
          const shFade = Math.max(0, 1 - openElapsed / 0.75);
          shadow.style.opacity = (shFade * 0.7).toFixed(2);
          shadow.style.transform = `scale(${(0.9 + (1 - shFade) * 0.35).toFixed(3)})`;
        }

        if (!flashDone && openElapsed >= 1.12) {
          flashDone = true;
          flash.classList.add("active");
        }

        if (openElapsed >= 1.62) {
          active = false;
          document.getElementById("gift-screen").classList.remove("active");
          document.getElementById("game-screen").classList.add("active");
          return;
        }
      }

      // Мягкая тёплая вспышка света в центре подарка (из кэшированного спрайта!)
      if (burstGlow > 0.01) {
        burstGlow = Math.max(0, burstGlow - dt * 0.85);
        const rad = 140 + (1 - burstGlow) * 380;
        const glowSp = getSparkleGlow("#ffe066");
        sCtx.save();
        sCtx.globalAlpha = Math.min(1, burstGlow * 0.9);
        sCtx.drawImage(glowSp, w * 0.5 - rad, h * 0.48 - rad, rad * 2, rad * 2);
        sCtx.restore();
      }

      // Плавные световые кольца
      for (const ring of rings) {
        if (ring.delay > 0) { ring.delay -= dt; continue; }
        if (ring.r >= ring.maxR) continue;
        ring.r += ring.speed * dt;
        const prog = Math.min(1, ring.r / ring.maxR);
        const a = Math.pow(1 - prog, 1.5) * ring.alpha;
        sCtx.save();
        sCtx.strokeStyle = `rgba(255, 232, 145, ${(a * 0.45).toFixed(2)})`;
        sCtx.lineWidth = ring.width * 3.5;
        sCtx.beginPath();
        sCtx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        sCtx.stroke();

        sCtx.strokeStyle = `rgba(255, 250, 225, ${a.toFixed(2)})`;
        sCtx.lineWidth = ring.width;
        sCtx.beginPath();
        sCtx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        sCtx.stroke();
        sCtx.restore();
      }

      // Элегантные звёздные искры, сердечки и пыльца света
      for (let i = shards.length - 1; i >= 0; i--) {
        const p = shards[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const drag = Math.pow(0.16, dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vy -= 26 * dt;
        p.life -= dt;
        if (p.life <= 0) { shards.splice(i, 1); continue; }

        const norm = Math.max(0, p.life / p.maxLife);
        sCtx.save();
        if (p.kind === "sparkle") {
          const tw = 0.65 + 0.35 * Math.sin(t * 7 + p.phase);
          sCtx.globalAlpha = Math.min(1, norm * 1.25) * tw;
          const haloSp = getSparkleGlow(p.color);
          const hr = p.size * 2.2;
          sCtx.drawImage(haloSp, p.x - hr, p.y - hr, hr * 2, hr * 2);
          drawFourPointStar(sCtx, p.x, p.y, p.size * (0.65 + norm * 0.45), "#fffef6");
        } else if (p.kind === "heart") {
          sCtx.globalAlpha = Math.min(1, norm * 1.2);
          const hs = window.PixelSprites.getHeartSprite(p.color, p.scale);
          const sx = Math.sin(t * 3.5 + p.sway) * 8;
          sCtx.imageSmoothingEnabled = false;
          sCtx.drawImage(hs, Math.round(p.x + sx - hs.width / 2), Math.round(p.y - hs.height / 2));
        } else {
          const tw = 0.5 + 0.5 * Math.sin(t * 9 + p.phase);
          sCtx.globalAlpha = norm * tw;
          sCtx.fillStyle = p.color;
          sCtx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        sCtx.restore();
      }

      requestAnimationFrame(renderGift);
    }
    requestAnimationFrame(renderGift);

    btn.classList.add("is-loading");
    btn.addEventListener("click", () => {
      if (!giftReady || opening) return;
      opening = true;
      openElapsed = 0;
      startRotY = rotY;
      // Доворачиваем плавно вперёд до ближайшего положения лицом к зрителю (без резкого рывка назад!)
      targetRotY = Math.ceil(rotY / 360) * 360;
      if (targetRotY - startRotY < 45) targetRotY += 360;
      if (targetRotY - startRotY > 220) targetRotY -= 360;
      startFloatY = floatY;
      btn.classList.add("exploded");
      tag.classList.add("fade-out");
      hint.classList.add("fade-out");
      window.SoundEngine.startBgm();
      window.SoundEngine.sfxGift();
    });

    const mediaSets = collectMediaSets();
    runGiftPreloader(mediaSets, () => {
      giftReady = true;
      startBackgroundCache(mediaSets);
    });
  }

  /* ------------------------------------------------------------------------
     2. HUD, ИНТЕРАКТИВЧИКИ И КНОПКИ КАРТЫ
     ------------------------------------------------------------------------ */
  function fillStaticTexts() {
    document.title = `${cfg.herName} ♥ ${cfg.himName} — Пиксельный год ${cfg.year}`;
    document.getElementById("title-name-her").textContent = cfg.herName.toUpperCase();
    document.getElementById("title-name-him").textContent = cfg.himName.toUpperCase();
    document.getElementById("title-subtitle").textContent = cfg.subtitle || `игра о нашем ${cfg.year}`;
    document.getElementById("hud-couple-label").textContent = `${cfg.herName} ♥ ${cfg.himName}`;

    const totalMem = cfg.months.reduce((sum, m) => sum + (m.memories ? m.memories.length : 0), 0);
    const memWord = window.pluralRu(totalMem, "воспоминание", "воспоминания", "воспоминаний");
    document.getElementById("title-stats").textContent =
      `загружено ${totalMem} ${memWord} · ${cfg.months.length} глав · 3 мини-игры`;
  }

  function updateHud() {
    const openedCnt = getOpenedMonthsCount();
    document.getElementById("hud-progress-count").textContent = `${openedCnt} / ${cfg.months.length}`;

    const sec = window.WorldEngine.getSecretsCount();
    const secEl = document.getElementById("hud-secrets-count");
    if (secEl) secEl.textContent = `${sec.found} / ${sec.total}`;

    const listEl = document.getElementById("chapters-list");
    listEl.innerHTML = "";
    cfg.months.forEach((m, idx) => {
      const st = getMonthStatus(idx);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chapter-pill";
      if (st.completed) btn.classList.add("done");
      else if (st.opened) btn.classList.add("partial");

      const mark = st.completed ? "✓" : (st.opened ? "◐" : "□");
      btn.innerHTML = `<span>${mark}</span><span>${m.short}</span>`;
      btn.addEventListener("click", () => {
        window.SoundEngine.sfxClick();
        navFocusMonth = idx;
        updateBottomAction();
        window.WorldEngine.walkToMonth(idx, false);
        if (window.innerWidth < 768) {
          document.getElementById("chapters-drawer").classList.add("collapsed");
          document.getElementById("chapters-chevron").textContent = "▸";
        }
      });
      listEl.appendChild(btn);
    });

    const finBtn = document.createElement("button");
    finBtn.type = "button";
    finBtn.className = "chapter-pill chapter-pill-finale";
    finBtn.innerHTML = `<span>🎁</span><span>ФИНАЛ</span>`;
    finBtn.addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      navFocusMonth = cfg.months.length;
      updateBottomAction();
      window.WorldEngine.walkToFinale(false);
      if (window.innerWidth < 768) {
        document.getElementById("chapters-drawer").classList.add("collapsed");
        document.getElementById("chapters-chevron").textContent = "▸";
      }
    });
    listEl.appendChild(finBtn);

    updateBottomAction();
  }

  function updateBottomAction() {
    const btn = document.getElementById("hud-main-action-btn");
    const prevBtn = document.getElementById("nav-prev-btn");
    const nextBtn = document.getElementById("nav-next-btn");
    if (prevBtn) prevBtn.disabled = navFocusMonth <= 0;
    if (nextBtn) nextBtn.disabled = navFocusMonth >= cfg.months.length;

    if (nearTarget) {
      if (nearTarget.type === "finale") {
        btn.textContent = "🎁 ОТКРЫТЬ ПОСЛЕДНИЙ ПОДАРОК";
        btn.classList.add("pulse-ready");
        return;
      }
      if (nearTarget.type === "chest") {
        const st = getMonthStatus(nearTarget.monthIndex);
        btn.textContent = `${st.opened ? "★ СМОТРЕТЬ" : "★ ОТКРЫТЬ"} ${nearTarget.month.name}`;
        btn.classList.add("pulse-ready");
        return;
      }
      // Интерактивчики в нижней панели не учитываем — там только основной маршрут!
    }

    btn.classList.remove("pulse-ready");
    if (navFocusMonth >= cfg.months.length) {
      btn.textContent = "▶ К ФИНАЛУ";
    } else {
      const m = cfg.months[navFocusMonth];
      btn.textContent = `▶ В ПУТЬ: ${m.name}`;
    }
  }

  function handleOpenChest(monthIndex) {
    navFocusMonth = Math.max(0, Math.min(cfg.months.length, monthIndex));
    openedMonths.add(monthIndex);
    saveProgress();
    updateHud();
    window.ModalsUI.openMonth(monthIndex);
  }

  function handleInteract(it) {
    if (!it) return;
    if (it.id === "mailbox") {
      window.SoundEngine.sfxPolaroid();
      const notes = cfg.loveNotes || ["Ты — самая лучшая! ♥"];
      const text = notes[noteIdx % notes.length];
      noteIdx++;
      window.ModalsUI.showInfoModal({
        title: `💌 ЗАПИСКА ДЛЯ ${(cfg.herNameGenitive || cfg.herName).toUpperCase()}`,
        text,
        handwritten: true,
        buttons: [
          {
            label: "💌 ЕЩЁ ЗАПИСКУ",
            cls: "pixel-btn-pink",
            onClick: () => handleInteract(it)
          },
          {
            label: "ЗАКРЫТЬ",
            cls: "pixel-btn-yellow",
            onClick: () => window.ModalsUI.closeInfoModal()
          }
        ]
      });
      return;
    }

    if (it.id === "well") {
      window.WorldEngine.triggerInteractiveEffect("well");
      const wishes = cfg.wishes || ["Все мечты сбудутся! ✨"];
      const text = wishes[wishIdx % wishes.length];
      wishIdx++;
      window.ModalsUI.showInfoModal({
        title: "✨ КОЛОДЕЦ ЖЕЛАНИЙ",
        text,
        handwritten: true,
        buttons: [
          {
            label: "🪙 БРОСИТЬ ЕЩЁ",
            cls: "pixel-btn-purple",
            onClick: () => handleInteract(it)
          },
          {
            label: "КЛАСС!",
            cls: "pixel-btn-yellow",
            onClick: () => window.ModalsUI.closeInfoModal()
          }
        ]
      });
      return;
    }

    if (it.id === "telescope") {
      window.SoundEngine.sfxSparkle();
      window.MiniGames.openGame("telescope");
      return;
    }

    if (it.id === "game_memory") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("memory");
      return;
    }
    if (it.id === "game_flight") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("flight");
      return;
    }
    if (it.id === "game_kart") {
      window.SoundEngine.sfxClick();
      window.MiniGames.openGame("kart");
      return;
    }

    if (it.id === "buch") {
      window.WorldEngine.triggerInteractiveEffect("buch");
      const buchCfg = cfg.buchVideo || { src: "assets/videos/buch.mp4", caption: "Буч передаёт привет! Гав-гав 🐶", dateLabel: "🐶 Буч" };
      window.ModalsUI.openStandaloneMedia({
        type: "video",
        src: buchCfg.src,
        caption: buchCfg.caption,
        dateLabel: buchCfg.dateLabel
      });
      return;
    }

    if (it.id === "cat") {
      window.WorldEngine.triggerInteractiveEffect("cat");
      const catCfg = cfg.catVideo || { src: "assets/videos/cat.mp4", caption: "Котик передает привет! Мррр-мяу ♥", dateLabel: "котик" };
      window.ModalsUI.openStandaloneMedia({
        type: "video",
        src: catCfg.src,
        caption: catCfg.caption,
        dateLabel: catCfg.dateLabel
      });
      return;
    }

    if (it.id === "hamster") {
      window.WorldEngine.triggerInteractiveEffect("hamster");
      const hamCfg = cfg.hamsterPhoto || { src: "assets/photos/2026-10-20.jpg", caption: "Джунгарик меня веселит ♥", dateLabel: "20 октября" };
      window.ModalsUI.openStandaloneMedia({
        type: "photo",
        src: hamCfg.src,
        caption: hamCfg.caption,
        dateLabel: hamCfg.dateLabel
      });
      return;
    }

    if (it.id === "xmas_tree") {
      treeClickCount++;
      window.WorldEngine.triggerInteractiveEffect("xmas_tree");
      if (treeClickCount === 1) {
        window.WorldEngine.say("Кажется, под ёлкой что-то прячется... (1/3) 🎄", 2.6, "her");
      } else if (treeClickCount === 2) {
        window.WorldEngine.say("Ещё разок! (2/3) ✨", 2.4, "him");
      } else if (treeClickCount === 3) {
        const treeCfg = cfg.treeSecretVideo || {
          src: "assets/videos/tree_secret.mp4",
          caption: "Секрет под новогодней ёлкой! 🎄♥",
          dateLabel: "🎄 секрет"
        };
        window.ModalsUI.openStandaloneMedia({
          type: "video",
          src: treeCfg.src,
          caption: treeCfg.caption,
          dateLabel: treeCfg.dateLabel
        });
      } else if (treeClickCount === 4) {
        window.WorldEngine.say("Ой, там ещё один сюрприз! (4/5) 🎁", 2.6, "her");
      } else if (treeClickCount >= 5) {
        treeClickCount = 0;
        const treeCfg2 = cfg.treeSecretVideo2 || {
          src: "assets/videos/tree_secret_2.mp4",
          caption: "Второй сюрприз под ёлкой! 🎁🎄",
          dateLabel: "🎁 секрет №2 🎁"
        };
        window.ModalsUI.openStandaloneMedia({
          type: "video",
          src: treeCfg2.src,
          caption: treeCfg2.caption,
          dateLabel: treeCfg2.dateLabel
        });
      }
      return;
    }

    // Остальные интерактивчики на карте (снеговик, уточки, костёр, зайчик, чебурашка)
    window.WorldEngine.triggerInteractiveEffect(it.id);
  }

  function handleOpenFinale() {
    if (cfg.finaleUnlockDate) {
      const unlockTs = new Date(cfg.finaleUnlockDate).getTime();
      if (Date.now() < unlockTs) {
        window.SoundEngine.sfxLocked();
        window.ModalsUI.showInfoModal({
          title: "ЕЩЁ НЕ ВРЕМЯ...",
          text: cfg.finaleLockMessage,
          unlockDate: cfg.finaleUnlockDate
        });
        return;
      }
    }

    const openedCnt = getOpenedMonthsCount();
    if (cfg.requireAllMonthsForFinale && openedCnt < cfg.months.length) {
      window.SoundEngine.sfxLocked();
      window.ModalsUI.showInfoModal({
        title: "ПОЧТИ ГОТОВО!",
        text: `Открыто ${openedCnt} из ${cfg.months.length} сундуков. Загляни во все 12 месяцев нашего года, чтобы открыть последний подарок!`
      });
      return;
    }

    window.FinaleEngine.start();
  }

  /* ------------------------------------------------------------------------
     3. МОБИЛЬНЫЙ ВИРТУАЛЬНЫЙ ДЖОЙСТИК
     ------------------------------------------------------------------------ */
  function initMobileJoystick() {
    const area = document.getElementById("mobile-joystick");
    const knob = document.getElementById("joystick-knob");
    if (!area || !knob) return;

    let activeTouchId = null;
    const maxR = 34;

    function updateKnob(clientX, clientY) {
      const rect = area.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      window.WorldEngine.setJoystick(dx / maxR, dy / maxR);
    }

    function resetKnob() {
      activeTouchId = null;
      knob.style.transform = "translate(0px, 0px)";
      window.WorldEngine.setJoystick(0, 0);
    }

    area.addEventListener("touchstart", (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateKnob(t.clientX, t.clientY);
    }, { passive: false });

    area.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          updateKnob(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    area.addEventListener("touchend", (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          resetKnob();
          break;
        }
      }
    });
    area.addEventListener("touchcancel", resetKnob);
  }

  /* ------------------------------------------------------------------------
     4. ИНИЦИАЛИЗАЦИЯ И ГЛАВНЫЙ ЦИКЛ
     ------------------------------------------------------------------------ */
  function boot() {
    loadProgress();
    fillStaticTexts();
    initGiftScreen();

    // После загрузки кастомных русских шрифтов сбрасываем кэш текстовых спрайтов
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        window.PixelSprites.clearFontCache();
        window.WorldEngine.refreshChestThumbs();
      });
    }

    if (window.innerWidth < 768) {
      document.getElementById("chapters-drawer").classList.add("collapsed");
      document.getElementById("chapters-chevron").textContent = "▸";
      document.getElementById("hud-controls-hint").textContent =
        "Тапай по карте или используй джойстик · ищи звёздочки и лавки игр!";
    }

    window.WorldEngine.init({
      getMonthStatus,
      initialCollectedSecrets: collectedSecrets,
      getGuideTargetX: () => {
        const nextUn = getNextUnopenedMonth();
        if (nextUn === -1) return window.WorldEngine.FINALE_PLAZA.x;
        return window.WorldEngine.CHEST_XS[nextUn];
      },
      onOpenChest: handleOpenChest,
      onOpenFinale: handleOpenFinale,
      onInteract: handleInteract,
      onSecretCollected: (_cnt, _total, secretId) => {
        if (typeof secretId === "number") collectedSecrets.add(secretId);
        saveProgress();
        updateHud();
      },
      onKiss: () => {},
      onProximityChange: (target) => {
        nearTarget = target;
        // Синхронизируем текущий месяц только при ручной прогулке (чтобы автопроход мимо чужих сундуков не сбивал цель!)
        if (!window.WorldEngine.isAutoWalking()) {
          if (target && target.type === "chest") {
            navFocusMonth = target.monthIndex;
          } else if (target && target.type === "finale") {
            navFocusMonth = cfg.months.length;
          }
        }
        updateBottomAction();
      }
    });

    window.ModalsUI.init({
      getViewedSet: () => viewedMemories,
      markMemoryViewed: (key) => {
        viewedMemories.add(key);
        saveProgress();
      },
      onStateUpdate: () => {
        // Оставляем фокус на текущем месяце (не перекидываем внезапно назад на неоткрытый месяц!)
        updateHud();
      }
    });

    window.MiniGames.init();

    window.FinaleEngine.init({
      onExitToMap: () => updateHud()
    });

    document.getElementById("start-game-btn").addEventListener("click", () => {
      window.SoundEngine.startBgm();
      window.SoundEngine.sfxClick();
      gameStarted = true;
      document.getElementById("title-overlay").classList.add("hidden");
      document.getElementById("game-hud").classList.remove("hidden");
      window.WorldEngine.setInteractive(true);
      const nextUn = getNextUnopenedMonth();
      navFocusMonth = nextUn === -1 ? cfg.months.length : nextUn;
      updateHud();
    });

    // Кнопка «💋 ЧМОКНУТЬ»
    const kissBtn = document.getElementById("kiss-btn");
    kissBtn.addEventListener("click", () => {
      if (!gameStarted) return;
      kissBtn.classList.remove("kiss-pop");
      void kissBtn.offsetWidth;
      kissBtn.classList.add("kiss-pop");
      window.WorldEngine.triggerKiss();
    });

    // Кнопка «🎮 ИГРЫ»
    document.getElementById("minigames-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      window.MiniGames.openMenu();
    });

    document.getElementById("chapters-toggle-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      const drawer = document.getElementById("chapters-drawer");
      const collapsed = drawer.classList.toggle("collapsed");
      document.getElementById("chapters-chevron").textContent = collapsed ? "▸" : "▾";
    });

    const dayNightBtn = document.getElementById("daynight-toggle-btn");
    dayNightBtn.addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      const isNight = window.WorldEngine.toggleNightMode();
      dayNightBtn.textContent = isNight ? "🌙" : "☀️";
      dayNightBtn.classList.toggle("night-active", isNight);
    });

    const musicBtn = document.getElementById("music-toggle-btn");
    musicBtn.addEventListener("click", () => {
      const m = window.SoundEngine.toggleMute();
      musicBtn.textContent = m ? "🔇" : "🔊";
    });

    document.getElementById("map-help-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      window.ModalsUI.showInfoModal({
        title: "КАК ИГРАТЬ",
        text:
          "• Гуляй по карте свободно в любом порядке: WASD / стрелки, клик по карте или джойстик на телефоне.\n" +
          "• Нажимай «💋 ЧМОКНУТЬ» (или клавишу K), чтобы Денис и Оля поцеловались в облаке сердечек!\n" +
          "• На карте спрятаны интерактивчики: почтовый ящик, снеговик, хомячок Джунгарик (нажми — откроется его фото!), рыжий котик (нажми — включится видео!), колодец желаний, зайчик, уточки на озере, костёр, телескоп, Чебурашка с апельсинами, 6 секретных звёздочек и 4 лавки с мини-играми (включая Марио Карт!).\n" +
          "• Открывай 12 сундуков с фото, видео и аудиозаписями, а на зимней площади в конце ждёт финальный подарок!"
      });
    });

    document.getElementById("nav-prev-btn").addEventListener("click", () => {
      if (navFocusMonth <= 0) return;
      window.SoundEngine.sfxClick();
      navFocusMonth = Math.max(0, navFocusMonth - 1);
      updateBottomAction();
      window.WorldEngine.walkToMonth(navFocusMonth, false);
    });

    document.getElementById("nav-next-btn").addEventListener("click", () => {
      if (navFocusMonth >= cfg.months.length) return;
      window.SoundEngine.sfxClick();
      navFocusMonth = Math.min(cfg.months.length, navFocusMonth + 1);
      updateBottomAction();
      if (navFocusMonth >= cfg.months.length) {
        window.WorldEngine.walkToFinale(false);
      } else {
        window.WorldEngine.walkToMonth(navFocusMonth, false);
      }
    });

    document.getElementById("hud-main-action-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      if (nearTarget && nearTarget.type === "finale") {
        handleOpenFinale();
        return;
      }
      if (nearTarget && nearTarget.type === "chest") {
        handleOpenChest(nearTarget.monthIndex);
        return;
      }
      if (navFocusMonth >= cfg.months.length) {
        window.WorldEngine.walkToFinale(false);
      } else {
        window.WorldEngine.walkToMonth(navFocusMonth, false);
      }
    });

    window.addEventListener("keydown", (e) => {
      if (!gameStarted) return;
      const anyModal =
        !document.getElementById("calendar-modal").classList.contains("hidden") ||
        !document.getElementById("memory-modal").classList.contains("hidden") ||
        !document.getElementById("minigame-modal").classList.contains("hidden") ||
        !document.getElementById("info-modal").classList.contains("hidden");
      if (anyModal) return;

      if (e.code === "KeyK") {
        e.preventDefault();
        window.WorldEngine.triggerKiss();
      } else if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
        if (nearTarget) {
          e.preventDefault();
          if (nearTarget.type === "finale") handleOpenFinale();
          else if (nearTarget.type === "chest") handleOpenChest(nearTarget.monthIndex);
          else if (nearTarget.type === "interactive") handleInteract(nearTarget.interactive);
        }
      }
    });

    const worldCanvas = document.getElementById("world-canvas");
    worldCanvas.addEventListener("pointerdown", (e) => {
      if (!gameStarted) return;
      window.WorldEngine.handleWorldPointer(e.clientX, e.clientY, worldCanvas);
    });
    worldCanvas.addEventListener("pointermove", (e) => {
      if (!gameStarted || e.pointerType !== "mouse") return;
      window.WorldEngine.handleWorldHover(e.clientX, e.clientY, worldCanvas);
    });

    initMobileJoystick();

    const ctx = worldCanvas.getContext("2d");
    const gameScreenEl = document.getElementById("game-screen");
    const memModalEl = document.getElementById("memory-modal");
    const mgModalEl = document.getElementById("minigame-modal");
    const storiesModalEl = document.getElementById("stories-modal");
    const calModalEl = document.getElementById("calendar-modal");
    let paintedOnce = false;
    let lastTime = performance.now();

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const gameVisible = gameScreenEl.classList.contains("active");
      const heavyModalOpen =
        !memModalEl.classList.contains("hidden") ||
        !mgModalEl.classList.contains("hidden") ||
        !storiesModalEl.classList.contains("hidden") ||
        !calModalEl.classList.contains("hidden");

      if ((gameVisible && !heavyModalOpen) || !paintedOnce) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const tw = Math.round(vw * dpr);
        const th = Math.round(vh * dpr);
        if (worldCanvas.width !== tw || worldCanvas.height !== th) {
          worldCanvas.width = tw;
          worldCanvas.height = th;
        }

        window.WorldEngine.update(dt, vw, vh);

        ctx.save();
        ctx.scale(dpr, dpr);
        window.WorldEngine.drawWorld(ctx, vw, vh, now * 0.001);
        ctx.restore();
        paintedOnce = true;
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
