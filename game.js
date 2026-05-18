const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('bestScore');
const restartButton = document.getElementById('restartButton');

const state = {
  gravity: 0.45,
  jumpForce: -7.5,
  bird: {
    x: 110,
    y: 250,
    radius: 18,
    velocity: 0,
    rotation: 0,
    wingTick: 0,
  },
  pipes: [],
  pipeWidth: 72,
  pipeGap: 170,
  pipeSpeed: 2.6,
  spawnCooldown: 0,
  spawnRate: 110,
  score: 0,
  bestScore: Number(localStorage.getItem('fluffy-best-score') || 0),
  gameOver: false,
  started: false,
  frame: 0,
};

bestScoreEl.textContent = state.bestScore;

function resetGame() {
  state.bird.y = 250;
  state.bird.velocity = 0;
  state.bird.rotation = 0;
  state.bird.wingTick = 0;
  state.pipes = [];
  state.spawnCooldown = 0;
  state.score = 0;
  state.gameOver = false;
  state.started = false;
  state.frame = 0;
  scoreEl.textContent = '0';
}

function jump() {
  if (state.gameOver) {
    return;
  }
  state.started = true;
  state.bird.velocity = state.jumpForce;
}

function spawnPipe() {
  const margin = 80;
  const maxGapStart = canvas.height - state.pipeGap - margin;
  const gapY = margin + Math.random() * (maxGapStart - margin);

  state.pipes.push({
    x: canvas.width + state.pipeWidth,
    gapY,
    passed: false,
  });
}

function update() {
  state.frame += 1;

  if (!state.started || state.gameOver) {
    return;
  }

  state.bird.velocity += state.gravity;
  state.bird.y += state.bird.velocity;
  state.bird.rotation = Math.max(-0.5, Math.min(1.1, state.bird.velocity / 8));
  state.bird.wingTick += 0.25;

  state.spawnCooldown -= 1;
  if (state.spawnCooldown <= 0) {
    spawnPipe();
    state.spawnCooldown = state.spawnRate;
  }

  for (const pipe of state.pipes) {
    pipe.x -= state.pipeSpeed;

    if (!pipe.passed && pipe.x + state.pipeWidth < state.bird.x) {
      pipe.passed = true;
      state.score += 1;
      scoreEl.textContent = String(state.score);

      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        localStorage.setItem('fluffy-best-score', String(state.bestScore));
        bestScoreEl.textContent = String(state.bestScore);
      }
    }
  }

  state.pipes = state.pipes.filter((pipe) => pipe.x + state.pipeWidth > -15);

  checkCollision();
}

function checkCollision() {
  const birdTop = state.bird.y - state.bird.radius;
  const birdBottom = state.bird.y + state.bird.radius;

  if (birdTop <= 0 || birdBottom >= canvas.height) {
    state.gameOver = true;
    return;
  }

  for (const pipe of state.pipes) {
    const birdRight = state.bird.x + state.bird.radius;
    const birdLeft = state.bird.x - state.bird.radius;
    const pipeRight = pipe.x + state.pipeWidth;
    const overlapsX = birdRight > pipe.x && birdLeft < pipeRight;

    if (!overlapsX) {
      continue;
    }

    const hitTop = birdTop < pipe.gapY;
    const hitBottom = birdBottom > pipe.gapY + state.pipeGap;

    if (hitTop || hitBottom) {
      state.gameOver = true;
      return;
    }
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#78dbff');
  gradient.addColorStop(0.55, '#9de6ff');
  gradient.addColorStop(1, '#daf5ff');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 5; i += 1) {
    const cx = (state.frame * 0.18 + i * 110) % (canvas.width + 130) - 65;
    const cy = 85 + i * 80;
    drawCloud(cx, cy, 0.8 + i * 0.1);
  }

  ctx.fillStyle = '#7bcf72';
  ctx.fillRect(0, canvas.height - 56, canvas.width, 56);
  ctx.fillStyle = '#61b35a';
  ctx.fillRect(0, canvas.height - 50, canvas.width, 7);
}

function drawCloud(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(0, 8, 18, 0, Math.PI * 2);
  ctx.arc(18, 0, 22, 0, Math.PI * 2);
  ctx.arc(38, 10, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPipes() {
  for (const pipe of state.pipes) {
    const topHeight = pipe.gapY;
    const bottomY = pipe.gapY + state.pipeGap;

    ctx.fillStyle = '#4cb65c';
    ctx.fillRect(pipe.x, 0, state.pipeWidth, topHeight);
    ctx.fillRect(pipe.x, bottomY, state.pipeWidth, canvas.height - bottomY);

    ctx.fillStyle = '#3a9d4a';
    ctx.fillRect(pipe.x - 6, topHeight - 18, state.pipeWidth + 12, 18);
    ctx.fillRect(pipe.x - 6, bottomY, state.pipeWidth + 12, 18);

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(pipe.x + 8, 0, 10, topHeight);
    ctx.fillRect(pipe.x + 8, bottomY, 10, canvas.height - bottomY);
  }
}

function drawBird() {
  const flap = Math.sin(state.bird.wingTick) * 7;

  ctx.save();
  ctx.translate(state.bird.x, state.bird.y);
  ctx.rotate(state.bird.rotation);

  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.arc(0, 0, state.bird.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.ellipse(-4, 6, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(state.bird.radius - 2, -2);
  ctx.lineTo(state.bird.radius + 12, 2);
  ctx.lineTo(state.bird.radius - 2, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(5, -8, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(7, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f4c430';
  ctx.beginPath();
  ctx.ellipse(-8, 4 + flap * 0.2, 11, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTextOverlay() {
  if (!state.started && !state.gameOver) {
    drawCard('Başlamak için tıkla veya boşluk tuşuna bas');
  }

  if (state.gameOver) {
    drawCard('Oyun bitti! Yeniden başlat veya zıplayarak devam et.');
  }
}

function drawCard(text) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 34, 0.68)';
  ctx.fillRect(24, canvas.height / 2 - 62, canvas.width - 48, 112);

  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(24, canvas.height / 2 - 62, canvas.width - 48, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('Fluffy Bird', canvas.width / 2, canvas.height / 2 - 16);

  ctx.font = '500 16px Segoe UI';
  wrapText(text, canvas.width / 2, canvas.height / 2 + 16, canvas.width - 90, 20);
  ctx.restore();
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;

  for (const word of words) {
    const candidate = `${line}${word} `;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = `${word} `;
      lineY += lineHeight;
    } else {
      line = candidate;
    }
  }

  ctx.fillText(line, x, lineY);
}

function render() {
  drawBackground();
  drawPipes();
  drawBird();
  drawTextOverlay();
}

function gameLoop() {
  update();
  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (state.gameOver) {
      resetGame();
    }
    jump();
  }
});

canvas.addEventListener('pointerdown', () => {
  if (state.gameOver) {
    resetGame();
  }
  jump();
});

restartButton.addEventListener('click', () => {
  resetGame();
});

resetGame();
gameLoop();
