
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

let selectedSquare = null;
let possibleMoves = [];
let lastMove = null;
let pendingPromotion = null;

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

const pieceShapes = {
    k: `<path d="M46 9h8v9h9v8h-9v8h-8v-8h-9v-8h9z"/>
        <path d="M35 39h30l7 12-5 8H33l-5-8z"/>
        <path d="M31 62h38l7 19H24z"/>
        <path d="M19 84h62v8H19z"/>`,

    q: `<path d="M24 28l12 15 14-27 14 27 12-15-5 34H29z"/>
        <circle cx="24" cy="24" r="6"/>
        <circle cx="76" cy="24" r="6"/>
        <circle cx="50" cy="12" r="6"/>
        <path d="M29 65h42l7 17H22z"/>
        <path d="M17 85h66v8H17z"/>`,

    r: `<path d="M24 15h13v13h9V15h9v13h9V15h13v23H24z"/>
        <path d="M30 43h40l-4 35H34z"/>
        <path d="M22 82h56v11H22z"/>`,

    b: `<path d="M50 10c-13 12-17 23-10 34l-8 12h36l-8-12c7-11 3-22-10-34z"/>
        <path d="M39 31l22 22"/>
        <path d="M31 61h38l7 19H24z"/>
        <path d="M19 84h62v9H19z"/>`,

    n: `<path d="M25 79c3-13 5-23 13-34l-8-15 17-20 8 15 15 7-5 17 10 30z"/>
        <path d="M43 29l13 8-11 4"/>
        <circle cx="55" cy="28" r="3" fill="currentColor"/>
        <path d="M22 82h58v11H22z"/>`,

    p: `<circle cx="50" cy="27" r="15"/>
        <path d="M39 44h22l8 29H31z"/>
        <path d="M25 76h50v9H25z"/>
        <path d="M19 87h62v7H19z"/>`
};

function createPieceSVG(color, type) {
    const isWhite = color === "w";
    const gradientId = isWhite ? "silverPiece" : "darkPiece";
    const glowId = isWhite ? "whiteGlow" : "purpleGlow";

    return `
        <svg class="piece-svg ${isWhite ? "piece-white" : "piece-black"}"
             viewBox="0 0 100 100"
             aria-hidden="true"
             focusable="false">
            <defs>
                <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1">
                    ${isWhite
                        ? `<stop offset="0%" stop-color="#ffffff"/>
                           <stop offset="45%" stop-color="#a9c5e8"/>
                           <stop offset="100%" stop-color="#657ba9"/>`
                        : `<stop offset="0%" stop-color="#77718e"/>
                           <stop offset="45%" stop-color="#29253c"/>
                           <stop offset="100%" stop-color="#100e1d"/>`
                    }
                </linearGradient>
                <filter id="${glowId}" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="3" result="blur"/>
                    <feMerge>
                        <feMergeNode in="blur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            <g fill="url(#${gradientId})"
               stroke="${isWhite ? "#e1eaff" : "#a78bfa"}"
               stroke-width="2"
               stroke-linejoin="round"
               filter="url(#${glowId})">
                ${pieceShapes[type]}
            </g>
            <path d="M30 80h40"
                  stroke="${isWhite ? "#ffffff" : "#c5a9ff"}"
                  stroke-width="2"
                  opacity=".8"/>
        </svg>
    `;
}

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
                pieceElement.className = "piece";
                pieceElement.innerHTML = createPieceSVG(
                    piece.color,
                    piece.type
                );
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
    if (game.game_over() || pendingPromotion) return;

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

        if (!move) return;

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
        if (!pendingPromotion) return;

        makeMove(
            pendingPromotion.from,
            pendingPromotion.to,
            button.dataset.piece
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

    if (!move) return;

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
    const confirmed = confirm(
        "Начать новую партию? Текущие ходы будут удалены."
    );

    if (!confirmed) return;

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

console.log("Infinity Chess: космические фигуры загружены!");
