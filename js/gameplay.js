function assignEnemyPattern(row, col) {
  if (game.level <= 1) {
    return "formation";
  }
  if (game.level === 2) {
    return row >= 1 && col % 2 === 0 ? "zigzag" : "formation";
  }
  if (row === 0 && col % 3 === 1) {
    return "swoop";
  }
  return (row + col + game.level) % 3 === 0 ? "zigzag" : "formation";
}

function spawnEnemies() {
  enemies = [];
  const cols = 7;
  const rows = Math.min(5, 3 + Math.floor((game.level - 1) / 2));
  const gapX = 54;
  const gapY = 42;
  const startX = (WIDTH - (cols - 1) * gapX) / 2;
  const startY = 62;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = startX + col * gapX;
      const y = startY + row * gapY;
      enemies.push({
        x,
        y,
        width: 32,
        height: 26,
        row,
        col,
        phase: Math.random() * Math.PI * 2,
        value: 120 - row * 10,
        pattern: assignEnemyPattern(row, col),
        homeX: x,
        homeY: y,
        swooping: false,
        swoopCooldown: randomBetween(1.4, 3.8),
        zigzagOffset: randomBetween(0, Math.PI * 2),
      });
    }
  }

  game.formationDir = 1;
  game.formationStep = 0;
  game.enemyFireTimer = Math.max(0.45, 1.2 - game.level * 0.08);
}

function startGame() {
  game.state = "playing";
  game.score = 0;
  game.level = 1;
  game.lives = 3;
  playerBullets = [];
  enemyBullets = [];
  particles = [];
  powerUps = [];
  clearPlayerPowers();
  clearInput();
  resetPlayer();
  spawnEnemies();
  syncHud();
  setOverlay(false, "Star Wing", "", "Start");
}

function nextLevel() {
  game.level += 1;
  playerBullets = [];
  enemyBullets = [];
  powerUps = [];
  resetPlayer();
  spawnEnemies();
  syncHud();
}

function endGame(message) {
  game.state = "gameOver";
  clearInput();
  updateHighScore();
  syncHud();
  setOverlay(true, "Mission Failed", `${message} High score: ${game.highScore}`, "Restart");
}

function returnToTitle() {
  game.state = "ready";
  clearInput();
  game.score = 0;
  game.level = 1;
  game.lives = 3;
  playerBullets = [];
  enemyBullets = [];
  enemies = [];
  particles = [];
  powerUps = [];
  clearPlayerPowers();
  resetPlayer();
  syncHud();
  setOverlay(true, "Star Wing", "Hold the line and clear the formation.", "Start");
}

function pauseGame() {
  if (game.state !== "playing") {
    return;
  }
  game.state = "paused";
  clearInput();
  syncHud();
  setOverlay(true, "Paused", "Press P, Escape, or Resume to continue.", "Resume");
}

function resumeGame() {
  if (game.state !== "paused") {
    return;
  }
  game.state = "playing";
  clearInput();
  syncHud();
  setOverlay(false, "Star Wing", "", "Start");
}

function togglePause() {
  if (game.state === "playing") {
    pauseGame();
    return;
  }
  if (game.state === "paused") {
    resumeGame();
  }
}

function spawnPlayerShot(offsetX, velocityX = 0) {
  playerBullets.push({
    x: player.x + offsetX,
    y: player.y - player.height / 2,
    width: 4,
    height: 14,
    speed: 520,
    velocityX,
  });
}

function firePlayerBullet() {
  const rapid = player.powerUps.rapid > 0;
  const spread = player.powerUps.spread > 0;
  const cap = spread ? 6 : 3;
  const cooldown = rapid ? 0.1 : 0.18;

  if (player.cooldown > 0 || playerBullets.length >= cap) {
    return;
  }

  if (spread) {
    spawnPlayerShot(-10, -110);
    spawnPlayerShot(0, 0);
    spawnPlayerShot(10, 110);
  } else {
    spawnPlayerShot(0, 0);
  }

  player.cooldown = cooldown;
}

function fireEnemyBullet(enemy) {
  const targetX = clamp(player.x - enemy.x, -140, 140) * 0.2;
  enemyBullets.push({
    x: enemy.x,
    y: enemy.y + enemy.height / 2,
    width: 5,
    height: 13,
    speed: 180 + game.level * 18,
    velocityX: enemy.swooping ? targetX : targetX * 0.35,
  });
}

function rectsOverlap(a, b) {
  return (
    a.x - a.width / 2 < b.x + b.width / 2 &&
    a.x + a.width / 2 > b.x - b.width / 2 &&
    a.y - a.height / 2 < b.y + b.height / 2 &&
    a.y + a.height / 2 > b.y - b.height / 2
  );
}

function addExplosion(x, y, color, amount = 14) {
  for (let i = 0; i < amount; i += 1) {
    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(40, 180);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: randomBetween(2, 5),
      life: randomBetween(0.34, 0.76),
      maxLife: 0.76,
      color,
    });
  }
}

function maybeDropPowerUp(enemy) {
  const dropRate = 0.14;
  if (Math.random() > dropRate) {
    return;
  }

  const type = POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)];
  powerUps.push({
    x: enemy.x,
    y: enemy.y,
    width: 18,
    height: 18,
    speed: 92,
    type,
  });
}

function applyPowerUp(type) {
  if (type === "spread") {
    player.powerUps.spread = 7;
  }
  if (type === "rapid") {
    player.powerUps.rapid = 6;
  }
  if (type === "shield") {
    player.powerUps.shield = 10;
  }
  syncHud();
}

function hitPlayer() {
  if (player.invulnerable > 0 || game.state !== "playing") {
    return;
  }

  if (player.powerUps.shield > 0) {
    player.powerUps.shield = 0;
    player.invulnerable = 0.7;
    addExplosion(player.x, player.y, "#a7f3d0", 14);
    syncHud();
    return;
  }

  game.lives -= 1;
  syncHud();
  addExplosion(player.x, player.y, "#38bdf8", 24);

  if (game.lives <= 0) {
    endGame(`Final score: ${game.score}.`);
    return;
  }

  resetPlayer();
}

function updateStars(dt) {
  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > HEIGHT) {
      star.x = randomBetween(0, WIDTH);
      star.y = randomBetween(-20, -2);
      star.size = randomBetween(0.7, 2.2);
      star.speed = randomBetween(14, 64);
      star.alpha = randomBetween(0.35, 0.95);
    }
  }
}

function updatePlayer(dt) {
  const direction = Number(input.right) - Number(input.left);
  player.x += direction * player.speed * dt;
  player.x = clamp(player.x, player.width / 2 + 10, WIDTH - player.width / 2 - 10);
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  for (const type of POWER_TYPES) {
    player.powerUps[type] = Math.max(0, player.powerUps[type] - dt);
  }

  if (input.fire) {
    firePlayerBullet();
  }
}

function updateBullets(dt) {
  for (const bullet of playerBullets) {
    bullet.y -= bullet.speed * dt;
    bullet.x += (bullet.velocityX || 0) * dt;
  }

  for (const bullet of enemyBullets) {
    bullet.y += bullet.speed * dt;
    bullet.x += (bullet.velocityX || 0) * dt;
  }

  playerBullets = playerBullets.filter(
    (bullet) => bullet.y + bullet.height > 0 && bullet.x > -20 && bullet.x < WIDTH + 20,
  );
  enemyBullets = enemyBullets.filter(
    (bullet) => bullet.y - bullet.height < HEIGHT && bullet.x > -20 && bullet.x < WIDTH + 20,
  );
}

function updatePowerUps(dt) {
  for (const item of powerUps) {
    item.y += item.speed * dt;
  }
  powerUps = powerUps.filter((item) => item.y - item.height < HEIGHT + 16);
}

function updateFormationAnchors(dt) {
  const speed = 42 + game.level * 7;
  let minX = Infinity;
  let maxX = -Infinity;

  for (const enemy of enemies) {
    if (enemy.swooping) {
      continue;
    }
    enemy.homeX += game.formationDir * speed * dt;
    minX = Math.min(minX, enemy.homeX - enemy.width / 2);
    maxX = Math.max(maxX, enemy.homeX + enemy.width / 2);
  }

  if (minX <= 18 || maxX >= WIDTH - 18) {
    game.formationDir *= -1;
    game.formationStep += 1;
    for (const enemy of enemies) {
      if (!enemy.swooping) {
        enemy.homeY += 18;
      }
    }
  }
}

function updateEnemyPatterns(dt) {
  const levelBias = Math.min(0.95, 0.16 + game.level * 0.03);

  for (const enemy of enemies) {
    enemy.phase += dt * 3;

    if (enemy.pattern === "swoop" && !enemy.swooping) {
      enemy.swoopCooldown -= dt;
      if (
        game.level >= 3 &&
        enemy.swoopCooldown <= 0 &&
        Math.random() < 0.55 * levelBias
      ) {
        enemy.swooping = true;
        enemy.swoopVX = clamp((player.x - enemy.x) * 1.1, -180, 180);
        enemy.swoopVY = 120 + game.level * 18;
      }
    }

    if (enemy.swooping) {
      enemy.x += enemy.swoopVX * dt;
      enemy.y += enemy.swoopVY * dt;
      enemy.swoopVX *= 1 + dt * 0.32;
      enemy.swoopVY += 120 * dt;
      if (enemy.y > HEIGHT + 40) {
        enemy.swooping = false;
        enemy.homeX = clamp(randomBetween(70, WIDTH - 70), 32, WIDTH - 32);
        enemy.homeY = randomBetween(56, 150);
        enemy.x = enemy.homeX;
        enemy.y = enemy.homeY;
        enemy.swoopCooldown = randomBetween(2.8, 5.4);
      }
      continue;
    }

    let offsetX = 0;
    let offsetY = 0;
    if (enemy.pattern === "zigzag") {
      offsetX = Math.sin(enemy.phase * 1.9 + enemy.zigzagOffset) * 14;
      offsetY = Math.cos(enemy.phase * 1.3 + enemy.zigzagOffset) * 5;
    } else {
      offsetY = Math.sin(enemy.phase) * 2;
    }

    enemy.x = enemy.homeX + offsetX;
    enemy.y = enemy.homeY + offsetY;
  }
}

function updateEnemies(dt) {
  if (!enemies.length) {
    nextLevel();
    return;
  }

  updateFormationAnchors(dt);
  updateEnemyPatterns(dt);

  const lowestEnemy = enemies.reduce((lowest, enemy) => Math.max(lowest, enemy.y), 0);
  if (lowestEnemy > player.y - 34) {
    endGame(`The formation broke through. Score: ${game.score}.`);
    return;
  }

  game.enemyFireTimer -= dt;
  if (game.enemyFireTimer <= 0) {
    const shooters = enemies.filter((enemy) => {
      if (enemy.swooping) {
        return true;
      }
      return !enemies.some(
        (other) =>
          other !== enemy &&
          !other.swooping &&
          Math.abs(other.homeX - enemy.homeX) < 8 &&
          other.homeY > enemy.homeY,
      );
    });

    const shooter = shooters[Math.floor(Math.random() * shooters.length)];
    if (shooter) {
      fireEnemyBullet(shooter);
    }

    const baseDelay = Math.max(0.34, 1.15 - game.level * 0.08);
    game.enemyFireTimer = randomBetween(baseDelay * 0.7, baseDelay * 1.25);
  }
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - dt * 1.8;
    particle.vy *= 1 - dt * 1.8;
    particle.life -= dt;
  }

  particles = particles.filter((particle) => particle.life > 0);
}

function handleCollisions() {
  const remainingPlayerBullets = [];
  const remainingEnemies = [...enemies];

  for (const bullet of playerBullets) {
    const hitIndex = remainingEnemies.findIndex((enemy) => rectsOverlap(bullet, enemy));

    if (hitIndex === -1) {
      remainingPlayerBullets.push(bullet);
      continue;
    }

    const [enemy] = remainingEnemies.splice(hitIndex, 1);
    game.score += enemy.value + game.level * 5;
    updateHighScore();
    maybeDropPowerUp(enemy);
    addExplosion(enemy.x, enemy.y, enemy.row === 0 ? "#fbbf24" : "#fb7185");
  }

  playerBullets = remainingPlayerBullets;
  enemies = remainingEnemies;

  const remainingEnemyBullets = [];
  for (const bullet of enemyBullets) {
    if (rectsOverlap(bullet, player)) {
      hitPlayer();
    } else {
      remainingEnemyBullets.push(bullet);
    }
  }
  enemyBullets = remainingEnemyBullets;

  powerUps = powerUps.filter((item) => {
    if (rectsOverlap(item, player)) {
      applyPowerUp(item.type);
      addExplosion(item.x, item.y, item.type === "shield" ? "#a7f3d0" : "#38bdf8", 10);
      return false;
    }
    return true;
  });

  const enemyBodyHit = enemies.some((enemy) => rectsOverlap(enemy, player));
  if (enemyBodyHit) {
    hitPlayer();
  }

  syncHud();
}

function update(dt) {
  updateStars(dt);
  updateParticles(dt);

  if (game.state !== "playing") {
    return;
  }

  updatePlayer(dt);
  updateBullets(dt);
  updatePowerUps(dt);
  updateEnemies(dt);
  if (game.state !== "playing") {
    return;
  }
  handleCollisions();
}
