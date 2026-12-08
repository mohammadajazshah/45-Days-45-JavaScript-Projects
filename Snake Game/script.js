(() => {
  "use strict";

  // Game Configuration
  const GRID_SIZE = 20;
  const BASE_TICK_MS = 145;
  const MIN_TICK_MS = 58;
  const SPEED_STEP_MS = 3.5;
  const STORAGE_KEY = "snake_arcade_high_score_v1";

  const DIRS = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
  };

  const OPPOSITE_DIR = {
    UP: "DOWN",
    DOWN: "UP",
    LEFT: "RIGHT",
    RIGHT: "LEFT"
  };

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const currentScoreEl = document.getElementById("current-score");
  const highScoreEl = document.getElementById("high-score");
  const speedLevelEl = document.getElementById("speed-level");
  const scoreCardEl = currentScoreEl.closest(".stat-card");

  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const restartBtn = document.getElementById("restart-btn");

  const overlayEl = document.getElementById("overlay");
  const overlayBadgeEl = document.getElementById("overlay-badge");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayMessageEl = document.getElementById("overlay-message");
  const finalScoreLineEl = document.getElementById("final-score-line");
  const finalScoreValueEl = document.getElementById("final-score-value");
  const newBestPillEl = document.getElementById("new-best-pill");
  const overlayActionBtn = document.getElementById("overlay-action-btn");

  const dpadButtons = document.querySelectorAll(".dpad-btn");

  // Game State
  const state = {
    status: "IDLE", // "IDLE" | "RUNNING" | "PAUSED" | "GAME_OVER"
    snake: [],
    direction: "RIGHT",
    inputQueue: [],
    food: { x: 15, y: 10 },
    particles: [],
    score: 0,
    highScore: loadHighScore(),
    lastTickTime: 0,
    rafId: null
  };

  function loadHighScore() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = Number.parseInt(saved, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }

  function getTickInterval() {
    const reduced = Math.min(
      BASE_TICK_MS - MIN_TICK_MS,
      state.score * SPEED_STEP_MS
    );
    return BASE_TICK_MS - reduced;
  }

  function getSpeedMultiplier() {
    return (BASE_TICK_MS / getTickInterval()).toFixed(1);
  }

  function createInitialSnake() {
    const midY = Math.floor(GRID_SIZE / 2);
    return [
      { x: 6, y: midY },
      { x: 5, y: midY },
      { x: 4, y: midY }
    ];
  }

  function spawnFood() {
    const occupied = new Set(state.snake.map((seg) => `${seg.x},${seg.y}`));
    const freeCells = [];

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) {
          freeCells.push({ x, y });
        }
      }
    }

    if (freeCells.length === 0) {
      return null;
    }

    const idx = Math.floor(Math.random() * freeCells.length);
    return freeCells[idx];
  }

  function spawnEatParticles(gridX, gridY) {
    const cellSize = canvas.width / GRID_SIZE;
    const cx = (gridX + 0.5) * cellSize;
    const cy = (gridY + 0.5) * cellSize;

    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.35;
      const speed = 1.2 + Math.random() * 2.4;
      state.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.04 + Math.random() * 0.025,
        color: i % 2 === 0 ? "#fb7185" : "#fbbf24"
      });
    }
  }

  function resetGameState() {
    state.snake = createInitialSnake();
    state.direction = "RIGHT";
    state.inputQueue = [];
    state.particles = [];
    state.score = 0;
    state.food = spawnFood();
    state.lastTickTime = performance.now();
    updateHud();
  }

  function startGame() {
    resetGameState();
    state.status = "RUNNING";
    hideOverlay();
    syncButtons();
    ensureLoopRunning();
  }

  function togglePause() {
    if (state.status === "RUNNING") {
      state.status = "PAUSED";
      showOverlay({
        mode: "paused",
        title: "Game Paused",
        message: "Take a breather. Press Resume or Space to keep going.",
        actionText: "Resume"
      });
      syncButtons();
    } else if (state.status === "PAUSED") {
      state.status = "RUNNING";
      state.lastTickTime = performance.now();
      hideOverlay();
      syncButtons();
      ensureLoopRunning();
    }
  }

  function triggerGameOver(isVictory = false) {
    state.status = "GAME_OVER";
    const beatBest = state.score > 0 && state.score >= state.highScore;

    finalScoreValueEl.textContent = String(state.score);
    finalScoreLineEl.classList.remove("hidden");
    newBestPillEl.classList.toggle("hidden", !beatBest);

    showOverlay({
      mode: "gameover",
      title: isVictory ? "Board Cleared!" : "Game Over",
      message: isVictory
        ? "Incredible run! You filled the entire grid."
        : "You collided with a boundary or your own tail.",
      actionText: "Play Again"
    });

    syncButtons();
  }

  function showOverlay({ mode, title, message, actionText }) {
    overlayBadgeEl.className = "overlay-badge";
    if (mode === "gameover") {
      overlayBadgeEl.classList.add("gameover");
      overlayBadgeEl.innerHTML = '<i class="fa-solid fa-skull-crossbones"></i>';
    } else if (mode === "paused") {
      overlayBadgeEl.classList.add("paused");
      overlayBadgeEl.innerHTML = '<i class="fa-solid fa-pause"></i>';
    } else {
      overlayBadgeEl.innerHTML = '<i class="fa-solid fa-gamepad"></i>';
    }

    overlayTitleEl.textContent = title;
    overlayMessageEl.textContent = message;
    overlayActionBtn.querySelector("span").textContent = actionText;
    overlayEl.classList.remove("hidden");
  }

  function hideOverlay() {
    overlayEl.classList.add("hidden");
  }

  function syncButtons() {
    const isRunning = state.status === "RUNNING";
    const isPaused = state.status === "PAUSED";

    startBtn.disabled = isRunning || isPaused;
    pauseBtn.disabled = !isRunning && !isPaused;

    const pauseIcon = pauseBtn.querySelector("i");
    const pauseLabel = pauseBtn.querySelector("span");
    if (isPaused) {
      pauseIcon.className = "fa-solid fa-play";
      pauseLabel.textContent = "Resume";
    } else {
      pauseIcon.className = "fa-solid fa-pause";
      pauseLabel.textContent = "Pause";
    }
  }

  function updateHud() {
    currentScoreEl.textContent = String(state.score);
    highScoreEl.textContent = String(state.highScore);
    speedLevelEl.textContent = `${getSpeedMultiplier()}x`;
  }

  function pulseScoreCard() {
    scoreCardEl.classList.remove("pulse");
    void scoreCardEl.offsetWidth;
    scoreCardEl.classList.add("pulse");
  }

  // Queue up to 2 buffered turns so rapid key presses never cause accidental 180° self-hits
  function queueDirection(nextDir) {
    if (!DIRS[nextDir]) return;
    if (state.status !== "RUNNING") return;

    const lastPlannedDir =
      state.inputQueue.length > 0
        ? state.inputQueue[state.inputQueue.length - 1]
        : state.direction;

    if (nextDir === lastPlannedDir || OPPOSITE_DIR[nextDir] === lastPlannedDir) {
      return;
    }

    if (state.inputQueue.length < 2) {
      state.inputQueue.push(nextDir);
    }
  }

  function stepSimulation() {
    if (state.inputQueue.length > 0) {
      state.direction = state.inputQueue.shift();
    }

    const offset = DIRS[state.direction];
    const head = state.snake[0];
    const nextHead = {
      x: head.x + offset.x,
      y: head.y + offset.y
    };

    // Wall collision check
    if (
      nextHead.x < 0 ||
      nextHead.x >= GRID_SIZE ||
      nextHead.y < 0 ||
      nextHead.y >= GRID_SIZE
    ) {
      triggerGameOver(false);
      return;
    }

    const willEat =
      state.food !== null &&
      nextHead.x === state.food.x &&
      nextHead.y === state.food.y;

    // If not eating, tail vacates its cell this tick
    const bodyToCheck = willEat
      ? state.snake
      : state.snake.slice(0, state.snake.length - 1);

    const hitSelf = bodyToCheck.some(
      (seg) => seg.x === nextHead.x && seg.y === nextHead.y
    );

    if (hitSelf) {
      triggerGameOver(false);
      return;
    }

    state.snake.unshift(nextHead);

    if (willEat) {
      spawnEatParticles(state.food.x, state.food.y);
      state.score += 1;

      if (state.score > state.highScore) {
        state.highScore = state.score;
        saveHighScore(state.highScore);
      }

      updateHud();
      pulseScoreCard();

      const nextFood = spawnFood();
      if (!nextFood) {
        state.food = null;
        triggerGameOver(true);
        return;
      }
      state.food = nextFood;
    } else {
      state.snake.pop();
    }
  }

  function updateParticles() {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= p.decay;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }
  }

  function drawGrid(cellSize) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.055)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let i = 1; i < GRID_SIZE; i++) {
      const pos = Math.round(i * cellSize) + 0.5;
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, canvas.height);
      ctx.moveTo(0, pos);
      ctx.lineTo(canvas.width, pos);
    }
    ctx.stroke();
  }

  function drawFood(cellSize, now) {
    if (!state.food) return;

    const pulse = 0.86 + Math.sin(now / 150) * 0.1;
    const centerX = (state.food.x + 0.5) * cellSize;
    const centerY = (state.food.y + 0.5) * cellSize;
    const radius = cellSize * 0.38 * pulse;

    ctx.save();
    ctx.shadowColor = "rgba(244, 63, 94, 0.65)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Small highlight dot
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(
      centerX - radius * 0.28,
      centerY - radius * 0.28,
      radius * 0.22,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  function drawRoundedRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawSnake(cellSize) {
    const pad = Math.max(1.5, cellSize * 0.08);

    for (let i = state.snake.length - 1; i >= 0; i--) {
      const seg = state.snake[i];
      const isHead = i === 0;
      const ratio = 1 - (i / Math.max(state.snake.length, 1)) * 0.45;

      const x = seg.x * cellSize + pad;
      const y = seg.y * cellSize + pad;
      const size = cellSize - pad * 2;

      ctx.save();
      if (isHead) {
        ctx.fillStyle = "#34d399";
        ctx.shadowColor = "rgba(16, 185, 129, 0.5)";
        ctx.shadowBlur = 12;
      } else {
        const green = Math.round(155 + 30 * ratio);
        ctx.fillStyle = `rgb(16, ${green}, 129)`;
      }

      drawRoundedRect(x, y, size, size, isHead ? size * 0.35 : size * 0.25);
      ctx.fill();
      ctx.restore();

      if (isHead) {
        drawEyes(seg, cellSize);
      }
    }
  }

  function drawEyes(headSeg, cellSize) {
    const cx = (headSeg.x + 0.5) * cellSize;
    const cy = (headSeg.y + 0.5) * cellSize;
    const dir = DIRS[state.direction];
    const perpX = -dir.y;
    const perpY = dir.x;

    const eyeOffsetForward = cellSize * 0.16;
    const eyeSpread = cellSize * 0.17;
    const eyeRadius = Math.max(2, cellSize * 0.085);

    const eyes = [
      {
        x: cx + dir.x * eyeOffsetForward + perpX * eyeSpread,
        y: cy + dir.y * eyeOffsetForward + perpY * eyeSpread
      },
      {
        x: cx + dir.x * eyeOffsetForward - perpX * eyeSpread,
        y: cy + dir.y * eyeOffsetForward - perpY * eyeSpread
      }
    ];

    ctx.fillStyle = "#062016";
    for (const eye of eyes) {
      ctx.beginPath();
      ctx.arc(eye.x, eye.y, eyeRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render(now) {
    const cellSize = canvas.width / GRID_SIZE;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawGrid(cellSize);
    drawFood(cellSize, now);
    drawSnake(cellSize);
    drawParticles();
  }

  function gameLoop(now) {
    if (state.status === "RUNNING") {
      const elapsed = now - state.lastTickTime;
      const tickInterval = getTickInterval();

      if (elapsed >= tickInterval) {
        // Carry over remainder for consistent cadence without drift
        state.lastTickTime = now - (elapsed % tickInterval);
        stepSimulation();
      }
    }

    updateParticles();
    render(now);

    if (state.status === "RUNNING" || state.particles.length > 0) {
      state.rafId = requestAnimationFrame(gameLoop);
    } else {
      state.rafId = null;
    }
  }

  function ensureLoopRunning() {
    if (state.rafId === null) {
      state.lastTickTime = performance.now();
      state.rafId = requestAnimationFrame(gameLoop);
    }
  }

  // Event Listeners
  startBtn.addEventListener("click", startGame);
  overlayActionBtn.addEventListener("click", () => {
    if (state.status === "PAUSED") {
      togglePause();
    } else {
      startGame();
    }
  });
  pauseBtn.addEventListener("click", togglePause);
  restartBtn.addEventListener("click", startGame);

  dpadButtons.forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      queueDirection(btn.dataset.dir);
    });
  });

  window.addEventListener("keydown", (e) => {
    const key = e.key;

    if (
      key === "ArrowUp" ||
      key === "ArrowDown" ||
      key === "ArrowLeft" ||
      key === "ArrowRight" ||
      key === " "
    ) {
      e.preventDefault();
    }

    switch (key) {
      case "ArrowUp":
      case "w":
      case "W":
        queueDirection("UP");
        break;
      case "ArrowDown":
      case "s":
      case "S":
        queueDirection("DOWN");
        break;
      case "ArrowLeft":
      case "a":
      case "A":
        queueDirection("LEFT");
        break;
      case "ArrowRight":
      case "d":
      case "D":
        queueDirection("RIGHT");
        break;
      case " ":
        if (state.status === "RUNNING" || state.status === "PAUSED") {
          togglePause();
        } else if (state.status === "IDLE" || state.status === "GAME_OVER") {
          startGame();
        }
        break;
      case "r":
      case "R":
        startGame();
        break;
    }
  });

  // Initial board setup
  resetGameState();
  syncButtons();
  render(performance.now());
})();