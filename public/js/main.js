// Wires the screens, the game, input and Firebase together.

import { SnakeGame } from './game.js';
import { setupInput } from './input.js';
import { initFirebase, currentUid, getMyBest, saveScore, subscribeTop10 } from './firebase.js';

const NICK_KEY = 'snake.nickname';
const NICK_MAX = 16;

const $ = (id) => document.getElementById(id);
const el = {
  startScreen: $('start-screen'),
  gameScreen: $('game-screen'),
  form: $('start-form'),
  nickname: $('nickname'),
  nickError: $('nickname-error'),
  authStatus: $('auth-status'),
  score: $('score'),
  best: $('best'),
  pauseBtn: $('pause-btn'),
  restartBtn: $('restart-btn'),
  board: $('board'),
  overlay: $('overlay'),
  overlayText: $('overlay-text'),
  dpad: document.querySelector('.dpad'),
  lbList: $('leaderboard-list'),
  lbStatus: $('leaderboard-status'),
  gameover: $('gameover'),
  finalScore: $('final-score'),
  saveStatus: $('save-status'),
  againBtn: $('again-btn'),
  changeNameBtn: $('change-name-btn'),
};

let nickname = '';
let best = 0;

// ---------- Firebase (in the background) ----------
const firebaseReady = initFirebase()
  .then(async (uid) => {
    setStatus(el.authStatus, 'מחובר ✓', 'ok');
    subscribeTop10(renderLeaderboard, (err) => {
      console.error('leaderboard', err);
      setStatus(el.lbStatus, 'לא ניתן לטעון את לוח המובילים', 'warn');
    });
    try {
      setBest(Math.max(best, await getMyBest()));
    } catch (err) {
      console.warn('best score', err);
    }
    return uid;
  })
  .catch((err) => {
    console.error('firebase', err);
    setStatus(el.authStatus, 'אין חיבור לשרת – אפשר לשחק, אך הניקוד לא יישמר', 'warn');
    setStatus(el.lbStatus, 'לוח המובילים אינו זמין', 'warn');
    return null;
  });

// ---------- Game ----------
const game = new SnakeGame(el.board, {
  onScore: (n) => { el.score.textContent = String(n); },
  onGameOver: handleGameOver,
});

setupInput({
  isActive: () => !el.gameScreen.hidden && el.gameover.hidden,
  onTurn: (dir) => game.turn(dir),
  onPause: togglePause,
  swipeTarget: el.board,
  dpad: el.dpad,
});

// ---------- Start screen ----------
el.nickname.value = localStorage.getItem(NICK_KEY) ?? '';

el.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const clean = cleanNickname(el.nickname.value);
  if (!clean) {
    el.nickError.textContent = 'נא להזין כינוי (עד 16 תווים)';
    el.nickError.hidden = false;
    el.nickname.focus();
    return;
  }
  el.nickError.hidden = true;
  nickname = clean;
  el.nickname.value = clean;
  localStorage.setItem(NICK_KEY, clean);

  el.startScreen.hidden = true;
  el.gameScreen.hidden = false;
  // The canvas only has a size once visible.
  requestAnimationFrame(() => {
    game.resize();
    newGame();
  });
});

function cleanNickname(raw) {
  return Array.from(
    raw
      .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  ).slice(0, NICK_MAX).join('').trim();
}

// ---------- Game controls ----------
function newGame() {
  el.gameover.hidden = true;
  showOverlay(null);
  el.pauseBtn.textContent = 'השהה';
  game.start();
}

function togglePause() {
  if (!game.running) return;
  const paused = game.togglePause();
  el.pauseBtn.textContent = paused ? 'המשך' : 'השהה';
  showOverlay(paused ? 'מושהה' : null);
}

el.pauseBtn.addEventListener('click', togglePause);
el.restartBtn.addEventListener('click', newGame);
el.againBtn.addEventListener('click', newGame);
el.changeNameBtn.addEventListener('click', () => {
  game.stop();
  el.gameover.hidden = true;
  el.gameScreen.hidden = true;
  el.startScreen.hidden = false;
  el.nickname.focus();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.running && !game.paused) togglePause();
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!el.gameScreen.hidden) game.resize(); }, 100);
});

async function handleGameOver(score) {
  el.finalScore.textContent = String(score);
  el.gameover.hidden = false;
  el.againBtn.focus();
  if (score > best) setBest(score);

  setStatus(el.saveStatus, 'שומר…');
  const uid = await firebaseReady;
  if (!uid) {
    setStatus(el.saveStatus, 'הניקוד לא נשמר (אין חיבור לשרת)', 'warn');
    return;
  }
  try {
    const res = await saveScore(nickname, score);
    setBest(res.best);
    setStatus(el.saveStatus, res.isNewBest ? '🎉 שיא אישי חדש נשמר!' : `נשמר. השיא שלך: ${res.best}`, 'ok');
  } catch (err) {
    console.error('save', err);
    setStatus(el.saveStatus, 'שמירת הניקוד נכשלה', 'warn');
  }
}

// ---------- UI helpers ----------
function setBest(n) {
  best = n;
  el.best.textContent = String(n);
}

function showOverlay(text) {
  el.overlay.hidden = !text;
  el.overlayText.textContent = text ?? '';
}

function setStatus(node, text, kind = '') {
  node.textContent = text;
  node.className = `status ${kind}`.trim();
}

function renderLeaderboard(rows) {
  const me = currentUid();
  el.lbList.replaceChildren(
    ...rows.map((r) => {
      const li = document.createElement('li');
      if (r.uid === me) li.classList.add('me');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = r.nickname;
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = String(r.score);
      li.append(name, pts);
      return li;
    }),
  );
  setStatus(el.lbStatus, rows.length ? '' : 'עדיין אין תוצאות – היו הראשונים!');
}
