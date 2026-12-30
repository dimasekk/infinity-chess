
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

// Firebase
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

// Элементы страницы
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

// Статус профиля
function setStatus(message, type = "") {
    statusText.textContent = message;
    statusText.className = `profile-status ${type}`;
}

// Открытие и закрытие профиля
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
    if (event.target === overlay) {
        closeProfile();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("open")) {
        closeProfile();
    }
});

// Выбор аватара
avatarChoices.addEventListener("click", (event) => {
    const button = event.target.closest("[data-avatar]");

    if (!button) return;

    selectedAvatar = button.dataset.avatar;
    avatarPreview.textContent = selectedAvatar;

    avatarChoices.querySelectorAll(".avatar-choice").forEach((item) => {
        item.classList.toggle("selected", item === button);
    });
});

// Отображение статистики
function showStats(stats = {}) {
    $("gamesPlayed").textContent = Number(stats.played || 0);
    $("gamesWon").textContent = Number(stats.won || 0);
    $("gamesLost").textContent = Number(stats.lost || 0);
    $("gamesDrawn").textContent = Number(stats.drawn || 0);
}

// Отображение профиля
function showProfile(profile, uid) {
    nicknameInput.value = profile.nickname || "Игрок";

    selectedAvatar = profile.avatar || "♟";

    avatarPreview.textContent = selectedAvatar;
    headerAvatar.textContent = selectedAvatar;

    profileButtonText.textContent = profile.nickname || "Мой профиль";

    $("profileId").textContent =
        `IC-${uid.slice(0, 8).toUpperCase()}`;

    showStats(profile.stats);

    avatarChoices.querySelectorAll(".avatar-choice").forEach((item) => {
        item.classList.toggle(
            "selected",
            item.dataset.avatar === selectedAvatar
        );
    });
}

// Создание или загрузка профиля
async function ensureProfile(user) {
    const profileRef = doc(db, "users", user.uid);
    const snapshot = await getDoc(profileRef);

    if (!snapshot.exists()) {
        const newProfile = {
            nickname: "Игрок",
            avatar: "♟",
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            stats: {
                played: 0,
                won: 0,
                lost: 0,
                drawn: 0
            }
        };

        await setDoc(profileRef, newProfile);

        return {
            nickname: "Игрок",
            avatar: "♟",
            stats: {
                played: 0,
                won: 0,
                lost: 0,
                drawn: 0
            }
        };
    }

    return snapshot.data();
}

// Сохранение профиля
saveButton.addEventListener("click", async () => {
    if (!currentUser || !profileReady) return;

    const nickname = nicknameInput.value.trim();

    if (nickname.length < 3 || nickname.length > 20) {
        setStatus(
            "Никнейм должен содержать от 3 до 20 символов.",
            "error"
        );
        return;
    }

    saveButton.disabled = true;
    setStatus("Сохраняем профиль...");

    try {
        const profileRef = doc(db, "users", currentUser.uid);

        await updateDoc(profileRef, {
            nickname: nickname,
            avatar: selectedAvatar,
            updatedAt: serverTimestamp()
        });

        const snapshot = await getDoc(profileRef);

        showProfile(snapshot.data(), currentUser.uid);

        setStatus("Профиль успешно сохранён!", "success");

    } catch (error) {
        console.error("Ошибка сохранения профиля:", error);

        setStatus(
            "Не удалось сохранить профиль. Проверь Firestore Rules.",
            "error"
        );

    } finally {
        saveButton.disabled = false;
    }
});

// Авторизация и загрузка профиля
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        try {
            await signInAnonymously(auth);
        } catch (error) {
            console.error("Ошибка гостевого входа:", error);

            setStatus(
                "Не удалось войти анонимно. Проверь Firebase Authentication.",
                "error"
            );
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

        setStatus(
            "Ошибка подключения профиля. Проверь Firestore Rules.",
            "error"
        );
    }
});
