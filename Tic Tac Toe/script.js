document.addEventListener("DOMContentLoaded", () => {
    const cells = document.querySelectorAll(".cell");
    const statusBanner = document.getElementById("status-banner");
    const statusIcon = document.getElementById("status-icon");
    const statusText = document.getElementById("status-text");
    
    const scoreXEl = document.getElementById("score-x");
    const scoreOEl = document.getElementById("score-o");
    const scoreTiesEl = document.getElementById("score-ties");
    
    const cardX = document.getElementById("card-x");
    const cardO = document.getElementById("card-o");
    
    const restartBtn = document.getElementById("restart-btn");
    const newGameBtn = document.getElementById("new-game-btn");

  //--- Game State Variables
  let boardState = ["", "", "", "", "", "", "", "", ""];
  let currentPlayer = "X";
  let gameActive = true;

  //--- Load saved scores from Local Storage or initialize to 0
  let scores = JSON.parse(localStorage.getItem("ttt_scores")) || {
    X: 0,
    O: 0,
    ties: 0,
  };

  //--- All 8 possible winning index combinations
  const winningCombinations = [
    [0, 1, 2], // Top row
    [3, 4, 5], // Middle row
    [6, 7, 8], // Bottom row
    [0, 3, 6], // Left column
    [1, 4, 7], // Middle column
    [2, 5, 8], // Right column
    [0, 4, 8], // Diagonal top-left to bottom-right
    [2, 4, 6], // Diagonal top-right to bottom-left
  ];

  //--- Initialization & Local Storage
  function initGame() {
    updateScoreboardUI();
    updateTurnIndicator();
  }
  function saveScores() {
    localStorage.setItem("ttt_scores", JSON.stringify(scores));
  }

  //--- Core Game Logic
  function handleCellClick(event) {
    const clickedCell = event.currentTarget;
    const cellIndex = parseInt(clickedCell.getAttribute("data-index"), 10);

    //--- Prevent move if cell is already occupied or game has ended
    if (boardState[cellIndex] !== "" || !gameActive) {
      return;
    }

    //--- Update state and cell UI
    boardState[cellIndex] = currentPlayer;
    renderCellMark(clickedCell, currentPlayer);

    //--- Check for win or draw
    evaluateGameOutcome();
  }

  function renderCellMark(cell, player) {
    cell.classList.add("taken", player === "X" ? "x-mark" : "o-mark");
    cell.innerHTML =
      player === "X"
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-regular fa-circle"></i>';
  }
  function evaluateGameOutcome() {
    let roundWon = false;
    let winningLine = [];

    for (let i = 0; i < winningCombinations.length; i++) {
      const [a, b, c] = winningCombinations[i];
      if (
        boardState[a] !== "" &&
        boardState[a] === boardState[b] &&
        boardState[a] === boardState[c]
      ) {
        roundWon = true;
        winningLine = [a, b, c];
        break;
      }
    }

    if (roundWon) {
      handleWin(winningLine);
      return;
    }

    //--- Check for draw (no empty strings left in boardState)
    if (!boardState.includes("")) {
      handleDraw();
      return;
    }

    //--- Switch turns if game continues
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    updateTurnIndicator();
  }

  function handleWin(winningLine) {
    gameActive = false;

    //--- Highlight winning cells and lock remaining cells
    winningLine.forEach((index) => {
      cells[index].classList.add("winner");
    });
    cells.forEach((cell) => cell.classList.add("game-over"));

    //--- Update score
    scores[currentPlayer]++;
    saveScores();
    updateScoreboardUI();

    //--- Update banner
    statusBanner.classList.add("win-state");
    statusIcon.className = "fa-solid fa-trophy";
    statusText.textContent = `Player ${currentPlayer} Wins!`;
  }
  function handleDraw() {
    gameActive = false;
    cells.forEach((cell) => cell.classList.add("game-over"));

    //--- Update draw score
    scores.ties++;
    saveScores();
    updateScoreboardUI();

    //--- Update banner
    statusIcon.className = "fa-solid fa-handshake";
    statusText.textContent = "It's a Draw!";
  }

  //--- UI Updates & Board Resets
  function updateTurnIndicator() {
    statusBanner.classList.remove("win-state");

    if (currentPlayer === "X") {
      statusIcon.className = "fa-solid fa-xmark x-color";
      statusText.textContent = "Player X's Turn";
      cardX.classList.add("active");
      cardO.classList.remove("active");
    } else {
      statusIcon.className = "fa-regular fa-circle o-color";
      statusText.textContent = "Player O's Turn";
      cardO.classList.add("active");
      cardX.classList.remove("active");
    }
  }

  function updateScoreboardUI() {
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreTiesEl.textContent = scores.ties;
  }

  //--- Restart current round (keeps scores intact)
  function restartRound() {
    boardState = ["", "", "", "", "", "", "", "", ""];
    currentPlayer = "X";
    gameActive = true;

    cells.forEach((cell) => {
      cell.innerHTML = "";
      cell.className = "cell";
    });
    updateTurnIndicator();
  }

  //--- Full reset (clears board and resets all scores to 0)
  function resetAllScores() {
    scores = { X: 0, O: 0, ties: 0 };
    saveScores();
    updateScoreboardUI();
    restartRound();
  }

  // --- Event Listeners
  cells.forEach((cell) => cell.addEventListener("click", handleCellClick));
  restartBtn.addEventListener("click", restartRound);
  newGameBtn.addEventListener("click", resetAllScores);

  // Start application
  initGame();
});