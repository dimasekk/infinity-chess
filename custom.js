"use strict";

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

let svgId=0;

function pieceSVG(color,type){
 const white=color==="w",id="custom-piece-"+(++svgId),gradient=id+"-gradient",glow=id+"-glow";
 return `<svg class="piece-svg ${white?"piece-white":"piece-black"}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${gradient}" x1="0%" y1="0%" x2="100%" y2="100%">${white?'<stop offset="0%" stop-color="#fff"/><stop offset="35%" stop-color="#e4edff"/><stop offset="70%" stop-color="#9bb9e7"/><stop offset="100%" stop-color="#526d9e"/>':'<stop offset="0%" stop-color="#c5b5ed"/><stop offset="35%" stop-color="#74618f"/><stop offset="70%" stop-color="#352943"/><stop offset="100%" stop-color="#151020"/>'}</linearGradient><filter id="${glow}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g fill="url(#${gradient})" stroke="${white?"#eaf2ff":"#c0a1ff"}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" filter="url(#${glow})">${shapes[type]||shapes.p}</g></svg>`;
}

function showMessage(message){
 let n=document.querySelector(".custom-notification");
 if(!n){n=document.createElement("div");n.className="custom-notification";document.body.appendChild(n)}
 n.textContent=message;n.classList.add("visible");clearTimeout(n.timer);
 n.timer=setTimeout(()=>n.classList.remove("visible"),2600)
}

function cleanNickname(v){
 return String(v||"").trim().replace(/[<>]/g,"").slice(0,20)||"Игрок"
}

const savedNick=localStorage.getItem("infinityCustomNickname")||"";
$("nicknameInput").value=savedNick;
$("nicknameInput").addEventListener("change",()=>{
 localStorage.setItem("infinityCustomNickname",cleanNickname($("nicknameInput").value));
 $("nicknameInput").value=cleanNickname($("nicknameInput").value)
});

let selectedTime=0;

document.querySelectorAll(".time-option").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".time-option").forEach(x=>x.classList.remove("active"));
 b.classList.add("active");selectedTime=Number(b.dataset.time)
}));

const firebaseConfig={
 apiKey:"AIzaSyBNJN9q6qwc1JEwAqDlBg_3U8HUwp-Y7IA",
 authDomain:"infinity-chess-fea22.firebaseapp.com",
 projectId:"infinity-chess-fea22",
 storageBucket:"infinity-chess-fea22.firebasestorage.app",
 messagingSenderId:"276047515070",
 appId:"1:276047515070:web:5971adf476d1d556e9fdef"
};

let db=null,user=null,firebaseReady=false,roomRef=null,roomUnsub=null;
let roomCode=null,onlineColor=null,onlineMode=false,onlineBusy=false,roomDataCache=null;
const inviteCode=new URLSearchParams(location.search).get("room");

function myNick(){
 const n=cleanNickname($("nicknameInput").value);
 localStorage.setItem("infinityCustomNickname",n);
 return n
}

function initFirebase(){
 if(!window.firebase)return;
 try{
  if(!firebase.apps.length)firebase.initializeApp(firebaseConfig);
  db=firebase.firestore();
  firebase.auth().signInAnonymously().then(async c=>{
   user=c.user;firebaseReady=true;
   if(inviteCode&&/^[A-Z0-9]{6}$/i.test(inviteCode)){
    $("formatSection").classList.add("hidden");
    $("catalogSection").classList.add("hidden");
    $("onlinePanel").classList.remove("hidden");
    $("roomCodeInput").value=inviteCode.toUpperCase();
    await joinRoom()
   }
  }).catch(e=>{
   console.error(e);
   $("roomInfo").textContent="Не удалось подключиться к Firebase: "+(e.code||e.message)
  })
 }catch(e){console.error(e)}
}

function genCode(){
 const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
 let s="";
 for(let i=0;i<6;i++)s+=chars[Math.floor(Math.random()*chars.length)];
 return s
}

function listenRoom(){
 if(roomUnsub)roomUnsub();
 if(!roomRef)return;
 roomUnsub=roomRef.onSnapshot(s=>{
  if(!s.exists)return;
  const d=s.data();roomDataCache=d;renderRoomState(d)
 })
}

function renderRoomState(d){
 const host=user&&user.uid===d.host;
 const guest=user&&user.uid===d.guest;

 if(d.status==="preparing"&&d.hostArmy&&d.guestArmy&&host){
  roomRef.update({
   status:"playing",
   fen:new Chess().fen(),
   moves:[],
   mimicSquares:{w:null,b:null},
   whiteTime:Number(d.timeControl||0),
   blackTime:Number(d.timeControl||0),
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  }).catch(console.error)
 }

 $("roomInfo").textContent=
  d.status==="waiting"?"Комната "+d.code+" создана. Отправь ссылку другу.":
  d.status==="choosing"?(host?"Соперник подключился. Выбери цвет.":"Подключено. Ожидаем, пока создатель выберет цвет."):
  d.status==="preparing"?"Оба игрока готовят армии. Выбор соперника скрыт.":
  d.status==="playing"?"Оба игрока готовы. Партия началась.":
  d.status==="finished"?"Партия завершена.":"Комната: "+d.status;

 $("shareRoomButton").classList.toggle("hidden",!host||d.status!=="waiting");
 $("colorChoice").classList.toggle("hidden",!(host&&d.status==="choosing"));

 if(d.status==="preparing"&&!onlineMode){
  onlineMode=true;
  onlineColor=host?d.hostColor:(d.hostColor==="w"?"b":"w");
  beginOnlinePreparation()
 }

 if(d.status==="playing"||d.status==="finished"){
  if(!onlineMode){
   onlineMode=true;
   onlineColor=host?d.hostColor:(d.hostColor==="w"?"b":"w")
  }
  if(!chess){startOnlineGameFromRoom(d)}
  else if(d.fen&&d.fen!==chess.fen()){applyRemoteState(d)}
 }
}

async function createRoom(){
 if(!firebaseReady){
  $("roomInfo").textContent="Подключение к Firebase ещё не завершено. Подожди немного.";
  return
 }
 try{
  roomCode=genCode();
  roomRef=db.collection("games").doc("custom_"+roomCode);
  const nick=myNick();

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
   timeControl:selectedTime,
   fen:null,
   moves:[],
   mimicSquares:{w:null,b:null},
   createdAt:firebase.firestore.FieldValue.serverTimestamp(),
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  });

  $("roomCodeInput").value=roomCode;
  $("shareRoomButton").classList.remove("hidden");
  listenRoom()
 }catch(e){
  console.error(e);
  $("roomInfo").textContent="Не удалось создать комнату: "+(e.code||e.message)
 }
}

async function joinRoom(){
 if(!firebaseReady){
  $("roomInfo").textContent="Подключение к Firebase ещё не завершено.";
  return
 }

 const code=$("roomCodeInput").value.trim().toUpperCase();
 if(!/^[A-Z0-9]{6}$/.test(code)){
  showMessage("Введи корректный код комнаты.");
  return
 }

 try{
  const ref=db.collection("games").doc("custom_"+code);
  const snap=await ref.get();

  if(!snap.exists){$("roomInfo").textContent="Комната не найдена.";return}

  const d=snap.data();
  if(d.kind!=="infinity-custom"){
   showMessage("Это не комната модифицированных шахмат.");
   return
  }

  if(d.host===user.uid){
   roomCode=code;roomRef=ref;listenRoom();return
  }

  if(d.guest&&d.guest!==user.uid){
   $("roomInfo").textContent="В комнате уже есть два игрока.";
   return
  }

  if(d.status!=="waiting"&&d.guest!==user.uid){
   $("roomInfo").textContent="Эта комната уже начала партию.";
   return
  }

  roomCode=code;roomRef=ref;

  await ref.update({
   guest:user.uid,
   guestName:myNick(),
   status:"choosing",
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  });

  listenRoom()
 }catch(e){
  console.error(e);
  $("roomInfo").textContent="Ошибка подключения: "+(e.code||e.message)
 }
}

async function chooseOnlineColor(color){
 if(!roomRef||!roomDataCache||user.uid!==roomDataCache.host)return;
 try{
  await roomRef.update({
   hostColor:color,
   status:"preparing",
   hostArmy:null,
   guestArmy:null,
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  })
 }catch(e){showMessage("Не удалось выбрать цвет: "+e.message)}
}

$("createRoomButton").addEventListener("click",createRoom);
$("joinRoomButton").addEventListener("click",joinRoom);

$("shareRoomButton").addEventListener("click",async()=>{
 const url=location.origin+location.pathname+"?room="+roomCode;
 try{
  await navigator.clipboard.writeText(url);
  showMessage("Ссылка скопирована.")
 }catch(e){prompt("Скопируй ссылку:",url)}
});

document.querySelectorAll(".color-option").forEach(b=>
 b.addEventListener("click",()=>chooseOnlineColor(b.dataset.color))
);

document.querySelectorAll(".format-card").forEach(card=>card.addEventListener("click",()=>{
 const f=card.dataset.format;
 if(f==="local"){
  onlineMode=false;
  $("onlinePanel").classList.add("hidden");
  startPreparation()
 }else if(f==="online"){
  $("formatSection").classList.add("hidden");
  $("catalogSection").classList.add("hidden");
  $("comingSoon").classList.add("hidden");
  $("onlinePanel").classList.remove("hidden")
 }else{
  showMessage("Игра с ботом пока не подключена.")
 }
}));

const setup={
 players:[null,null],
 current:0,
 mimicArmed:false,
 square:null,
 timer:null,
 seconds:60,
 localNames:["Игрок 1","Игрок 2"]
};

const initialBoard=()=>Array.from({length:8},(_,r)=>
 Array.from({length:8},(_,c)=>{
  const back=["r","n","b","q","k","b","n","r"];
  if(r===0)return{color:"b",type:back[c]};
  if(r===1)return{color:"b",type:"p"};
  if(r===6)return{color:"w",type:"p"};
  if(r===7)return{color:"w",type:back[c]};
  return null
 })
);

let preparationBoard=initialBoard();

function startPreparation(){
 ["formatSection","catalogSection","comingSoon","onlinePanel"].forEach(id=>$(id).classList.add("hidden"));
 $("preparationSection").classList.remove("hidden");
 $("handoffSection").classList.add("hidden");
 $("revealSection").classList.add("hidden");
 $("customGameSection").classList.add("hidden");
 $("localNamesFields").classList.remove("hidden");

 setup.players=[null,null];
 setup.current=0;
 preparationBoard=initialBoard();

 $("localPlayerOneName").value=localStorage.getItem("infinityCustomPlayer1")||"Игрок 1";
 $("localPlayerTwoName").value=localStorage.getItem("infinityCustomPlayer2")||"Игрок 2";

 setup.localNames=[
  cleanNickname($("localPlayerOneName").value),
  cleanNickname($("localPlayerTwoName").value)
 ];

 $("localPlayerOneName").addEventListener("change",()=>{
  localStorage.setItem("infinityCustomPlayer1",cleanNickname($("localPlayerOneName").value));
  setup.localNames[0]=cleanNickname($("localPlayerOneName").value)
 });

 $("localPlayerTwoName").addEventListener("change",()=>{
  localStorage.setItem("infinityCustomPlayer2",cleanNickname($("localPlayerTwoName").value));
  setup.localNames[1]=cleanNickname($("localPlayerTwoName").value)
 });

 beginPlayerPreparation()
}

function beginPlayerPreparation(){
 setup.mimicArmed=false;
 setup.square=null;
 setup.seconds=60;

 const color=preparationColor();
 const playerName=preparationName();

 $("preparationTitle").textContent="Подготовка армии — "+playerName;
 $("playerLabel").textContent=playerName.toUpperCase();
 $("boardPlayerLabel").textContent=color==="w"?"БЕЛЫЕ":"ЧЁРНЫЕ";
 $("boardHint").textContent="Нажми «Мимик», затем выбери одну из своих пешек.";

 $("mimicSelect").classList.remove("active");
 $("mimicIndicator").textContent="+";
 $("selectedSquareInfo").textContent="Пешка не выбрана";
 $("selectionStatus").textContent="Модификации не выбраны";

 renderPreparationBoard();
 updateTimer();

 clearInterval(setup.timer);

 setup.timer=setInterval(()=>{
  setup.seconds--;
  updateTimer();
  if(setup.seconds<=0)finishPlayerPreparation()
 },1000)
}

function preparationColor(){
 return onlineMode?onlineColor:(setup.current===0?"w":"b")
}

function preparationName(){
 if(onlineMode){
  const d=roomDataCache||{};
  return onlineColor===d.hostColor?d.hostName:d.guestName
 }
 return setup.localNames[setup.current]
}

function updateTimer(){
 $("timer").textContent="00:"+String(setup.seconds).padStart(2,"0");
 $("timerProgress").style.width=(setup.seconds/60*100)+"%"
}

function renderPreparationBoard(){
 const root=$("customChessBoard");
 root.innerHTML="";
 const color=preparationColor();

 for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){
  const r=color==="w"?vr:7-vr;
  const c=color==="w"?vc:7-vc;
  const p=preparationBoard[r][c];
  const cell=document.createElement("button");

  cell.type="button";
  cell.className="custom-square "+((r+c)%2?"dark":"light");

  if(p){
   const wrap=document.createElement("span");
   wrap.className="custom-piece";
   wrap.innerHTML=pieceSVG(p.color,p.type);
   if(p.mimic)wrap.classList.add("mimic-glow");
   cell.appendChild(wrap)
  }

  if(setup.square===`${r},${c}`)cell.classList.add("chosen-pawn");

  const pawnRow=color==="w"?6:1;
  if(setup.mimicArmed&&p&&p.color===color&&p.type==="p"&&r===pawnRow){
   cell.classList.add("pawn-choice")
  }

  cell.addEventListener("click",()=>choosePreparationSquare(r,c));
  root.appendChild(cell)
 }
}

$("mimicSelect").addEventListener("click",()=>{
 setup.mimicArmed=!setup.mimicArmed;
 $("mimicSelect").classList.toggle("active",setup.mimicArmed);
 $("mimicIndicator").textContent=setup.mimicArmed?"✓":"+";
 renderPreparationBoard()
});

function choosePreparationSquare(r,c){
 if(!setup.mimicArmed)return;

 const color=preparationColor();
 const pawnRow=color==="w"?6:1;
 const p=preparationBoard[r][c];

 if(!p||p.color!==color||p.type!=="p"||r!==pawnRow){
  showMessage("Выбери одну из своих пешек на начальной линии.");
  return
 }

 const old=setup.players[setup.current];

 if(old){
  const [or,oc]=old.square.split(",").map(Number);
  preparationBoard[or][oc].mimic=false
 }

 p.mimic=true;
 setup.square=`${r},${c}`;
 setup.players[setup.current]={square:setup.square};

 $("selectedSquareInfo").textContent="Выбрана пешка: "+files[c]+(8-r);
 $("selectionStatus").textContent="Мимик выбран — эта пешка будет заменена.";

 renderPreparationBoard()
}

$("finishSelection").addEventListener("click",finishPlayerPreparation);

function finishPlayerPreparation(){
 if($("preparationSection").classList.contains("hidden"))return;

 clearInterval(setup.timer);

 if(onlineMode){
  submitOnlineArmy();
  return
 }

 $("preparationSection").classList.add("hidden");

 if(setup.current===0){
  $("handoffSection").classList.remove("hidden")
 }else{
  revealArmies()
 }
}

$("nextPlayer").addEventListener("click",()=>{
 setup.current=1;
 $("handoffSection").classList.add("hidden");
 $("preparationSection").classList.remove("hidden");
 beginPlayerPreparation()
});

function squareLabel(s){
 if(!s)return"";
 const [r,c]=s.split(",").map(Number);
 return files[c]+(8-r)
}

function armyValue(){
 return setup.players[setup.current]?setup.players[setup.current].square:null
}

async function submitOnlineArmy(){
 if(!roomRef)return;

 const army={
  mimic:armyValue(),
  name:myNick(),
  done:true
 };

 const field=user.uid===roomDataCache.host?"hostArmy":"guestArmy";

 try{
  await roomRef.update({
   [field]:army,
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  });

  $("preparationSection").classList.add("hidden");
  $("roomInfo").textContent="Твой выбор сохранён. Ожидаем соперника."
 }catch(e){
  showMessage("Не удалось сохранить выбор: "+e.message)
 }
}

async function beginOnlinePreparation(){
 $("onlinePanel").classList.add("hidden");
 $("formatSection").classList.add("hidden");
 $("catalogSection").classList.add("hidden");
 $("comingSoon").classList.add("hidden");
 $("localNamesFields").classList.add("hidden");

 setup.players=[null,null];
 setup.current=0;
 preparationBoard=initialBoard();
 setup.localNames=[myNick(),myNick()];

 $("preparationSection").classList.remove("hidden");
 beginPlayerPreparation()
}

function revealArmies(){
 $("revealSection").classList.remove("hidden");

 $("playerOneName").textContent=onlineMode?
  "БЕЛЫЕ · "+(roomDataCache.hostColor==="w"?roomDataCache.hostName:roomDataCache.guestName):
  "ИГРОК 1 · БЕЛЫЕ";

 $("playerTwoName").textContent=onlineMode?
  "ЧЁРНЫЕ · "+(roomDataCache.hostColor==="b"?roomDataCache.hostName:roomDataCache.guestName):
  "ИГРОК 2 · ЧЁРНЫЕ";

 $("playerOneArmy").textContent=setup.players[0]?
  "Мимик на "+squareLabel(setup.players[0].square):
  "Стандартная армия";

 $("playerTwoArmy").textContent=setup.players[1]?
  "Мимик на "+squareLabel(setup.players[1].square):
  "Стандартная армия"
}

$("restartPreparation").addEventListener("click",()=>{
 clearInterval(setup.timer);
 $("revealSection").classList.add("hidden");
 $("formatSection").classList.remove("hidden");
 $("catalogSection").classList.remove("hidden");
 $("comingSoon").classList.remove("hidden")
});

let chess=null;
let selectedGameSquare=null;
let moveHistory=[];
let lastMove=null;
let boardFlipped=false;
let mimicSquares={w:null,b:null};
let clockInterval=null;
let whiteTime=0;
let blackTime=0;
let lastTick=0;

$("startCustomGame").addEventListener("click",startCustomGame);

function startCustomGame(){
 if(typeof Chess==="undefined"){
  showMessage("Не загрузилась шахматная библиотека.");
  return
 }

 chess=new Chess();

 mimicSquares={
  w:setup.players[0]?squareLabel(setup.players[0].square):null,
  b:setup.players[1]?squareLabel(setup.players[1].square):null
 };

 if(onlineMode&&roomDataCache){
  const whiteArmy=roomDataCache.hostColor==="w"?roomDataCache.hostArmy:roomDataCache.guestArmy;
  const blackArmy=roomDataCache.hostColor==="b"?roomDataCache.hostArmy:roomDataCache.guestArmy;

  mimicSquares={
   w:whiteArmy&&whiteArmy.mimic?squareLabel(coordFromAlgebraic(whiteArmy.mimic)):null,
   b:blackArmy&&blackArmy.mimic?squareLabel(coordFromAlgebraic(blackArmy.mimic)):null
  }
 }

 selectedGameSquare=null;
 moveHistory=[];
 lastMove=null;
 boardFlipped=onlineMode?onlineColor==="b":false;

 $("revealSection").classList.add("hidden");
 $("customGameSection").classList.remove("hidden");

 const d=roomDataCache||{};

 $("whitePlayerName").textContent=onlineMode?
  (d.hostColor==="w"?d.hostName:d.guestName):
  setup.localNames[0];

 $("blackPlayerName").textContent=onlineMode?
  (d.hostColor==="b"?d.hostName:d.guestName):
  setup.localNames[1];

 whiteTime=Number(d.timeControl||selectedTime||0);
 blackTime=whiteTime;

 updateClocks();
 renderGameBoard();

 if(onlineMode&&roomRef&&user.uid===d.host){
  roomRef.update({
   status:"playing",
   fen:chess.fen(),
   moves:[],
   mimicSquares,
   timeControl:whiteTime,
   whiteTime,
   blackTime,
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  }).catch(console.error)
 }

 if(onlineMode&&roomUnsub===null)listenRoom();

 $("customGameSection").scrollIntoView({behavior:"smooth",block:"start"});
 startClock()
}

function startOnlineGameFromRoom(d){
 if(chess)return;

 setup.players=[null,null];
 $("revealSection").classList.add("hidden");
 $("startCustomGame").classList.add("hidden");

 startCustomGame()
}

function coordFromAlgebraic(s){
 return s?`${8-Number(s[1])},${s.charCodeAt(0)-97}`:null
}

function updateClocks(){
 $("whiteClock").textContent=whiteTime?formatClock(whiteTime):"∞";
 $("blackClock").textContent=blackTime?formatClock(blackTime):"∞"
}

function formatClock(s){
 return String(Math.floor(Math.max(0,s)/60)).padStart(2,"0")+":"+String(Math.max(0,s)%60).padStart(2,"0")
}

function startClock(){
 clearInterval(clockInterval);
 lastTick=Date.now();

 if(!whiteTime&&!blackTime)return;

 clockInterval=setInterval(()=>{
  if(!chess||chess.game_over())return;

  const now=Date.now();
  const elapsed=(now-lastTick)/1000;
  lastTick=now;

  if(chess.turn()==="w")whiteTime=Math.max(0,whiteTime-elapsed);
  else blackTime=Math.max(0,blackTime-elapsed);

  updateClocks();

  if((chess.turn()==="w"?whiteTime:blackTime)<=0){
   showMessage("Время закончилось.");
   clearInterval(clockInterval)
  }
 },250)
}

function renderGameBoard(){
 const root=$("gameChessBoard");
 root.innerHTML="";

 const board=chess.board();
 const moves=selectedGameSquare?
  chess.moves({square:selectedGameSquare,verbose:true}):[];

 const kingSquare=chess.in_check()?findKing(chess.turn()):null;

 for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){
  const r=boardFlipped?7-vr:vr;
  const c=boardFlipped?7-vc:vc;
  const sq=files[c]+(8-r);
  const p=board[r][c];
  const cell=document.createElement("button");

  cell.type="button";
  cell.className="custom-square "+((r+c)%2?"dark":"light");

  if(selectedGameSquare===sq)cell.classList.add("selected");
  if(lastMove&&(lastMove.from===sq||lastMove.to===sq))cell.classList.add("last-move");

  const mv=moves.find(m=>m.to===sq);
  if(mv)cell.classList.add(p?"legal-capture":"legal-target");

  if(kingSquare===sq)cell.classList.add("king-in-check");

  if(p){
   const w=document.createElement("span");
   w.className="custom-piece";
   if(mimicSquares[p.color]===sq)w.classList.add("mimic-glow");
   w.innerHTML=pieceSVG(p.color,p.type);
   cell.appendChild(w)
  }

  if(vc===0){
   const co=document.createElement("span");
   co.className="coordinate rank";
   co.textContent=8-r;
   cell.appendChild(co)
  }

  if(vr===7){
   const co=document.createElement("span");
   co.className="coordinate file";
   co.textContent=files[c];
   cell.appendChild(co)
  }

  cell.addEventListener("click",()=>handleGameSquareClick(sq));
  root.appendChild(cell)
 }

 $("turnLabel").textContent=chess.turn()==="w"?"Ход белых":"Ход чёрных";

 const checkmate=chess.in_checkmate();
 const draw=chess.in_draw();
 const check=chess.in_check();

 $("gameMessage").textContent=
  checkmate?(chess.turn()==="w"?"Мат! Победили чёрные.":"Мат! Победили белые."):
  draw?"Партия завершилась вничью.":
  check?"Король под шахом. Сделай защитный ход.":
  "Выбери свою фигуру, затем клетку для хода.";

 $("moveHistory").textContent=moveHistory.length?
  moveHistory.map((m,i)=>(i%2===0?Math.floor(i/2)+1+". ":"")+m).join("  "):
  "История ходов появится здесь."
}

function findKing(color){
 const b=chess.board();
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  if(b[r][c]&&b[r][c].type==="k"&&b[r][c].color===color){
   return files[c]+(8-r)
  }
 }
 return null
}

async function handleGameSquareClick(sq){
 if(!chess||chess.game_over())return;
 if(onlineMode&&(chess.turn()!==onlineColor||onlineBusy))return;

 const target=chess.get(sq);

 if(selectedGameSquare){
  const from=selectedGameSquare;
  const moving=chess.get(from);
  const movingMimic=moving&&mimicSquares[moving.color]===from;
  const capturedMimic=target&&mimicSquares[target.color]===sq;

  const result=chess.move({from,to:sq,promotion:"q"});

  if(result){
   lastMove={from,to:sq};
   moveHistory.push(result.san);

   if(movingMimic){
    mimicSquares[moving.color]=sq;

    if(result.captured){
     chess.remove(sq);
     chess.put({type:result.captured,color:moving.color},sq)
    }
   }

   if(capturedMimic)mimicSquares[target.color]=null;

   selectedGameSquare=null;
   renderGameBoard();

   if(onlineMode)await publishMove();
   return
  }
 }

 if(target&&target.color===chess.turn())selectedGameSquare=sq;
 else selectedGameSquare=null;

 renderGameBoard()
}

async function publishMove(){
 if(!roomRef||!onlineMode)return;

 onlineBusy=true;

 try{
  await roomRef.update({
   fen:chess.fen(),
   moves:moveHistory,
   lastMove,
   mimicSquares,
   whiteTime,
   blackTime,
   status:chess.game_over()?"finished":"playing",
   updatedAt:firebase.firestore.FieldValue.serverTimestamp()
  })
 }catch(e){
  showMessage("Не удалось отправить ход: "+e.message)
 }finally{
  onlineBusy=false
 }
}

function applyRemoteState(d){
 if(!chess)return;

 try{
  chess.load(d.fen);
  moveHistory=d.moves||[];
  lastMove=d.lastMove||null;
  mimicSquares=d.mimicSquares||mimicSquares;
  whiteTime=Number(d.whiteTime||whiteTime);
  blackTime=Number(d.blackTime||blackTime);
  selectedGameSquare=null;
  updateClocks();
  renderGameBoard()
 }catch(e){console.error(e)}
}

$("flipCustomBoard").addEventListener("click",()=>{
 boardFlipped=!boardFlipped;
 renderGameBoard()
});

$("restartCustomGame").addEventListener("click",()=>{
 showMessage("Для новой партии создай новую комнату или начни подготовку заново.")
});

["catalogMimic","selectionMimic"].forEach(id=>{
 const el=$(id);
 if(el){
  el.innerHTML=pieceSVG("w","p");
  el.classList.add("mimic-glow")
 }
});

if(window.firebase)initFirebase();

console.log("Infinity Chess — Custom Mode загружен");
