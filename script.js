function initGameState() {
  if (!localStorage.getItem('gameState')) {
    localStorage.setItem('gameState', JSON.stringify({
      player1Ships: [], 
      player2Ships: [],
      player1Board: Array(10).fill().map(() => Array(10).fill('empty')), 
      player2Board: Array(10).fill().map(() => Array(10).fill('empty')),
      currentTurn: 'player1',
      player1Hits: 0,
      player2Hits: 0,
      player1ShipsRemaining: 5,
      player2ShipsRemaining: 5,
      totalMoves: 0,
      lastClicked: null, 
    }));
  }
}

function getState() {
  try {
    const state = JSON.parse(localStorage.getItem('gameState'));
    if (!state) throw new Error('No game state found');
    return state;
  } catch (e) {
    console.error('Error parsing game state:', e);
    initGameState();
    return JSON.parse(localStorage.getItem('gameState'));
  }
}

function setState(newState) {
  localStorage.setItem('gameState', JSON.stringify(newState));
}

const ships = {
  carrier: 5,
  battleship: 4,
  cruiser: 3,
  submarine: 3,
  destroyer: 2
};

let currentPlayer = 'player1';
let selectedShip = null;
let orientation = 'horizontal';

function renderBoard(boardId, boardData, isOwnBoard = true) {
  const board = document.getElementById(boardId);
  board.innerHTML = '';
  const state = getState();
  const lastClicked = state.lastClicked;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.x = x;
      cell.dataset.y = y;
      if (isOwnBoard && boardData[y][x] === 'ship') {
        cell.textContent = '🚢';
        cell.classList.add('ship-placed');
      } else if (boardData[y][x] === 'hit') {
        cell.textContent = '🔴';
        cell.classList.add('hit');
      } else if (boardData[y][x] === 'miss') {
        cell.textContent = '🌊';
        cell.classList.add('miss');
      } else if (boardData[y][x] === 'sunk') {
        cell.textContent = '🚢';
        cell.classList.add('sunk');
      } else if (lastClicked && lastClicked[0] === x && lastClicked[1] === y && boardData[y][x] === 'empty') {
        cell.textContent = '⚪';
      }
      if (isOwnBoard) {
        cell.addEventListener('click', placeShip);
      } else {
        cell.addEventListener('click', attack);
      }
      board.appendChild(cell);
    }
  }
}

function placeShip(e) {
  if (!selectedShip) return alert('Select a ship first');
  const x = parseInt(e.target.dataset.x);
  const y = parseInt(e.target.dataset.y);
  const state = getState();
  const board = currentPlayer === 'player1' ? state.player1Board : state.player2Board;
  const shipsArray = currentPlayer === 'player1' ? state.player1Ships : state.player2Ships;
  const length = ships[selectedShip];

  if (shipsArray.some(ship => ship.type === selectedShip)) {
    return alert('You can place only one of each ship type!');
  }

  let valid = true;
  const positions = [];
  for (let i = 0; i < length; i++) {
    const nx = orientation === 'horizontal' ? x + i : x;
    const ny = orientation === 'horizontal' ? y : y + i;
    if (nx >= 10 || ny >= 10 || board[ny][nx] !== 'empty') valid = false;
    positions.push([nx, ny]);
  }
  if (!valid) return alert('Invalid placement: Out of bounds or overlap!');

  positions.forEach(([nx, ny]) => board[ny][nx] = 'ship');
  shipsArray.push({ type: selectedShip, positions, sunk: false });
  setState(state);
  renderBoard('setup-board', board);

  document.querySelector(`.ship-btn[data-ship="${selectedShip}"]`).disabled = true;
  selectedShip = null;
}

function randomPlace() {
  const state = getState();
  const board = currentPlayer === 'player1' ? state.player1Board : state.player2Board;
  const shipsArray = currentPlayer === 'player1' ? state.player1Ships : state.player2Ships;
  board.forEach(row => row.fill('empty'));
  shipsArray.length = 0;

  Object.entries(ships).forEach(([type, length]) => {
    let placed = false;
    while (!placed) {
      const orient = Math.random() > 0.5 ? 'horizontal' : 'vertical';
      const x = Math.floor(Math.random() * 10);
      const y = Math.floor(Math.random() * 10);
      let valid = true;
      const positions = [];
      for (let i = 0; i < length; i++) {
        const nx = orient === 'horizontal' ? x + i : x;
        const ny = orient === 'horizontal' ? y : y + i;
        if (nx >= 10 || ny >= 10 || board[ny]?.[nx] !== 'empty') valid = false;
        positions.push([nx, ny]);
      }
      if (valid) {
        positions.forEach(([nx, ny]) => board[ny][nx] = 'ship');
        shipsArray.push({ type, positions, sunk: false });
        placed = true;
      }
    }
  });
  setState(state);
  renderBoard('setup-board', board);

  document.querySelectorAll('.ship-btn').forEach(btn => btn.disabled = true);
}

function readyPlayer() {
  const state = getState();
  const shipsArray = currentPlayer === 'player1' ? state.player1Ships : state.player2Ships;
  if (shipsArray.length !== 5) return alert('You must place exactly 5 ships (one of each type)!');
  if (currentPlayer === 'player1') {
    currentPlayer = 'player2';
    document.getElementById('player-label').textContent = 'Player 2 Setup';
    renderBoard('setup-board', state.player2Board);
    document.querySelectorAll('.ship-btn').forEach(btn => btn.disabled = false);
  } else {
    window.location.href = 'game.html';
  }
}

function toggleOrientation() {
  orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
  const btn = document.getElementById('toggle-orient');
  btn.textContent = `Orientation: ${orientation.charAt(0).toUpperCase() + orientation.slice(1)} ${orientation === 'horizontal' ? '↔' : '↕'}`;
}

if (window.location.pathname.endsWith('setup.html')) {
  initGameState();
  localStorage.clear();
  initGameState();
  renderBoard('setup-board', getState().player1Board);

  document.querySelectorAll('.ship-btn').forEach(btn => {
    btn.addEventListener('click', () => selectedShip = btn.dataset.ship);
  });

  document.getElementById('random-btn').addEventListener('click', randomPlace);
  document.getElementById('ready-btn').addEventListener('click', readyPlayer);
  document.getElementById('toggle-orient').addEventListener('click', toggleOrientation);
}

function renderOpponentBoard() {
  const state = getState();
  const opponentBoard = state.currentTurn === 'player1' ? state.player2Board : state.player1Board;
  renderBoard('game-board', opponentBoard, false);
  updateScoreboard();
}

function attack(e) {
  const x = parseInt(e.target.dataset.x);
  const y = parseInt(e.target.dataset.y);
  const state = getState();
  const opponentBoard = state.currentTurn === 'player1' ? state.player2Board : state.player1Board;
  const opponentShips = state.currentTurn === 'player1' ? state.player2Ships : state.player1Ships;

  if (opponentBoard[y][x] === 'hit' || opponentBoard[y][x] === 'miss' || opponentBoard[y][x] === 'sunk') {
    return;
  }

  state.totalMoves++;
  if (opponentBoard[y][x] === 'ship') {
    opponentBoard[y][x] = 'hit';
    e.target.textContent = '🔴';
    e.target.classList.add('hit');
    const hits = state.currentTurn === 'player1' ? 'player1Hits' : 'player2Hits';
    state[hits]++;
    opponentShips.forEach(ship => {
      if (ship.positions.some(pos => pos[0] === x && pos[1] === y)) {
        const allHit = ship.positions.every(pos => opponentBoard[pos[1]][pos[0]] === 'hit');
        if (allHit) {
          ship.sunk = true;
          ship.positions.forEach(pos => {
            opponentBoard[pos[1]][pos[0]] = 'sunk';
            const cell = document.querySelector(`.cell[data-x="${pos[0]}"][data-y="${pos[1]}"]`);
            cell.textContent = '🚢';
            cell.classList.remove('hit');
            cell.classList.add('sunk');
          });
          const remaining = state.currentTurn === 'player1' ? 'player2ShipsRemaining' : 'player1ShipsRemaining';
          state[remaining]--;
          if (state[remaining] === 0) {
            setState(state);
            window.location.href = 'gameover.html';
            return;
          }
        }
      }
    });
  } else {
    opponentBoard[y][x] = 'miss';
    e.target.textContent = '🌊';
    e.target.classList.add('miss');
  }

  state.lastClicked = [x, y];
  setState(state);
  renderOpponentBoard();
  handOverTurn();
}

function handOverTurn() {
  const state = getState();
  state.currentTurn = state.currentTurn === 'player1' ? 'player2' : 'player1';
  state.lastClicked = null;
  setState(state);
  const board = document.getElementById('game-board');
  board.classList.add('fade-out');
  const message = document.getElementById('turn-message');
  message.textContent = `Pass to ${state.currentTurn.toUpperCase()}`;
  message.style.display = 'block';
  setTimeout(() => {
    board.classList.remove('fade-out');
    message.style.display = 'none';
    renderOpponentBoard();
  }, 2000);
}

function updateScoreboard() {
  const state = getState();
  document.getElementById('current-turn').textContent = state.currentTurn.toUpperCase();
  document.getElementById('hits').textContent = state.currentTurn === 'player1' ? state.player1Hits : state.player2Hits;
  const remaining = state.currentTurn === 'player1' ? 'player2ShipsRemaining' : 'player1ShipsRemaining';
  document.getElementById('ships-remaining').textContent = state[remaining];
}

if (window.location.pathname.endsWith('game.html')) {
  renderOpponentBoard();
  document.getElementById('handover-btn').addEventListener('click', handOverTurn);
}

if (window.location.pathname.endsWith('gameover.html')) {
  const state = getState();
  const winner = state.player1ShipsRemaining === 0 ? 'Player 2' : 'Player 1';
  const accuracy = Math.round(((state.player1Hits + state.player2Hits) / state.totalMoves) * 100) || 0;
  document.getElementById('winner').textContent = `🎉 ${winner} Wins!`;
  document.getElementById('summary').textContent = `Total Moves: ${state.totalMoves}, Accuracy: ${accuracy}%`;
}

if (document.getElementById('particle-canvas')) {
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.zIndex = '-2';
  canvas.style.pointerEvents = 'none';

  const particles = [];
  for (let i = 0; i < 100; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 8 + 2,
      speed: Math.random() * 0.8 + 0.2,
      opacity: Math.random() * 0.5 + 0.3,
      color: `hsl(${Math.random() * 60 + 180}, 50%, ${Math.random() * 20 + 70}%)`
    });
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.opacity;
      ctx.fill();
      p.y -= p.speed;
      p.x += Math.sin(p.y * 0.01) * 0.5;
      if (p.y < -p.radius) {
        p.y = canvas.height + p.radius;
        p.x = Math.random() * canvas.width;
      }
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

class Particle {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = Math.random() * 5 + 2;
    this.speedX = Math.random() * 0.5 - 0.25;
    this.speedY = Math.random() * -0.5 - 0.5;
    this.opacity = Math.random() * 0.3 + 0.2;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;
    if (this.y < 0) this.y = this.canvas.height;
    if (this.x < 0) this.x = this.canvas.width;
    if (this.x > this.canvas.width) this.x = 0;
  }

  draw() {
    this.ctx.beginPath();
    this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    this.ctx.fillStyle = `rgba(0, 191, 255, ${this.opacity})`;
    this.ctx.fill();
  }
}

function initParticles() {
  const canvas = document.getElementById("particle-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const particleCount = 50;

  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle(canvas));
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(particle => {
      particle.update();
      particle.draw();
    });
    requestAnimationFrame(animate);
  }

  animate();

  window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initParticles();
});