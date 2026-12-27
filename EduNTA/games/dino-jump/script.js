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
  ctx.save();

  ctx.translate(dino.x, dino.y);

  const airborne = dino.y < ground - dino.height;
  const phase = running
    ? Math.sin(elapsed * 13)
    : 0;

  const stride = phase * 10;

  // Màu sắc nhân vật
  const shirt = "#294564";
  const pants = "#142B49";
  const skin = "#D9A77E";
  const shoes = "#D4A64F";

  // Hàm vẽ các đoạn tay và chân
  function limb(points, color, width) {
    ctx.beginPath();

    ctx.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  // Đầu
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(28, 8, 6, 0, Math.PI * 2);
  ctx.fill();

  // Tóc
  ctx.fillStyle = pants;
  ctx.beginPath();
  ctx.arc(27, 6, 6, Math.PI, Math.PI * 2);
  ctx.fill();

  // Thân người hơi nghiêng về phía trước
  limb([
    [28, 16],
    [24, 34]
  ], shirt, 8);

  // Tay phía sau
  limb([
    [26, 18],
    [18 - stride * 0.5, 26],
    [20 - stride * 0.7, 32]
  ], shirt, 4);

  // Tay phía trước
  limb([
    [28, 18],
    [32 + stride * 0.5, 25],
    [28 + stride * 0.7, 30]
  ], skin, 4);

  if (airborne) {
    // Tư thế khi đang nhảy
    limb([
      [24, 34],
      [15, 42],
      [12, 47]
    ], pants, 5);

    limb([
      [24, 34],
      [35, 40],
      [39, 47]
    ], pants, 5);

    // Giày
    limb([[12, 47], [17, 47]], shoes, 3);
    limb([[39, 47], [44, 47]], shoes, 3);

  } else {
    // Chân trái chuyển động khi chạy
    const leftKneeX = 23 + stride * 0.7;
    const leftFootX = 23 + stride;

    limb([
      [24, 34],
      [leftKneeX, 42],
      [leftFootX, 48]
    ], pants, 5);

    // Chân phải chuyển động ngược lại
    const rightKneeX = 25 - stride * 0.7;
    const rightFootX = 25 - stride;

    limb([
      [25, 34],
      [rightKneeX, 42],
      [rightFootX, 48]
    ], pants, 5);

    // Giày
    limb([
      [leftFootX, 48],
      [leftFootX + 5, 48]
    ], shoes, 3);

    limb([
      [rightFootX, 48],
      [rightFootX + 5, 48]
    ], shoes, 3);
  }

  ctx.restore();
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