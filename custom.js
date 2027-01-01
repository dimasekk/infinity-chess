"use strict";

// ==========================================
// INFINITY CHESS — MODIFIED CHESS
// ==========================================

const $ = id => document.getElementById(id);

const formatSection = $("formatSection");
const catalogSection = $("catalogSection");
const preparationSection = $("preparationSection");
const handoffSection = $("handoffSection");
const revealSection = $("revealSection");
const comingSoon = $("comingSoon");

const preparationTitle = $("preparationTitle");
const preparationDescription = $("preparationDescription");
const playerLabel = $("playerLabel");

const timerElement = $("timer");
const timerProgress = $("timerProgress");

const mimicSelect = $("mimicSelect");
const mimicIndicator = $("mimicIndicator");
const selectionStatus = $("selectionStatus");

const finishSelection = $("finishSelection");
const nextPlayer = $("nextPlayer");
const restartPreparation = $("restartPreparation");

const chessBoard = $("customChessBoard");
const boardHint = $("boardHint");
const boardPlayerLabel = $("boardPlayerLabel");
const selectedSquareInfo = $("selectedSquareInfo");

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

let currentPlayer = 0;
let remainingTime = 60;
let timerInterval = null;
let pieceId = 0;

const playerChoices = [
    { mimic: false, pawn: null },
    { mimic: false, pawn: null }
];

// ==========================================
// ОРИГИНАЛЬНЫЕ КОСМИЧЕСКИЕ ФИГУРЫ
// ВЗЯТЫ ИЗ GAME.JS
// ==========================================

const pieceShapes = {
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
        <path d="
            M25 82 L27 69 L32 57 L29 46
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

function createPieceSVG(color, type, mimic = false) {
    const isWhite = color === "w";
    const id = "piece-" + (++pieceId);

    const gradient = id + "-gradient";
    const glow = id + "-glow";

    return `
        <svg class="piece-svg ${isWhite ? "piece-white" : "piece-black"} ${mimic ? "mimic-board-piece" : ""}"
             viewBox="0 0 100 100"
             aria-hidden="true"
             focusable="false">

            <defs>
                <linearGradient id="${gradient}"
                    x1="0%" y1="0%" x2="100%" y2="100%">
                    ${isWhite ? `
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

                <filter id="${glow}"
                    x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge>
                        <feMergeNode in="blur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>

            <g fill="url(#${gradient})"
               stroke="${mimic ? "#54d9ff" : (isWhite ? "#eaf2ff" : "#c0a1ff")}"
               stroke-width="${mimic ? "3" : "2.4"}"
               stroke-linejoin="round"
               stroke-linecap="round"
               filter="url(#${glow})">
                ${pieceShapes[type]}
            </g>
        </svg>
    `;
}

// ==========================================
// ИНИЦИАЛИЗАЦИЯ МИМИКА
// ==========================================

$("catalogMimic").innerHTML = createPieceSVG("w", "p", true);
$("selectionMimic").innerHTML = createPieceSVG("w", "p", true);

// ==========================================
// ФОРМАТ ИГРЫ
// ==========================================

document.querySelectorAll(".format-card").forEach(card => {
    card.addEventListener("click", () => {
        const format = card.dataset.format;

        if (format === "local") {
            startPreparation();
            return;
        }

        const messages = {
            online: "Онлайн-режим пока находится в разработке.",
            bot: "Игра с ботом пока находится в разработке."
        };

        showMessage(messages[format] || "Режим скоро появится.");
    });
});

// ==========================================
// НАЧАЛО ПОДГОТОВКИ
// ==========================================

function startPreparation() {
    currentPlayer = 0;

    playerChoices[0] = { mimic: false, pawn: null };
    playerChoices[1] = { mimic: false, pawn: null };

    formatSection.classList.add("hidden");
    catalogSection.classList.add("hidden");
    comingSoon.classList.add("hidden");
    handoffSection.classList.add("hidden");
    revealSection.classList.add("hidden");

    preparationSection.classList.remove("hidden");

    beginPlayerSelection();

    preparationSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// НАЧАЛО ВЫБОРА ИГРОКА
// ==========================================

function beginPlayerSelection() {
    clearInterval(timerInterval);

    remainingTime = 60;

    preparationTitle.textContent = "Подготовка армии";

    preparationDescription.textContent =
        "Выбери Мимика и укажи, какую именно пешку заменить на доске.";

    playerLabel.textContent = `ИГРОК ${currentPlayer + 1}`;

    boardPlayerLabel.textContent =
        currentPlayer === 0 ? "БЕЛЫЕ" : "ЧЁРНЫЕ";

    updateSelection();
    renderCustomBoard();
    updateTimer();

    finishSelection.disabled = false;
    finishSelection.textContent = "Завершить выбор";

    timerInterval = setInterval(() => {
        remainingTime--;
        updateTimer();

        if (remainingTime <= 0) {
            finishPlayerSelection();
        }
    }, 1000);
}

// ==========================================
// ТАЙМЕР
// ==========================================

function updateTimer() {
    const seconds = Math.max(0, remainingTime);

    timerElement.textContent =
        `00:${String(seconds).padStart(2, "0")}`;

    timerProgress.style.width =
        `${(seconds / 60) * 100}%`;
}

// ==========================================
// СОЗДАНИЕ ШАХМАТНОЙ ДОСКИ
// ==========================================

function getInitialPiece(row, col) {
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
}

function getSquareName(row, col) {
    return files[col] + (8 - row);
}

function renderCustomBoard() {
    chessBoard.innerHTML = "";

    const choice = playerChoices[currentPlayer];

    const selectedRow = currentPlayer === 0 ? 6 : 1;
    const ownColor = currentPlayer === 0 ? "w" : "b";

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {

            const row = currentPlayer === 0
                ? visualRow
                : 7 - visualRow;

            const col = currentPlayer === 0
                ? visualCol
                : 7 - visualCol;

            const square = document.createElement("button");

            square.type = "button";
            square.className =
                "custom-square " +
                ((visualRow + visualCol) % 2 === 0 ? "light" : "dark");

            const squareName = getSquareName(row, col);
            const piece = getInitialPiece(row, col);

            const isOwnPawn =
                row === selectedRow &&
                piece &&
                piece.type === "p" &&
                piece.color === ownColor;

            const isSelected =
                choice.mimic &&
                choice.pawn === squareName;

            if (isOwnPawn && choice.mimic) {
                square.classList.add("selectable");
            }

            if (isSelected) {
                square.classList.add("selected-pawn");
            }

            if (piece) {
                const pieceElement = document.createElement("div");
                pieceElement.className = "custom-piece";

                if (isSelected) {
                    pieceElement.innerHTML =
                        createPieceSVG(piece.color, "p", true);
                } else {
                    pieceElement.innerHTML =
                        createPieceSVG(piece.color, piece.type);
                }

                square.appendChild(pieceElement);
            }

            square.addEventListener("click", () => {
                handleSquareClick(row, col, squareName);
            });

            chessBoard.appendChild(square);
        }
    }
}

// ==========================================
// ВЫБОР ПЕШКИ НА ДОСКЕ
// ==========================================

function handleSquareClick(row, col, squareName) {
    const choice = playerChoices[currentPlayer];

    if (!choice.mimic) {
        showMessage("Сначала выбери Мимика справа.");
        return;
    }

    const requiredRow = currentPlayer === 0 ? 6 : 1;

    if (row !== requiredRow) {
        return;
    }

    choice.pawn = squareName;

    updateSelection();
    renderCustomBoard();
}

// ==========================================
// ВЫБОР МИМИКА
// ==========================================

mimicSelect.addEventListener("click", () => {
    const choice = playerChoices[currentPlayer];

    choice.mimic = !choice.mimic;

    if (!choice.mimic) {
        choice.pawn = null;
    }

    updateSelection();
    renderCustomBoard();
});

function updateSelection() {
    const choice = playerChoices[currentPlayer];

    mimicSelect.classList.toggle("selected", choice.mimic);

    mimicIndicator.textContent = choice.mimic ? "✓" : "+";

    if (choice.mimic && choice.pawn) {
        selectionStatus.textContent =
            "Мимик выбран. Пешка " + choice.pawn + " будет заменена.";

        selectionStatus.classList.add("active");

        selectedSquareInfo.textContent =
            "Выбрана пешка: " + choice.pawn;

        selectedSquareInfo.classList.add("active");

        boardHint.textContent =
            "Пешка " + choice.pawn + " выбрана. Можно нажать на другую пешку, чтобы изменить выбор.";

    } else if (choice.mimic) {
        selectionStatus.textContent =
            "Теперь нажми на одну из восьми своих пешек.";

        selectionStatus.classList.add("active");

        selectedSquareInfo.textContent =
            "Пешка не выбрана";

        selectedSquareInfo.classList.remove("active");

        boardHint.textContent =
            "Выбери одну из восьми пешек на своей стороне доски.";

    } else {
        selectionStatus.textContent =
            "Модификации не выбраны. Армия останется стандартной.";

        selectionStatus.classList.remove("active");

        selectedSquareInfo.textContent =
            "Пешка не выбрана";

        selectedSquareInfo.classList.remove("active");

        boardHint.textContent =
            "Сначала выбери Мимика справа, затем нажми на одну из своих пешек.";
    }
}

// ==========================================
// ЗАВЕРШЕНИЕ ВЫБОРА
// ==========================================

finishSelection.addEventListener("click", () => {
    finishPlayerSelection();
});

function finishPlayerSelection() {
    clearInterval(timerInterval);

    const choice = playerChoices[currentPlayer];

    if (choice.mimic && !choice.pawn) {
        choice.mimic = false;
        showMessage("Ты не выбрал пешку. Мимик не будет добавлен.");
    }

    preparationSection.classList.add("hidden");

    if (currentPlayer === 0) {
        showHandoff();
    } else {
        showRevealedArmies();
    }
}

// ==========================================
// ПЕРЕДАЧА УСТРОЙСТВА
// ==========================================

function showHandoff() {
    handoffSection.classList.remove("hidden");

    $("handoffTitle").textContent =
        "Передай устройство";

    $("handoffDescription").textContent =
        "Выбор первого игрока сохранён и скрыт. Передай устройство второму игроку, чтобы он мог самостоятельно подготовить свою армию.";

    nextPlayer.textContent = "Начать выбор игроку 2";
}

nextPlayer.addEventListener("click", () => {
    handoffSection.classList.add("hidden");

    currentPlayer = 1;

    preparationSection.classList.remove("hidden");

    beginPlayerSelection();

    preparationSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ==========================================
// РАСКРЫТИЕ АРМИЙ
// ==========================================

function formatPlayerChoice(playerIndex) {
    const choice = playerChoices[playerIndex];

    if (!choice.mimic || !choice.pawn) {
        return "Стандартная армия";
    }

    return `Мимик вместо пешки ${choice.pawn}`;
}

function showRevealedArmies() {
    revealSection.classList.remove("hidden");

    $("playerOneArmy").textContent =
        formatPlayerChoice(0);

    $("playerTwoArmy").textContent =
        formatPlayerChoice(1);

    revealSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// ПЕРЕЗАПУСК
// ==========================================

restartPreparation.addEventListener("click", () => {
    clearInterval(timerInterval);

    revealSection.classList.add("hidden");
    formatSection.classList.remove("hidden");
    catalogSection.classList.remove("hidden");
    comingSoon.classList.remove("hidden");

    playerChoices[0] = { mimic: false, pawn: null };
    playerChoices[1] = { mimic: false, pawn: null };

    currentPlayer = 0;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// ==========================================
// УВЕДОМЛЕНИЯ
// ==========================================

function showMessage(message) {
    let notification =
        document.querySelector(".custom-notification");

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
    }, 3000);
}

console.log("Infinity Chess — Modified Chess загружен!");
