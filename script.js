/* ===== Gomoku (五子棋) Game Logic ===== */
(() => {
  "use strict";

  const BOARD_SIZE = 15;
  const WIN_COUNT = 5;

  // State
  let board = [];       // 2D array: 0 = empty, 1 = black, 2 = white
  let currentPlayer = 1; // 1 = black, 2 = white
  let gameOver = false;
  let moveHistory = [];

  // DOM refs
  const boardEl = document.getElementById("board");
  const statusText = document.getElementById("statusText");
  const turnIcon = document.getElementById("turnIcon");
  const statusBar = document.getElementById("statusBar");
  const btnRestart = document.getElementById("btnRestart");
  const modalOverlay = document.getElementById("modalOverlay");
  const modalIcon = document.getElementById("modalIcon");
  const modalTitle = document.getElementById("modalTitle");
  const modalMessage = document.getElementById("modalMessage");
  const btnModalRestart = document.getElementById("btnModalRestart");

  // ───── Initialisation ─────

  function init() {
    board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
    currentPlayer = 1;
    gameOver = false;
    moveHistory = [];
    statusBar.classList.remove("win");
    updateStatus();
    renderBoard();
  }

  function renderBoard() {
    boardEl.innerHTML = "";

    // Star points (天元 & 星位)
    const starPositions = [
      [3, 3], [3, 11], [11, 3], [11, 11], [7, 7],
      [3, 7], [7, 3], [7, 11], [11, 7]
    ];
    starPositions.forEach(([r, c]) => {
      const dot = document.createElement("div");
      dot.className = "star-point";
      dot.style.left = `${c * getCellSize()}px`;
      dot.style.top = `${r * getCellSize()}px`;
      boardEl.appendChild(dot);
    });

    // Intersection cells
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.style.left = `${c * getCellSize()}px`;
        cell.style.top = `${r * getCellSize()}px`;

        if (board[r][c] === 1) cell.classList.add("black");
        else if (board[r][c] === 2) cell.classList.add("white");

        cell.addEventListener("click", onCellClick);
        boardEl.appendChild(cell);
      }
    }

    highlightLastMove();
  }

  function getCellSize() {
    // Read from CSS custom property at runtime
    const cs = getComputedStyle(boardEl);
    return parseFloat(cs.getPropertyValue("--cell-size"));
  }

  // ───── Game Play ─────

  function onCellClick(e) {
    if (gameOver) return;
    const r = parseInt(e.currentTarget.dataset.row);
    const c = parseInt(e.currentTarget.dataset.col);
    if (board[r][c] !== 0) return;

    // Place stone
    board[r][c] = currentPlayer;
    moveHistory.push({ r, c, player: currentPlayer });

    // Update cell visually
    const cell = e.currentTarget;
    cell.classList.add(currentPlayer === 1 ? "black" : "white");

    // Remove old last-move markers & set new one
    highlightLastMove();

    // Check win
    const winCells = checkWin(r, c, currentPlayer);
    if (winCells) {
      gameOver = true;
      highlightWin(winCells);
      showResult(currentPlayer);
      return;
    }

    // Check draw
    if (moveHistory.length === BOARD_SIZE * BOARD_SIZE) {
      gameOver = true;
      showDraw();
      return;
    }

    // Switch turn
    currentPlayer = currentPlayer === 1 ? 2 : 1;
    updateStatus();
  }

  // ───── Win Detection ─────

  const DIRECTIONS = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diagonal ↘
    [1, -1]  // diagonal ↙
  ];

  function checkWin(r, c, player) {
    for (const [dr, dc] of DIRECTIONS) {
      const cells = [[r, c]];
      // Forward
      for (let i = 1; i < WIN_COUNT; i++) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
        if (board[nr][nc] !== player) break;
        cells.push([nr, nc]);
      }
      // Backward
      for (let i = 1; i < WIN_COUNT; i++) {
        const nr = r - dr * i;
        const nc = c - dc * i;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
        if (board[nr][nc] !== player) break;
        cells.push([nr, nc]);
      }
      if (cells.length >= WIN_COUNT) return cells;
    }
    return null;
  }

  // ───── UI Helpers ─────

  function updateStatus() {
    const label = currentPlayer === 1 ? "黑子的回合" : "白子的回合";
    statusText.textContent = label;
    turnIcon.className = "stone-icon " + (currentPlayer === 1 ? "black-icon" : "white-icon");
  }

  function highlightLastMove() {
    boardEl.querySelectorAll(".last-move").forEach(el => el.classList.remove("last-move"));
    if (moveHistory.length > 0) {
      const last = moveHistory[moveHistory.length - 1];
      const cell = boardEl.querySelector(`.cell[data-row="${last.r}"][data-col="${last.c}"]`);
      if (cell) cell.classList.add("last-move");
    }
  }

  function highlightWin(cells) {
    cells.forEach(([r, c]) => {
      const cell = boardEl.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
      if (cell) cell.classList.add("win-cell");
    });
    statusBar.classList.add("win");
    const winner = currentPlayer === 1 ? "黑子" : "白子";
    statusText.textContent = `🎉 ${winner}獲勝！`;
  }

  function showResult(player) {
    const winner = player === 1 ? "黑子" : "白子";
    modalTitle.textContent = "🎉 遊戲結束";
    modalMessage.textContent = `${winner}獲勝！恭喜！`;
    modalIcon.className = "modal-icon";
    modalIcon.style.background = player === 1
      ? "radial-gradient(circle at 35% 30%, #555, #1a1a1a)"
      : "radial-gradient(circle at 35% 30%, #fff, #d4d4d4)";
    modalOverlay.classList.add("active");
  }

  function showDraw() {
    statusText.textContent = "🤝 平局！";
    modalTitle.textContent = "🤝 平局";
    modalMessage.textContent = "棋盤已滿，雙方平手！";
    modalIcon.className = "modal-icon";
    modalIcon.style.background = "linear-gradient(135deg, #1a1a1a 50%, #f0f0f0 50%)";
    modalOverlay.classList.add("active");
  }

  function restart() {
    modalOverlay.classList.remove("active");
    init();
  }

  // ───── Events ─────

  btnRestart.addEventListener("click", restart);
  btnModalRestart.addEventListener("click", restart);

  // Close modal on overlay click
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) restart();
  });

  // ───── Start ─────
  init();
})();
