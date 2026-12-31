
"use strict";

// ==========================================
// INFINITY CHESS — GAME ENGINE
// ==========================================

const game = new Chess();
const $ = id => document.getElementById(id);

const boardElement = $("chessBoard");
const statusElement = $("gameStatus");
const descriptionElement = $("statusDescription");

const whiteIndicator = $("whiteIndicator");
const blackIndicator = $("blackIndicator");
const whitePlayer = $("whitePlayer");
const blackPlayer = $("blackPlayer");

const whiteClock = $("whiteClock");
const blackClock = $("blackClock");

const whiteAvatar = $("whiteAvatar");
const blackAvatar = $("blackAvatar");

const whitePlayerName = $("whitePlayerName");
const blackPlayerName = $("blackPlayerName");

const setupOverlay = $("setupOverlay");
const promotionOverlay = $("promotionOverlay");
const resultOverlay = $("resultOverlay");

const setupError = $("setupError");
const resultTitle = $("resultTitle");
const resultDescription = $("resultDescription");

const roomCodeInput = $("roomCodeInput");
const roomInfo = $("roomInfo");
const connectionLabel = $("connectionLabel");
const shareRoomButton = $("shareRoomButton");

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

let selectedSquare = null;
let possibleMoves = [];
let lastMove = null;
let pendingPromotion = null;

let chosenColor = "w";
let boardFlipped = false;
let gameMode = "local";
let selectedMode = "local";

let initialTime = 600;
let whiteTime = 600;
let blackTime = 600;
let clockRunning = false;
let clockInterval = null;
let lastClockUpdate = 0;
let gameFinished = false;

let onlineRoomId = null;
let onlineRoomRef = null;
let onlineUnsubscribe = null;
let onlineUser = null;
let onlineColor = null;
let onlineBusy = false;
let applyingRemoteMove = false;

let currentNickname = "Игрок";
let hostNickname = "";
let guestNickname = "";

let colorChoiceOverlay = null;
let colorChoiceInProgress = false;

const inviteRoomCode = new URLSearchParams(window.location.search)
    .get("room");

let autoJoinStarted = false;

// ==========================================
// ФИГУРЫ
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

let pieceId = 0;

function createPieceSVG(color, type) {
    const isWhite = color === "w";
    const id = "piece-" + (++pieceId);

    const gradient = id + "-gradient";
    const glow = id + "-glow";

    return `
        <svg class="piece-svg ${isWhite ? "piece-white" : "piece-black"}"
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
// АВАТАРЫ
// ==========================================

function updateAvatars() {
    whiteAvatar.innerHTML = createPieceSVG("w", "k");
    blackAvatar.innerHTML = createPieceSVG("b", "k");
}

// ==========================================
// ИМЕНА ИГРОКОВ
// ==========================================

function cleanNickname(value) {
    if (typeof value !== "string") return "Игрок";

    const nickname = value.trim().slice(0, 20);

    return nickname.length >= 3 ? nickname : "Игрок";
}

function updateOnlinePlayerNames(hostColor, hostName, guestName) {
    hostNickname = cleanNickname(hostName);
    guestNickname = guestName ? cleanNickname(guestName) : "";

    if (!guestNickname) {
        whitePlayerName.textContent = hostNickname;
        blackPlayerName.textContent = "Ожидание игрока";
        return;
    }

    if (hostColor === "w") {
        whitePlayerName.textContent = hostNickname;
        blackPlayerName.textContent = guestNickname;
    } else {
        blackPlayerName.textContent = hostNickname;
        whitePlayerName.textContent = guestNickname;
    }
}

function updateLocalPlayerNames() {
    whitePlayerName.textContent = "Игрок 1";
    blackPlayerName.textContent = "Игрок 2";
}

// ==========================================
// ВЫБОР ЦВЕТА ПОСЛЕ ПОДКЛЮЧЕНИЯ
// ==========================================

function createColorChoiceOverlay() {
    if (colorChoiceOverlay) return colorChoiceOverlay;

    const overlay = document.createElement("div");

    overlay.id = "onlineColorChoiceOverlay";

    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(5, 7, 18, 0.88);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
    `;

    const panel = document.createElement("div");

    panel.style.cssText = `
        width: 100%;
        max-width: 390px;
        padding: 28px 22px;
        text-align: center;
        color: #edf0ff;
        background: #11152b;
        border: 1px solid rgba(167, 139, 250, 0.3);
        border-radius: 20px;
        box-shadow: 0 20px 70px rgba(0, 0, 0, 0.45);
    `;

    const title = document.createElement("h2");
    title.textContent = "Выбери свой цвет";

    title.style.cssText = `
        margin: 0 0 9px;
        font-size: 23px;
        font-weight: 800;
    `;

    const subtitle = document.createElement("p");
    subtitle.textContent =
        "Соперник уже подключился. Выбери, за кого будешь играть.";

    subtitle.style.cssText = `
        margin: 0 0 23px;
        color: #9299b8;
        font-size: 13px;
        line-height: 1.5;
    `;

    const buttons = document.createElement("div");

    buttons.style.cssText = `
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
    `;

    const whiteButton = document.createElement("button");
    whiteButton.type = "button";
    whiteButton.textContent = "♔  Белые";

    whiteButton.style.cssText = `
        min-height: 58px;
        border: 1px solid rgba(255,255,255,0.65);
        border-radius: 12px;
        color: #171323;
        background: linear-gradient(135deg, #ffffff, #cbd9f4);
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
    `;

    const blackButton = document.createElement("button");
    blackButton.type = "button";
    blackButton.textContent = "♚  Чёрные";

    blackButton.style.cssText = `
        min-height: 58px;
        border: 1px solid rgba(192,161,255,0.55);
        border-radius: 12px;
        color: #ffffff;
        background: linear-gradient(135deg, #443653, #171323);
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
    `;

    const note = document.createElement("p");
    note.textContent = "После выбора начнётся партия.";

    note.style.cssText = `
        margin: 19px 0 0;
        color: #9299b8;
        font-size: 12px;
    `;

    whiteButton.addEventListener("click", () => {
        selectOnlineColor("w");
    });

    blackButton.addEventListener("click", () => {
        selectOnlineColor("b");
    });

    buttons.appendChild(whiteButton);
    buttons.appendChild(blackButton);

    panel.appendChild(title);
    panel.appendChild(subtitle);
    panel.appendChild(buttons);
    panel.appendChild(note);

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    colorChoiceOverlay = overlay;

    return overlay;
}

function showColorChoice() {
    if (colorChoiceInProgress || onlineColor) return;

    const overlay = createColorChoiceOverlay();

    overlay.style.display = "flex";
}

function hideColorChoice() {
    if (colorChoiceOverlay) {
        colorChoiceOverlay.style.display = "none";
    }
}

async function selectOnlineColor(color) {
    if (
        colorChoiceInProgress ||
        !onlineRoomRef ||
        !onlineUser ||
        color !== "w" && color !== "b"
    ) {
        return;
    }

    colorChoiceInProgress = true;

    const buttons = colorChoiceOverlay
        ? colorChoiceOverlay.querySelectorAll("button")
        : [];

    buttons.forEach(button => {
        button.disabled = true;
        button.style.opacity = "0.55";
        button.style.cursor = "wait";
    });

    try {
        await onlineRoomRef.update({
            hostColor: color,
            status: "playing",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        chosenColor = color;

    } catch (error) {
        console.error("Не удалось выбрать цвет:", error);

        alert(
            "Не удалось сохранить выбор цвета. Проверь соединение и попробуй снова."
        );

        buttons.forEach(button => {
            button.disabled = false;
            button.style.opacity = "1";
            button.style.cursor = "pointer";
        });

    } finally {
        colorChoiceInProgress = false;
    }
}

// ==========================================
// ССЫЛКА-ПРИГЛАШЕНИЕ
// ==========================================

function getRoomInviteLink(code) {
    const url = new URL(window.location.href);

    url.search = "";
    url.searchParams.set("room", code);

    return url.toString();
}

function showRoomInviteLink(code) {
    const inviteLink = getRoomInviteLink(code);

    roomInfo.innerHTML = "";

    const title = document.createElement("div");
    title.textContent = "Комната создана! Отправь другу ссылку:";
    title.style.marginBottom = "10px";

    const linkRow = document.createElement("div");
    linkRow.className = "room-link-row";

    const linkInput = document.createElement("input");
    linkInput.type = "text";
    linkInput.value = inviteLink;
    linkInput.readOnly = true;
    linkInput.className = "room-link-input";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "copy-link-button";
    copyButton.textContent = "Копировать";

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(inviteLink);
            copyButton.textContent = "Скопировано!";
        } catch (error) {
            linkInput.focus();
            linkInput.select();

            try {
                const copied = document.execCommand("copy");

                copyButton.textContent = copied
                    ? "Скопировано!"
                    : "Выдели ссылку";
            } catch (copyError) {
                copyButton.textContent = "Выдели ссылку";
            }
        }

        setTimeout(() => {
            copyButton.textContent = "Копировать";
        }, 2000);
    });

    linkRow.appendChild(linkInput);
    linkRow.appendChild(copyButton);

    const codeText = document.createElement("div");
    codeText.textContent = "Код комнаты: " + code;
    codeText.className = "room-code-text";

    roomInfo.appendChild(title);
    roomInfo.appendChild(linkRow);
    roomInfo.appendChild(codeText);
}

// ==========================================
// ПОДЕЛИТЬСЯ ССЫЛКОЙ
// ==========================================

async function shareRoomInvite() {
    const code = onlineRoomId;

    if (!code) {
        roomInfo.textContent =
            "Сначала создай комнату или подключись к ней.";
        return;
    }

    const inviteLink = getRoomInviteLink(code);

    try {
        if (navigator.share) {
            await navigator.share({
                title: "Infinity Chess — приглашение в партию",
                text: "Присоединяйся ко мне в шахматной партии!",
                url: inviteLink
            });

            return;
        }

        await navigator.clipboard.writeText(inviteLink);

        shareRoomButton.textContent = "Ссылка скопирована!";

    } catch (error) {
        if (error.name === "AbortError") return;

        try {
            const temporaryInput = document.createElement("textarea");

            temporaryInput.value = inviteLink;
            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";

            document.body.appendChild(temporaryInput);
            temporaryInput.select();

            const copied = document.execCommand("copy");

            temporaryInput.remove();

            if (!copied) {
                throw new Error("Не удалось скопировать ссылку");
            }

            shareRoomButton.textContent = "Ссылка скопирована!";

        } catch (copyError) {
            roomInfo.textContent =
                "Не удалось скопировать ссылку: " + inviteLink;
        }
    }

    setTimeout(() => {
        shareRoomButton.textContent = "Поделиться ссылкой";
    }, 2500);
}

// ==========================================
// ДОСКА
// ==========================================

function getSquare(row, col) {
    return files[col] + (8 - row);
}

function renderBoard() {
    boardElement.innerHTML = "";

    const position = game.board();
    const inCheck = game.in_check();
    const checkedColor = game.turn();

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {
            const row = boardFlipped ? 7 - visualRow : visualRow;
            const col = boardFlipped ? 7 - visualCol : visualCol;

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

                if (
                    piece.type === "k" &&
                    piece.color === checkedColor &&
                    inCheck
                ) {
                    square.classList.add("king-in-check");
                }
            }

            if (visualCol === 0) {
                const rank = document.createElement("span");
                rank.className = "coordinate rank";
                rank.textContent = 8 - row;
                square.appendChild(rank);
            }

            if (visualRow === 7) {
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

// ==========================================
// ВЫБОР И ХОДЫ
// ==========================================

function handleSquareClick(squareName) {
    if (gameFinished || pendingPromotion) return;

    if (gameMode === "online") {
        if (!onlineColor || game.turn() !== onlineColor) {
            return;
        }
    }

    if (game.game_over()) return;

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

async function makeMove(from, to, promotion = "q") {
    if (gameFinished || onlineBusy) return;

    if (gameMode === "online") {
        if (!onlineColor || game.turn() !== onlineColor) return;
    }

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

        if (gameMode === "online") {
            await publishOnlineMove();
        }

        if (!game.game_over()) {
            startClockIfNeeded();
        }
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

// ==========================================
// ИГРОКИ И СТАТУС
// ==========================================

function updatePlayers() {
    const whiteTurn = game.turn() === "w";

    whiteIndicator.classList.toggle("active", whiteTurn);
    blackIndicator.classList.toggle("active", !whiteTurn);

    whitePlayer.classList.toggle("active-player", whiteTurn);
    blackPlayer.classList.toggle("active-player", !whiteTurn);

    whiteClock.classList.toggle("active-clock", whiteTurn);
    blackClock.classList.toggle("active-clock", !whiteTurn);
}

function updateGameInfo() {
    if (game.in_checkmate()) {
        const winner = game.turn() === "w" ? "Чёрные" : "Белые";

        statusElement.textContent = "Мат!";
        descriptionElement.textContent = winner + " победили!";
        finishGame(winner + " победили", "Партия завершилась матом.");
        return;
    }

    if (game.in_stalemate()) {
        statusElement.textContent = "Пат!";
        descriptionElement.textContent = "Партия завершилась вничью.";
        finishGame("Ничья", "Партия завершилась патом.");
        return;
    }

    if (game.in_draw()) {
        statusElement.textContent = "Ничья!";
        descriptionElement.textContent = "Партия завершилась вничью.";
        finishGame("Ничья", "Партия завершилась по правилам шахмат.");
        return;
    }

    if (game.in_check()) {
        statusElement.textContent =
            game.turn() === "w" ? "Шах белым!" : "Шах чёрным!";

        descriptionElement.textContent =
            "Король под шахом. Нужно защититься.";

        return;
    }

    statusElement.textContent =
        game.turn() === "w" ? "Ход белых" : "Ход чёрных";

    descriptionElement.textContent =
        gameMode === "online"
            ? "Онлайн-партия."
            : "Игроки ходят по очереди.";
}

// ==========================================
// ВЫБОР ЦВЕТА И НАСТРОЕК
// ==========================================

document.querySelectorAll("[data-mode]").forEach(button => {
    button.addEventListener("click", () => {
        selectedMode = button.dataset.mode;

        document.querySelectorAll("[data-mode]").forEach(item => {
            item.classList.toggle("selected", item === button);
        });
    });
});

document.querySelectorAll("[data-color]").forEach(button => {
    button.addEventListener("click", () => {
        chosenColor = button.dataset.color;

        document.querySelectorAll("[data-color]").forEach(item => {
            item.classList.toggle("selected", item === button);
        });
    });
});

document.querySelectorAll("[data-time]").forEach(button => {
    button.addEventListener("click", () => {
        initialTime = Number(button.dataset.time);

        document.querySelectorAll("[data-time]").forEach(item => {
            item.classList.toggle("selected", item === button);
        });
    });
});

function resetClocks() {
    stopClock();

    whiteTime = initialTime;
    blackTime = initialTime;

    clockRunning = false;
    lastClockUpdate = 0;

    updateClockDisplay();
}

function startLocalGame() {
    leaveOnlineRoom();

    game.reset();

    gameMode = "local";
    boardFlipped = chosenColor === "b";

    selectedSquare = null;
    possibleMoves = [];
    lastMove = null;
    pendingPromotion = null;
    gameFinished = false;

    onlineColor = null;

    resetClocks();

    updateLocalPlayerNames();

    connectionLabel.innerHTML = "<span></span> ЛОКАЛЬНАЯ ИГРА";

    setupOverlay.classList.remove("visible");
    resultOverlay.classList.remove("visible");

    hideColorChoice();

    renderBoard();
    updateGameInfo();
}

$("startGameButton").addEventListener("click", async () => {
    setupError.textContent = "";

    if (selectedMode === "online") {
        await createOnlineRoom();
        return;
    }

    startLocalGame();
});

$("newGameButton").addEventListener("click", () => {
    setupOverlay.classList.add("visible");
});

$("resultNewGameButton").addEventListener("click", () => {
    resultOverlay.classList.remove("visible");
    setupOverlay.classList.add("visible");
});

$("resultCloseButton").addEventListener("click", () => {
    resultOverlay.classList.remove("visible");
});

$("flipBoardButton").addEventListener("click", () => {
    boardFlipped = !boardFlipped;
    renderBoard();
});

// ==========================================
// ТАЙМЕР
// ==========================================

function formatTime(seconds) {
    if (initialTime === 0) return "∞";

    const safe = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(safe / 60);
    const secs = safe % 60;

    return String(minutes).padStart(2, "0") + ":" +
        String(secs).padStart(2, "0");
}

function updateClockDisplay() {
    whiteClock.textContent = formatTime(whiteTime);
    blackClock.textContent = formatTime(blackTime);

    whiteClock.classList.toggle(
        "low-time",
        whiteTime <= 30 && initialTime > 0
    );

    blackClock.classList.toggle(
        "low-time",
        blackTime <= 30 && initialTime > 0
    );
}

function stopClock() {
    if (clockInterval) {
        clearInterval(clockInterval);
        clockInterval = null;
    }

    clockRunning = false;
}

function startClockIfNeeded() {
    if (
        initialTime === 0 ||
        gameFinished ||
        clockRunning ||
        gameMode === "online" && !onlineColor
    ) {
        return;
    }

    clockRunning = true;
    lastClockUpdate = Date.now();

    clockInterval = setInterval(() => {
        if (gameFinished) {
            stopClock();
            return;
        }

        const now = Date.now();
        const elapsed = (now - lastClockUpdate) / 1000;

        lastClockUpdate = now;

        if (game.turn() === "w") {
            whiteTime -= elapsed;
        } else {
            blackTime -= elapsed;
        }

        if (whiteTime <= 0) {
            whiteTime = 0;
            updateClockDisplay();
            finishGame("Чёрные победили", "У белых закончилось время.");
            return;
        }

        if (blackTime <= 0) {
            blackTime = 0;
            updateClockDisplay();
            finishGame("Белые победили", "У чёрных закончилось время.");
            return;
        }

        updateClockDisplay();
    }, 200);
}

// ==========================================
// ЗАВЕРШЕНИЕ ПАРТИИ
// ==========================================

function finishGame(title, description) {
    if (gameFinished) return;

    gameFinished = true;
    stopClock();

    resultTitle.textContent = title;
    resultDescription.textContent = description;

    resultOverlay.classList.add("visible");

    if (gameMode === "online" && onlineRoomRef) {
        onlineRoomRef.update({
            status: "finished",
            result: title,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(console.error);
    }
}

// ==========================================
// FIREBASE — ОНЛАЙН-ИГРА
// ==========================================

const firebaseConfig = {
    apiKey: "AIzaSyBNJN9q6qwc1JEwAqDlBg_3U8HUwp-Y7IA",
    authDomain: "infinity-chess-fea22.firebaseapp.com",
    projectId: "infinity-chess-fea22",
    storageBucket: "infinity-chess-fea22.firebasestorage.app",
    messagingSenderId: "276047515070",
    appId: "1:276047515070:web:5971adf476d1d556e9fdef"
};

let db = null;
let firebaseReady = false;

// ==========================================
// ЗАГРУЗКА ПРОФИЛЯ И НИКА
// ==========================================

async function loadPlayerProfile() {
    const profileRef = db.collection("users").doc(onlineUser.uid);
    const snapshot = await profileRef.get();

    if (!snapshot.exists) {
        const newProfile = {
            nickname: "Игрок",
            avatar: "♟",
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            stats: {
                played: 0,
                won: 0,
                lost: 0,
                drawn: 0
            }
        };

        await profileRef.set(newProfile);
        currentNickname = "Игрок";
        return;
    }

    const profile = snapshot.data();

    currentNickname = cleanNickname(profile.nickname);

    console.log("Профиль загружен. Ник:", currentNickname);
}

function initializeFirebase() {
    if (!window.firebase) {
        console.warn("Firebase SDK не загружен.");
        return;
    }

    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        db = firebase.firestore();

        firebase.auth().signInAnonymously()
            .then(async credential => {
                onlineUser = credential.user;

                await loadPlayerProfile();

                firebaseReady = true;

                console.log(
                    "Firebase подключён. Пользователь:",
                    onlineUser.uid,
                    "Ник:",
                    currentNickname
                );

                if (
                    inviteRoomCode &&
                    /^[A-Z0-9]{6}$/i.test(inviteRoomCode) &&
                    !autoJoinStarted
                ) {
                    autoJoinStarted = true;

                    const normalizedCode = inviteRoomCode.toUpperCase();

                    roomCodeInput.value = normalizedCode;
                    setupOverlay.classList.add("visible");

                    roomInfo.textContent =
                        "Подключаемся к комнате " + normalizedCode + "...";

                    await joinOnlineRoom();
                }
            })
            .catch(error => {
                console.error("Ошибка авторизации или загрузки профиля:", error);

                setupError.textContent =
                    "Не удалось подключиться к профилю Firebase.";
            });

    } catch (error) {
        console.error("Ошибка Firebase:", error);
    }
}

// ==========================================
// СОЗДАНИЕ КОДА КОМНАТЫ
// ==========================================

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";

    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }

    return code;
}

// ==========================================
// СОЗДАНИЕ ОНЛАЙН-КОМНАТЫ
// ==========================================

async function createOnlineRoom() {
    if (!firebaseReady || !db || !onlineUser) {
        setupError.textContent =
            "Firebase ещё подключается. Подожди немного и попробуй снова.";
        return;
    }

    try {
        leaveOnlineRoom();

        const code = generateRoomCode();

        // До подключения соперника цвет ещё не выбирается.
        onlineColor = null;
        gameMode = "online";
        boardFlipped = false;

        hostNickname = currentNickname;
        guestNickname = "";

        game.reset();

        selectedSquare = null;
        possibleMoves = [];
        lastMove = null;
        pendingPromotion = null;
        gameFinished = false;

        resetClocks();

        const roomData = {
            code,
            status: "waiting",

            host: onlineUser.uid,
            guest: null,

            hostName: currentNickname,
            guestName: "",

            // Временное значение. Реальный цвет выберется после подключения.
            hostColor: "w",

            fen: game.fen(),
            moves: [],

            initialTime,
            whiteTime,
            blackTime,

            turn: "w",
            result: null,

            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        onlineRoomRef = db.collection("games").doc(code);

        await onlineRoomRef.set(roomData);

        onlineRoomId = code;
        roomCodeInput.value = code;
        shareRoomButton.disabled = false;

        listenToOnlineRoom();

        setupOverlay.classList.remove("visible");
        hideColorChoice();

        showRoomInviteLink(code);

        connectionLabel.innerHTML = "<span></span> ОЖИДАНИЕ ИГРОКА";

        statusElement.textContent = "Комната создана";
        descriptionElement.textContent =
            "Отправь другу ссылку-приглашение.";

        whitePlayerName.textContent = currentNickname;
        blackPlayerName.textContent = "Ожидание игрока";

        renderBoard();
        updateGameInfo();

    } catch (error) {
        console.error("Ошибка создания комнаты:", error);

        setupError.textContent =
            "Не удалось создать комнату: " +
            (error.code || error.message || "ошибка Firestore");
    }
}

// ==========================================
// ПОДКЛЮЧЕНИЕ К ОНЛАЙН-КОМНАТЕ
// ==========================================

async function joinOnlineRoom() {
    if (!firebaseReady || !db || !onlineUser) {
        roomInfo.textContent = "Firebase ещё подключается.";
        return;
    }

    const code = roomCodeInput.value.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
        roomInfo.textContent = "Введи корректный код из 6 символов.";
        return;
    }

    try {
        const ref = db.collection("games").doc(code);
        const snapshot = await ref.get();

        if (!snapshot.exists) {
            roomInfo.textContent = "Комната не найдена.";
            return;
        }

        const data = snapshot.data();

        if (data.status !== "waiting" || data.guest) {
            roomInfo.textContent = "Комната уже занята или завершена.";
            return;
        }

        if (data.host === onlineUser.uid) {
            roomInfo.textContent = "Нельзя подключиться к своей комнате.";
            return;
        }

        await ref.update({
            guest: onlineUser.uid,
            guestName: currentNickname,
            status: "choosing",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        onlineRoomRef = ref;
        onlineRoomId = code;
        roomCodeInput.value = code;
        shareRoomButton.disabled = false;

        onlineColor = null;
        chosenColor = "w";

        gameMode = "online";
        boardFlipped = false;

        hostNickname = cleanNickname(data.hostName);
        guestNickname = currentNickname;

        game.load(data.fen);

        initialTime = data.initialTime;
        whiteTime = data.whiteTime;
        blackTime = data.blackTime;

        selectedSquare = null;
        possibleMoves = [];
        lastMove = null;
        pendingPromotion = null;
        gameFinished = false;

        stopClock();
        hideColorChoice();

        setupOverlay.classList.remove("visible");

        roomInfo.textContent =
            "Ты подключился к комнате " + code +
            ". Ожидаем, пока создатель выберет цвет.";

        connectionLabel.innerHTML = "<span></span> ВЫБОР ЦВЕТА";

        statusElement.textContent = "Выбор цвета";
        descriptionElement.textContent =
            "Ожидаем, пока соперник выберет сторону.";

        whitePlayerName.textContent = "Ожидание выбора";
        blackPlayerName.textContent = "Ожидание выбора";

        listenToOnlineRoom();

        renderBoard();
        updateClockDisplay();

    } catch (error) {
        console.error("Ошибка подключения к комнате:", error);

        roomInfo.textContent =
            "Не удалось подключиться: " +
            (error.code || error.message || "ошибка Firestore");
    }
}

$("createRoomButton").addEventListener("click", async () => {
    selectedMode = "online";
    setupError.textContent = "";
    setupOverlay.classList.add("visible");
});

$("joinRoomButton").addEventListener("click", joinOnlineRoom);

shareRoomButton.addEventListener("click", shareRoomInvite);

// ==========================================
// СИНХРОНИЗАЦИЯ КОМНАТЫ
// ==========================================

function listenToOnlineRoom() {
    if (onlineUnsubscribe) {
        onlineUnsubscribe();
    }

    if (!onlineRoomRef) return;

    onlineUnsubscribe = onlineRoomRef.onSnapshot(snapshot => {
        if (!snapshot.exists) return;

        const data = snapshot.data();

        hostNickname = cleanNickname(data.hostName);
        guestNickname = data.guestName
            ? cleanNickname(data.guestName)
            : "";

        // Ожидание второго игрока.
        if (data.status === "waiting") {
            onlineColor = null;

            hideColorChoice();

            connectionLabel.innerHTML = "<span></span> ОЖИДАНИЕ ИГРОКА";

            statusElement.textContent = "Ожидание соперника";
            descriptionElement.textContent =
                "Отправь другу ссылку-приглашение.";

            whitePlayerName.textContent = hostNickname;
            blackPlayerName.textContent = "Ожидание игрока";

            return;
        }

        // Оба игрока подключились — создатель выбирает цвет.
        if (data.status === "choosing") {
            onlineColor = null;
            stopClock();

            connectionLabel.innerHTML = "<span></span> ВЫБОР ЦВЕТА";

            statusElement.textContent = "Выбор цвета";
            descriptionElement.textContent =
                "Ожидаем, пока создатель комнаты выберет сторону.";

            whitePlayerName.textContent = "Ожидание выбора";
            blackPlayerName.textContent = "Ожидание выбора";

            if (onlineUser.uid === data.host) {
                showColorChoice();

                descriptionElement.textContent =
                    "Выбери, за какой цвет будешь играть.";
            } else {
                hideColorChoice();
            }

            return;
        }

        // Цвет выбран — запускаем партию на обоих устройствах.
        if (data.status === "playing" || data.status === "finished") {
            hideColorChoice();

            onlineColor = onlineUser.uid === data.host
                ? data.hostColor
                : data.hostColor === "w" ? "b" : "w";

            chosenColor = onlineColor;
            boardFlipped = onlineColor === "b";

            updateOnlinePlayerNames(
                data.hostColor,
                data.hostName,
                data.guestName
            );

            connectionLabel.innerHTML = "<span></span> ОНЛАЙН";

            if (data.fen && data.fen !== game.fen()) {
                applyingRemoteMove = true;

                game.load(data.fen);

                selectedSquare = null;
                possibleMoves = [];
                pendingPromotion = null;

                lastMove = data.moves && data.moves.length
                    ? data.moves[data.moves.length - 1]
                    : null;

                applyingRemoteMove = false;
            }

            if (typeof data.whiteTime === "number") {
                whiteTime = data.whiteTime;
            }

            if (typeof data.blackTime === "number") {
                blackTime = data.blackTime;
            }

            renderBoard();
            updateGameInfo();
            updateClockDisplay();

            if (data.status === "finished" && !gameFinished) {
                gameFinished = true;
                stopClock();

                resultTitle.textContent =
                    data.result || "Партия завершена";

                resultDescription.textContent =
                    "Онлайн-партия завершена.";

                resultOverlay.classList.add("visible");

            } else if (data.status === "playing") {
                if (!gameFinished && game.history().length > 0) {
                    startClockIfNeeded();
                }
            }
        }

    }, error => {
        console.error("Ошибка синхронизации:", error);

        roomInfo.textContent =
            "Потеряно соединение с комнатой.";
    });
}

// ==========================================
// ОТПРАВКА ХОДА
// ==========================================

async function publishOnlineMove() {
    if (!onlineRoomRef || applyingRemoteMove) return;

    onlineBusy = true;

    try {
        const history = game.history({ verbose: true });

        await onlineRoomRef.update({
            fen: game.fen(),
            turn: game.turn(),
            moves: history.map(move => ({
                from: move.from,
                to: move.to,
                san: move.san
            })),
            whiteTime,
            blackTime,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

    } catch (error) {
        console.error("Не удалось отправить ход:", error);

        descriptionElement.textContent =
            "Не удалось синхронизировать ход. Проверь соединение.";
    } finally {
        onlineBusy = false;
    }
}

// ==========================================
// ВЫХОД ИЗ КОМНАТЫ
// ==========================================

function leaveOnlineRoom() {
    if (onlineUnsubscribe) {
        onlineUnsubscribe();
        onlineUnsubscribe = null;
    }

    hideColorChoice();

    onlineRoomRef = null;
    onlineRoomId = null;
    onlineColor = null;
    onlineBusy = false;
    colorChoiceInProgress = false;

    hostNickname = "";
    guestNickname = "";

    stopClock();

    if (shareRoomButton) {
        shareRoomButton.disabled = true;
    }
}

// ==========================================
// ЗАПУСК
// ==========================================

initializeFirebase();
updateAvatars();
updateClockDisplay();

renderBoard();
updateGameInfo();

console.log("Infinity Chess загружен.");
