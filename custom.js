
"use strict";

// ==========================================
// INFINITY CHESS — CUSTOM MODE
// FIX: MIMIC TRANSFORMATION
// ==========================================

const $ = id => document.getElementById(id);
const files = ["a","b","c","d","e","f","g","h"];

const shapes = {
    k:`<path d="M46 7h8v9h9v8h-9v9h-8v-9h-9v-8h9z"/><path d="M35 38h30l8 13-7 10H34l-7-10z"/><path d="M31 62h38l7 19H24z"/><path d="M18 84h64v9H18z"/><path d="M39 44h22" fill="none" stroke="#fff" stroke-width="2"/>`,
    q:`<path d="M22 29l13 13 15-27 15 27 13-13-6 34H28z"/><circle cx="22" cy="24" r="6"/><circle cx="50" cy="11" r="6"/><circle cx="78" cy="24" r="6"/><path d="M29 65h42l7 17H22z"/><path d="M17 85h66v8H17z"/>`,
    r:`<path d="M22 14h14v14h9V14h10v14h9V14h14v25H22z"/><path d="M29 43h42l-5 36H34z"/><path d="M22 82h56v11H22z"/>`,
    b:`<path d="M50 9c-13 12-18 24-10 35l-9 12h38l-9-12c8-11 3-23-10-35z"/><path d="M40 23l20 27" fill="none" stroke="#fff" stroke-width="3"/><path d="M31 61h38l7 19H24z"/><path d="M19 84h62v9H19z"/>`,
    n:`<path d="M25 82 L27 69 L32 57 L29 46 L22 36 L29 26 L39 17 L47 9 L53 20 L65 23 L78 35 L75 45 L67 51 L71 62 L79 82 Z"/><path d="M39 17 L37 5 L49 14 L53 20 Z"/><path d="M53 20 L58 7 L64 25 Z"/><path d="M65 29 Q73 30 78 35 L75 45 L64 44 L57 38 Z"/><path d="M30 47 Q42 37 54 42 L65 51 L56 61 L43 58 L36 73 L29 68 Z"/><path d="M67 36l8 2-4 4z" fill="#171323"/><circle cx="62" cy="31" r="3"/><path d="M25 83h55v10H25z"/>`,
    p:`<circle cx="50" cy="27" r="15"/><path d="M39 44h22l8 29H31z"/><path d="M25 76h50v9H25z"/><path d="M19 87h62v7H19z"/>`
};

let svgId = 0;

function pieceSVG(color,type) {
    const white = color === "w";
    const id = "custom-piece-" + (++svgId);

    return `
    <svg class="piece-svg ${white?"piece-white":"piece-black"}" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
            <linearGradient id="${id}-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                ${white
                    ? `<stop offset="0%" stop-color="#fff"/><stop offset="35%" stop-color="#e4edff"/><stop offset="70%" stop-color="#9bb9e7"/><stop offset="100%" stop-color="#526d9e"/>`
                    : `<stop offset="0%" stop-color="#c5b5ed"/><stop offset="35%" stop-color="#74618f"/><stop offset="70%" stop-color="#352943"/><stop offset="100%" stop-color="#151020"/>`}
            </linearGradient>
            <filter id="${id}-glow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="2.5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        </defs>
        <g fill="url(#${id}-gradient)"
           stroke="${white?"#eaf2ff":"#c0a1ff"}"
           stroke-width="2.4"
           stroke-linejoin="round"
           stroke-linecap="round"
           filter="url(#${id}-glow)">
            ${shapes[type]||shapes.p}
        </g>
    </svg>`;
}

// ==========================================
// УВЕДОМЛЕНИЯ И НИКИ
// ==========================================

function showMessage(message) {
    let n = document.querySelector(".custom-notification");

    if (!n) {
        n = document.createElement("div");
        n.className = "custom-notification";
        document.body.appendChild(n);
    }

    n.textContent = message;
    n.classList.add("visible");

    clearTimeout(n.timer);
    n.timer = setTimeout(() => n.classList.remove("visible"),2600);
}

function cleanNickname(value) {
    return String(value||"")
        .trim()
        .replace(/[<>]/g,"")
        .slice(0,20);
}

function myNick() {
    const nick = cleanNickname($("nicknameInput").value);

    if (nick.length < 3) {
        showMessage("Ник должен содержать минимум 3 символа.");
        $("nicknameInput").focus();
        return null;
    }

    localStorage.setItem("infinityCustomNickname",nick);
    $("nicknameInput").value = nick;

    return nick;
}

$("nicknameInput").value =
    localStorage.getItem("infinityCustomNickname") || "";

// ==========================================
// FIREBASE
// ==========================================

const firebaseConfig = {
    apiKey:"AIzaSyBNJN9q6qwc1JEwAqDlBg_3U8HUwp-Y7IA",
    authDomain:"infinity-chess-fea22.firebaseapp.com",
    projectId:"infinity-chess-fea22",
    storageBucket:"infinity-chess-fea22.firebasestorage.app",
    messagingSenderId:"276047515070",
    appId:"1:276047515070:web:5971adf476d1d556e9fdef"
};

let db = null;
let user = null;
let firebaseReady = false;

let roomRef = null;
let roomUnsub = null;
let roomCode = null;
let roomDataCache = null;

let onlineMode = false;
let onlineColor = null;
let onlineBusy = false;
let onlineStartRequested = false;

const inviteCode =
    new URLSearchParams(location.search).get("room");

function initFirebase() {
    if (!window.firebase) return;

    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        db = firebase.firestore();

        firebase.auth().signInAnonymously()
            .then(async credential => {
                user = credential.user;
                firebaseReady = true;

                if (inviteCode && /^[A-Z0-9]{6}$/i.test(inviteCode)) {
                    $("formatSection").classList.add("hidden");
                    $("catalogSection").classList.add("hidden");
                    $("comingSoon").classList.add("hidden");
                    $("onlinePanel").classList.remove("hidden");

                    $("roomCodeInput").value = inviteCode.toUpperCase();
                    $("roomCodeInput").readOnly = true;

                    $("createRoomButton").classList.add("hidden");
                    document.querySelector(".time-options").classList.add("hidden");

                    $("joinRoomButton").textContent = "Подключиться";
                    $("roomInfo").textContent =
                        "Введи свой ник и нажми «Подключиться».";
                }
            })
            .catch(error => {
                console.error(error);
                $("roomInfo").textContent =
                    "Ошибка подключения к Firebase: " + (error.code||error.message);
            });

    } catch (error) {
        console.error(error);
    }
}

function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";

    for (let i=0;i<6;i++) {
        code += chars[Math.floor(Math.random()*chars.length)];
    }

    return code;
}

function listenRoom() {
    if (roomUnsub) roomUnsub();
    if (!roomRef) return;

    roomUnsub = roomRef.onSnapshot(snapshot => {
        if (!snapshot.exists) return;

        roomDataCache = snapshot.data();
        renderRoomState(roomDataCache);
    },error => {
        console.error(error);
        $("roomInfo").textContent = "Потеряно соединение с комнатой.";
    });
}

// ==========================================
// СОЗДАНИЕ КОМНАТЫ
// ==========================================

async function createRoom() {
    if (!firebaseReady || !db || !user) {
        $("roomInfo").textContent = "Firebase ещё подключается. Подожди немного.";
        return;
    }

    const nick = myNick();
    if (!nick) return;

    try {
        roomCode = generateRoomCode();
        roomRef = db.collection("games").doc("custom_"+roomCode);

        await roomRef.set({
            kind:"infinity-custom",
            code:roomCode,
            status:"waiting",

            host:user.uid,
            guest:null,

            hostName:nick,
            guestName:"",

            hostColor:null,

            hostArmy:null,
            guestArmy:null,

            hostReady:false,
            guestReady:false,

            timeControl:selectedTime,

            fen:null,
            moves:[],
            lastMove:null,

            mimicSquares:{w:null,b:null},
            mimicTypes:{w:null,b:null},

            whiteTime:selectedTime,
            blackTime:selectedTime,

            createdAt:firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        });

        $("roomCodeInput").value = roomCode;
        $("roomCodeInput").readOnly = true;

        $("shareRoomButton").classList.remove("hidden");
        $("roomInfo").textContent =
            "Комната "+roomCode+" создана. Отправь ссылку сопернику.";

        listenRoom();

    } catch(error) {
        console.error(error);
        $("roomInfo").textContent =
            "Не удалось создать комнату: "+(error.code||error.message);
    }
}

// ==========================================
// ПОДКЛЮЧЕНИЕ К КОМНАТЕ
// ==========================================

async function joinRoom() {
    if (!firebaseReady || !db || !user) {
        $("roomInfo").textContent = "Firebase ещё подключается.";
        return;
    }

    const nick = myNick();
    if (!nick) return;

    const code = $("roomCodeInput").value.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
        showMessage("Введи корректный код комнаты.");
        return;
    }

    try {
        const ref = db.collection("games").doc("custom_"+code);
        const snapshot = await ref.get();

        if (!snapshot.exists) {
            $("roomInfo").textContent = "Комната не найдена.";
            return;
        }

        const d = snapshot.data();

        if (d.kind !== "infinity-custom") {
            $("roomInfo").textContent = "Это не комната модифицированных шахмат.";
            return;
        }

        if (d.host === user.uid) {
            roomCode = code;
            roomRef = ref;
            listenRoom();
            return;
        }

        if (d.guest && d.guest !== user.uid) {
            $("roomInfo").textContent = "В комнате уже есть два игрока.";
            return;
        }

        if (d.status !== "waiting" && d.guest !== user.uid) {
            $("roomInfo").textContent = "Эта комната уже начала подготовку или партию.";
            return;
        }

        roomCode = code;
        roomRef = ref;

        if (!d.guest) {
            await ref.update({
                guest:user.uid,
                guestName:nick,
                status:"choosing",
                updatedAt:firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        listenRoom();

    } catch(error) {
        console.error(error);
        $("roomInfo").textContent =
            "Ошибка подключения: "+(error.code||error.message);
    }
}

$("createRoomButton").addEventListener("click",createRoom);
$("joinRoomButton").addEventListener("click",joinRoom);

$("shareRoomButton").addEventListener("click",async()=>{
    if (!roomCode) return;

    const url = location.origin+location.pathname+"?room="+roomCode;

    try {
        await navigator.clipboard.writeText(url);
        showMessage("Ссылка скопирована.");
    } catch(error) {
        prompt("Скопируй ссылку:",url);
    }
});

// ==========================================
// ВЫБОР ЦВЕТА
// ==========================================

async function chooseOnlineColor(color) {
    if (!roomRef || !roomDataCache || user.uid !== roomDataCache.host) return;

    try {
        await roomRef.update({
            hostColor:color,
            status:"preparing",

            hostArmy:null,
            guestArmy:null,

            hostReady:false,
            guestReady:false,

            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch(error) {
        showMessage("Не удалось выбрать цвет: "+error.message);
    }
}

document.querySelectorAll(".color-option").forEach(button => {
    button.addEventListener("click",()=>{
        chooseOnlineColor(button.dataset.color);
    });
});

// ==========================================
// СОСТОЯНИЕ КОМНАТЫ
// ==========================================

let preparationStarted = false;
let onlineRevealShown = false;
let gameStarted = false;

function renderRoomState(d) {
    const host = user && user.uid === d.host;
    const guest = user && user.uid === d.guest;

    $("shareRoomButton").classList.toggle(
        "hidden",
        !host || d.status==="playing" || d.status==="finished"
    );

    $("colorChoice").classList.toggle(
        "hidden",
        !(host && d.status==="choosing")
    );

    if (d.status === "waiting") {
        $("onlinePanel").classList.remove("hidden");
        $("roomInfo").textContent =
            "Комната "+d.code+" создана. Отправь ссылку сопернику.";
        return;
    }

    if (d.status === "choosing") {
        $("onlinePanel").classList.remove("hidden");

        $("roomInfo").textContent = host
            ? "Соперник подключился. Теперь выбери цвет фигур."
            : "Ты подключился. Ожидаем выбора цвета создателем комнаты.";

        return;
    }

    if (d.status === "preparing") {
        $("onlinePanel").classList.add("hidden");
        $("colorChoice").classList.add("hidden");

        const myArmy = host ? d.hostArmy : d.guestArmy;

        if (d.hostArmy && d.guestArmy && host) {
            roomRef.update({
                status:"revealing",
                updatedAt:firebase.firestore.FieldValue.serverTimestamp()
            }).catch(console.error);

            return;
        }

        if (!preparationStarted && !myArmy) {
            beginOnlinePreparation();
        }

        if (myArmy && myArmy.done) {
            $("preparationSection").classList.add("hidden");
            $("roomInfo").textContent =
                "Твоя армия сохранена. Ожидаем выбор соперника.";
        }

        return;
    }

    if (d.status === "revealing") {
        $("onlinePanel").classList.add("hidden");
        $("preparationSection").classList.add("hidden");

        showOnlineReveal(d);

        const bothReady = d.hostReady && d.guestReady;

        if (bothReady && host && !onlineStartRequested) {
            onlineStartRequested = true;

            const whiteArmy =
                d.hostColor==="w" ? d.hostArmy : d.guestArmy;

            const blackArmy =
                d.hostColor==="b" ? d.hostArmy : d.guestArmy;

            const newMimicSquares = {
                w:whiteArmy && whiteArmy.mimic
                    ? squareLabel(whiteArmy.mimic) : null,
                b:blackArmy && blackArmy.mimic
                    ? squareLabel(blackArmy.mimic) : null
            };

            roomRef.update({
                status:"playing",
                fen:new Chess().fen(),
                moves:[],
                lastMove:null,
                mimicSquares:newMimicSquares,
                mimicTypes:{w:"p",b:"p"},
                whiteTime:Number(d.timeControl||0),
                blackTime:Number(d.timeControl||0),
                updatedAt:firebase.firestore.FieldValue.serverTimestamp()
            }).catch(error => {
                onlineStartRequested = false;
                console.error(error);
            });
        }

        return;
    }

    if (d.status === "playing" || d.status === "finished") {
        onlineMode = true;
        onlineColor = host
            ? d.hostColor
            : d.hostColor==="w" ? "b" : "w";

        if (!gameStarted) {
            startOnlineGameFromRoom(d);
        } else if (d.fen && d.fen !== chess.fen() && !onlineBusy) {
            applyRemoteState(d);
        }

        if (d.status === "finished" && chess && !chess.game_over()) {
            finishGame(
                d.result || "Партия завершена",
                "Онлайн-партия завершена.",
                true
            );
        }
    }
}

// ==========================================
// ПОДГОТОВКА АРМИИ
// ==========================================

const setup = {
    players:[null,null],
    current:0,
    mimicArmed:false,
    hoveredSquare:null,
    square:null,
    timer:null,
    seconds:60,
    localNames:["Белые","Чёрные"]
};

const initialBoard = () => Array.from({length:8},(_,r)=>
    Array.from({length:8},(_,c)=>{
        const back = ["r","n","b","q","k","b","n","r"];

        if (r===0) return {color:"b",type:back[c]};
        if (r===1) return {color:"b",type:"p"};
        if (r===6) return {color:"w",type:"p"};
        if (r===7) return {color:"w",type:back[c]};

        return null;
    })
);

let preparationBoard = initialBoard();

function preparationColor() {
    return onlineMode
        ? onlineColor
        : setup.current===0 ? "w" : "b";
}

function preparationName() {
    if (onlineMode) {
        const d = roomDataCache || {};
        return user.uid===d.host ? d.hostName : d.guestName;
    }

    return setup.localNames[setup.current];
}

function startPreparation() {
    onlineMode = false;
    preparationStarted = false;

    ["formatSection","catalogSection","comingSoon","onlinePanel"].forEach(id=>{
        $(id).classList.add("hidden");
    });

    $("preparationSection").classList.remove("hidden");
    $("handoffSection").classList.add("hidden");
    $("revealSection").classList.add("hidden");
    $("customGameSection").classList.add("hidden");

    $("localNamesFields").classList.add("hidden");

    setup.players = [null,null];
    setup.current = 0;
    setup.localNames = ["Белые","Чёрные"];

    preparationBoard = initialBoard();

    beginPlayerPreparation();
}

function beginOnlinePreparation() {
    if (preparationStarted) return;

    preparationStarted = true;
    onlineMode = true;

    setup.players = [null,null];
    setup.current = 0;
    setup.localNames = ["Игрок 1","Игрок 2"];

    preparationBoard = initialBoard();

    $("localNamesFields").classList.add("hidden");
    $("onlinePanel").classList.add("hidden");
    $("preparationSection").classList.remove("hidden");

    beginPlayerPreparation();
}

function beginPlayerPreparation() {
    setup.mimicArmed = false;
    setup.hoveredSquare = null;
    setup.square = null;
    setup.seconds = 60;

    $("preparationTitle").textContent =
        "Подготовка армии — "+preparationName();

    $("playerLabel").textContent = preparationName().toUpperCase();

    $("boardPlayerLabel").textContent =
        preparationColor()==="w" ? "БЕЛЫЕ" : "ЧЁРНЫЕ";

    $("boardHint").textContent =
        "Нажми «Мимик», затем выбери одну из своих пешек.";

    $("mimicSelect").classList.remove("active");
    $("mimicIndicator").textContent = "+";
    $("selectedSquareInfo").textContent = "Пешка не выбрана";
    $("selectionStatus").textContent = "Модификации не выбраны";

    $("finishSelection").disabled = false;

    renderPreparationBoard();
    updateTimer();

    clearInterval(setup.timer);

    setup.timer = setInterval(()=>{
        setup.seconds--;
        updateTimer();

        if (setup.seconds<=0) finishPlayerPreparation();
    },1000);
}

function updateTimer() {
    $("timer").textContent =
        "00:"+String(setup.seconds).padStart(2,"0");

    $("timerProgress").style.width =
        (setup.seconds/60*100)+"%";
}

function renderPreparationBoard() {
    const root = $("customChessBoard");
    root.innerHTML = "";

    const color = preparationColor();

    for (let vr=0;vr<8;vr++) {
        for (let vc=0;vc<8;vc++) {
            const r = color==="w" ? vr : 7-vr;
            const c = color==="w" ? vc : 7-vc;

            const p = preparationBoard[r][c];
            const cell = document.createElement("button");

            cell.type = "button";
            cell.className =
                "custom-square "+((r+c)%2?"dark":"light");

            cell.dataset.square = files[c]+(8-r);

            const square = `${r},${c}`;
            const isOwnStartingPawn =
                !!p &&
                p.color===color &&
                p.type==="p" &&
                r===(color==="w" ? 6 : 1);

            if (p) {
                const wrap = document.createElement("span");
                wrap.className = "custom-piece";
                wrap.innerHTML = pieceSVG(p.color,p.type);

                if (p.mimic) wrap.classList.add("mimic-glow");

                cell.appendChild(wrap);
            }

            if (setup.square===square) {
                cell.classList.add("chosen-pawn");
            }

            if (setup.mimicArmed &&
                setup.hoveredSquare===square &&
                isOwnStartingPawn) {
                cell.classList.add("pawn-choice");
            }

            cell.addEventListener("pointerenter",()=>{
                if (!setup.mimicArmed || !isOwnStartingPawn) return;

                setup.hoveredSquare = square;
                updatePreparationHighlights();
            });

            cell.addEventListener("pointerleave",()=>{
                if (setup.hoveredSquare!==square) return;

                setup.hoveredSquare = null;
                updatePreparationHighlights();
            });

            cell.addEventListener("click",()=>{
                choosePreparationSquare(r,c);
            });

            root.appendChild(cell);
        }
    }
}

function updatePreparationHighlights() {
    const root = $("customChessBoard");
    if (!root) return;

    root.querySelectorAll(".custom-square.pawn-choice").forEach(cell=>{
        cell.classList.remove("pawn-choice");
    });

    if (!setup.mimicArmed || !setup.hoveredSquare) return;

    const [r,c] = setup.hoveredSquare.split(",").map(Number);
    const color = preparationColor();
    const pawnRow = color==="w" ? 6 : 1;
    const p = preparationBoard[r][c];

    if (!p || p.color!==color || p.type!=="p" || r!==pawnRow) return;

    const square = files[c]+(8-r);
    const cell = root.querySelector(
        `.custom-square[data-square="${square}"]`
    );

    if (cell) cell.classList.add("pawn-choice");
}

$("mimicSelect").addEventListener("click",()=>{
    setup.mimicArmed = !setup.mimicArmed;
    setup.hoveredSquare = null;

    $("mimicSelect").classList.toggle("active",setup.mimicArmed);
    $("mimicIndicator").textContent = setup.mimicArmed ? "✓" : "+";

    $("boardHint").textContent = setup.mimicArmed
        ? "Наведи курсор на свою пешку и нажми на неё."
        : "Нажми «Мимик», затем выбери одну из своих пешек.";

    renderPreparationBoard();
});

function choosePreparationSquare(r,c) {
    if (!setup.mimicArmed) return;

    const color = preparationColor();
    const pawnRow = color==="w" ? 6 : 1;
    const p = preparationBoard[r][c];

    if (!p || p.color!==color || p.type!=="p" || r!==pawnRow) {
        showMessage("Выбери свою пешку на начальной линии.");
        return;
    }

    const old = setup.players[setup.current];

    if (old) {
        const [or,oc] = old.square.split(",").map(Number);
        if (preparationBoard[or][oc]) {
            preparationBoard[or][oc].mimic = false;
        }
    }

    p.mimic = true;

    setup.square = `${r},${c}`;
    setup.players[setup.current] = {square:setup.square};

    setup.mimicArmed = false;
    setup.hoveredSquare = null;

    $("mimicSelect").classList.remove("active");
    $("mimicIndicator").textContent = "✓";

    $("selectedSquareInfo").textContent =
        "Выбрана пешка: "+files[c]+(8-r);

    $("selectionStatus").textContent =
        "Мимик выбран — эта пешка будет заменена.";

    $("boardHint").textContent =
        "Мимик выбран. Можешь завершить подготовку.";

    renderPreparationBoard();
}

$("finishSelection").addEventListener("click",finishPlayerPreparation);

function finishPlayerPreparation() {
    if ($("preparationSection").classList.contains("hidden")) return;

    clearInterval(setup.timer);

    if (onlineMode) {
        submitOnlineArmy();
        return;
    }

    $("preparationSection").classList.add("hidden");

    if (setup.current===0) {
        $("handoffSection").classList.remove("hidden");
    } else {
        revealArmies();
    }
}

$("nextPlayer").addEventListener("click",()=>{
    setup.current = 1;

    $("handoffSection").classList.add("hidden");
    $("preparationSection").classList.remove("hidden");

    beginPlayerPreparation();
});

function squareLabel(value) {
    if (!value) return "";

    if (typeof value === "string" && value.includes(",")) {
        const [r,c] = value.split(",").map(Number);
        return files[c]+(8-r);
    }

    return value;
}

function armyValue() {
    return setup.players[setup.current]
        ? setup.players[setup.current].square
        : null;
}

// ==========================================
// СОХРАНЕНИЕ ОНЛАЙН-АРМИИ
// ==========================================

async function submitOnlineArmy() {
    if (!roomRef || !roomDataCache) return;

    const host = user.uid===roomDataCache.host;
    const field = host ? "hostArmy" : "guestArmy";

    const army = {
        mimic:armyValue(),
        done:true
    };

    try {
        $("finishSelection").disabled = true;

        await roomRef.update({
            [field]:army,
            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        });

        $("preparationSection").classList.add("hidden");

        $("roomInfo").textContent =
            "Твоя армия сохранена. Ожидаем соперника.";

    } catch(error) {
        $("finishSelection").disabled = false;
        showMessage("Не удалось сохранить выбор: "+error.message);
    }
}

// ==========================================
// РАСКРЫТИЕ АРМИЙ
// ==========================================

function formatArmy(army) {
    if (!army || !army.mimic) return "Стандартная армия";
    return "Мимик на "+squareLabel(army.mimic);
}

function revealArmies() {
    $("revealSection").classList.remove("hidden");

    $("playerOneName").textContent = "БЕЛЫЕ";
    $("playerTwoName").textContent = "ЧЁРНЫЕ";

    $("playerOneArmy").textContent =
        formatArmy(setup.players[0]
            ? {mimic:setup.players[0].square} : null);

    $("playerTwoArmy").textContent =
        formatArmy(setup.players[1]
            ? {mimic:setup.players[1].square} : null);

    $("startCustomGame").textContent = "Начать партию";
}

function showOnlineReveal(d) {
    if (!onlineRevealShown) {
        onlineRevealShown = true;

        $("formatSection").classList.add("hidden");
        $("catalogSection").classList.add("hidden");
        $("onlinePanel").classList.add("hidden");
        $("preparationSection").classList.add("hidden");
        $("handoffSection").classList.add("hidden");
        $("customGameSection").classList.add("hidden");

        $("revealSection").classList.remove("hidden");
    }

    const whiteArmy =
        d.hostColor==="w" ? d.hostArmy : d.guestArmy;

    const blackArmy =
        d.hostColor==="b" ? d.hostArmy : d.guestArmy;

    const whiteName =
        d.hostColor==="w" ? d.hostName : d.guestName;

    const blackName =
        d.hostColor==="b" ? d.hostName : d.guestName;

    $("playerOneName").textContent =
        "БЕЛЫЕ · "+cleanNickname(whiteName);

    $("playerTwoName").textContent =
        "ЧЁРНЫЕ · "+cleanNickname(blackName);

    $("playerOneArmy").textContent = formatArmy(whiteArmy);
    $("playerTwoArmy").textContent = formatArmy(blackArmy);

    const host = user.uid===d.host;
    const ready = host ? d.hostReady : d.guestReady;

    $("startCustomGame").textContent =
        ready ? "Ожидаем соперника..." : "Подтвердить готовность";

    $("startCustomGame").disabled = !!ready;
}

$("startCustomGame").addEventListener("click",()=>{
    if (onlineMode) {
        confirmOnlineReady();
    } else {
        startLocalGame();
    }
});

async function confirmOnlineReady() {
    if (!roomRef || !roomDataCache) return;

    const host = user.uid===roomDataCache.host;
    const field = host ? "hostReady" : "guestReady";

    try {
        $("startCustomGame").disabled = true;
        $("startCustomGame").textContent = "Ожидаем соперника...";

        await roomRef.update({
            [field]:true,
            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch(error) {
        $("startCustomGame").disabled = false;
        showMessage("Не удалось подтвердить готовность: "+error.message);
    }
}

// ==========================================
// ПЕРЕЗАПУСК ПОДГОТОВКИ
// ==========================================

$("restartPreparation").addEventListener("click",()=>{
    if (onlineMode) {
        showMessage("Для новой онлайн-партии создай новую комнату.");
        return;
    }

    clearInterval(setup.timer);

    $("revealSection").classList.add("hidden");
    $("formatSection").classList.remove("hidden");
    $("catalogSection").classList.remove("hidden");
    $("comingSoon").classList.remove("hidden");
});

// ==========================================
// ШАХМАТНАЯ ПАРТИЯ
// ==========================================

let chess = null;
let selectedGameSquare = null;
let moveHistory = [];
let lastMove = null;

let boardFlipped = false;
let mimicSquares = {w:null,b:null};
let mimicTypes = {w:null,b:null};

let clockInterval = null;
let whiteTime = 0;
let blackTime = 0;
let lastTick = 0;

let selectedTime = 0;

document.querySelectorAll(".time-option").forEach(button=>{
    button.addEventListener("click",()=>{
        document.querySelectorAll(".time-option").forEach(b=>{
            b.classList.remove("active");
        });

        button.classList.add("active");
        selectedTime = Number(button.dataset.time);
    });
});

function startLocalGame() {
    if (typeof Chess==="undefined") {
        showMessage("Не загрузилась шахматная библиотека.");
        return;
    }

    onlineMode = false;
    gameStarted = true;

    chess = new Chess();

    mimicSquares = {
        w:setup.players[0] ? squareLabel(setup.players[0].square) : null,
        b:setup.players[1] ? squareLabel(setup.players[1].square) : null
    };

    mimicTypes = {
        w:mimicSquares.w ? "p" : null,
        b:mimicSquares.b ? "p" : null
    };

    Object.entries(mimicSquares).forEach(([color,square])=>{
        if (!square) return;

        const piece = chess.get(square);
        if (!piece || piece.color!==color || piece.type!=="p") {
            mimicSquares[color] = null;
            mimicTypes[color] = null;
        }
    });

    selectedGameSquare = null;
    moveHistory = [];
    lastMove = null;

    boardFlipped = false;

    $("revealSection").classList.add("hidden");
    $("customGameSection").classList.remove("hidden");

    $("whitePlayerName").textContent = "Белые";
    $("blackPlayerName").textContent = "Чёрные";

    whiteTime = selectedTime;
    blackTime = selectedTime;

    updateClocks();
    renderGameBoard();
    startClock();

    $("customGameSection").scrollIntoView({
        behavior:"smooth",
        block:"start"
    });
}

// ==========================================
// ЗАПУСК ОНЛАЙН-ПАРТИИ
// ==========================================

function startOnlineGameFromRoom(d) {
    if (gameStarted) return;

    gameStarted = true;
    onlineMode = true;

    chess = new Chess();

    if (d.fen) chess.load(d.fen);

    onlineColor = user.uid===d.host
        ? d.hostColor
        : d.hostColor==="w" ? "b" : "w";

    boardFlipped = onlineColor==="b";

    mimicSquares = d.mimicSquares || {w:null,b:null};
    mimicTypes = d.mimicTypes || {
        w:mimicSquares.w ? "p" : null,
        b:mimicSquares.b ? "p" : null
    };

    restoreMimicPieces();

    selectedGameSquare = null;
    moveHistory = (d.moves||[]).map(m=>
        typeof m==="string" ? m : m.san
    );
    lastMove = d.lastMove || null;

    whiteTime = Number(d.whiteTime||0);
    blackTime = Number(d.blackTime||0);

    const whiteName =
        d.hostColor==="w" ? d.hostName : d.guestName;

    const blackName =
        d.hostColor==="b" ? d.hostName : d.guestName;

    $("whitePlayerName").textContent = cleanNickname(whiteName);
    $("blackPlayerName").textContent = cleanNickname(blackName);

    $("formatSection").classList.add("hidden");
    $("catalogSection").classList.add("hidden");
    $("onlinePanel").classList.add("hidden");
    $("preparationSection").classList.add("hidden");
    $("revealSection").classList.add("hidden");

    $("customGameSection").classList.remove("hidden");

    updateClocks();
    renderGameBoard();
    startClock();

    $("customGameSection").scrollIntoView({
        behavior:"smooth",
        block:"start"
    });
}

// ==========================================
// ВОССТАНОВЛЕНИЕ ТИПА МИМИКА
// ==========================================

function restoreMimicPieces() {
    if (!chess) return;

    for (const color of ["w","b"]) {
        const square = mimicSquares[color];

        if (!square) {
            mimicTypes[color] = null;
            continue;
        }

        const piece = chess.get(square);

        if (!piece || piece.color!==color) {
            mimicSquares[color] = null;
            mimicTypes[color] = null;
            continue;
        }

        const savedType = mimicTypes[color];
        const allowedTypes = ["p","n","b","r","q"];

        const correctType =
            allowedTypes.includes(savedType)
                ? savedType
                : piece.type;

        mimicTypes[color] = correctType;

        if (piece.type!==correctType) {
            chess.remove(square);
            chess.put({
                type:correctType,
                color
            },square);
        }
    }
}

// ==========================================
// ЧАСЫ
// ==========================================

function formatClock(seconds) {
    const s = Math.max(0,Math.ceil(seconds));

    return String(Math.floor(s/60)).padStart(2,"0")+":"+
        String(s%60).padStart(2,"0");
}

function updateClocks() {
    $("whiteClock").textContent =
        whiteTime ? formatClock(whiteTime) : "∞";

    $("blackClock").textContent =
        blackTime ? formatClock(blackTime) : "∞";
}

function startClock() {
    clearInterval(clockInterval);

    if (!whiteTime && !blackTime) return;

    lastTick = Date.now();

    clockInterval = setInterval(()=>{
        if (!chess || chess.game_over()) {
            clearInterval(clockInterval);
            return;
        }

        const now = Date.now();
        const elapsed = (now-lastTick)/1000;

        lastTick = now;

        if (chess.turn()==="w") {
            whiteTime = Math.max(0,whiteTime-elapsed);
        } else {
            blackTime = Math.max(0,blackTime-elapsed);
        }

        updateClocks();

        const remaining =
            chess.turn()==="w" ? whiteTime : blackTime;

        if (remaining<=0) {
            finishGame(
                chess.turn()==="w" ? "Чёрные победили" : "Белые победили",
                "Время игрока закончилось."
            );
        }
    },250);
}

// ==========================================
// АНИМАЦИЯ ПЕРЕМЕЩЕНИЯ ФИГУР
// ==========================================

function captureMoveAnimation(from,to) {
    const root = $("gameChessBoard");

    const fromCell = root.querySelector(
        `.custom-square[data-square="${from}"]`
    );

    const toCell = root.querySelector(
        `.custom-square[data-square="${to}"]`
    );

    if (!fromCell || !toCell) return null;

    const fromRect = fromCell.getBoundingClientRect();
    const toRect = toCell.getBoundingClientRect();

    const captured = toCell.querySelector(".custom-piece");

    return {
        fromRect,
        toRect,
        captured:captured ? captured.cloneNode(true) : null
    };
}

function playMoveAnimation(to,data) {
    if (!data || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const root = $("gameChessBoard");

    const targetCell = root.querySelector(
        `.custom-square[data-square="${to}"]`
    );

    const movingPiece =
        targetCell && targetCell.querySelector(".custom-piece");

    if (!movingPiece) return;

    const dx = data.fromRect.left-data.toRect.left;
    const dy = data.fromRect.top-data.toRect.top;

    if (movingPiece.animate) {
        movingPiece.animate([
            {
                transform:`translate(${dx}px,${dy}px) scale(.96)`,
                opacity:.88
            },
            {
                transform:"translate(0,0) scale(1)",
                opacity:1
            }
        ],{
            duration:190,
            easing:"cubic-bezier(.2,.75,.25,1)"
        });
    }

    if (data.captured) {
        const oldPiece = data.captured;

        oldPiece.style.position = "fixed";
        oldPiece.style.left = data.toRect.left+"px";
        oldPiece.style.top = data.toRect.top+"px";
        oldPiece.style.width = data.toRect.width+"px";
        oldPiece.style.height = data.toRect.height+"px";
        oldPiece.style.zIndex = "999";
        oldPiece.style.pointerEvents = "none";

        document.body.appendChild(oldPiece);

        if (oldPiece.animate) {
            const animation = oldPiece.animate([
                {opacity:1,transform:"scale(1)"},
                {opacity:0,transform:"scale(.72)"}
            ],{
                duration:160,
                easing:"ease-out"
            });

            animation.onfinish = ()=>oldPiece.remove();
        } else {
            oldPiece.remove();
        }
    }
}

// ==========================================
// ОТРИСОВКА ДОСКИ
// ==========================================

function renderGameBoard() {
    const root = $("gameChessBoard");
    root.innerHTML = "";

    const board = chess.board();

    const moves =
        selectedGameSquare && !onlineMode
            ? chess.moves({square:selectedGameSquare,verbose:true})
            : [];

    const checkedKing =
        chess.in_check() ? findKing(chess.turn()) : null;

    for (let vr=0;vr<8;vr++) {
        for (let vc=0;vc<8;vc++) {
            const r = boardFlipped ? 7-vr : vr;
            const c = boardFlipped ? 7-vc : vc;

            const sq = files[c]+(8-r);
            const p = board[r][c];

            const cell = document.createElement("button");

            cell.type = "button";
            cell.dataset.square = sq;

            cell.className =
                "custom-square "+((r+c)%2?"dark":"light");

            if (selectedGameSquare===sq) {
                cell.classList.add("selected");
            }

            if (lastMove && (lastMove.from===sq || lastMove.to===sq)) {
                cell.classList.add("last-move");
            }

            const move = moves.find(m=>m.to===sq);

            if (move) {
                cell.classList.add(
                    p ? "legal-capture" : "legal-target"
                );
            }

            if (checkedKing===sq) {
                cell.classList.add("king-in-check");
            }

            if (p) {
                const wrap = document.createElement("span");
                wrap.className = "custom-piece";

                if (mimicSquares[p.color]===sq) {
                    wrap.classList.add("mimic-glow");
                }

                wrap.innerHTML = pieceSVG(p.color,p.type);
                cell.appendChild(wrap);
            }

            if (vc===0) {
                const co = document.createElement("span");
                co.className = "coordinate rank";
                co.textContent = 8-r;
                cell.appendChild(co);
            }

            if (vr===7) {
                const co = document.createElement("span");
                co.className = "coordinate file";
                co.textContent = files[c];
                cell.appendChild(co);
            }

            cell.addEventListener("click",()=>{
                handleGameSquareClick(sq);
            });

            root.appendChild(cell);
        }
    }

    $("turnLabel").textContent =
        chess.turn()==="w" ? "Ход белых" : "Ход чёрных";

    const checkmate = chess.in_checkmate();
    const draw = chess.in_draw();
    const check = chess.in_check();

    $("gameMessage").textContent =
        checkmate
            ? (chess.turn()==="w" ? "Мат! Победили чёрные." : "Мат! Победили белые.")
            : draw
                ? "Партия завершилась вничью."
                : check
                    ? "Король под шахом. Сделай защитный ход."
                    : "Выбери свою фигуру, затем клетку для хода.";

    $("moveHistory").textContent = moveHistory.length
        ? moveHistory.map((m,i)=>
            (i%2===0 ? Math.floor(i/2)+1+". " : "")+m
          ).join("  ")
        : "История ходов появится здесь.";
}

function findKing(color) {
    const board = chess.board();

    for (let r=0;r<8;r++) {
        for (let c=0;c<8;c++) {
            const p = board[r][c];

            if (p && p.type==="k" && p.color===color) {
                return files[c]+(8-r);
            }
        }
    }

    return null;
}

// ==========================================
// ХОДЫ
// ==========================================

async function handleGameSquareClick(sq) {
    if (!chess || chess.game_over()) return;

    if (onlineMode &&
        (chess.turn()!==onlineColor || onlineBusy)) {
        return;
    }

    const target = chess.get(sq);

    if (selectedGameSquare) {
        const from = selectedGameSquare;

        const legalMoves = chess.moves({
            square:from,
            verbose:true
        });

        const matchingMove = legalMoves.find(m=>m.to===sq);

        if (matchingMove) {
            await makeCustomMove(from,sq);
            return;
        }

        if (target && target.color===chess.turn()) {
            selectedGameSquare = sq;
        } else {
            selectedGameSquare = null;
        }

        renderGameBoard();
        return;
    }

    if (target && target.color===chess.turn()) {
        selectedGameSquare = sq;
        renderGameBoard();
    }
}

async function makeCustomMove(from,to) {
    const moving = chess.get(from);
    const target = chess.get(to);

    if (!moving) return;

    const movingMimic = mimicSquares[moving.color]===from;
    const capturedMimic = target && mimicSquares[target.color]===to;

    const animationData = captureMoveAnimation(from,to);

    const movingMimicType = movingMimic
        ? (mimicTypes[moving.color] || moving.type)
        : null;

    const reachesLastRank =
        moving.type==="p" &&
        to[1]===(moving.color==="w" ? "8" : "1");

    // ВАЖНО:
    // chess.js требует promotion даже для Мимика,
    // если пешка приходит на последнюю горизонталь.
    // Ставим временно ферзя, а затем заменяем его
    // на нужную фигуру после обработки взятия.
    const result = chess.move({
        from,
        to,
        ...(reachesLastRank ? {promotion:"q"} : {})
    });

    if (!result) return;

    lastMove = {from,to};

    let san = result.san;

    if (movingMimic && result.captured && reachesLastRank) {
        san = san.replace(/=Q(?=[+#]?$)/,"");
    }

    moveHistory.push(san);

    // МИМИК:
    // При взятии копирует тип съеденной фигуры.
    // Если дошёл до последней горизонтали без взятия,
    // превращается в ферзя по обычным правилам.
    // В остальных случаях сохраняет текущий тип.
    if (movingMimic) {
        let nextType;

        if (result.captured) {
            nextType = result.captured;
        } else if (reachesLastRank) {
            nextType = "q";
        } else {
            nextType = movingMimicType || moving.type;
        }

        mimicSquares[moving.color] = to;
        mimicTypes[moving.color] = nextType;

        chess.remove(to);
        chess.put({
            type:nextType,
            color:moving.color
        },to);
    }

    if (capturedMimic) {
        mimicSquares[target.color] = null;
        mimicTypes[target.color] = null;
    }

    selectedGameSquare = null;

    renderGameBoard();
    playMoveAnimation(to,animationData);

    if (onlineMode) {
        await publishMove();
    }

    if (chess.game_over()) {
        finishGame(
            chess.in_checkmate()
                ? (chess.turn()==="w" ? "Чёрные победили" : "Белые победили")
                : "Ничья",
            chess.in_checkmate()
                ? "Партия завершилась матом."
                : "Партия завершилась вничью."
        );
    }
}

// ==========================================
// ОТПРАВКА ХОДА
// ==========================================

async function publishMove() {
    if (!roomRef || !onlineMode) return;

    onlineBusy = true;

    try {
        await roomRef.update({
            fen:chess.fen(),
            moves:moveHistory,
            lastMove,
            mimicSquares,
            mimicTypes,
            whiteTime,
            blackTime,
            status:chess.game_over() ? "finished" : "playing",
            result:chess.game_over()
                ? (chess.in_checkmate()
                    ? (chess.turn()==="w" ? "Чёрные победили" : "Белые победили")
                    : "Ничья")
                : null,
            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch(error) {
        showMessage("Не удалось отправить ход: "+error.message);
    } finally {
        onlineBusy = false;
    }
}

// ==========================================
// ПОЛУЧЕНИЕ ХОДА СОПЕРНИКА
// ==========================================

function applyRemoteState(d) {
    if (!chess || !d.fen) return;

    try {
        const move = d.lastMove || null;
        const animationData =
            move ? captureMoveAnimation(move.from,move.to) : null;

        chess.load(d.fen);

        moveHistory = d.moves || [];
        lastMove = move;

        mimicSquares = d.mimicSquares || {w:null,b:null};

        mimicTypes = d.mimicTypes || {
            w:mimicSquares.w ? "p" : null,
            b:mimicSquares.b ? "p" : null
        };

        // Восстанавливаем фигуру по метаданным Мимика.
        // Это не позволяет FEN с устаревшим типом
        // заменить Мимика ферзём после хода соперника.
        restoreMimicPieces();

        whiteTime = Number(d.whiteTime||whiteTime);
        blackTime = Number(d.blackTime||blackTime);

        selectedGameSquare = null;

        updateClocks();
        renderGameBoard();

        if (move) {
            playMoveAnimation(move.to,animationData);
        }

        lastTick = Date.now();

    } catch(error) {
        console.error("Ошибка получения хода:",error);
    }
}

// ==========================================
// ЗАВЕРШЕНИЕ ПАРТИИ
// ==========================================

function finishGame(title,description,fromRemote=false) {
    clearInterval(clockInterval);

    $("gameMessage").textContent = title+". "+description;

    if (!fromRemote && onlineMode && roomRef) {
        roomRef.update({
            status:"finished",
            result:title,
            whiteTime,
            blackTime,
            updatedAt:firebase.firestore.FieldValue.serverTimestamp()
        }).catch(console.error);
    }
}

// ==========================================
// УПРАВЛЕНИЕ ДОСКОЙ
// ==========================================

$("flipCustomBoard").addEventListener("click",()=>{
    boardFlipped = !boardFlipped;
    renderGameBoard();
});

$("restartCustomGame").addEventListener("click",()=>{
    showMessage(
        onlineMode
            ? "Для новой онлайн-партии создай новую комнату."
            : "Для новой партии вернись к выбору формата."
    );
});

// ==========================================
// ИКОНКИ МИМИКА
// ==========================================

["catalogMimic","selectionMimic"].forEach(id=>{
    const el = $(id);

    if (el) {
        el.innerHTML = pieceSVG("w","p");
        el.classList.add("mimic-glow");
    }
});

// ==========================================
// ВЫБОР ФОРМАТА
// ==========================================

document.querySelectorAll(".format-card").forEach(card=>{
    card.addEventListener("click",()=>{
        const format = card.dataset.format;

        if (format==="local") {
            startPreparation();
        } else if (format==="online") {
            onlineMode = false;

            $("formatSection").classList.add("hidden");
            $("catalogSection").classList.add("hidden");
            $("comingSoon").classList.add("hidden");
            $("onlinePanel").classList.remove("hidden");
        } else {
            showMessage("Игра с ботом пока не подключена.");
        }
    });
});

// ==========================================
// ЗАПУСК
// ==========================================

if (window.firebase) {
    initFirebase();
}

console.log("Infinity Chess — Custom Mode загружен");
