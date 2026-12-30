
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

// Ник текущего пользователя и ники соперников
let currentNickname = "Игрок";
let hostNickname = "Игрок";
let guestNickname = "Игрок";

let pieceId = 0;
let boardSquares = new Map();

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
        <path d="M25 82 L27 69 L32 57 L29 46 L22 36 L29 26 L39 17 L47 9 L53 20 L65 23 L78 35 L75 45 L67 51 L71 62 L79 82 Z"/>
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

// ==========================================
// SVG FIGURES
// ==========================================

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
                    x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="1.5" result="blur"/>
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

function updateAvatars() {
    whiteAvatar.innerHTML = createPieceSVG("w", "k");
    blackAvatar.innerHTML = createPieceSVG("b", "k");
}

// ==========================================
// НИКИ ИГРОКОВ
// ==========================================

function cleanNickname(value) {
    if (typeof value !== "string") return "Игрок";

    const nickname = value.trim().slice(0, 20);
    return nickname.length >= 3 ? nickname : "Игрок";
}

function updateOnlinePlayerNames() {
    if (gameMode !== "online") return;

    const whiteName = onlineRoomRef
        ? (hostNickname && onlineColor === "b"
            ? guestNickname
            : hostNickname)
        : "Игрок";

    const blackName = onlineRoomRef
        ? (onlineColor === "b"
            ? hostNickname
            : guestNickname)
        : "Игрок";

    whitePlayerName.textContent = cleanNickname(whiteName);
    blackPlayerName.textContent = cleanNickname(blackName);
}

async function loadCurrentNickname() {
    if (!onlineUser || !db) {
        currentNickname = "Игрок";
        return;
    }

    try {
        const profileSnapshot = await db
            .collection("users")
            .doc(onlineUser.uid)
            .get();

        if (profileSnapshot.exists) {
            const profile = profileSnapshot.data();
            currentNickname = cleanNickname(profile.nickname);
        } else {
            currentNickname = "Игрок";
        }
    } catch (error) {
        console.error("Не удалось загрузить ник:", error);
        currentNickname = "Игрок";
    }
}

// ==========================================
// ДОСКА — СОЗДАЁМ КЛЕТКИ ОДИН РАЗ
// ==========================================

function getSquare(row, col) {
    return files[col] + (8 - row);
}

function createBoardOnce() {
    if (boardSquares.size === 64) return;

    boardElement.innerHTML = "";
    boardSquares.clear();

    const fragment = document.createDocumentFragment();

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {
            const square = document.createElement("button");
            square.type = "button";
            square.className = "square";

            const rank = document.createElement("span");
            rank.className = "coordinate rank";

            const file = document.createElement("span");
            file.className = "coordinate file";

            const pieceElement = document.createElement("span");
            pieceElement.className = "piece";

            square.appendChild(pieceElement);
            square.appendChild(rank);
            square.appendChild(file);

            square.addEventListener("click", () => {
                const squareName = square.dataset.square;
                if (squareName) handleSquareClick(squareName);
            });

            fragment.appendChild(square);
        }
    }

    boardElement.appendChild(fragment);

    Array.from(boardElement.children).forEach(square => {
        boardSquares.set(square, {
            piece: square.querySelector(".piece"),
            rank: square.querySelector(".rank"),
            file: square.querySelector(".file")
        });
    });
}

function renderBoard() {
    createBoardOnce();

    const position = game.board();
    const inCheck = game.in_check();
    const checkedColor = game.turn();

    let visualIndex = 0;

    for (let visualRow = 0; visualRow < 8; visualRow++) {
        for (let visualCol = 0; visualCol < 8; visualCol++) {
            const square = boardElement.children[visualIndex++];
            const elements = boardSquares.get(square);

            const row = boardFlipped ? 7 - visualRow : visualRow;
            const col = boardFlipped ? 7 - visualCol : visualCol;

            const squareName = getSquare(row, col);
            const piece = position[row][col];

            square.dataset.square = squareName;

            square.className =
                "square " + ((row + col) % 2 === 0 ? "light" : "dark");

            square.classList.toggle(
                "selected",
                selectedSquare === squareName
            );

            const isLastMove = lastMove &&
                (lastMove.from === squareName || lastMove.to === squareName);

            square.classList.toggle("last-move", Boolean(isLastMove));

            const moveHere = possibleMoves.some(
                move => move.to === squareName
            );

            square.classList.toggle(
                "legal-target",
                Boolean(moveHere && !piece)
            );

            square.classList.toggle(
                "legal-capture",
                Boolean(moveHere && piece)
            );

            elements.piece.innerHTML = piece
                ? createPieceSVG(piece.color, piece.type)
                : "";

            square.classList.toggle(
                "king-in-check",
                Boolean(piece && piece.type === "k" &&
                    piece.color === checkedColor && inCheck)
            );

            elements.rank.textContent = visualCol === 0 ? 8 - row : "";
            elements.file.textContent = visualRow === 7 ? files[col] : "";
        }
    }

    updatePlayers();
}

// ==========================================
// ВЫБОР И ХОДЫ
// ==========================================

function handleSquareClick(squareName) {
    if (game.game_over() || pendingPromotion || gameFinished) return;
    if (gameMode === "online" && game.turn() !== onlineColor) return;
    if (onlineBusy) return;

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
    if (gameMode === "online" && game.turn() !== onlineColor) return;

    try {
        const move = game.move({ from, to, promotion });
        if (!move) return;

        lastMove = { from: move.from, to: move.to };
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

    whitePlayerName.textContent =
        chosenColor === "w" ? "Игрок 1" : "Игрок 2";

    blackPlayerName.textContent =
        chosenColor === "b" ? "Игрок 1" : "Игрок 2";

    connectionLabel.innerHTML = "<span></span> ЛОКАЛЬНАЯ ИГРА";

    setupOverlay.classList.remove("visible");
    resultOverlay.classList.remove("visible");

    renderBoard();
    updateGameInfo();

    startClockIfNeeded();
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
    if (initialTime === 0 || gameFinished || clockRunning) return;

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
    }, 250);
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
// FIREBASE
// ==========================================

const firebaseConfig = {
    apiKey: "AIzaSyCWShijh4xvTJLi40slPrq4uyKiqLK6wo",
    authDomain: "infinity-chess-fea22.firebaseapp.com",
    projectId: "infinity-chess-fea22",
    storageBucket: "infinity-chess-fea22.firebasestorage.app",
    messagingSenderId: "276047515070",
    appId: "1:276047515070:web:5971adf476d1d556e9fdef"
};

let db = null;
let firebaseReady = false;

// ==========================================
// ПРИГЛАШЕНИЕ ПО ССЫЛКЕ
// ==========================================

function getInviteUrl(code) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", code);
    return url.href;
}

function showInviteLink(code) {
    const inviteUrl = getInviteUrl(code);

    let invitePanel = $("invitePanel");

    if (!invitePanel) {
        invitePanel = document.createElement("div");
        invitePanel.id = "invitePanel";
        invitePanel.className = "invite-panel";

        roomInfo.insertAdjacentElement("afterend", invitePanel);
    }

    invitePanel.innerHTML = `
        <input
            id="inviteLinkInput"
            type="text"
            readonly
            aria-label="Ссылка на комнату"
        >
        <button id="shareInviteButton" type="button">
            Поделиться ссылкой
        </button>
    `;

    $("inviteLinkInput").value = inviteUrl;

    $("shareInviteButton").addEventListener("click", async () => {
        const button = $("shareInviteButton");

        try {
            if (navigator.share) {
                await navigator.share({
                    title: "Infinity Chess",
                    text: "Присоединяйся ко мне в шахматах!",
                    url: inviteUrl
                });
            } else if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(inviteUrl);
                button.textContent = "Ссылка скопирована!";
            } else {
                $("inviteLinkInput").select();
                document.execCommand("copy");
                button.textContent = "Ссылка скопирована!";
            }
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error("Ошибка отправки ссылки:", error);
                $("inviteLinkInput").select();
                button.textContent = "Выдели и скопируй ссылку";
            }
        }
    });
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
                firebaseReady = true;

                await loadCurrentNickname();

                console.log(
                    "Firebase подключён. Ник:",
                    currentNickname
                );

                const params = new URLSearchParams(window.location.search);
                const inviteCode = params.get("room");

                if (inviteCode && /^[A-Z0-9]{6}$/i.test(inviteCode)) {
                    roomCodeInput.value = inviteCode.toUpperCase();

                    selectedMode = "online";
                    gameMode = "online";

                    setupOverlay.classList.add("visible");

                    await joinOnlineRoom();
                }
            })
            .catch(error => {
                console.error("Ошибка авторизации Firebase:", error);
            });

    } catch (error) {
        console.error("Ошибка Firebase:", error);
    }
}

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";

    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }

    return code;
}

async function createOnlineRoom() {
    if (!firebaseReady || !db || !onlineUser) {
        setupError.textContent =
            "Firebase ещё подключается. Подожди немного и попробуй снова.";
        return;
    }

    try {
        leaveOnlineRoom();

        const code = generateRoomCode();

        onlineColor = chosenColor;
        gameMode = "online";
        boardFlipped = onlineColor === "b";

        hostNickname = currentNickname;
        guestNickname = "Ожидание игрока";

        game.reset();

        selectedSquare = null;
        possibleMoves = [];
        lastMove = null;
        gameFinished = false;

        resetClocks();

        const roomData = {
            code,
            status: "waiting",
            host: onlineUser.uid,
            guest: null,

            hostName: currentNickname,
            guestName: "",

            hostColor: onlineColor,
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

        listenToOnlineRoom();

        setupOverlay.classList.remove("visible");

        roomInfo.textContent = "Код комнаты: " + code;
        roomCodeInput.value = code;

        showInviteLink(code);

        connectionLabel.innerHTML = "<span></span> ОЖИДАНИЕ ИГРОКА";

        statusElement.textContent = "Комната создана";
        descriptionElement.textContent =
            "Отправь другу ссылку или код комнаты: " + code;

        updateOnlinePlayerNames();

        renderBoard();
        updateGameInfo();

    } catch (error) {
        console.error(error);
        setupError.textContent =
            "Не удалось создать комнату. Проверь правила Firestore.";
    }
}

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
            status: "playing",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        leaveOnlineRoom();

        onlineRoomRef = ref;
        onlineRoomId = code;

        onlineColor = data.hostColor === "w" ? "b" : "w";
        chosenColor = onlineColor;
        gameMode = "online";
        boardFlipped = onlineColor === "b";

        hostNickname = cleanNickname(data.hostName);
        guestNickname = currentNickname;

        game.load(data.fen);

        initialTime = data.initialTime;
        whiteTime = data.whiteTime;
        blackTime = data.blackTime;

        selectedSquare = null;
        possibleMoves = [];
        lastMove = null;
        gameFinished = false;

        setupOverlay.classList.remove("visible");

        roomInfo.textContent = "Ты подключился к комнате " + code;
        connectionLabel.innerHTML = "<span></span> ОНЛАЙН";

        showInviteLink(code);
        updateOnlinePlayerNames();

        listenToOnlineRoom();

        renderBoard();
        updateGameInfo();
        updateClockDisplay();

        startClockIfNeeded();

    } catch (error) {
        console.error(error);
        roomInfo.textContent =
            "Не удалось подключиться. Проверь правила Firestore.";
    }
}

$("createRoomButton").addEventListener("click", async () => {
    selectedMode = "online";
    setupError.textContent = "";
    setupOverlay.classList.add("visible");
});

$("joinRoomButton").addEventListener("click", joinOnlineRoom);

// ==========================================
// СИНХРОНИЗАЦИЯ ОНЛАЙН-КОМНАТЫ
// ==========================================

function listenToOnlineRoom() {
    if (onlineUnsubscribe) {
        onlineUnsubscribe();
        onlineUnsubscribe = null;
    }

    if (!onlineRoomRef) return;

    onlineUnsubscribe = onlineRoomRef.onSnapshot(snapshot => {
        if (!snapshot.exists) return;

        const data = snapshot.data();

        // Обновляем ники при каждом изменении комнаты
        hostNickname = cleanNickname(data.hostName);
        guestNickname = data.guestName
            ? cleanNickname(data.guestName)
            : "Ожидание игрока";

        updateOnlinePlayerNames();

        if (data.status === "waiting") {
            connectionLabel.innerHTML = "<span></span> ОЖИДАНИЕ ИГРОКА";
            statusElement.textContent = "Ожидание соперника";
            descriptionElement.textContent =
                "Отправь ссылку или код комнаты: " + onlineRoomId;
            return;
        }

        if (data.status === "playing") {
            connectionLabel.innerHTML = "<span></span> ОНЛАЙН";

            if (!clockRunning) {
                startClockIfNeeded();
            }
        }

        if (data.fen && data.fen !== game.fen()) {
            applyingRemoteMove = true;

            game.load(data.fen);

            selectedSquare = null;
            possibleMoves = [];
            pendingPromotion = null;

            lastMove = data.moves && data.moves.length
                ? data.moves[data.moves.length - 1]
                : null;

            if (typeof data.whiteTime === "number") {
                whiteTime = data.whiteTime;
            }

            if (typeof data.blackTime === "number") {
                blackTime = data.blackTime;
            }

            renderBoard();
            updateGameInfo();
            updateClockDisplay();

            applyingRemoteMove = false;
        }

        if (data.status === "finished" && !gameFinished) {
            gameFinished = true;
            stopClock();

            resultTitle.textContent = data.result || "Партия завершена";
            resultDescription.textContent = "Онлайн-партия завершена.";
            resultOverlay.classList.add("visible");
        }

    }, error => {
        console.error("Ошибка синхронизации:", error);
        roomInfo.textContent = "Потеряно соединение с комнатой.";
    });
}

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

function leaveOnlineRoom() {
    if (onlineUnsubscribe) {
        onlineUnsubscribe();
        onlineUnsubscribe = null;
    }

    onlineRoomRef = null;
    onlineRoomId = null;
    onlineColor = null;
    onlineBusy = false;

    hostNickname = "Игрок";
    guestNickname = "Игрок";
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
