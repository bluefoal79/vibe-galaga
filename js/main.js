function setKey(key, isDown) {
  const normalized = key.toLowerCase();

  if (normalized === "arrowleft" || normalized === "a") {
    input.left = isDown;
  }

  if (normalized === "arrowright" || normalized === "d") {
    input.right = isDown;
  }

  if (normalized === " " || normalized === "spacebar" || normalized === "w") {
    input.fire = isDown;
  }
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", " ", "Spacebar"].includes(event.key)) {
    event.preventDefault();
  }

  if (event.key === "Escape" || event.key.toLowerCase() === "p") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (game.state !== "playing" && (event.key === "Enter" || event.key === " ")) {
    if (game.state === "paused") {
      resumeGame();
    } else {
      startGame();
    }
    return;
  }

  setKey(event.key, true);
});

window.addEventListener("keyup", (event) => {
  setKey(event.key, false);
});

startButton.addEventListener("click", () => {
  if (game.state === "paused") {
    resumeGame();
    return;
  }
  startGame();
});

pauseButton.addEventListener("click", togglePause);
exitButton.addEventListener("click", returnToTitle);

for (const button of touchButtons) {
  const control = button.dataset.control;

  const setControl = (isDown) => {
    if (control === "left") {
      input.left = isDown;
    }
    if (control === "right") {
      input.right = isDown;
    }
    if (control === "fire") {
      input.fire = isDown;
    }
    button.classList.toggle("is-active", isDown);
  };

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (game.state !== "playing") {
      startGame();
    }
    button.setPointerCapture(event.pointerId);
    setControl(true);
  });

  button.addEventListener("pointerup", () => setControl(false));
  button.addEventListener("pointercancel", () => setControl(false));
  button.addEventListener("lostpointercapture", () => setControl(false));
}

game.highScore = loadHighScore();
createStars();
syncHud();
requestAnimationFrame(loop);
