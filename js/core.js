const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.querySelector("#score");
const highScoreEl = document.querySelector("#highScore");
const levelEl = document.querySelector("#level");
const livesEl = document.querySelector("#lives");
const powerStatusEl = document.querySelector("#powerStatus");
const overlay = document.querySelector("#overlay");
const statusText = document.querySelector("#statusText");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const exitButton = document.querySelector("#exitButton");
const touchButtons = document.querySelectorAll(".touch-button");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const HIGH_SCORE_KEY = "star-wing-high-score";
const POWER_TYPES = ["spread", "rapid", "shield"];

const input = {
  left: false,
  right: false,
  fire: false,
};

const game = {
  state: "ready",
  score: 0,
  highScore: 0,
  level: 1,
  lives: 3,
  lastTime: 0,
  formationDir: 1,
  formationStep: 0,
  enemyFireTimer: 0,
};

const player = {
  x: WIDTH / 2,
  y: HEIGHT - 68,
  width: 36,
  height: 34,
  speed: 285,
  cooldown: 0,
  invulnerable: 0,
  powerUps: {
    spread: 0,
    rapid: 0,
    shield: 0,
  },
};

let playerBullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];
let stars = [];
let powerUps = [];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore() {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(game.highScore));
  } catch {
    return;
  }
}

function updateHighScore() {
  if (game.score <= game.highScore) {
    return;
  }
  game.highScore = game.score;
  saveHighScore();
}

function formatPowerStatus() {
  const labels = [];
  if (player.powerUps.spread > 0) {
    labels.push(`Spread ${Math.ceil(player.powerUps.spread)}s`);
  }
  if (player.powerUps.rapid > 0) {
    labels.push(`Rapid ${Math.ceil(player.powerUps.rapid)}s`);
  }
  if (player.powerUps.shield > 0) {
    labels.push(`Shield ${Math.ceil(player.powerUps.shield)}s`);
  }
  return labels.length ? `Loadout: ${labels.join("  |  ")}` : "Loadout: Standard";
}

function syncHud() {
  scoreEl.textContent = game.score;
  highScoreEl.textContent = game.highScore;
  levelEl.textContent = game.level;
  livesEl.textContent = game.lives;
  powerStatusEl.textContent = formatPowerStatus();
  pauseButton.textContent = game.state === "paused" ? "Resume" : "Pause";
  pauseButton.disabled = game.state === "ready" || game.state === "gameOver";
}

function setOverlay(isVisible, title, message, buttonText) {
  overlay.classList.toggle("is-visible", isVisible);
  overlay.querySelector("h1").textContent = title;
  statusText.textContent = message;
  startButton.textContent = buttonText;
}

function createStars() {
  stars = Array.from({ length: 86 }, () => ({
    x: randomBetween(0, WIDTH),
    y: randomBetween(0, HEIGHT),
    size: randomBetween(0.7, 2.2),
    speed: randomBetween(14, 64),
    alpha: randomBetween(0.35, 0.95),
  }));
}

function resetPlayer() {
  player.x = WIDTH / 2;
  player.y = HEIGHT - 68;
  player.cooldown = 0;
  player.invulnerable = 1.8;
}

function clearPlayerPowers() {
  for (const type of POWER_TYPES) {
    player.powerUps[type] = 0;
  }
}

function clearInput() {
  input.left = false;
  input.right = false;
  input.fire = false;
}
