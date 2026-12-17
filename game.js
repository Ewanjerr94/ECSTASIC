const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlayTitle");
const overlayScore = document.querySelector("#overlayScore");
const startButton = document.querySelector("#startButton");
const scoreElement = document.querySelector("#score");
const bestElement = document.querySelector("#best");

const player = { x: 450, y: 520, radius: 16, speed: 7 };
const keys = new Set();
let hazards = [];
let running = false;
let score = 0;
let spawnTimer = 0;
let lastTime = 0;
let best = Number(localStorage.getItem("ecstasic-best") || 0);

bestElement.textContent = best;

function resetGame() {
  player.x = canvas.width / 2;
  player.y = canvas.height - 80;
  hazards = [];
  score = 0;
  spawnTimer = 0;
  scoreElement.textContent = "0";
  running = true;
  overlay.classList.add("hidden");
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function spawnHazard() {
  const radius = 10 + Math.random() * 18;
  hazards.push({
    x: radius + Math.random() * (canvas.width - radius * 2),
    y: -radius,
    radius,
    speed: 170 + Math.random() * 180 + score * 2,
  });
}

function update(delta) {
  if (keys.has("arrowleft") || keys.has("a")) player.x -= player.speed * delta * 60;
  if (keys.has("arrowright") || keys.has("d")) player.x += player.speed * delta * 60;
  if (keys.has("arrowup") || keys.has("w")) player.y -= player.speed * delta * 60;
  if (keys.has("arrowdown") || keys.has("s")) player.y += player.speed * delta * 60;

  player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

  spawnTimer -= delta;
  if (spawnTimer <= 0) {
    spawnHazard();
    spawnTimer = Math.max(0.22, 0.75 - score / 120);
  }

  hazards.forEach((hazard) => {
    hazard.y += hazard.speed * delta;
  });

  for (const hazard of hazards) {
    const dx = player.x - hazard.x;
    const dy = player.y - hazard.y;
    if (dx * dx + dy * dy < (player.radius + hazard.radius) ** 2) {
      endGame();
      break;
    }
  }

  hazards = hazards.filter((hazard) => hazard.y - hazard.radius < canvas.height);
  score += delta * 10;
  scoreElement.textContent = Math.floor(score);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#11112c");
  gradient.addColorStop(1, "#080816");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(167, 255, 239, 0.12)";
  for (let y = 40; y < canvas.height; y += 80) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  for (const hazard of hazards) {
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#ff4d8d";
    ctx.shadowColor = "#ff4d8d";
    ctx.shadowBlur = 18;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#a7ffef";
  ctx.shadowColor = "#a7ffef";
  ctx.shadowBlur = 22;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function gameLoop(time) {
  if (!running) return;
  const delta = Math.min((time - lastTime) / 1000, 0.033);
  lastTime = time;
  update(delta);
  draw();
  if (running) requestAnimationFrame(gameLoop);
}

function endGame() {
  running = false;
  const finalScore = Math.floor(score);
  if (finalScore > best) {
    best = finalScore;
    localStorage.setItem("ecstasic-best", String(best));
    bestElement.textContent = best;
  }
  overlayTitle.textContent = "Run ended";
  overlayScore.textContent = `Score: ${finalScore}`;
  startButton.textContent = "Play again";
  overlay.classList.remove("hidden");
  draw();
}

function setPointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  player.x = (event.clientX - rect.left) * (canvas.width / rect.width);
  player.y = (event.clientY - rect.top) * (canvas.height / rect.height);
}

startButton.addEventListener("click", resetGame);
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
  if (key === "enter" && !running) resetGame();
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener("pointermove", setPointerPosition);
canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  setPointerPosition(event);
});

draw();
