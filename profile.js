import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Конфигурация Firebase проекта Infinity Chess
const firebaseConfig = {
    apiKey: "AIzaSyCWShJijh4xvTJLi40slPrq4uyKiqLK6wo",
    authDomain: "infinity-chess-fea22.firebaseapp.com",
    projectId: "infinity-chess-fea22",
    storageBucket: "infinity-chess-fea22.firebasestorage.app",
    messagingSenderId: "276047515070",
    appId: "1:276047515070:web:5971adf476d1d556e9fdef"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const overlay = $("profileOverlay");
const profileButton = $("profileButton");
const closeButton = $("profileClose");
const nicknameInput = $("nicknameInput");
const avatarPreview = $("profileAvatarPreview");
const avatarChoices = $("avatarChoices");
const saveButton = $("saveProfileButton");
const statusText = $("profileStatus");
const headerAvatar = $("headerAvatar");
const profileButtonText = $("profileButtonText");

let currentUser = null;
let selectedAvatar = "♟";
let profileReady = false;

function setStatus(message, type = "") {
    statusText.textContent = message;
    statusText.className = `profile-status ${type}`;
}

function openProfile() {
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
}

function closeProfile() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

profileButton.addEventListener("click", openProfile);
closeButton.addEventListener("click", closeProfile);
overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeProfile();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("open")) closeProfile();
});

avatarChoices.addEventListener("click", (event) => {
    const button = event.target.closest("[data-avatar]");
    if (!button) return;

    selectedAvatar = button.dataset.avatar;
    avatarPreview.textContent = selectedAvatar;

    avatarChoices.querySelectorAll(".avatar-choice").forEach((item) => {
        item.classList.toggle("selected", item === button);
    });
});

function showStats(stats = {}) {
    $("gamesPlayed").textContent = Number(stats.played || 0);
    $("gamesWon").textContent = Number(stats.wins || 0);
    $("gamesLost").textContent = Number(stats.losses || 0);
    $("gamesDrawn").textContent = Number(stats.draws || 0);
}

function showProfile(profile, uid) {
    nicknameInput.value = profile.nickname || "Игрок";
    selectedAvatar = profile.avatar || "♟";
    avatarPreview.textContent = selectedAvatar;
    headerAvatar.textContent = selectedAvatar;
    profileButtonText.textContent = profile.nickname || "Мой профиль";
    $("profileId").textContent = `IC-${uid.slice(0, 8).toUpperCase()}`;
    showStats(profile.stats);

    avatarChoices.querySelectorAll(".avatar-choice").forEach((item) => {
        item.classList.toggle("selected", item.dataset.avatar === selectedAvatar);
    });
}

async function ensureProfile(user) {
    const profileRef = doc(db, "users", user.uid);
    const snapshot = await getDoc(profileRef);

    if (!snapshot.exists()) {
        const newProfile = {
            uid: user.uid,
            nickname: "Игрок",
            avatar: "♟",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            stats: {
                played: 0,
                wins: 0,
                losses: 0,
                draws: 0
            }
        };
        await setDoc(profileRef, newProfile);
        return {
            uid: user.uid,
            nickname: "Игрок",
            avatar: "♟",
            stats: { played: 0, wins: 0, losses: 0, draws: 0 }
        };
    }

    return snapshot.data();
}

saveButton.addEventListener("click", async () => {
    if (!currentUser || !profileReady) return;

    const nickname = nicknameInput.value.trim();
    if (nickname.length < 2 || nickname.length > 20) {
        setStatus("Никнейм должен содержать от 2 до 20 символов.", "error");
        return;
    }

    saveButton.disabled = true;
    setStatus("Сохраняем профиль...");

    try {
        const profileRef = doc(db, "users", currentUser.uid);
        await updateDoc(profileRef, {
            nickname,
            avatar: selectedAvatar,
            updatedAt: serverTimestamp()
        });

        const snapshot = await getDoc(profileRef);
        showProfile(snapshot.data(), currentUser.uid);
        setStatus("Профиль успешно сохранён!", "success");
    } catch (error) {
        console.error("Ошибка сохранения профиля:", error);
        setStatus("Не удалось сохранить. Проверь правила Firestore.", "error");
    } finally {
        saveButton.disabled = false;
    }
});

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        try {
            await signInAnonymously(auth);
        } catch (error) {
            console.error("Ошибка гостевого входа:", error);
            setStatus("Не удалось войти анонимно. Проверь Firebase Authentication.", "error");
        }
        return;
    }

    currentUser = user;
    try {
        const profile = await ensureProfile(user);
        showProfile(profile, user.uid);
        profileReady = true;
        saveButton.disabled = false;
        setStatus("Гостевой профиль подключён.", "success");
    } catch (error) {
        console.error("Ошибка загрузки профиля:", error);
        setStatus("Ошибка подключения профиля. Проверь Authorized domains и Firestore Rules.", "error");
    }
});
