const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const restartBtn = document.getElementById('restart');
const touchLeftBtn = document.getElementById('touch-left');
const touchRightBtn = document.getElementById('touch-right');
const touchJumpBtn = document.getElementById('touch-jump');

const lanes = [canvas.width * 0.28, canvas.width * 0.5, canvas.width * 0.72];
const player = {
  lane: 1,
  x: lanes[1],
  y: canvas.height - 130,
  width: 34,
  height: 62,
  yVelocity: 0,
  jumping: false,
};

const state = {
  speed: 8,
  score: 0,
  best: Number(localStorage.getItem('subway-touch-best') || 0),
  over: false,
  obstacles: [],
  spawnTimer: 0,
};

const swipeState = {
  x: null,
  y: null,
};

bestEl.textContent = `Recorde: ${state.best}`;

function resetGame() {
  state.speed = 8;
  state.score = 0;
  state.over = false;
  state.obstacles = [];
  state.spawnTimer = 0;
  player.lane = 1;
  player.x = lanes[1];
  player.y = canvas.height - 130;
  player.yVelocity = 0;
  player.jumping = false;
  restartBtn.hidden = true;
}

function moveLeft() {
  if (state.over) return;
  if (player.lane > 0) player.lane -= 1;
}

function moveRight() {
  if (state.over) return;
  if (player.lane < 2) player.lane += 1;
}

function jump() {
  if (state.over || player.jumping) return;
  player.yVelocity = -18;
  player.jumping = true;
}

function spawnObstacle() {
  const lane = Math.floor(Math.random() * 3);
  const tall = Math.random() < 0.55;
  state.obstacles.push({
    x: lanes[lane] - 22,
    y: -90,
    width: 44,
    height: tall ? 74 : 44,
    passed: false,
  });
}

function handleKeyDown(event) {
  if (['ArrowLeft', 'a', 'A'].includes(event.key)) moveLeft();
  if (['ArrowRight', 'd', 'D'].includes(event.key)) moveRight();
  if (['ArrowUp', 'w', 'W', ' '].includes(event.key)) jump();
}

function handlePointerDown(event) {
  swipeState.x = event.clientX;
  swipeState.y = event.clientY;
}

function handlePointerUp(event) {
  if (swipeState.x === null || swipeState.y === null) return;

  const dx = event.clientX - swipeState.x;
  const dy = event.clientY - swipeState.y;
  const threshold = 28;

  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
    if (dx > 0) moveRight();
    else moveLeft();
  } else if (Math.abs(dy) > threshold && dy < 0) {
    jump();
  }

  swipeState.x = null;
  swipeState.y = null;
}

document.addEventListener('keydown', handleKeyDown);
restartBtn.addEventListener('click', resetGame);

canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
canvas.addEventListener('pointerup', handlePointerUp, { passive: true });
canvas.addEventListener('pointercancel', () => {
  swipeState.x = null;
  swipeState.y = null;
});

touchLeftBtn.addEventListener('click', moveLeft);
touchRightBtn.addEventListener('click', moveRight);
touchJumpBtn.addEventListener('click', jump);

function drawBackground() {
  ctx.fillStyle = '#101d33';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#1a2b48';
  ctx.fillRect(canvas.width * 0.17, 0, canvas.width * 0.66, canvas.height);

  ctx.strokeStyle = '#86a2db';
  ctx.lineWidth = 4;
  for (let i = 1; i < 3; i += 1) {
    const x = canvas.width * (0.17 + (0.66 / 3) * i);
    for (let y = -40; y < canvas.height; y += 80) {
      const offset = (Date.now() / 8) % 80;
      ctx.beginPath();
      ctx.moveTo(x, y + offset);
      ctx.lineTo(x, y + 35 + offset);
      ctx.stroke();
    }
  }
}

function drawPlayer() {
  player.x += (lanes[player.lane] - player.x) * 0.25;

  player.yVelocity += 1;
  player.y += player.yVelocity;

  const ground = canvas.height - 130;
  if (player.y >= ground) {
    player.y = ground;
    player.yVelocity = 0;
    player.jumping = false;
  }

  ctx.fillStyle = '#4ef2b8';
  ctx.fillRect(player.x - player.width / 2, player.y, player.width, player.height);

  ctx.fillStyle = '#dafcef';
  ctx.fillRect(player.x - 9, player.y + 12, 18, 18);
}

function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function updateObstacles() {
  state.spawnTimer -= 1;
  if (state.spawnTimer <= 0) {
    spawnObstacle();
    state.spawnTimer = Math.max(26, 54 - Math.floor(state.score / 8));
  }

  for (const obstacle of state.obstacles) {
    obstacle.y += state.speed;
  }

  const playerHitBox = {
    x: player.x - player.width / 2,
    y: player.y,
    width: player.width,
    height: player.height,
  };

  for (const obstacle of state.obstacles) {
    if (intersects(playerHitBox, obstacle)) {
      state.over = true;
      restartBtn.hidden = false;
    }

    if (!obstacle.passed && obstacle.y > player.y + player.height) {
      obstacle.passed = true;
      state.score += 1;
      state.speed = Math.min(15, state.speed + 0.05);
    }
  }

  state.obstacles = state.obstacles.filter((obstacle) => obstacle.y < canvas.height + 100);
}

function drawObstacles() {
  for (const obstacle of state.obstacles) {
    ctx.fillStyle = '#ff6f8f';
    ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    ctx.fillStyle = '#ffd3de';
    ctx.fillRect(obstacle.x + 6, obstacle.y + 8, obstacle.width - 12, 8);
  }
}

function drawGameOver() {
  if (!state.over) return;
  ctx.fillStyle = 'rgb(0 0 0 / 56%)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 36px Inter';
  ctx.textAlign = 'center';
  ctx.fillText('Fim de jogo', canvas.width / 2, canvas.height / 2 - 10);
  ctx.font = '500 20px Inter';
  ctx.fillText('Toque em "Jogar novamente"', canvas.width / 2, canvas.height / 2 + 28);
}

function tick() {
  drawBackground();
  drawPlayer();

  if (!state.over) {
    updateObstacles();
  }

  drawObstacles();
  drawGameOver();

  scoreEl.textContent = `Pontuação: ${state.score}`;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('subway-touch-best', String(state.best));
    bestEl.textContent = `Recorde: ${state.best}`;
  }

  requestAnimationFrame(tick);
}

resetGame();
requestAnimationFrame(tick);
