document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("dinoCanvas");
  const ctx = canvas.getContext("2d");

  const scoreElement = document.getElementById("dinoScore");
  const bestElement = document.getElementById("dinoBestScore");
  const statusElement = document.getElementById("dinoStatus");
  const startButton = document.getElementById("dinoStart");
  const jumpButton = document.getElementById("dinoJump");

  const ground = 225;
  const gravity = 1800;
  const jumpVelocity = -650;

  const dino = {
    x: 80,
    y: ground - 50,
    width: 48,
    height: 50,
    velocityY: 0
  };

  let obstacles = [];
  let score = 0;
  let bestScore = Number(localStorage.getItem("eduntaDinoBest") || 0);
  let running = false;
  let lastTime = 0;
  let nextObstacle = 1.5;
  let elapsed = 0;
  let animationId = 0;

  function formatScore(value) {
    return Math.floor(value).toString().padStart(4, "0");
  }

  function updateScore() {
    scoreElement.textContent = formatScore(score);
    bestElement.textContent = formatScore(bestScore);
  }

  function drawDino() {
    ctx.fillStyle = "#294564";
    ctx.fillRect(dino.x, dino.y, dino.width, dino.height);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(dino.x + 32, dino.y + 10, 6, 6);
  }

  function drawGround() {
    ctx.fillStyle = "#142B49";
    ctx.fillRect(0, ground, canvas.width, 3);
  }

  function drawObstacles() {
    ctx.fillStyle = "#D4A64F";

    obstacles.forEach(obstacle => {
      ctx.fillRect(
        obstacle.x,
        obstacle.y,
        obstacle.width,
        obstacle.height
      );
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGround();
    drawDino();
    drawObstacles();
  }

  function jump() {
    if (!running) return;

    if (dino.y >= ground - dino.height) {
      dino.velocityY = jumpVelocity;
    }
  }

  function spawnObstacle() {
    const height = 30 + Math.random() * 25;

    obstacles.push({
      x: canvas.width,
      y: ground - height,
      width: 25,
      height: height
    });
  }

  function isColliding(a, b) {
    return (
      a.x + 6 < b.x + b.width &&
      a.x + a.width - 6 > b.x &&
      a.y + 5 < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function gameOver() {
    running = false;

    if (score > bestScore) {
      bestScore = Math.floor(score);
      localStorage.setItem("eduntaDinoBest", bestScore);
    }

    updateScore();
    statusElement.textContent = "Trò chơi kết thúc! Nhấn Bắt đầu để chơi lại.";
    startButton.textContent = "Chơi lại";
  }

  function gameLoop(timestamp) {
    if (!running) return;

    if (!lastTime) lastTime = timestamp;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.03);
    lastTime = timestamp;

    elapsed += dt;
    score += dt * 10;

    dino.velocityY += gravity * dt;
    dino.y += dino.velocityY * dt;

    if (dino.y >= ground - dino.height) {
      dino.y = ground - dino.height;
      dino.velocityY = 0;
    }

    nextObstacle -= dt;

    if (nextObstacle <= 0) {
      spawnObstacle();
      nextObstacle = 1.4 + Math.random() * 0.7;
    }

    const speed = Math.min(340, 270 + elapsed * 4);

    obstacles.forEach(obstacle => {
      obstacle.x -= speed * dt;
    });

    obstacles = obstacles.filter(obstacle => obstacle.x + obstacle.width > 0);

    updateScore();
    draw();

    if (obstacles.some(obstacle => isColliding(dino, obstacle))) {
      gameOver();
      return;
    }

    animationId = requestAnimationFrame(gameLoop);
  }

  function startGame() {
    cancelAnimationFrame(animationId);

    obstacles = [];
    score = 0;
    elapsed = 0;
    lastTime = 0;
    nextObstacle = 1.5;

    dino.y = ground - dino.height;
    dino.velocityY = 0;

    running = true;

    startButton.textContent = "Chơi lại";
    statusElement.textContent = "Trò chơi đang diễn ra!";

    updateScore();
    draw();

    animationId = requestAnimationFrame(gameLoop);
  }

  document.addEventListener("keydown", event => {
    if (event.code === "Space") {
      event.preventDefault();
      jump();
    }
  });

  startButton.addEventListener("click", startGame);
  jumpButton.addEventListener("click", jump);
  canvas.addEventListener("pointerdown", jump);

  updateScore();
  draw();
});