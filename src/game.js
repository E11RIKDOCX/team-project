(function () {
  "use strict";

  var GRID_SIZE = 20;
  var START_LENGTH = 4;
  var TICK_MS = 115;
  var canvas = document.getElementById("game");
  var context = canvas.getContext("2d");
  var scoreElement = document.getElementById("score");
  var bestElement = document.getElementById("best");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlayTitle");
  var startButton = document.getElementById("startButton");
  var pauseButton = document.getElementById("pauseButton");

  function SnakeGame(random) {
    this.random = random || Math.random;
    this.reset();
  }

  SnakeGame.prototype.reset = function () {
    var middle = Math.floor(GRID_SIZE / 2);
    this.snake = [];
    for (var i = 0; i < START_LENGTH; i += 1) {
      this.snake.push({ x: middle - i, y: middle });
    }
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.score = 0;
    this.running = false;
    this.paused = false;
    this.food = this.createFood();
  };

  SnakeGame.prototype.createFood = function () {
    var empty = [];
    for (var y = 0; y < GRID_SIZE; y += 1) {
      for (var x = 0; x < GRID_SIZE; x += 1) {
        if (!this.snake || !this.snake.some(function (segment) {
          return segment.x === x && segment.y === y;
        })) {
          empty.push({ x: x, y: y });
        }
      }
    }
    return empty[Math.floor(this.random() * empty.length)];
  };

  SnakeGame.prototype.setDirection = function (direction) {
    if (direction.x === -this.direction.x && direction.y === -this.direction.y) {
      return false;
    }
    this.nextDirection = direction;
    return true;
  };

  SnakeGame.prototype.step = function () {
    this.direction = this.nextDirection;
    var head = this.snake[0];
    var nextHead = { x: head.x + this.direction.x, y: head.y + this.direction.y };

    if (nextHead.x < 0 || nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 || nextHead.y >= GRID_SIZE ||
        this.snake.some(function (segment) { return segment.x === nextHead.x && segment.y === nextHead.y; })) {
      this.running = false;
      return false;
    }

    this.snake.unshift(nextHead);
    if (nextHead.x === this.food.x && nextHead.y === this.food.y) {
      this.score += 10;
      this.food = this.createFood();
    } else {
      this.snake.pop();
    }
    return true;
  };

  function Renderer() {
    this.cell = canvas.width / GRID_SIZE;
  }

  Renderer.prototype.draw = function (game) {
    context.fillStyle = "#0d1428";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = "rgba(139,160,205,.08)";
    context.lineWidth = 1;
    for (var i = 1; i < GRID_SIZE; i += 1) {
      var position = i * this.cell;
      context.beginPath();
      context.moveTo(position, 0);
      context.lineTo(position, canvas.height);
      context.stroke();
      context.beginPath();
      context.moveTo(0, position);
      context.lineTo(canvas.width, position);
      context.stroke();
    }

    context.fillStyle = "#ff6b81";
    context.beginPath();
    context.arc(
      (game.food.x + .5) * this.cell,
      (game.food.y + .5) * this.cell,
      this.cell * .32,
      0,
      Math.PI * 2
    );
    context.fill();

    game.snake.forEach(function (segment, index) {
      context.fillStyle = index === 0 ? "#67d391" : "#47b777";
      context.fillRect(
        segment.x * this.cell + 2,
        segment.y * this.cell + 2,
        this.cell - 4,
        this.cell - 4
      );
    }, this);
  };

  var game = new SnakeGame();
  var renderer = new Renderer();
  var timer = null;
  var best = Number(localStorage.getItem("snake-best") || 0);
  bestElement.textContent = String(best);

  function updateScore() {
    scoreElement.textContent = String(game.score);
    if (game.score > best) {
      best = game.score;
      localStorage.setItem("snake-best", String(best));
      bestElement.textContent = String(best);
    }
  }

  function stopLoop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startLoop() {
    stopLoop();
    timer = setInterval(function () {
      if (!game.running || game.paused) return;
      if (!game.step()) {
        stopLoop();
        updateScore();
        overlayTitle.textContent = "Игра окончена — " + game.score + " очков";
        startButton.textContent = "Играть снова";
        overlay.classList.remove("hidden");
        pauseButton.disabled = true;
        return;
      }
      updateScore();
      renderer.draw(game);
    }, TICK_MS);
  }

  function startGame() {
    game.reset();
    game.running = true;
    game.paused = false;
    overlay.classList.add("hidden");
    pauseButton.disabled = false;
    pauseButton.textContent = "Пауза";
    updateScore();
    renderer.draw(game);
    startLoop();
  }

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", function () {
    if (!game.running) return;
    game.paused = !game.paused;
    pauseButton.textContent = game.paused ? "Продолжить" : "Пауза";
  });

  var directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  var keyDirections = {
    ArrowUp: directions.up, w: directions.up, W: directions.up,
    ArrowDown: directions.down, s: directions.down, S: directions.down,
    ArrowLeft: directions.left, a: directions.left, A: directions.left,
    ArrowRight: directions.right, d: directions.right, D: directions.right
  };

  window.addEventListener("keydown", function (event) {
    var direction = keyDirections[event.key];
    if (direction) {
      event.preventDefault();
      game.setDirection(direction);
    }
  });

  document.querySelectorAll("[data-direction]").forEach(function (button) {
    button.addEventListener("click", function () {
      game.setDirection(directions[button.dataset.direction]);
    });
  });

  window.SnakeGame = SnakeGame;
  window.SnakeGameConfig = { GRID_SIZE: GRID_SIZE, START_LENGTH: START_LENGTH };
  renderer.draw(game);
})();
