/* ==========================================================================
   3 ПИКСЕЛЬНЫЕ МИНИ-ИГРЫ + ЗВЁЗДНЫЙ ТЕЛЕСКОП
   1) «Лови какао и сердечки» (Зима)
   2) «Найди пару» (Весна)
   3) «Звёздный полёт» (Лето/Осень)
   Все отлично работают и на ПК (клавиатура/мышь), и на телефоне (тач)!
   ========================================================================== */

window.MiniGames = (function () {
  let activeGame = null;
  let rafId = null;
  let cleanupFns = [];

  const BEST_KEY = "pixel_year_minigames_best_v1";
  let bestScores = { cocoa: 0, memory: 999, flight: 0 };

  try {
    const saved = JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
    bestScores = Object.assign(bestScores, saved);
  } catch (_) {}

  function saveBest() {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(bestScores));
    } catch (_) {}
  }

  function stopCurrent() {
    cancelAnimationFrame(rafId);
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
    activeGame = null;
  }

  function closeModal() {
    stopCurrent();
    window.SoundEngine.sfxClick();
    document.getElementById("minigame-modal").classList.add("hidden");
  }

  function openMenu() {
    stopCurrent();
    document.getElementById("minigame-modal").classList.remove("hidden");
    document.getElementById("mg-title").textContent = "🎮 МИНИ-ИГРЫ";
    document.getElementById("mg-subtitle").textContent = "Выбери игру, чтобы повеселиться вдвоём!";
    document.getElementById("mg-score-bar").classList.add("hidden");

    const stage = document.getElementById("mg-stage");
    stage.innerHTML = `
      <div class="mg-menu-grid">
        <button class="mg-menu-card" data-play="cocoa">
          <span class="mg-menu-icon">☕</span>
          <strong>Лови какао и сердечки</strong>
          <small>Рекорд: ${bestScores.cocoa} очк.</small>
        </button>
        <button class="mg-menu-card" data-play="memory">
          <span class="mg-menu-icon">🌸</span>
          <strong>Найди пару</strong>
          <small>${bestScores.memory < 999 ? "Лучшее: " + bestScores.memory + " " + window.pluralRu(bestScores.memory, "ход", "хода", "ходов") : "Ещё не сыграно"}</small>
        </button>
        <button class="mg-menu-card" data-play="flight">
          <span class="mg-menu-icon">✨</span>
          <strong>Звёздный полёт</strong>
          <small>Рекорд: ${bestScores.flight} ${window.pluralRu(bestScores.flight, "звезда", "звезды", "звёзд")}</small>
        </button>
      </div>
    `;
    stage.querySelectorAll("[data-play]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.SoundEngine.sfxClick();
        openGame(btn.getAttribute("data-play"));
      });
    });
  }

  function openGame(type) {
    stopCurrent();
    activeGame = type;
    document.getElementById("minigame-modal").classList.remove("hidden");
    if (type === "cocoa") startCocoaGame();
    else if (type === "memory") startMemoryGame();
    else if (type === "flight") startFlightGame();
    else if (type === "telescope") startTelescopeView();
  }

  /* ========================================================================
     МИНИ-ИГРА 1: «ЛОВИ КАКАО И СЕРДЕЧКИ!»
     ======================================================================== */
  function startCocoaGame() {
    document.getElementById("mg-title").textContent = "☕ ЛОВИ КАКАО И СЕРДЕЧКИ";
    document.getElementById("mg-subtitle").textContent = "Двигай Дениса и Олю мышкой, пальцем или стрелками — лови вкусности и уворачивайся от сосулек!";
    const scoreBar = document.getElementById("mg-score-bar");
    scoreBar.classList.remove("hidden");

    const stage = document.getElementById("mg-stage");
    stage.innerHTML = `<canvas id="mg-canvas" width="420" height="380" class="mg-canvas"></canvas>`;
    const canvas = document.getElementById("mg-canvas");
    const ctx = canvas.getContext("2d");

    const W = canvas.width;
    const H = canvas.height;
    let playerX = W * 0.5;
    let targetX = null;
    let score = 0;
    let timeLeft = 28;
    let spawnTimer = 0;
    let finished = false;
    const items = [];
    const pops = [];
    const keys = {};

    const onKeyDown = (e) => { keys[e.code] = true; };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onBlur = () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    const handleMove = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      targetX = ((clientX - rect.left) / rect.width) * W;
    };
    const onPointerMove = (e) => {
      if (e.pointerType === "mouse" || e.buttons > 0) handleMove(e.clientX);
    };
    const onTouchMove = (e) => {
      e.preventDefault();
      if (e.touches[0]) handleMove(e.touches[0].clientX);
    };
    const onTouchStart = (e) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX);
    };
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", (e) => handleMove(e.clientX));
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });

    cleanupFns.push(() => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    });

    const TYPES = [
      { kind: "cocoa",  icon: "☕", pts: 10, weight: 40, speed: 125 },
      { kind: "heart",  icon: "♥",  pts: 15, weight: 32, speed: 145 },
      { kind: "star",   icon: "⭐", pts: 25, weight: 12, speed: 165 },
      { kind: "icicle", icon: "🧊", pts: -12, weight: 16, speed: 155 }
    ];

    function spawnItem() {
      const roll = Math.random() * 100;
      let acc = 0;
      let picked = TYPES[0];
      for (const t of TYPES) {
        acc += t.weight;
        if (roll <= acc) { picked = t; break; }
      }
      items.push({
        ...picked,
        x: 28 + Math.random() * (W - 56),
        y: -20,
        vy: picked.speed + Math.random() * 45
      });
    }

    let last = performance.now();
    function loop(now) {
      if (activeGame !== "cocoa") return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!finished) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          finished = true;
          if (score > bestScores.cocoa) {
            bestScores.cocoa = score;
            saveBest();
          }
          window.SoundEngine.sfxWin();
          showEndOverlay(stage, `Счёт: ${score}`, `Рекорд: ${bestScores.cocoa} · Уютного какао на двоих хватит на всю зиму! ☕♥`, () => openGame("cocoa"));
        }

        if (keys["ArrowLeft"] || keys["KeyA"]) { playerX -= 270 * dt; targetX = null; }
        if (keys["ArrowRight"] || keys["KeyD"]) { playerX += 270 * dt; targetX = null; }
        if (targetX !== null) {
          playerX += (targetX - playerX) * Math.min(1, dt * 14);
        }
        playerX = Math.max(46, Math.min(W - 46, playerX));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnItem();
          spawnTimer = 0.52;
        }

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += it.vy * dt;
          if (Math.abs(it.x - playerX) < 42 && it.y > H - 86 && it.y < H - 30) {
            score = Math.max(0, score + it.pts);
            pops.push({
              x: it.x,
              y: it.y,
              text: it.pts > 0 ? `+${it.pts}` : `${it.pts}`,
              color: it.pts > 0 ? "#ffd43b" : "#ff6b6b",
              life: 0.75
            });
            if (it.pts > 0) window.SoundEngine.sfxSparkle();
            else window.SoundEngine.sfxBonk();
            items.splice(i, 1);
            continue;
          }
          if (it.y > H + 30) items.splice(i, 1);
        }

        for (let i = pops.length - 1; i >= 0; i--) {
          pops[i].y -= 38 * dt;
          pops[i].life -= dt;
          if (pops[i].life <= 0) pops.splice(i, 1);
        }
      }

      scoreBar.innerHTML = `<span>Очки: <strong>${score}</strong></span><span>Время: <strong>${Math.ceil(timeLeft)}с</strong></span><span>Рекорд: <strong>${bestScores.cocoa}</strong></span>`;

      // Отрисовка
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#141d3b");
      grad.addColorStop(1, "#2a3f6e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Снежинки
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      for (let i = 0; i < 32; i++) {
        const sx = (i * 53 + now * 0.02) % W;
        const sy = (i * 37 + now * 0.06) % (H - 40);
        ctx.fillRect(sx, sy, 3, 3);
      }

      // Снежная земля
      ctx.fillStyle = "#dce7f5";
      ctx.fillRect(0, H - 36, W, 36);
      ctx.fillStyle = "#b8c9e0";
      ctx.fillRect(0, H - 36, W, 5);

      // Денис и Оля внизу
      const frame = Math.floor(now * 0.008) % 4;
      const himSp = window.PixelSprites.getCharacterSprite("him", "down", frame);
      const herSp = window.PixelSprites.getCharacterSprite("her", "down", frame);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(himSp, Math.round(playerX - 36), H - 84, 34, 51);
      ctx.drawImage(herSp, Math.round(playerX + 2), H - 84, 34, 51);

      // Падающие предметы
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const it of items) {
        if (it.kind === "heart") {
          const hs = window.PixelSprites.getHeartSprite("#ff4d6d", 3);
          ctx.drawImage(hs, Math.round(it.x - hs.width / 2), Math.round(it.y - hs.height / 2));
        } else {
          ctx.font = "26px sans-serif";
          ctx.fillText(it.icon, it.x, it.y);
        }
      }

      // Всплывающие очки
      ctx.font = "bold 20px 'EpilepsySans', monospace";
      for (const p of pops) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.75);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  /* ========================================================================
     МИНИ-ИГРА 2: «НАЙДИ ПАРУ» (MEMORY MATCH)
     ======================================================================== */
  function startMemoryGame() {
    document.getElementById("mg-title").textContent = "🌸 НАЙДИ ПАРУ";
    document.getElementById("mg-subtitle").textContent = "Открой все 6 романтичных пар за минимальное число ходов!";
    const scoreBar = document.getElementById("mg-score-bar");
    scoreBar.classList.remove("hidden");

    const icons = ["☕", "🌸", "🐱", "🎁", "💖", "⭐"];
    const deck = [...icons, ...icons]
      .map((icon, i) => ({ icon, id: i, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort);

    let first = null;
    let second = null;
    let lock = false;
    let moves = 0;
    let matched = 0;

    const stage = document.getElementById("mg-stage");
    stage.innerHTML = `<div class="mg-memory-grid" id="mg-memory-grid"></div>`;
    const grid = document.getElementById("mg-memory-grid");

    const updateBar = () => {
      const bestTxt = bestScores.memory < 999 ? `${bestScores.memory}` : "—";
      scoreBar.innerHTML = `<span>Ходы: <strong>${moves}</strong></span><span>Пары: <strong>${matched} / 6</strong></span><span>Лучшее: <strong>${bestTxt}</strong></span>`;
    };
    updateBar();

    deck.forEach((card) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mg-mem-card";
      btn.innerHTML = `<span class="mg-mem-back">♥</span><span class="mg-mem-front">${card.icon}</span>`;
      btn.addEventListener("click", () => {
        if (lock || btn.classList.contains("flipped") || btn.classList.contains("matched")) return;
        window.SoundEngine.sfxClick();
        btn.classList.add("flipped");
        if (!first) {
          first = { btn, card };
          return;
        }
        second = { btn, card };
        moves++;
        updateBar();
        lock = true;

        if (first.card.icon === second.card.icon) {
          matched++;
          window.SoundEngine.sfxSparkle();
          first.btn.classList.add("matched");
          second.btn.classList.add("matched");
          first = null;
          second = null;
          lock = false;
          updateBar();
          if (matched === 6) {
            if (moves < bestScores.memory) {
              bestScores.memory = moves;
              saveBest();
            }
            window.SoundEngine.sfxWin();
            setTimeout(() => {
              const mvWord = window.pluralRu(moves, "ход", "хода", "ходов");
              showEndOverlay(stage, `Победа за ${moves} ${mvWord}!`, `Идеальная пара — совсем как Оля и Денис ♥`, () => openGame("memory"));
            }, 420);
          }
        } else {
          setTimeout(() => {
            if (first) first.btn.classList.remove("flipped");
            if (second) second.btn.classList.remove("flipped");
            first = null;
            second = null;
            lock = false;
          }, 680);
        }
      });
      grid.appendChild(btn);
    });
  }

  /* ========================================================================
     МИНИ-ИГРА 3: «ЗВЁЗДНЫЙ ПОЛЁТ» (FLAPPY LOVE)
     ======================================================================== */
  function startFlightGame() {
    document.getElementById("mg-title").textContent = "✨ ЗВЁЗДНЫЙ ПОЛЁТ";
    document.getElementById("mg-subtitle").textContent = "Тапай по экрану или жми Пробел, чтобы лететь между тучками и собирать звёзды!";
    const scoreBar = document.getElementById("mg-score-bar");
    scoreBar.classList.remove("hidden");

    const stage = document.getElementById("mg-stage");
    stage.innerHTML = `<canvas id="mg-canvas" width="420" height="360" class="mg-canvas"></canvas>`;
    const canvas = document.getElementById("mg-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    let started = false;
    let dead = false;
    let py = H * 0.48;
    let vy = 0;
    let score = 0;
    let pipes = [];
    let spawnT = 0;

    function flap() {
      if (dead) return;
      if (!started) started = true;
      vy = -245;
      window.SoundEngine.sfxFlap();
    }

    const onKey = (e) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", onKey);
    canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });
    cleanupFns.push(() => window.removeEventListener("keydown", onKey));

    function spawnPipe() {
      const gap = 126;
      const topH = 44 + Math.random() * (H - gap - 108);
      pipes.push({
        x: W + 30,
        topH,
        gap,
        passed: false,
        starY: topH + gap * 0.5,
        starTaken: false
      });
    }

    let last = performance.now();
    function loop(now) {
      if (activeGame !== "flight") return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (started && !dead) {
        vy += 640 * dt;
        py += vy * dt;

        spawnT -= dt;
        if (spawnT <= 0) {
          spawnPipe();
          spawnT = 1.65;
        }

        for (let i = pipes.length - 1; i >= 0; i--) {
          const p = pipes[i];
          p.x -= 135 * dt;

          // Сбор звёздочки в центре проёма
          if (!p.starTaken && Math.hypot(p.x - 95, p.starY - py) < 34) {
            p.starTaken = true;
            score++;
            window.SoundEngine.sfxSparkle();
          }

          // Столкновение с тучками
          if (Math.abs(p.x - 95) < 26) {
            if (py - 14 < p.topH || py + 14 > p.topH + p.gap) {
              dead = true;
            }
          }
          if (p.x < -50) pipes.splice(i, 1);
        }

        if (py < 12 || py > H - 16) dead = true;

        if (dead) {
          if (score > bestScores.flight) {
            bestScores.flight = score;
            saveBest();
          }
          window.SoundEngine.sfxBonk();
          const msg = score >= 5
            ? "Вы долетели до самых ярких звёзд вдвоём! ⭐♥"
            : "Попробуй ещё разок — у вас точно получится! ✨";
          showEndOverlay(stage, `Собрано звёзд: ${score}`, `Рекорд: ${bestScores.flight} · ${msg}`, () => openGame("flight"));
        }
      }

      scoreBar.innerHTML = `<span>Звёзды: <strong>${score}</strong></span><span>Рекорд: <strong>${bestScores.flight}</strong></span>`;

      // Фон звёздного неба
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#0d122b");
      grad.addColorStop(1, "#2c2459");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 40; i++) {
        const sx = (i * 71 - now * 0.03) % W;
        const rx = sx < 0 ? sx + W : sx;
        const sy = (i * 43) % H;
        ctx.fillRect(rx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
      }

      // Препятствия — грозовые пиксельные колонны-тучки
      for (const p of pipes) {
        ctx.fillStyle = "#48547a";
        ctx.fillRect(p.x - 20, 0, 40, p.topH);
        ctx.fillRect(p.x - 20, p.topH + p.gap, 40, H - (p.topH + p.gap));
        ctx.strokeStyle = "#1c1820";
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x - 20, -2, 40, p.topH + 2);
        ctx.strokeRect(p.x - 20, p.topH + p.gap, 40, H);
        // Шапочки тучек
        ctx.fillStyle = "#6c7ba8";
        ctx.fillRect(p.x - 24, p.topH - 12, 48, 12);
        ctx.fillRect(p.x - 24, p.topH + p.gap, 48, 12);

        if (!p.starTaken) {
          const sp = window.PixelSprites.getStarSprite(3);
          ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.starY - sp.height / 2));
        }
      }

      // Облачко с Денисом и Олей
      const bob = started ? 0 : Math.sin(now * 0.005) * 6;
      const cy = py + bob;
      ctx.fillStyle = "#fff9db";
      ctx.fillRect(72, cy + 4, 46, 12);
      ctx.fillRect(78, cy, 34, 8);
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 2;
      ctx.strokeRect(72, cy + 4, 46, 12);

      const himSp = window.PixelSprites.getCharacterSprite("him", "right", 0);
      const herSp = window.PixelSprites.getCharacterSprite("her", "right", 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(himSp, 72, Math.round(cy - 28), 24, 36);
      ctx.drawImage(herSp, 92, Math.round(cy - 28), 24, 36);

      if (!started) {
        ctx.fillStyle = "rgba(12, 16, 36, 0.72)";
        ctx.fillRect(50, H / 2 + 52, W - 100, 42);
        ctx.fillStyle = "#ffd43b";
        ctx.font = "bold 18px 'EpilepsySans', monospace";
        ctx.textAlign = "center";
        ctx.fillText("ТАПНИ ИЛИ ПРОБЕЛ ДЛЯ СТАРТА!", W / 2, H / 2 + 78);
      }

      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  /* ========================================================================
     ТЕЛЕСКОП: ЗВЁЗДНОЕ СОЗВЕЗДИЕ «ОЛЯ ♥ ДЕНИС»
     ======================================================================== */
  function startTelescopeView() {
    const cfg = window.GAME_CONFIG;
    document.getElementById("mg-title").textContent = "🔭 ЗВЁЗДНОЕ НЕБО";
    document.getElementById("mg-subtitle").textContent = "Посмотри, какое созвездие сияет сегодня только для вас...";
    document.getElementById("mg-score-bar").classList.add("hidden");

    const stage = document.getElementById("mg-stage");
    stage.innerHTML = `<canvas id="mg-canvas" width="420" height="360" class="mg-canvas"></canvas>`;
    const canvas = document.getElementById("mg-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const heartPts = [];
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      heartPts.push({ x: W / 2 + hx * 6.5, y: H / 2 - 12 + hy * 6.5 });
    }

    function loop(now) {
      if (activeGame !== "telescope") return;
      const t = now * 0.002;
      ctx.fillStyle = "#070b1f";
      ctx.fillRect(0, 0, W, H);

      // Фоновые звёзды
      for (let i = 0; i < 70; i++) {
        const sx = (i * 83 + 17) % W;
        const sy = (i * 59 + 11) % H;
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t + i));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Линии созвездия
      ctx.strokeStyle = "rgba(255, 212, 59, 0.42)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      heartPts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();

      // Звёзды сердца
      heartPts.forEach((p, i) => {
        const r = 3 + Math.sin(t * 2 + i) * 1.3;
        ctx.fillStyle = "#fff3bf";
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Имена в центре созвездия (пиксельный шрифт)
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd43b";
      ctx.font = "bold 30px 'EpilepsySans', monospace";
      ctx.fillText(`${cfg.herName} ♥ ${cfg.himName}`, W / 2, H / 2 - 4);
      ctx.fillStyle = "#dbe4ff";
      ctx.font = "18px 'EpilepsySans', monospace";
      ctx.fillText("Созвездие нашей любви", W / 2, H - 30);

      // Круглая рамка окуляра телескопа
      ctx.strokeStyle = "#1c1820";
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 178, 0, Math.PI * 2);
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  function showEndOverlay(stage, heading, text, onReplay) {
    const ov = document.createElement("div");
    ov.className = "mg-end-overlay";
    ov.innerHTML = `
      <div class="mg-end-card pixel-window">
        <h4>${heading}</h4>
        <p>${text}</p>
        <div class="mg-end-btns">
          <button class="pixel-btn pixel-btn-yellow" id="mg-replay-btn">↻ ЕЩЁ РАЗ</button>
          <button class="pixel-btn pixel-btn-purple" id="mg-menu-back-btn">🎮 ДРУГИЕ ИГРЫ</button>
        </div>
      </div>
    `;
    stage.appendChild(ov);
    ov.querySelector("#mg-replay-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      onReplay();
    });
    ov.querySelector("#mg-menu-back-btn").addEventListener("click", () => {
      window.SoundEngine.sfxClick();
      openMenu();
    });
  }

  function init() {
    document.getElementById("mg-close-btn").addEventListener("click", closeModal);
    document.getElementById("minigame-modal").addEventListener("click", (e) => {
      if (e.target.id === "minigame-modal") closeModal();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("minigame-modal").classList.contains("hidden")) {
        closeModal();
      }
    });
  }

  return {
    init,
    openMenu,
    openGame,
    closeModal
  };
})();
