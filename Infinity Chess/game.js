
const game = new Chess();

const boardElement = document.getElementById("chessBoard");
const statusElement = document.getElementById("gameStatus");
const descriptionElement = document.getElementById("statusDescription");
const movesList = document.getElementById("movesList");
const moveCount = document.getElementById("moveCount");

const undoButton = document.getElementById("undoButton");
const newGameButton = document.getElementById("newGameButton");

const whiteIndicator = document.getElementById("whiteIndicator");
const blackIndicator = document.getElementById("blackIndicator");

const whitePlayer = document.getElementById("whitePlayer");
const blackPlayer = document.getElementById("blackPlayer");

const promotionOverlay = document.getElementById("promotionOverlay");

const pieces = {
    w: {
        k: "♔",
        q: "♕",
        r: "♖",
        b: "♗",
        n: "♘",
        p: "♙"
    },
    b: {
        k: "♚",
        q: "♛",
        r: "♜",
        b: "♝",
        n: "♞",
        p: "♟︎"
    }
};

let selectedSquare = null;
let possibleMoves = [];
let lastMove = null;
let pendingPromotion = null;

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

function getSquare(row, col) {
    return files[col] + (8 - row);
}

function renderBoard() {
    boardElement.innerHTML = "";

    const position = game.board();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const squareName = getSquare(row, col);
            const piece = position[row][col];

            const square = document.createElement("button");

            square.type = "button";
            square.className =
                "square " + ((row + col) % 2 === 0 ? "light" : "dark");

            square.dataset.square = squareName;
            square.setAttribute("aria-label", squareName);

            if (selectedSquare === squareName) {
                square.classList.add("selected");
            }

            if (
                lastMove &&
                (lastMove.from === squareName || lastMove.to === squareName)
            ) {
                square.classList.add("last-move");
            }

            const moveHere = possibleMoves.find(
                move => move.to === squareName
            );

            if (moveHere) {
                square.classList.add(
                    piece ? "legal-capture" : "legal-target"
                );
            }

            if (piece) {
                const pieceElement = document.createElement("span");

                pieceElement.className =
                    "piece " +
                    (piece.color === "w" ? "white-piece" : "black-piece");

                pieceElement.textContent =
                    pieces[piece.color][piece.type];

                square.appendChild(pieceElement);
            }

            if (col === 0) {
                const rank = document.createElement("span");
                rank.className = "coordinate rank";
                rank.textContent = 8 - row;
                square.appendChild(rank);
            }

            if (row === 7) {
                const file = document.createElement("span");
                file.className = "coordinate file";
                file.textContent = files[col];
                square.appendChild(file);
            }

            square.addEventListener("click", () => {
                handleSquareClick(squareName);
            });

            boardElement.appendChild(square);
        }
    }

    updatePlayers();
}

function handleSquareClick(squareName) {
    if (game.game_over() || pendingPromotion) {
        return;
    }

    const piece = game.get(squareName);

    if (selectedSquare) {
        const matchingMoves = possibleMoves.filter(
            move => move.to === squareName
        );

        if (matchingMoves.length > 0) {
            const promotionMove = matchingMoves.find(
                move => move.flags.includes("p")
            );

            if (promotionMove) {
                pendingPromotion = {
                    from: selectedSquare,
                    to: squareName
                };

                promotionOverlay.classList.add("visible");
                return;
            }

            makeMove(selectedSquare, squareName);
            return;
        }

        if (piece && piece.color === game.turn()) {
            selectPiece(squareName);
            return;
        }

        selectedSquare = null;
        possibleMoves = [];
        renderBoard();
        return;
    }

    if (piece && piece.color === game.turn()) {
        selectPiece(squareName);
    }
}

function selectPiece(squareName) {
    selectedSquare = squareName;

    possibleMoves = game.moves({
        square: squareName,
        verbose: true
    });

    renderBoard();
}

function makeMove(from, to, promotion = "q") {
    try {
        const move = game.move({
            from,
            to,
            promotion
        });

        if (!move) {
            return;
        }

        lastMove = {
            from: move.from,
            to: move.to
        };

        selectedSquare = null;
        possibleMoves = [];
        pendingPromotion = null;

        promotionOverlay.classList.remove("visible");

        renderBoard();
        updateGameInfo();

    } catch (error) {
        console.error("Ошибка хода:", error);
    }
}

document.querySelectorAll(".promotion-options button").forEach(button => {
    button.addEventListener("click", () => {
        if (!pendingPromotion) {
            return;
        }

        const promotion = button.dataset.piece;

        makeMove(
            pendingPromotion.from,
            pendingPromotion.to,
            promotion
        );
    });
});

function updatePlayers() {
    const whiteTurn = game.turn() === "w";

    whiteIndicator.classList.toggle("active", whiteTurn);
    blackIndicator.classList.toggle("active", !whiteTurn);

    whitePlayer.classList.toggle("active-player", whiteTurn);
    blackPlayer.classList.toggle("active-player", !whiteTurn);
}

function updateGameInfo() {
    const history = game.history();
    const count = history.length;

    moveCount.textContent = count + " ходов";

    if (count === 0) {
        movesList.innerHTML = `
            <div class="empty-moves">
                Здесь появятся ходы игроков.
            </div>
        `;
    } else {
        const rows = [];

        for (let i = 0; i < count; i += 2) {
            rows.push({
                number: Math.floor(i / 2) + 1,
                white: history[i] || "",
                black: history[i + 1] || ""
            });
        }

        movesList.innerHTML = rows.map(row => `
            <div class="move-row">
                <span class="move-number">${row.number}.</span>
                <span class="move-white">${row.white}</span>
                <span class="move-black">${row.black}</span>
            </div>
        `).join("");
    }

    undoButton.disabled = count === 0;

    if (game.in_checkmate()) {
        const winner = game.turn() === "w" ? "Чёрные" : "Белые";

        statusElement.textContent = "Мат!";
        descriptionElement.textContent = winner + " победили!";
        return;
    }

    if (game.in_stalemate()) {
        statusElement.textContent = "Пат!";
        descriptionElement.textContent = "Партия завершилась вничью.";
        return;
    }

    if (game.in_draw()) {
        statusElement.textContent = "Ничья!";
        descriptionElement.textContent = "Партия завершилась вничью.";
        return;
    }

    if (game.in_check()) {
        statusElement.textContent =
            game.turn() === "w" ? "Шах белым!" : "Шах чёрным!";

        descriptionElement.textContent =
            "Нужно защитить своего короля.";

        return;
    }

    statusElement.textContent =
        game.turn() === "w" ? "Ход белых" : "Ход чёрных";

    descriptionElement.textContent =
        game.turn() === "w"
            ? "Сейчас ходит Игрок 1."
            : "Сейчас ходит Игрок 2.";
}

undoButton.addEventListener("click", () => {
    const move = game.undo();

    if (!move) {
        return;
    }

    selectedSquare = null;
    possibleMoves = [];

    const history = game.history({ verbose: true });
    const previous = history[history.length - 1];

    lastMove = previous
        ? { from: previous.from, to: previous.to }
        : null;

    renderBoard();
    updateGameInfo();
});

newGameButton.addEventListener("click", () => {
    const confirmed = confirm("Начать новую партию? Текущие ходы будут удалены.");

    if (!confirmed) {
        return;
    }

    game.reset();

    selectedSquare = null;
    possibleMoves = [];
    lastMove = null;
    pendingPromotion = null;

    promotionOverlay.classList.remove("visible");

    renderBoard();
    updateGameInfo();
});

renderBoard();
updateGameInfo();

console.log("Infinity Chess: режим 1 на 1 запущен!");
