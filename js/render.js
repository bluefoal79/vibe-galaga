function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#050817");
  gradient.addColorStop(0.55, "#090b18");
  gradient.addColorStop(1, "#02030a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = star.size > 1.6 ? "#a7f3d0" : "#dbeafe";
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }

  ctx.globalAlpha = 1;
}

function drawPlayer() {
  const blink = player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0;
  if (blink) {
    ctx.globalAlpha = 0.42;
  }

  ctx.save();
  ctx.translate(player.x, player.y);

  if (player.powerUps.shield > 0) {
    ctx.strokeStyle = "rgba(167, 243, 208, 0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 4, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(0, -player.height / 2);
  ctx.lineTo(player.width / 2, player.height / 2);
  ctx.lineTo(0, player.height / 2 - 8);
  ctx.lineTo(-player.width / 2, player.height / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(8, 9);
  ctx.lineTo(0, 5);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#34d399";
  ctx.fillRect(-4, 8, 8, 12);
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(-14, 12, 7, 9);
  ctx.fillRect(7, 12, 7, 9);

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  const topRow = enemy.row === 0;
  ctx.fillStyle = topRow ? "#fbbf24" : enemy.row % 2 === 0 ? "#fb7185" : "#34d399";
  ctx.beginPath();
  ctx.moveTo(-enemy.width / 2, 1);
  ctx.lineTo(-enemy.width / 2 + 7, -enemy.height / 2);
  ctx.lineTo(0, -enemy.height / 2 + 5);
  ctx.lineTo(enemy.width / 2 - 7, -enemy.height / 2);
  ctx.lineTo(enemy.width / 2, 1);
  ctx.lineTo(9, enemy.height / 2);
  ctx.lineTo(4, 7);
  ctx.lineTo(-4, 7);
  ctx.lineTo(-9, enemy.height / 2);
  ctx.closePath();
  ctx.fill();

  if (enemy.pattern === "zigzag") {
    ctx.strokeStyle = "#dbeafe";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(-2, -7);
    ctx.lineTo(3, -13);
    ctx.lineTo(11, -5);
    ctx.stroke();
  }

  if (enemy.pattern === "swoop") {
    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(-2, -18, 4, 7);
  }

  ctx.fillStyle = "#090b18";
  ctx.fillRect(-9, -2, 5, 5);
  ctx.fillRect(4, -2, 5, 5);
  ctx.fillStyle = "#e0f2fe";
  ctx.fillRect(-7, -1, 2, 2);
  ctx.fillRect(6, -1, 2, 2);

  ctx.restore();
}

function drawBullets() {
  ctx.fillStyle = "#a7f3d0";
  for (const bullet of playerBullets) {
    ctx.fillRect(
      bullet.x - bullet.width / 2,
      bullet.y - bullet.height / 2,
      bullet.width,
      bullet.height,
    );
  }

  ctx.fillStyle = "#fb7185";
  for (const bullet of enemyBullets) {
    ctx.fillRect(
      bullet.x - bullet.width / 2,
      bullet.y - bullet.height / 2,
      bullet.width,
      bullet.height,
    );
  }
}

function drawPowerUps() {
  for (const item of powerUps) {
    const color =
      item.type === "spread" ? "#fbbf24" : item.type === "rapid" ? "#38bdf8" : "#34d399";
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.fillStyle = color;
    ctx.fillRect(-item.width / 2, -item.height / 2, item.width, item.height);
    ctx.fillStyle = "#08111d";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.type === "spread" ? "S" : item.type === "rapid" ? "R" : "H", 0, 1);
    ctx.restore();
  }
}

function drawParticles() {
  for (const particle of particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.fillRect(
      particle.x - particle.size / 2,
      particle.y - particle.size / 2,
      particle.size,
      particle.size,
    );
  }
  ctx.globalAlpha = 1;
}

function draw() {
  drawBackground();
  drawBullets();
  drawPowerUps();

  for (const enemy of enemies) {
    drawEnemy(enemy);
  }

  drawPlayer();
  drawParticles();

  if (game.state === "ready") {
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(WIDTH / 2 - 120, HEIGHT - 64, 240, 2);
  }
}

function loop(timestamp) {
  const dt = Math.min((timestamp - game.lastTime) / 1000 || 0, 0.033);
  game.lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}
