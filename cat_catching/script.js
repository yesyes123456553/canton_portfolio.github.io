
(() => {
  "use strict";

  // ELEMENTS
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");

  const menu = document.getElementById("menu");
  const gameover = document.getElementById("gameover");
  const hud = document.getElementById("hud");
  const pauseScreen = document.getElementById("pauseScreen");

  const playBtn = document.getElementById("playBtn");
  const replayBtn = document.getElementById("replayBtn");
  const menuBtn = document.getElementById("menuBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const musicBtn = document.getElementById("musicBtn");
  const kittyPreview = document.getElementById("kittyPreview");
  const kittyPreviewName = document.getElementById("kittyPreviewName");

  const scorePill = document.getElementById("scorePill");
  const timerPill = document.getElementById("timerPill");
  const livesPill = document.getElementById("livesPill");
  const comboEl = document.getElementById("combo");
  const winFlash = document.getElementById("winFlash");

  const finalScoreEl = document.getElementById("finalScore");
  const bestScoreEl = document.getElementById("bestScore");
  const bestScore2El = document.getElementById("bestScore2");
  const resultTitle = document.getElementById("resultTitle");
  const resultSubtitle = document.getElementById("resultSubtitle");

  // GAME SETTINGS
  const GAME_DURATION = 60;
  const MAX_LIVES = 5;
  const START_LIVES = 3;
  const MAX_TIME = 120;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = 1;

  let mode = "menu";
  let score = 0;
  let lives = START_LIVES;
  let combo = 0;

  let best = 0;
  let timeLeft = GAME_DURATION;
  let elapsed = 0;
  let spawnTimer = 0;
  let shake = 0;
  let gameOverDelay = null;

  let items = [];
  let particles = [];
  let floatingTexts = [];
  let backgroundClouds = [];

  let pointerX = W / 2;
  let pointerActive = false;

  const keys = {
    left: false,
    right: false
  };

  // CAT COLORS
  let selectedCatColor = "orange";

  const catColors = {
    black: {
      main: "#343434",
      dark: "#171717",
      light: "#626262",
      ear: "#d88b9b",
      stripe: "#111111"
    },
    white: {
      main: "#fff7e9",
      dark: "#d9d0c3",
      light: "#ffffff",
      ear: "#f3a4ad",
      stripe: "#c9bfb2"
    },
    orange: {
      main: "#ed913b",
      dark: "#b96825",
      light: "#ffb45e",
      ear: "#f5a2a0",
      stripe: "#b96825"
    },
    grey: {
      main: "#9299a3",
      dark: "#626a75",
      light: "#b9c0c9",
      ear: "#d99ba8",
      stripe: "#626a75"
    }
  };

  const cat = {
    x: W / 2,
    y: H - 140,
    r: 40,
    squash: 0,
    blink: 0,
    blinkTimer: 2.5
  };

  // AUDIO SETTINGS
  let audioContext = null;
  let soundEnabled = true;
  let musicTimer = null;
  let musicNoteIndex = 0;

  const MUSIC_VOLUME = 0.24;

  const melody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 783.99, 698.46,
    523.25, 659.25, 880.00, 783.99,
    698.46, 659.25, 587.33, 523.25
  ];

  const bassNotes = [
    130.81, 130.81, 164.81, 164.81,
    174.61, 174.61, 146.83, 146.83
  ];

  try {
    best = Number(localStorage.getItem("cloudkitty_best")) || 0;
  } catch (error) {
    best = 0;
  }

  const random = (min, max) =>
    Math.random() * (max - min) + min;

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

  // INITIALIZE AUDIO
  function initAudio() {
    if (!audioContext) {
      try {
        audioContext = new (
          window.AudioContext || window.webkitAudioContext
        )();
      } catch (error) {
        console.warn("Audio is not supported in this browser.");
        return;
      }
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  // SOUND EFFECTS
  function beep(
    frequency,
    duration = 0.12,
    type = "sine",
    volume = 0.045
  ) {
    if (!soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      volume,
      audioContext.currentTime + 0.015
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration + 0.03);
  }

  // PLAY ONE MUSIC NOTE
  function playMusicNote(frequency, duration, volume, type) {
    if (!audioContext || !soundEnabled) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
      frequency,
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(
      volume,
      audioContext.currentTime + 0.025
    );
    gain.gain.setValueAtTime(
      volume,
      audioContext.currentTime + duration * 0.65
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration + 0.02);
  }

  // BACKGROUND MUSIC
  function playBackgroundMusic() {
    stopBackgroundMusic();

    if (!soundEnabled || (mode !== "playing" && mode !== "menu")) return;

    initAudio();

    if (!audioContext) return;

    musicNoteIndex = 0;

    function playNextNote() {
      if (
        !soundEnabled ||
        (mode !== "playing" && mode !== "menu") ||
        !audioContext
      ) {
        stopBackgroundMusic();
        return;
      }

      if (audioContext.state === "suspended") {
        audioContext.resume();
      }

      const note = melody[musicNoteIndex % melody.length];
      const bass = bassNotes[
        musicNoteIndex % bassNotes.length
      ];

      // Main melody
      playMusicNote(note, 0.28, MUSIC_VOLUME, "triangle");

      // Soft bass accompaniment
      playMusicNote(bass, 0.30, 0.10, "sine");

      musicNoteIndex++;

      musicTimer = setTimeout(playNextNote, 300);
    }

    playNextNote();
  }

  function stopBackgroundMusic() {
    if (musicTimer !== null) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  function updateMusicButton() {
    musicBtn.textContent = soundEnabled
      ? "🎵 Music: On"
      : "🔇 Music: Off";

    musicBtn.classList.toggle("off", !soundEnabled);
    musicBtn.setAttribute("aria-pressed", String(soundEnabled));
  }

  musicBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    updateMusicButton();

    if (soundEnabled) {
      initAudio();

      if (mode === "playing" || mode === "menu") {
        playBackgroundMusic();
      }

      beep(660, 0.12);
    } else {
      stopBackgroundMusic();
    }
  });

  // CAT COLOR SELECTION
  const colorButtons = document.querySelectorAll(".color-choice");

  colorButtons.forEach(button => {
    button.addEventListener("click", () => {
      const color = button.dataset.color;
      if (!catColors[color]) return;

      selectedCatColor = color;

      colorButtons.forEach(btn => {
        btn.classList.remove("selected");
        btn.setAttribute("aria-pressed", "false");
      });

      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
      kittyPreview.dataset.color = color;
      kittyPreviewName.textContent = color;
      kittyPreview.setAttribute(
        "aria-label",
        `${color} kitty ready to catch treats`
      );

      initAudio();
      if (soundEnabled) {
        playBackgroundMusic();
      }
      beep(660, 0.1);
    });
  });

  // CANVAS SIZE
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    cat.r = clamp(W * 0.095, 26, 46);
    cat.y = H - clamp(H * 0.22, 108, 150);
    cat.x = clamp(cat.x, cat.r, W - cat.r);

    createBackgroundClouds();
  }

  function createBackgroundClouds() {
    backgroundClouds = [];

    const amount = Math.round(W / 170) + 3;

    for (let i = 0; i < amount; i++) {
      backgroundClouds.push({
        x: random(-100, W + 100),
        y: random(0, H * 0.72),
        size: random(0.45, 1.25),
        speed: random(5, 16),
        opacity: random(0.25, 0.65)
      });
    }
  }

  // PARTICLES
  function createBurst(x, y, color, amount = 12) {
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = random(50, 230);

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        life: random(0.4, 0.85),
        maxLife: 0.85,
        radius: random(2, 5),
        color
      });
    }
  }

  function showText(x, y, message, color) {
    floatingTexts.push({
      x,
      y,
      message,
      color,
      vy: -70,
      life: 0.9,
      maxLife: 0.9
    });
  }

  function celebrate(message) {
    winFlash.textContent = message;
    winFlash.classList.remove("show");
    void winFlash.offsetWidth;
    winFlash.classList.add("show");
  }

  // SPAWN ITEMS
  function spawnItem() {
    const cloudChance = Math.min(55, 12 + elapsed * 0.75);

    const choices = [
      ["fish", 60],
      ["star", 15],
      ["heart", 9],
      ["clock", 8],
      ["cloud", cloudChance]
    ];

    const total = choices.reduce(
      (sum, item) => sum + item[1],
      0
    );

    let roll = Math.random() * total;
    let type = "fish";

    for (const choice of choices) {
      if (roll < choice[1]) {
        type = choice[0];
        break;
      }

      roll -= choice[1];
    }

    const radius =
      type === "cloud" ? 23 :
      type === "star" ? 17 :
      type === "clock" ? 17 : 18;

    const speed = 125 + Math.min(185, elapsed * 2.1);

    items.push({
      type,
      x: random(radius + 15, W - radius - 15),
      y: -45,
      radius,
      vy: speed * random(0.85, 1.2),
      vx: random(-25, 25),
      rotation: random(0, Math.PI * 2),
      spin: random(-1.8, 1.8)
    });
  }

  // DRAW BACKGROUND CLOUDS
  function drawBackgroundCloud(x, y, size, opacity) {
    ctx.fillStyle = `rgba(255,255,255,${opacity})`;
    ctx.beginPath();

    ctx.arc(x - size * 34, y + size * 8, size * 26, 0, Math.PI * 2);
    ctx.arc(x, y - size * 8, size * 34, 0, Math.PI * 2);
    ctx.arc(x + size * 34, y + size * 6, size * 28, 0, Math.PI * 2);
    ctx.arc(x + size * 2, y + size * 18, size * 26, 0, Math.PI * 2);

    ctx.fill();
  }

  // DRAW FISH
  function drawFish(x, y, r, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    ctx.fillStyle = "#ff8fa3";
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0);
    ctx.lineTo(-r * 1.5, -r * 0.72);
    ctx.quadraticCurveTo(-r * 1.15, 0, -r * 1.5, r * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.02, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#4a3550";
    ctx.beginPath();
    ctx.arc(r * 0.5, -r * 0.16, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // DRAW STAR
  function drawStar(x, y, r, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    ctx.fillStyle = "#ffd76e";
    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? r : r * 0.45;
      const angle = i * Math.PI / 5 - Math.PI / 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;

      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // DRAW HEART
  function drawHeart(x, y, size) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#ff8fb1";
    ctx.beginPath();
    ctx.moveTo(0, size * 0.78);
    ctx.bezierCurveTo(
      -size * 1.28, -size * 0.1,
      -size * 0.62, -size * 1.02,
      0, -size * 0.4
    );
    ctx.bezierCurveTo(
      size * 0.62, -size * 1.02,
      size * 1.28, -size * 0.1,
      0, size * 0.78
    );
    ctx.fill();

    ctx.restore();
  }

  // DRAW BONUS CLOCK
  function drawClock(x, y, r, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation * 0.25);

    ctx.fillStyle = "#fff2b8";
    ctx.strokeStyle = "#d99b36";
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#8c672e";
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r * 0.43);
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.34, r * 0.18);
    ctx.stroke();

    ctx.fillStyle = "#d99b36";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // DRAW DARK RAIN CLOUD
  function drawRainCloud(x, y, r) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#596477";
    ctx.beginPath();

    ctx.arc(-r * 0.55, r * 0.08, r * 0.5, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.24, r * 0.66, 0, Math.PI * 2);
    ctx.arc(r * 0.6, r * 0.06, r * 0.52, 0, Math.PI * 2);
    ctx.arc(0, r * 0.26, r * 0.56, 0, Math.PI * 2);

    ctx.fill();

    ctx.fillStyle = "#6f9bc9";

    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(
        i * r * 0.55,
        r * 0.92 + (i === 0 ? r * 0.16 : 0),
        r * 0.09,
        r * 0.16,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.fillStyle = "#f4f4f4";
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.12, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.12, r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#303b4b";
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.arc(0, r * 0.3, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.restore();
  }

  // DRAW CAT
  function drawCat() {
    const r = cat.r;
    const colors = catColors[selectedCatColor];
    const bob = Math.sin(elapsed * 4) * 3;

    ctx.save();
    ctx.translate(cat.x, cat.y + bob);
    ctx.scale(1 + cat.squash * 0.4, 1 - cat.squash * 0.35);

    // EARS
    ctx.fillStyle = colors.dark;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.86, -r * 0.38);
      ctx.lineTo(side * r * 0.56, -r * 1.22);
      ctx.lineTo(side * r * 0.14, -r * 0.82);
      ctx.closePath();
      ctx.fill();
    }

    // INNER EARS
    ctx.fillStyle = colors.ear;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.72, -r * 0.5);
      ctx.lineTo(side * r * 0.55, -r * 1.0);
      ctx.lineTo(side * r * 0.31, -r * 0.77);
      ctx.closePath();
      ctx.fill();
    }

    // HEAD
    ctx.fillStyle = colors.main;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // FOREHEAD STRIPES
    ctx.strokeStyle = colors.stripe;
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.lineCap = "round";

    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.18, -r * 0.83);
      ctx.lineTo(i * r * 0.18, -r * 0.62);
      ctx.stroke();
    }

    // CHEEKS
    ctx.fillStyle = "rgba(255,145,150,.55)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.62, r * 0.22, r * 0.22, r * 0.15, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.62, r * 0.22, r * 0.22, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // EYES
    const eyeY = -r * 0.05;

    if (cat.blink > 0) {
      ctx.strokeStyle = "#49352e";
      ctx.lineWidth = Math.max(2, r * 0.1);

      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(
          side * r * 0.36,
          eyeY + r * 0.05,
          r * 0.16,
          Math.PI * 1.15,
          Math.PI * 1.85
        );
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#49352e";

      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(
          side * r * 0.36,
          eyeY,
          r * 0.15,
          r * 0.19,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(
          side * r * 0.36 + r * 0.06,
          eyeY - r * 0.08,
          r * 0.055,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#49352e";
      }
    }

    // NOSE
    ctx.fillStyle = "#d96d78";
    ctx.beginPath();
    ctx.moveTo(-r * 0.085, r * 0.2);
    ctx.lineTo(r * 0.085, r * 0.2);
    ctx.lineTo(0, r * 0.32);
    ctx.closePath();
    ctx.fill();

    // MOUTH
    ctx.strokeStyle = "#49352e";
    ctx.lineWidth = Math.max(1.5, r * 0.06);

    ctx.beginPath();
    ctx.arc(-r * 0.13, r * 0.36, r * 0.13, 0, Math.PI * 0.95);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(r * 0.13, r * 0.36, r * 0.13, Math.PI * 0.05, Math.PI);
    ctx.stroke();

    // WHISKERS
    ctx.strokeStyle = "rgba(90,65,50,.55)";
    ctx.lineWidth = Math.max(1.2, r * 0.045);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.62, r * 0.1 + i * r * 0.16);
        ctx.lineTo(side * r * 1.16, r * 0.0 + i * r * 0.26);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // DRAW BASKET
  function basketY() {
    return cat.y + cat.r * 0.95;
  }

  function drawBasket() {
    const x = cat.x;
    const y = basketY() + Math.sin(elapsed * 4) * 3;
    const w = cat.r * 0.98;
    const h = cat.r * 0.6;

    ctx.fillStyle = "#d89a52";
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x - w * 0.74, y + h * 1.15);
    ctx.quadraticCurveTo(x, y + h * 1.5, x + w * 0.74, y + h * 1.15);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(120,75,35,.4)";
    ctx.lineWidth = Math.max(2, cat.r * 0.06);

    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * w * 0.5, y + h * 0.12);
      ctx.lineTo(x + i * w * 0.42, y + h * 1.02);
      ctx.stroke();
    }

    ctx.fillStyle = "#edb76f";
    ctx.beginPath();
    ctx.ellipse(x, y, w, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // HUD
  function updateHUD() {
    scorePill.textContent = "⭐ " + score;
    timerPill.textContent = "⏱ " + Math.ceil(timeLeft) + "s";

    let hearts = "";

    for (let i = 0; i < MAX_LIVES; i++) {
      hearts += i < lives ? "💗" : "🤍";
    }

    livesPill.textContent = hearts;

    const multiplier = Math.min(5, 1 + Math.floor(combo / 4));

    if (combo >= 4 && mode === "playing") {
      comboEl.textContent = "COMBO ×" + multiplier + " ✨";
      comboEl.classList.add("show");
    } else {
      comboEl.classList.remove("show");
    }
  }

  function updateBest() {
    bestScoreEl.textContent = best;
    bestScore2El.textContent = best;
  }

  // COLLISION
  function basketHit(item) {
    const halfWidth = cat.r + item.radius * 0.45;
    const top = basketY() - cat.r * 0.4;
    const bottom = basketY() + cat.r * 0.95;

    return (
      item.y > top &&
      item.y < bottom &&
      Math.abs(item.x - cat.x) < halfWidth
    );
  }

  // CATCH ITEMS
  function catchItem(item) {
    cat.squash = 0.22;

    const x = cat.x;
    const y = basketY() - cat.r * 0.2;

    if (item.type === "cloud") {
      lives--;
      combo = 0;
      shake = 16;

      createBurst(x, y, "#68768c", 16);
      showText(x, y - 25, "OUCH!", "#46566c");

      beep(180, 0.2, "sawtooth");

      if (lives <= 0) {
        updateHUD();
        endGame(false, "clouds");
        return;
      }
    } else {
      combo++;

      const multiplier = Math.min(5, 1 + Math.floor(combo / 4));
      let points = 0;

      if (item.type === "fish") {
        points = 10;
        createBurst(x, y, "#ff9ab0", 10);
        beep(660);
      }

      if (item.type === "star") {
        points = 30;
        createBurst(x, y, "#ffd76e", 16);
        celebrate("SUPER STAR! ⭐");
        beep(880);
        beep(1170);
      }

      if (item.type === "heart") {
        points = 5;

        if (lives < MAX_LIVES) {
          lives++;
          showText(x, y - 25, "+1 LIFE!", "#e76d96");
        } else {
          showText(x, y - 25, "FULL HEALTH!", "#e76d96");
        }

        createBurst(x, y, "#ff8fb1", 12);
        beep(1046);
      }

      if (item.type === "clock") {
        points = 20;
        timeLeft = Math.min(MAX_TIME, timeLeft + 10);
        showText(x, y - 25, "+10 SECONDS!", "#b87920");
        createBurst(x, y, "#ffd76e", 16);
        celebrate("+10 SECONDS! ⏰");
        beep(880);
        beep(1170);
      }

      points *= multiplier;
      score += points;

      showText(
        item.x,
        item.y - 10,
        "+" + points,
        item.type === "star" ? "#d58a22" : "#e76d96"
      );

      if (combo === 16) {
        celebrate("COMBO MASTER! ✨");
      }
    }

    updateHUD();
  }

  // PAUSE GAME
  function pauseGame() {
    if (mode !== "playing") return;

    mode = "paused";

    keys.left = false;
    keys.right = false;
    pointerActive = false;

    stopBackgroundMusic();

    pauseScreen.classList.add("show");
    pauseBtn.textContent = "▶ Resume";

    updateHUD();
  }

  // RESUME GAME
  function resumeGame() {
    if (mode !== "paused") return;

    initAudio();

    mode = "playing";

    pauseScreen.classList.remove("show");
    pauseBtn.textContent = "⏸ Pause";

    if (soundEnabled) {
      playBackgroundMusic();
    }

    lastTime = performance.now();
    updateHUD();
  }

  // END GAME
  function endGame(won, reason) {
    if (mode !== "playing") return;

    mode = "over";

    pointerActive = false;
    keys.left = false;
    keys.right = false;

    stopBackgroundMusic();

    pauseScreen.classList.remove("show");
    pauseBtn.style.display = "none";

    combo = 0;
    comboEl.classList.remove("show");

    shake = 20;

    createBurst(
      cat.x,
      cat.y,
      won ? "#ffd76e" : "#9ba8bb",
      28
    );

    if (score > best) {
      best = score;

      try {
        localStorage.setItem("cloudkitty_best", String(best));
      } catch (error) {
        // Ignore storage errors.
      }
    }

    if (won) {
      resultTitle.textContent = "🎉 You Win!";
      resultSubtitle.textContent = "You did it! Great catching!";
      celebrate("TIME'S UP! YOU WIN! 🎉");

      beep(880);
      beep(1046);
      beep(1318);

      gameover.classList.remove("lose");
      gameover.classList.add("win");
    } else {
      resultTitle.textContent = "😿 Game Over!";
      resultSubtitle.textContent =
        reason === "time" ? "Time is up!" : "The rain clouds got you!";

      beep(220, 0.25, "sawtooth");

      gameover.classList.remove("win");
      gameover.classList.add("lose");
    }

    clearTimeout(gameOverDelay);

    gameOverDelay = setTimeout(() => {
      finalScoreEl.textContent = score;
      updateBest();

      hud.classList.remove("show");
      gameover.classList.add("show");
    }, 550);
  }

  // START GAME
  function startGame() {
    clearTimeout(gameOverDelay);
    initAudio();

    mode = "playing";

    score = 0;
    lives = START_LIVES;
    combo = 0;

    timeLeft = GAME_DURATION;
    elapsed = 0;
    spawnTimer = 0.4;
    shake = 0;

    items = [];
    particles = [];
    floatingTexts = [];

    pointerActive = false;
    keys.left = false;
    keys.right = false;

    cat.x = W / 2;
    cat.squash = 0;

    menu.classList.remove("show");
    gameover.classList.remove("show", "win", "lose");
    pauseScreen.classList.remove("show");

    hud.classList.add("show");
    pauseBtn.style.display = "block";
    pauseBtn.textContent = "⏸ Pause";

    winFlash.classList.remove("show");

    updateHUD();
    updateBest();

    beep(523);
    beep(659);
    beep(784);

    if (soundEnabled) {
      playBackgroundMusic();
    }
  }

  // BACK TO MENU
  function showMenu() {
    clearTimeout(gameOverDelay);

    mode = "menu";

    stopBackgroundMusic();

    menu.classList.add("show");
    gameover.classList.remove("show", "win", "lose");
    pauseScreen.classList.remove("show");

    hud.classList.remove("show");
    pauseBtn.style.display = "none";

    items = [];
    particles = [];
    floatingTexts = [];

    pointerActive = false;
    keys.left = false;
    keys.right = false;

    if (soundEnabled) {
      playBackgroundMusic();
    }

    updateBest();
  }

  // BUTTON EVENTS
  playBtn.addEventListener("click", startGame);
  replayBtn.addEventListener("click", startGame);
  menuBtn.addEventListener("click", showMenu);

  pauseBtn.addEventListener("click", () => {
    if (mode === "playing") {
      pauseGame();
    } else if (mode === "paused") {
      resumeGame();
    }
  });

  resumeBtn.addEventListener("click", resumeGame);
  pauseMenuBtn.addEventListener("click", showMenu);

  // PLAYER MOVEMENT
  function movePointer(event) {
    if (mode !== "playing") return;

    pointerX = clamp(event.clientX, cat.r, W - cat.r);
    pointerActive = true;
  }

  window.addEventListener("pointermove", movePointer);

  window.addEventListener("pointerdown", event => {
    if (mode !== "playing") return;

    initAudio();
    movePointer(event);
  });

  // KEYBOARD
  window.addEventListener("keydown", event => {
    if (event.key === "p" || event.key === "P") {
      if (mode === "playing") {
        pauseGame();
      } else if (mode === "paused") {
        resumeGame();
      }

      return;
    }

    if (mode !== "playing") {
      if (
        (event.key === " " || event.key === "Enter") &&
        mode === "menu"
      ) {
        event.preventDefault();
        startGame();
      }

      return;
    }

    if (
      event.key === "ArrowLeft" ||
      event.key === "a" ||
      event.key === "A"
    ) {
      event.preventDefault();
      keys.left = true;
      pointerActive = false;
    }

    if (
      event.key === "ArrowRight" ||
      event.key === "d" ||
      event.key === "D"
    ) {
      event.preventDefault();
      keys.right = true;
      pointerActive = false;
    }
  });

  window.addEventListener("keyup", event => {
    if (
      event.key === "ArrowLeft" ||
      event.key === "a" ||
      event.key === "A"
    ) {
      keys.left = false;
    }

    if (
      event.key === "ArrowRight" ||
      event.key === "d" ||
      event.key === "D"
    ) {
      keys.right = false;
    }
  });

  // UPDATE GAME
  function update(dt) {
    // Freeze everything when paused
    if (mode === "paused") return;

    // Background clouds
    for (const cloud of backgroundClouds) {
      cloud.x += cloud.speed * dt;

      if (cloud.x > W + 100) {
        cloud.x = -100;
      }
    }

    // Cat blinking
    cat.blinkTimer -= dt;

    if (cat.blinkTimer <= 0) {
      cat.blink = 0.15;
      cat.blinkTimer = random(2, 5);
    }

    if (cat.blink > 0) {
      cat.blink -= dt;
    }

    cat.squash += (0 - cat.squash) * Math.min(1, dt * 11);

    if (shake > 0) {
      shake = Math.max(0, shake - dt * 60);
    }

    if (mode === "playing") {
      // TIMER
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);

      timerPill.textContent = "⏱ " + Math.ceil(timeLeft) + "s";

      if (timeLeft <= 0) {
        endGame(true, "time");
      }

      if (mode === "playing") {
        // MOVEMENT
        if (pointerActive) {
          cat.x += (pointerX - cat.x) * Math.min(1, dt * 16);
        }

        if (keys.left) cat.x -= 640 * dt;
        if (keys.right) cat.x += 640 * dt;

        cat.x = clamp(cat.x, cat.r, W - cat.r);

        // SPAWNING
        spawnTimer -= dt;

        if (spawnTimer <= 0) {
          spawnItem();

          const interval = Math.max(0.3, 0.92 - elapsed * 0.006);
          spawnTimer = interval * random(0.75, 1.3);
        }
      }
    }

    // FALLING ITEMS
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];

      item.y += item.vy * dt;
      item.x += item.vx * dt;
      item.rotation += item.spin * dt;

      if (item.x < item.radius || item.x > W - item.radius) {
        item.vx *= -1;
      }

      item.x = clamp(item.x, item.radius, W - item.radius);

      if (mode === "playing" && basketHit(item)) {
        catchItem(item);
        items.splice(i, 1);
        continue;
      }

      if (item.y - item.radius > H + 50) {
        if (item.type !== "cloud" && mode === "playing") {
          combo = 0;
          updateHUD();
        }

        items.splice(i, 1);
      }
    }

    // PARTICLES
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      p.life -= dt;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
    }

    // FLOATING TEXT
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const text = floatingTexts[i];

      text.life -= dt;

      if (text.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }

      text.y += text.vy * dt;
      text.vy *= 0.94;
    }
  }

  // RENDER
  function render() {
    ctx.save();

    if (shake > 0 && mode !== "paused") {
      ctx.translate(
        (Math.random() - 0.5) * shake,
        (Math.random() - 0.5) * shake
      );
    }

    // SKY
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#b9e6ff");
    gradient.addColorStop(0.45, "#d9d8ff");
    gradient.addColorStop(0.75, "#ffd9ec");
    gradient.addColorStop(1, "#ffe9d8");

    ctx.fillStyle = gradient;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    // SUN
    const sunX = W * 0.82;
    const sunY = H * 0.13;
    const sunR = Math.min(W, H) * 0.09;

    ctx.fillStyle = "#fff4c2";
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // BACKGROUND CLOUDS
    for (const cloud of backgroundClouds) {
      drawBackgroundCloud(
        cloud.x,
        cloud.y,
        cloud.size,
        cloud.opacity
      );
    }

    // FALLING ITEMS
    for (const item of items) {
      if (item.type === "fish") {
        drawFish(
          item.x,
          item.y,
          item.radius,
          Math.sin(item.rotation) * 0.3
        );
      } else if (item.type === "star") {
        drawStar(item.x, item.y, item.radius, item.rotation);
      } else if (item.type === "heart") {
        drawHeart(item.x, item.y, item.radius);
      } else if (item.type === "clock") {
        drawClock(item.x, item.y, item.radius, item.rotation);
      } else {
        drawRainCloud(item.x, item.y, item.radius);
      }
    }

    drawBasket();
    drawCat();

    // PARTICLES
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    // FLOATING TEXT
    ctx.textAlign = "center";
    ctx.font = "bold 22px Trebuchet MS, Arial";

    for (const text of floatingTexts) {
      ctx.globalAlpha = Math.max(0, text.life / text.maxLife);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fff";
      ctx.strokeText(text.message, text.x, text.y);

      ctx.fillStyle = text.color;
      ctx.fillText(text.message, text.x, text.y);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // MAIN LOOP
  let lastTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  // INITIALIZE
  resize();
  cat.x = W / 2;

  updateBest();
  updateHUD();
  updateMusicButton();

  pauseBtn.style.display = "none";

  window.addEventListener("resize", resize);

  requestAnimationFrame(gameLoop);
})();
