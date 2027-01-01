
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

const boardElement = $("customChessBoard");
const boardPlayerLabel = $("boardPlayerLabel");
const boardHint = $("boardHint");
const selectedSquareInfo = $("selectedSquareInfo");

let currentPlayer = 0;
let remainingTime = 60;
let timerInterval = null;
let pieceId = 0;

// Выборы игроков хранятся отдельно.
// Выбор первого игрока не показывается второму.
const playerChoices = [
    { mimic: false, square: null },
    { mimic: false, square: null }
];

// ==========================================
// ОРИГИНАЛЬНЫЕ ФИГУРЫ INFINITY CHESS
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

// Оригинальная отрисовка фигур из game.js.
// Для Мимика добавляется только голубое свечение.
function createPieceSVG(color, type, isMimic = false) {
    const isWhite = color === "w";
    const id = "piece-" + (++pieceId);

    const gradient = id + "-gradient";
    const glow = id + "-glow";

    return `
        <svg
            class="piece-svg ${isWhite ? "piece-white" : "piece-black"}"
            viewBox="0 0 100 100"
            aria-hidden="true"
            focusable="false"
            style="
                width: 84%;
                height: 84%;
                overflow: visible;
                ${isMimic
                    ? "filter: drop-shadow(0 0 5px rgba(84,217,255,.9)) drop-shadow(0 0 11px rgba(84,217,255,.45));"
                    : ""}
            "
        >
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
               stroke="${isWhite ? "#eaf2ff" : "#c0a1ff"}"
               stroke-width="2.4"
               stroke-linejoin="round"
               stroke-linecap="round"
               filter="url(#${glow})">
                ${pieceShapes[type]}
            </g>
        </svg>
    `;
}

// ==========================================
// КАРТОЧКИ МИМИКА
// ==========================================

function renderMimicIcons() {
    const catalogMimic = $("catalogMimic");
    const selectionMimic = $("selectionMimic");

    if (catalogMimic) {
        catalogMimic.innerHTML = createPieceSVG("w", "p", true);
    }

    if (selectionMimic) {
        selectionMimic.innerHTML = createPieceSVG("w", "p", true);
    }
}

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
    clearInterval(timerInterval);

    currentPlayer = 0;

    playerChoices[0] = { mimic: false, square: null };
    playerChoices[1] = { mimic: false, square: null };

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
// НАЧАЛЬНАЯ РАССТАНОВКА
// ==========================================

const initialBoard = [
    ["r", "n", "b", "q", "k", "b", "n", "r"],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["p", "p", "p", "p", "p", "p", "p", "p"],
    ["r", "n", "b", "q", "k", "b", "n", "r"]
];

function getSquareName(row, col) {
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
    return files[col] + (8 - row);
}

// ==========================================
// ОТРИСОВКА ДОСКИ
// ==========================================

function renderBoard() {
    boardElement.innerHTML = "";

    boardElement.style.display = "grid";
    boardElement.style.gridTemplateColumns = "repeat(8, minmax(0, 1fr))";
    boardElement.style.width = "100%";
    boardElement.style.maxWidth = "560px";
    boardElement.style.aspectRatio = "1 / 1";
    boardElement.style.margin = "20px auto";
    boardElement.style.border = "3px solid rgba(167,139,250,.45)";
    boardElement.style.borderRadius = "9px";
    boardElement.style.overflow = "hidden";
    boardElement.style.boxShadow = "0 15px 45px rgba(0,0,0,.3)";

    const choice = playerChoices[currentPlayer];
    const ownPawnRow = currentPlayer === 0 ? 6 : 1;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const squareName = getSquareName(row, col);
            const isLight = (row + col) % 2 === 0;

            const cell = document.createElement("button");

            cell.type = "button";
            cell.className = "custom-board-square";
            cell.dataset.square = squareName;

            cell.style.position = "relative";
            cell.style.display = "flex";
            cell.style.alignItems = "center";
            cell.style.justifyContent = "center";
            cell.style.aspectRatio = "1 / 1";
            cell.style.minWidth = "0";
            cell.style.minHeight = "0";
            cell.style.padding = "0";
            cell.style.border = "none";
            cell.style.cursor = "default";
            cell.style.background = isLight ? "#aebbd2" : "#343b5c";
            cell.style.transition = "background .15s, box-shadow .15s";

            const type = initialBoard[row][col];

            if (type) {
                const color = row <= 1 ? "b" : "w";

                const isSelectedPawn =
                    type === "p" &&
                    row === ownPawnRow &&
                    choice.mimic &&
                    choice.square === squareName;

                const piece = document.createElement("div");

                piece.innerHTML = createPieceSVG(
                    color,
                    type,
                    isSelectedPawn
                );

                piece.style.display = "flex";
                piece.style.alignItems = "center";
                piece.style.justifyContent = "center";
                piece.style.width = "100%";
                piece.style.height = "100%";
                piece.style.pointerEvents = "none";

                cell.appendChild(piece);
            }

            // Игрок может нажимать только на свои пешки.
            if (row === ownPawnRow) {
                cell.style.cursor = "pointer";

                cell.addEventListener("mouseenter", () => {
                    cell.style.boxShadow =
                        "inset 0 0 0 3px rgba(84,217,255,.7)";
                });

                cell.addEventListener("mouseleave", () => {
                    if (choice.square !== squareName) {
                        cell.style.boxShadow = "none";
                    }
                });

                if (choice.square === squareName && choice.mimic) {
                    cell.style.boxShadow =
                        "inset 0 0 0 3px #54d9ff";

                    cell.style.background = isLight
                        ? "#91c8d8"
                        : "#28617a";
                }

                cell.addEventListener("click", () => {
                    selectPawn(squareName);
                });
            }

            boardElement.appendChild(cell);
        }
    }
}

// ==========================================
// ВЫБОР ПЕШКИ
// ==========================================

function selectPawn(square) {
    const choice = playerChoices[currentPlayer];

    if (!choice.mimic) {
        showMessage("Сначала выбери Мимика в карточке своей армии.");
        return;
    }

    choice.square = square;

    updateSelection();
    renderBoard();
}

// ==========================================
// ИНФОРМАЦИЯ О ДОСКЕ
// ==========================================

function updateBoardLabels() {
    boardPlayerLabel.textContent =
        currentPlayer === 0 ? "БЕЛЫЕ" : "ЧЁРНЫЕ";

    boardHint.textContent = currentPlayer === 0
        ? "Выбери Мимика справа, затем нажми на одну из белых пешек."
        : "Выбери Мимика справа, затем нажми на одну из чёрных пешек.";

    const square = playerChoices[currentPlayer].square;

    selectedSquareInfo.textContent = square
        ? `Выбрана пешка ${square.toUpperCase()}`
        : "Пешка не выбрана";
}

// ==========================================
// НАЧАЛО ВЫБОРА ИГРОКА
// ==========================================

function beginPlayerSelection() {
    clearInterval(timerInterval);

    remainingTime = 60;

    preparationTitle.textContent = "Подготовка армии";

    preparationDescription.textContent =
        "Выбери Мимика и укажи, какую пешку заменить. Твой выбор будет скрыт от соперника.";

    playerLabel.textContent = `ИГРОК ${currentPlayer + 1}`;

    finishSelection.disabled = false;
    finishSelection.textContent = "Завершить выбор";

    updateSelection();
    updateBoardLabels();
    renderBoard();
    updateTimer();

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

    const minutesPart = Math.floor(seconds / 60);
    const secondsPart = seconds % 60;

    timerElement.textContent =
        `${String(minutesPart).padStart(2, "0")}:${String(secondsPart).padStart(2, "0")}`;

    timerProgress.style.width =
        `${(seconds / 60) * 100}%`;
}

// ==========================================
// ВЫБОР МИМИКА
// ==========================================

mimicSelect.addEventListener("click", () => {
    const choice = playerChoices[currentPlayer];

    choice.mimic = !choice.mimic;

    if (!choice.mimic) {
        choice.square = null;
    }

    updateSelection();
    renderBoard();
});

function updateSelection() {
    const choice = playerChoices[currentPlayer];

    mimicSelect.classList.toggle("selected", choice.mimic);

    mimicIndicator.textContent = choice.mimic ? "✓" : "+";

    if (choice.mimic && choice.square) {
        selectionStatus.textContent =
            `Мимик заменит пешку ${choice.square.toUpperCase()}.`;

        selectionStatus.classList.add("active");
    } else if (choice.mimic) {
        selectionStatus.textContent =
            "Мимик выбран. Теперь нажми на свою пешку на доске.";

        selectionStatus.classList.add("active");
    } else {
        selectionStatus.textContent =
            "Модификации не выбраны. Останется стандартная армия.";

        selectionStatus.classList.remove("active");
    }

    updateBoardLabels();
}

// ==========================================
// ЗАВЕРШЕНИЕ ВЫБОРА
// ==========================================

finishSelection.addEventListener("click", finishPlayerSelection);

function finishPlayerSelection() {
    clearInterval(timerInterval);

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

    $("handoffTitle").textContent = "Передай устройство";

    $("handoffDescription").textContent =
        "Выбор первого игрока сохранён и скрыт. Передай устройство второму игроку, чтобы он мог самостоятельно подготовить свою армию.";

    nextPlayer.textContent = "Начать выбор игроку 2";

    handoffSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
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

function getArmyDescription(playerIndex) {
    const choice = playerChoices[playerIndex];

    if (!choice.mimic || !choice.square) {
        return "Стандартная армия";
    }

    return `Мимик вместо пешки ${choice.square.toUpperCase()}`;
}

function showRevealedArmies() {
    revealSection.classList.remove("hidden");

    $("playerOneArmy").textContent = getArmyDescription(0);
    $("playerTwoArmy").textContent = getArmyDescription(1);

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
    handoffSection.classList.add("hidden");
    preparationSection.classList.add("hidden");

    formatSection.classList.remove("hidden");
    catalogSection.classList.remove("hidden");
    comingSoon.classList.remove("hidden");

    playerChoices[0] = { mimic: false, square: null };
    playerChoices[1] = { mimic: false, square: null };

    currentPlayer = 0;

    renderMimicIcons();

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

// ==========================================
// ЗАПУСК
// ==========================================

renderMimicIcons();

console.log("Infinity Chess — Modified Chess загружен!");
