"use strict";

// INFINITY CHESS — CUSTOM MODE
// SVG-фигуры соответствуют оригинальным силуэтам из game.js.

const $ = id => document.getElementById(id);
const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

const shapes = {
    k: `
        <path d="M46 7h8v9h9v8h-9v9h-8v-9h-9v-8h9z"/>
        <path d="M35 38h30l8 13-7 10H34l-7-10z"/>
        <path d="M31 62h38l7 19H24z"/>
        <path d="M18 84h64v9H18z"/>
        <path d="M39 44h22" fill="none" stroke="#fff" stroke-width="2"/>
    `,
    q: `
        <path d="M22 29l13 13 15-27 15 27 13-13-6 34H28z"/>
        <circle cx="22" cy="24" r="6"/>
        <circle cx="50" cy="11" r="6"/>
        <circle cx="78" cy="24" r="6"/>
        <path d="M29 65h42l7 17H22z"/>
        <path d="M17 85h66v8H17z"/>
    `,
    r: `
        <path d="M22 14h14v14h9V14h10v14h9V14h14v25H22z"/>
        <path d="M29 43h42l-5 36H34z"/>
        <path d="M22 82h56v11H22z"/>
        <path d="M37 48v25M50 48v25M63 48v25"
            fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
    `,
    b: `
        <path d="M50 9c-13 12-18 24-10 35l-9 12h38l-9-12c8-11 3-23-10-35z"/>
        <path d="M40 23l20 27" fill="none" stroke="#fff" stroke-width="3"/>
        <path d="M31 61h38l7 19H24z"/>
        <path d="M19 84h62v9H19z"/>
    `,
    n: `
        <path d="M25 82 L27 69 L32 57 L29 46
            L22 36 L29 26 L39 17 L47 9
            L53 20 L65 23 L78 35 L75 45
            L67 51 L71 62 L79 82 Z"/>
        <path d="M39 17 L37 5 L49 14 L53 20 Z"/>
        <path d="M53 20 L58 7 L64 25 Z"/>
        <path d="M65 29 Q73 30 78 35 L75 45 L64 44 L57 38 Z"/>
        <path d="M30 47 Q42 37 54 42 L65 51 L56 61 L43 58 L36 73 L29 68 Z"/>
        <path d="M67 36l8 2-4 4z" fill="#171323"/>
        <circle cx="62" cy="31" r="3" fill="#fff"/>
        <path d="M34 53 L43 47 L48 55 L42 66 L35 76 Z"
            fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
        <path d="M25 83h55v10H25z"/>
    `,
    p: `
        <circle cx="50" cy="27" r="15"/>
        <path d="M39 44h22l8 29H31z"/>
        <path d="M25 76h50v9H25z"/>
        <path d="M19 87h62v7H19z"/>
    `
};

let svgId = 0;

function pieceSVG(color, type) {
    const white = color === "w";
    const id = "custom-piece-" + (++svgId);
    const gradient = id + "-gradient";
    const glow = id + "-glow";

    return `
        <svg class="piece-svg ${white ? "piece-white" : "piece-black"}"
             viewBox="0 0 100 100" aria-hidden="true">
            <defs>
                <linearGradient id="${gradient}" x1="0%" y1="0%" x2="100%" y2="100%">
                    ${white ? `
                        <stop offset="0%" stop-color="#ffffff"/>
                        <stop offset="35%" stop-color="#e4edff"/>
                        <stop offset="70%" stop-color="#9bb9e7"/>
                        <stop offset="100%" stop-color="#526d9e"/>
                    ` : `
                        <stop offset="0%" stop-color="#c5b5ed"/>
                        <stop offset="35%" stop-color="#74618f"/>
                        <stop offset="70%" stop-color="#352943"/>
                        <stop offset="100%" stop-color="#151020"/>
                    `}
                </linearGradient>
                <filter id="${glow}" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge>
                        <feMergeNode in="blur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            <g fill="url(#${gradient})"
               stroke="${white ? "#eaf2ff" : "#c0a1ff"}"
               stroke-width="2.4"
               stroke-linejoin="round"
               stroke-linecap="round"
               filter="url(#${glow})">
                ${shapes[type] || shapes.p}
            </g>
        </svg>
    `;
}

function showMessage(message) {
    let notification = document.querySelector(".custom-notification");

    if (!notification) {
        notification = document.createElement("div");
        notification.className = "custom-notification";
        document.body.appendChild(notification);
    }

    notification.textContent = message;
    notification.classList.add("visible");

    clearTimeout(notification.timer);

    notification.timer = setTimeout(() => {
        notification.classList.remove("visible");
    }, 2600);
}

// ==========================================
// ВЫБОР ФОРМАТА
// ==========================================

document.querySelectorAll(".format-card").forEach(card => {
    card.addEventListener("click", () => {
        const format = card.dataset.format;

        if (format === "local") {
            startPreparation();
        } else if (format === "online") {
            showMessage("Онлайн-режим пока не подключён.");
        } else {
            showMessage("Игра с ботом пока не подключена.");
        }
    });
});

// ==========================================
// ПОДГОТОВКА АРМИЙ
// ==========================================

const setup = {
    players: [null, null],
    current: 0,
    mimicArmed: false,
    square: null,
    timer: null,
    seconds: 60
};

const initialBoard = () =>
    Array.from({ length: 8 }, (_, row) =>
        Array.from({ length: 8 }, (_, col) => {
            const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];

            if (row === 0) {
                return { color: "b", type: backRank[col] };
            }

            if (row === 1) {
                return { color: "b", type: "p" };
            }

            if (row === 6) {
                return { color: "w", type: "p" };
            }

            if (row === 7) {
                return { color: "w", type: backRank[col] };
            }

            return null;
        })
    );

let preparationBoard = initialBoard();

function startPreparation() {
    $("formatSection").classList.add("hidden");
    $("catalogSection").classList.add("hidden");
    $("comingSoon").classList.add("hidden");

    $("preparationSection").classList.remove("hidden");
    $("handoffSection").classList.add("hidden");
    $("revealSection").classList.add("hidden");
    $("customGameSection").classList.add("hidden");

    setup.players = [null, null];
    setup.current = 0;
    preparationBoard = initialBoard();

    beginPlayerPreparation();
}

function beginPlayerPreparation() {
    setup.mimicArmed = false;
    setup.square = null;
    setup.seconds = 60;

    const color = setup.current === 0 ? "w" : "b";

    $("preparationTitle").textContent =
        `Подготовка армии — игрок ${setup.current + 1}`;

    $("playerLabel").textContent = `ИГРОК ${setup.current + 1}`;
    $("boardPlayerLabel").textContent =
        color === "w" ? "БЕЛЫЕ" : "ЧЁРНЫЕ";

    $("boardHint").textContent =
        "Нажми «Мимик», затем выбери одну из своих пешек.";

    $("mimicSelect").classList.remove("active");
    $("mimicIndicator").textContent = "+";
    $("selectedSquareInfo").textContent = "Пешка не выбрана";
    $("selectionStatus").textContent = "Модификации не выбраны";

    renderPreparationBoard();
    updateTimer();

    clearInterval(setup.timer);

    setup.timer = setInterval(() => {
        setup.seconds--;
        updateTimer();

        if (setup.seconds <= 0) {
            finishPlayerPreparation();
        }
    }, 1000);
}

function updateTimer() {
    $("timer").textContent =
        `${String(Math.floor(setup.seconds / 60)).padStart(2, "0")}:` +
        `${String(setup.seconds % 60).padStart(2, "0")}`;

    $("timerProgress").style.width =
        (setup.seconds / 60 * 100) + "%";
}

function renderPreparationBoard() {
    const boardElement = $("customChessBoard");
    boardElement.innerHTML = "";

    const color = setup.current === 0 ? "w" : "b";

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {
            const row = color === "w" ? visualRow : 7 - visualRow;
            const col = color === "w" ? visualCol : 7 - visualCol;

            const cell = document.createElement("button");
            cell.type = "button";
            cell.className =
                "custom-square " + ((row + col) % 2 ? "dark" : "light");

            const piece = preparationBoard[row][col];

            if (piece) {
                const wrapper = document.createElement("span");
                wrapper.className = "custom-piece";
                wrapper.innerHTML = pieceSVG(piece.color, piece.type);

                if (piece.mimic) {
                    wrapper.classList.add("mimic-glow");
                }

                cell.appendChild(wrapper);
            }

            if (setup.square === `${row},${col}`) {
                cell.classList.add("chosen-pawn");
            }

            const pawnRow = color === "w" ? 6 : 1;

            if (
                setup.mimicArmed &&
                piece &&
                piece.color === color &&
                piece.type === "p" &&
                row === pawnRow
            ) {
                cell.classList.add("pawn-choice");
            }

            cell.addEventListener("click", () => {
                choosePreparationSquare(row, col);
            });

            boardElement.appendChild(cell);
        }
    }
}

$("mimicSelect").addEventListener("click", () => {
    setup.mimicArmed = !setup.mimicArmed;

    $("mimicSelect").classList.toggle("active", setup.mimicArmed);
    $("mimicIndicator").textContent = setup.mimicArmed ? "✓" : "+";

    renderPreparationBoard();
});

function choosePreparationSquare(row, col) {
    if (!setup.mimicArmed) return;

    const color = setup.current === 0 ? "w" : "b";
    const pawnRow = color === "w" ? 6 : 1;
    const piece = preparationBoard[row][col];

    if (
        !piece ||
        piece.color !== color ||
        piece.type !== "p" ||
        row !== pawnRow
    ) {
        showMessage("Выбери одну из своих пешек на начальной линии.");
        return;
    }

    const previous = setup.players[setup.current];

    if (previous) {
        const [oldRow, oldCol] = previous.square
            .split(",")
            .map(Number);

        preparationBoard[oldRow][oldCol].mimic = false;
    }

    piece.mimic = true;

    setup.square = `${row},${col}`;
    setup.players[setup.current] = { square: setup.square };

    $("selectedSquareInfo").textContent =
        `Выбрана пешка: ${files[col]}${8 - row}`;

    $("selectionStatus").textContent =
        "Мимик выбран — эта пешка будет заменена.";

    renderPreparationBoard();
}

$("finishSelection").addEventListener("click", finishPlayerPreparation);

function finishPlayerPreparation() {
    if ($("preparationSection").classList.contains("hidden")) return;

    clearInterval(setup.timer);

    $("preparationSection").classList.add("hidden");

    if (setup.current === 0) {
        $("handoffSection").classList.remove("hidden");
        $("nextPlayer").textContent = "Начать выбор игроку 2";
    } else {
        revealArmies();
    }
}

$("nextPlayer").addEventListener("click", () => {
    setup.current = 1;

    $("handoffSection").classList.add("hidden");
    $("preparationSection").classList.remove("hidden");

    beginPlayerPreparation();
});

function squareLabel(square) {
    if (!square) return "";

    const [row, col] = square.split(",").map(Number);
    return files[col] + (8 - row);
}

function revealArmies() {
    $("revealSection").classList.remove("hidden");

    $("playerOneArmy").textContent = setup.players[0]
        ? "Мимик заменяет пешку на " + squareLabel(setup.players[0].square)
        : "Стандартная армия";

    $("playerTwoArmy").textContent = setup.players[1]
        ? "Мимик заменяет пешку на " + squareLabel(setup.players[1].square)
        : "Стандартная армия";
}

$("restartPreparation").addEventListener("click", () => {
    clearInterval(setup.timer);

    $("revealSection").classList.add("hidden");
    $("formatSection").classList.remove("hidden");
    $("catalogSection").classList.remove("hidden");
    $("comingSoon").classList.remove("hidden");
});

// ==========================================
// ЛОКАЛЬНАЯ ИГРА
// ==========================================

let chess = null;
let selectedGameSquare = null;
let moveHistory = [];
let boardFlipped = false;
let mimicSquares = { w: null, b: null };

$("startCustomGame").addEventListener("click", startCustomGame);

function startCustomGame() {
    if (typeof Chess === "undefined") {
        showMessage("Не загрузилась шахматная библиотека. Обнови страницу.");
        return;
    }

    chess = new Chess();

    mimicSquares = {
        w: setup.players[0]
            ? squareLabel(setup.players[0].square)
            : null,
        b: setup.players[1]
            ? squareLabel(setup.players[1].square)
            : null
    };

    selectedGameSquare = null;
    moveHistory = [];
    boardFlipped = false;

    $("revealSection").classList.add("hidden");
    $("customGameSection").classList.remove("hidden");

    renderGameBoard();

    $("customGameSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function renderGameBoard() {
    const root = $("gameChessBoard");
    root.innerHTML = "";

    const board = chess.board();

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {
            const row = boardFlipped ? 7 - visualRow : visualRow;
            const col = boardFlipped ? 7 - visualCol : visualCol;

            const square = files[col] + (8 - row);
            const piece = board[row][col];

            const cell = document.createElement("button");
            cell.type = "button";
            cell.className =
                "custom-square " + ((row + col) % 2 ? "dark" : "light");

            if (selectedGameSquare === square) {
                cell.classList.add("selected");
            }

            if (selectedGameSquare) {
                const moves = chess.moves({
                    square: selectedGameSquare,
                    verbose: true
                });

                if (moves.some(move => move.to === square)) {
                    cell.classList.add(piece ? "capture" : "target");
                }
            }

            if (piece) {
                const wrapper = document.createElement("span");
                wrapper.className = "custom-piece";

                if (mimicSquares[piece.color] === square) {
                    wrapper.classList.add("mimic-glow");
                }

                wrapper.innerHTML = pieceSVG(piece.color, piece.type);
                cell.appendChild(wrapper);
            }

            cell.addEventListener("click", () => {
                handleGameSquareClick(square);
            });

            root.appendChild(cell);
        }
    }

    $("turnLabel").textContent =
        chess.turn() === "w" ? "Ход белых" : "Ход чёрных";

    $("gameStateLabel").textContent =
        chess.in_checkmate() ? "Мат" :
        chess.in_draw() ? "Ничья" :
        chess.in_check() ? "Шах" :
        "Игра продолжается";

    $("gameMessage").textContent =
        chess.in_checkmate()
            ? (chess.turn() === "w"
                ? "Мат! Победили чёрные."
                : "Мат! Победили белые.")
            : chess.in_draw()
                ? "Партия завершилась вничью."
                : chess.in_check()
                    ? "Король под шахом. Сделай защитный ход."
                    : "Выбери свою фигуру, затем клетку для хода.";

    $("moveHistory").textContent = moveHistory.length
        ? moveHistory.map((move, index) =>
            `${index % 2 === 0 ? Math.floor(index / 2) + 1 + ". " : ""}${move}`
        ).join("  ")
        : "История ходов появится здесь.";
}

function handleGameSquareClick(square) {
    if (!chess || chess.game_over()) return;

    const targetPiece = chess.get(square);

    if (selectedGameSquare) {
        const movingPiece = chess.get(selectedGameSquare);

        if (!movingPiece) {
            selectedGameSquare = null;
            renderGameBoard();
            return;
        }

        const movingMimic =
            mimicSquares[movingPiece.color] === selectedGameSquare;

        const capturedMimic =
            targetPiece &&
            mimicSquares[targetPiece.color] === square;

        const result = chess.move({
            from: selectedGameSquare,
            to: square,
            promotion: "q"
        });

        if (result) {
            moveHistory.push(result.san);

            if (movingMimic) {
                mimicSquares[movingPiece.color] = square;

                if (result.captured) {
                    replacePieceType(square, result.captured, movingPiece.color);
                }
            }

            if (capturedMimic) {
                mimicSquares[targetPiece.color] = null;
            }

            selectedGameSquare = null;
            renderGameBoard();
            return;
        }
    }

    if (targetPiece && targetPiece.color === chess.turn()) {
        selectedGameSquare = square;
    } else {
        selectedGameSquare = null;
    }

    renderGameBoard();
}

function replacePieceType(square, newType, color) {
    const fenParts = chess.fen().split(" ");
    const rows = fenParts[0].split("/");
    const rowIndex = 8 - Number(square[1]);
    const colIndex = square.charCodeAt(0) - 97;

    let expanded = "";

    for (const char of rows[rowIndex]) {
        if (/\d/.test(char)) {
            expanded += ".".repeat(Number(char));
        } else {
            expanded += char;
        }
    }

    const symbol = color === "w"
        ? newType.toUpperCase()
        : newType.toLowerCase();

    expanded =
        expanded.slice(0, colIndex) +
        symbol +
        expanded.slice(colIndex + 1);

    let compressed = "";
    let emptyCount = 0;

    for (const char of expanded) {
        if (char === ".") {
            emptyCount++;
        } else {
            if (emptyCount) compressed += emptyCount;
            emptyCount = 0;
            compressed += char;
        }
    }

    if (emptyCount) compressed += emptyCount;

    rows[rowIndex] = compressed;
    fenParts[0] = rows.join("/");

    if (!chess.load(fenParts.join(" "))) {
        showMessage("Не удалось обновить фигуру Мимика.");
    }
}

$("flipCustomBoard").addEventListener("click", () => {
    boardFlipped = !boardFlipped;
    renderGameBoard();
});

$("restartCustomGame").addEventListener("click", () => {
    if (confirm("Начать новую партию с теми же выбранными армиями?")) {
        startCustomGame();
    }
});

// Иконки Мимика в каталоге и выборе.
["catalogMimic", "selectionMimic"].forEach(id => {
    const element = $(id);

    if (element) {
        element.innerHTML = pieceSVG("w", "p");
        element.classList.add("mimic-glow");
    }
});

console.log("Infinity Chess — Custom Mode загружен");
