(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  /* ── STATE ── */
  const S = {
    screen: 'home',
    level: null,
    levelData: null,
    targets: [],
    tIdx: 0,
    charPos: 0,
    charResults: [],
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    incorrect: 0,
    totalKeys: 0,
    startTime: 0,
    completed: {},
    totalScore: 0,
    mcCorrect: '',
    _finishing: false,
  };

  /* ── INIT ── */
  function init() {
    load();
    buildKeyboard();
    buildLevels();
    showScreen('screen-home');
    updateHome();
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', () => {
      const c = $('particle-canvas');
      if (c) { c.width = window.innerWidth; c.height = window.innerHeight; }
    });
  }

  /* ── SCREENS ── */
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const el = $(id);
    if (el) el.classList.add('active');
    S.screen = id.replace('screen-', '');
  }

  function updateHome() {
    const keys = Object.keys(S.completed);
    $('home-level').textContent =
      keys.length > 0 ? 'Level ' + (Math.max(...keys.map(Number)) + 1) : 'Level 1';
    $('home-score').textContent = 'Score: ' + S.totalScore;
  }

  /* ── LEVEL SELECT ── */
  function buildLevels() {
    const grid = $('level-grid');
    if (!grid) return;
    grid.innerHTML = '';
    LevelData.LEVELS.forEach((lv, i) => {
      const card = document.createElement('div');
      card.className = 'level-card';
      const done = S.completed[i];
      const unlocked = i === 0 || S.completed[i - 1];

      if (done) {
        card.classList.add('completed');
        card.innerHTML =
          '<div class="lv-num">LEVEL ' + lv.id + '</div>' +
          '<div class="lv-name">' + lv.name + '</div>' +
          '<div class="lv-stars">' + '★'.repeat(done.stars) + '☆'.repeat(3 - done.stars) + '</div>';
        card.addEventListener('click', () => startLevel(i));
      } else if (unlocked) {
        card.innerHTML =
          '<div class="lv-num">LEVEL ' + lv.id + '</div>' +
          '<div class="lv-name">' + lv.name + '</div>' +
          '<div class="lv-desc">' + lv.desc + '</div>';
        card.addEventListener('click', () => startLevel(i));
      } else {
        card.classList.add('locked');
        card.innerHTML =
          '<div class="lv-num">LEVEL ' + lv.id + '</div>' +
          '<div class="lv-locked">🔒</div>' +
          '<div class="lv-name">' + lv.name + '</div>';
      }
      grid.appendChild(card);
    });
  }

  function firstUnlocked() {
    for (let i = 0; i < LevelData.LEVELS.length; i++) {
      if (!S.completed[i]) return i;
    }
    return 0;
  }

  /* ── START LEVEL ── */
  function startLevel(idx) {
    const lv = LevelData.LEVELS[idx];
    if (!lv) return;

    S.level = idx;
    S.levelData = lv;
    S.targets = lv.generate();
    S.tIdx = 0;
    S.charPos = 0;
    S.charResults = [];
    S.score = 0;
    S.streak = 0;
    S.bestStreak = 0;
    S.correct = 0;
    S.incorrect = 0;
    S.totalKeys = 0;
    S.startTime = Date.now();
    S._finishing = false;

    $('game-level-num').textContent = 'LEVEL ' + lv.id;
    $('game-level-name').textContent = lv.name;
    $('game-score').textContent = '0';
    updateStats();
    showScreen('screen-game');
    showTarget();
  }

  /* ── TARGET DISPLAY ── */
  function showTarget() {
    clearKeyboard();
    if (S.tIdx >= S.targets.length) { finish(); return; }

    const t = S.targets[S.tIdx];
    const el = $('game-target');
    el.innerHTML = '';
    el.style.fontSize = '';

    if (S.levelData.type === 'mc') {
      renderMC(t, el);
    } else {
      renderSeq(t, el);
    }
    updateProgress();
    updateStats();
  }

  function renderMC(t, el) {
    S.mcCorrect = t.target;
    el.innerHTML =
      '<div class="tc"><span class="big-char">' + t.display + '</span><span class="hint">Find this key on the keyboard</span></div>';

    document.querySelectorAll('.key').forEach((k) => {
      if (t.options.includes(k.dataset.key)) {
        k.classList.add('option');
      } else {
        k.classList.add('dimmed');
      }
    });
  }

  function renderSeq(t, el) {
    const chars = t.target.split('');
    const isSpeed = S.levelData.type === 'speed';
    if (chars.length > 60) el.style.fontSize = '28px';
    else if (chars.length > 30) el.style.fontSize = '36px';

    let html = '<div class="tc">';
    chars.forEach((ch, i) => {
      let cls;
      if (i < S.charResults.length) {
        cls = S.charResults[i] === true ? ' correct' : ' wrong';
      } else if (i === S.charResults.length) {
        cls = ' current';
      } else {
        cls = ' pending';
      }
      const extra = ch === ' ' ? ' space-char' : '';
      const display = ch === ' ' ? '\u00A0\u00A0' : ch;
      html += '<span class="char' + cls + extra + '">' + display + '</span>';
    });
    html += '</div>';

    if (isSpeed) {
      html += '<div class="game-timer" id="timer">60</div>';
    }

    el.innerHTML = html;

    /* Highlight current key on keyboard for single-char levels */
    if (S.levelData.type === 'direct') {
      const cur = chars[S.charPos] || '';
      if (cur) {
        document.querySelectorAll('.key').forEach((k) => {
          if (k.dataset.key === cur) {
            k.classList.add('option');
          } else {
            k.classList.add('dimmed');
          }
        });
      }
    }
  }

  /* ── KEYBOARD ── */
  function buildKeyboard() {
    const c = $('keyboard');
    if (!c) return;
    c.innerHTML = '';
    LevelData.ROWS.forEach((row) => {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'keyboard-row';
      row.forEach((k) => {
        const key = document.createElement('div');
        key.className = 'key';
        key.dataset.key = k;
        key.textContent = k.toUpperCase();
        const col = LevelData.FINGER_ZONES[k] || '#666';
        key.style.setProperty('--finger-color', col);
        rowDiv.appendChild(key);
      });
      c.appendChild(rowDiv);
    });
    const sr = document.createElement('div');
    sr.className = 'keyboard-row';
    const sp = document.createElement('div');
    sp.className = 'key space';
    sp.dataset.key = ' ';
    sp.textContent = 'SPACE';
    sp.style.setProperty('--finger-color', '#95A5A6');
    sr.appendChild(sp);
    c.appendChild(sr);
  }

  function clearKeyboard() {
    document.querySelectorAll('.key').forEach((k) => {
      k.classList.remove('option', 'correct', 'wrong', 'dimmed');
    });
  }

  function flashKey(ch, type) {
    document.querySelectorAll('.key').forEach((k) => {
      if (k.dataset.key === ch) {
        k.classList.remove('option', 'correct', 'wrong', 'dimmed');
        k.classList.add(type);
      }
    });
  }

  /* ── INPUT ── */
  function onKey(e) {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (S.screen === 'home') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        SoundFx.init();
        startLevel(firstUnlocked());
      }
      return;
    }

    if (S.screen === 'game') {
      e.preventDefault();
      SoundFx.init();
      SoundFx.keyClick();

      if (S.levelData.type === 'mc') {
        handleMC(key);
      } else {
        handleDirect(key);
      }
      return;
    }

    if (S.screen === 'results') {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        const btn = $('btn-next');
        if (btn && !btn.disabled) btn.click();
      }
    }
  }

  function handleMC(key) {
    if (key === S.mcCorrect) {
      handleCorrect(key);
    } else {
      handleIncorrect(key, S.mcCorrect);
    }
  }

  function handleDirect(key) {
    const t = S.targets[S.tIdx];
    if (!t) return;
    const chars = t.target.split('');
    const expected = chars[S.charPos] || '';

    if (key === expected) {
      handleCorrect(key);
    } else {
      handleIncorrect(key, expected);
    }
  }

  /* ── CORRECT / INCORRECT ── */
  function handleCorrect(key) {
    SoundFx.correct();
    S.streak++;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.correct++;
    S.totalKeys++;

    const mult = 1 + Math.floor(S.streak / 5);
    S.score += 10 * Math.min(mult, 5);
    $('game-score').textContent = S.score;

    if (S.streak % 5 === 0 && S.streak > 0) SoundFx.streak();

    flashKey(key, 'correct');

    if (S.levelData.type === 'mc') {
      setTimeout(() => { S.tIdx++; showTarget(); }, 180);
      return;
    }

    S.charResults.push(true);
    S.charPos = S.charResults.length;
    const t = S.targets[S.tIdx];
    if (S.charPos >= t.target.length) {
      S.tIdx++;
      S.charPos = 0;
      S.charResults = [];
      setTimeout(() => showTarget(), 200);
    } else {
      renderSeq(t, $('game-target'));
      updateProgress();
      updateStats();
    }
  }

  function handleIncorrect(pressed, expected) {
    SoundFx.wrong();
    S.streak = 0;
    S.incorrect++;
    S.totalKeys++;

    flashKey(pressed, 'wrong');
    if (pressed !== expected) {
      setTimeout(() => flashKey(expected, 'correct'), 200);
    }

    if (S.levelData.type === 'mc') {
      setTimeout(() => { S.tIdx++; showTarget(); }, 700);
      return;
    }

    S.charResults.push(false);
    S.charPos = S.charResults.length;
    const t = S.targets[S.tIdx];
    if (S.charPos >= t.target.length) {
      S.tIdx++;
      S.charPos = 0;
      S.charResults = [];
      setTimeout(() => showTarget(), 400);
    } else {
      setTimeout(() => {
        renderSeq(t, $('game-target'));
        updateProgress();
        updateStats();
      }, 300);
    }
  }

  /* ── PROGRESS & STATS ── */
  function updateProgress() {
    let done = 0;
    let total = 0;
    for (let i = 0; i < S.targets.length; i++) {
      const len = S.targets[i].target.length;
      if (i < S.tIdx) { done += len; }
      else if (i === S.tIdx) { done += S.charResults.length; }
      total += len;
    }
    const pct = total > 0 ? (done / total) * 100 : 0;
    const fill = $('progress-fill');
    if (fill) fill.style.width = Math.min(pct, 100) + '%';
    const lbl = $('progress-label');
    if (lbl) lbl.textContent = done + '/' + total;
  }

  function updateStats() {
    const elapsed = (Date.now() - S.startTime) / 60000;
    const wpm =
      S.totalKeys > 0 && elapsed > 0
        ? Math.round((S.correct / 5) / Math.max(elapsed, 0.01))
        : 0;
    const acc =
      S.totalKeys > 0
        ? Math.round((S.correct / S.totalKeys) * 100)
        : 100;

    $('stat-streak').textContent = S.streak;
    $('stat-accuracy').textContent = acc + '%';
    $('stat-wpm').textContent = wpm;

    /* Speed test timer */
    if (S.levelData && S.levelData.type === 'speed') {
      const rem = Math.max(0, 60 - Math.floor((Date.now() - S.startTime) / 1000));
      const el = $('timer');
      if (el) {
        el.textContent = rem;
        if (rem <= 10) el.style.color = '#e74c3c';
      }
      if (rem <= 0 && !S._finishing) finish();
    }
  }

  /* ── TIMER INTERVAL ── */
  setInterval(() => {
    if (S.screen === 'game' && S.levelData && S.levelData.type === 'speed') {
      updateStats();
    }
  }, 500);

  /* ── FINISH ── */
  function finish() {
    if (S._finishing) return;
    S._finishing = true;

    const elapsed = Math.max((Date.now() - S.startTime) / 60000, 0.01);
    const wpm = S.totalKeys > 0 ? Math.round((S.correct / 5) / elapsed) : 0;
    const acc = S.totalKeys > 0 ? Math.round((S.correct / S.totalKeys) * 100) : 100;
    const stars = acc >= 95 ? 3 : acc >= 80 ? 2 : acc >= 50 ? 1 : 0;

    const prev = S.completed[S.level];
    if (!prev || S.score > prev.score || stars > prev.stars) {
      S.completed[S.level] = { stars, score: S.score, accuracy: acc, wpm, bestStreak: S.bestStreak };
    }

    S.totalScore = Object.values(S.completed).reduce((sum, l) => sum + l.score, 0);
    save();
    buildLevels();

    showResults(stars, wpm, acc);
    SoundFx.levelComplete();
    startCelebration();
  }

  function showResults(stars, wpm, acc) {
    $('result-score').textContent = S.score;
    $('result-accuracy').textContent = acc + '%';
    $('result-wpm').textContent = wpm;
    $('result-streak').textContent = S.bestStreak;

    const row = $('stars-row');
    row.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const s = document.createElement('span');
      s.className = 'star' + (i < stars ? '' : ' empty');
      s.textContent = '\u2605';
      row.appendChild(s);
    }
    requestAnimationFrame(() => {
      row.querySelectorAll('.star:not(.empty)').forEach((s, i) => {
        setTimeout(() => s.classList.add('show'), i * 300);
      });
    });

    const btn = $('btn-next');
    if (S.level >= LevelData.LEVELS.length - 1) {
      btn.textContent = 'All Done!';
      btn.disabled = true;
    } else {
      btn.textContent = 'Next Level \u2192';
      btn.disabled = false;
    }

    showScreen('screen-results');
  }

  /* ── NAV ── */
  function retryLevel() { startLevel(S.level); }
  function nextLevel() { if (S.level + 1 < LevelData.LEVELS.length) startLevel(S.level + 1); }
  function quitGame() { showScreen('screen-home'); updateHome(); }
  function startGame() { SoundFx.init(); startLevel(firstUnlocked()); }
  function toggleMute() {
    const m = SoundFx.toggleMute();
    const btn = document.querySelector('.mute-btn');
    if (btn) btn.textContent = m ? '\uD83D\uDD07' : '\uD83D\uDD0A';
  }

  /* ── PERSIST ── */
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem('typequest_progress'));
      if (d) { S.completed = d.completed || {}; S.totalScore = d.totalScore || 0; }
    } catch (e) { /* ignore */ }
  }

  function save() {
    try {
      localStorage.setItem('typequest_progress', JSON.stringify({
        completed: S.completed, totalScore: S.totalScore,
      }));
    } catch (e) { /* ignore */ }
  }

  /* ── PARTICLES ── */
  class Particle {
    constructor(x, y, color) {
      this.x = x; this.y = y; this.color = color;
      this.vx = (Math.random() - 0.5) * 12;
      this.vy = Math.random() * -14 - 4;
      this.sz = Math.random() * 8 + 4;
      this.gr = 0.35;
      this.rot = Math.random() * 360;
      this.rs = (Math.random() - 0.5) * 12;
      this.op = 1;
    }
    update() {
      this.x += this.vx; this.vy += this.gr; this.y += this.vy;
      this.rot += this.rs; this.op -= 0.008;
    }
    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rot * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, this.op);
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.sz / 2, -this.sz / 2, this.sz, this.sz * 0.6);
      ctx.restore();
    }
  }

  function startCelebration() {
    const c = $('particle-canvas');
    if (!c) return;
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const ctx = c.getContext('2d');
    const colors = ['#00d4ff','#2ecc71','#f1c40f','#e74c3c','#9b59b6','#e67e22','#1abc9c','#e91e63'];
    const parts = [];
    for (let i = 0; i < 120; i++) {
      parts.push(new Particle(
        Math.random() * c.width,
        c.height + 20 + Math.random() * 40,
        colors[Math.floor(Math.random() * colors.length)]
      ));
    }
    let running = true;
    function anim() {
      if (!running) return;
      ctx.clearRect(0, 0, c.width, c.height);
      let alive = false;
      for (const p of parts) {
        if (p.op > 0 && p.y < c.height + 50) {
          p.update(); p.draw(ctx); alive = true;
        }
      }
      if (alive) requestAnimationFrame(anim);
    }
    anim();
    setTimeout(() => { running = false; ctx.clearRect(0, 0, c.width, c.height); }, 5000);
  }

  /* ── EXPOSE ── */
  window.startGame = startGame;
  window.retryLevel = retryLevel;
  window.nextLevel = nextLevel;
  window.quitGame = quitGame;
  window.toggleMute = toggleMute;
  window.showScreen = showScreen;

  /* ── BOOT ── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
