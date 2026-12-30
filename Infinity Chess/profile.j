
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

const firebaseConfig = {
    apiKey: "AIzaSyCWShJijh4xvTJLi40slPrq4uyKiqLK6wo",
    authDomain: "infinity-chess-fea22.firebaseapp.com",
    projectId: "infinity-chess-fea22",
    storageBucket: "infinity-chess-fea22.firebasestorage.app",
    messagingSenderId: "276047515070",
    appId: "1:5971adf476d1d556e9fdef"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);

const overlay = $("profileOverlay");
const profileButton = $("profileButton");
const closeButton = $("profileClose");
const saveButton = $("saveProfile");
const nicknameInput = $("nicknameInput");
const statusText = $("profileStatus");
const avatarPreview = $("avatarPreview");
const headerAvatar = $("headerAvatar");

let currentUser = null;
let selectedAvatar = "♟";
let profileReady = false;

function setStatus(message) {
    statusText.textContent = message;
}

function openProfile() {
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
}

function closeProfile() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
}

profileButton.addEventListener("click", openProfile);
closeButton.addEventListener("click", closeProfile);

overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
        closeProfile();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeProfile();
    }
});

document.querySelectorAll(".avatar-choice").forEach((button) => {
    button.addEventListener("click", () => {
        selectedAvatar = button.dataset.avatar;
        avatarPreview.textContent = selectedAvatar;

        document.querySelectorAll(".avatar-choice").forEach((item) => {
            item.classList.toggle("selected", item === button);
        });
    });
});

function renderProfile(data, uid) {
    nicknameInput.value = data.nickname || "";

    selectedAvatar = data.avatar || "♟";
    avatarPreview.textContent = selectedAvatar;
    headerAvatar.textContent = selectedAvatar;

    $("profileButtonText").textContent =
        data.nickname || "Мой профиль";

    $("playerId").textContent =
        `IC-${uid.slice(0, 8).toUpperCase()}`;

    document.querySelectorAll(".avatar-choice").forEach((button) => {
        button.classList.toggle(
            "selected",
            button.dataset.avatar === selectedAvatar
        );
    });

    const stats = data.stats || {};

    $("gamesPlayed").textContent = Number(stats.played || 0);
    $("gamesWon").textContent = Number(stats.won || 0);
    $("gamesLost").textContent = Number(stats.lost || 0);
    $("gamesDrawn").textContent = Number(stats.drawn || 0);
}

async function loadOrCreateProfile(user) {
    const ref = doc(db, "users", user.uid);
    const snapshot = await getDoc(ref);

    if (!snapshot.exists()) {
        const newProfile = {
            nickname: "",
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

        await setDoc(ref, newProfile);

        renderProfile(newProfile, user.uid);
    } else {
        renderProfile(snapshot.data(), user.uid);
    }

    profileReady = true;
    saveButton.disabled = false;

    setStatus(
        "Гостевой профиль подключён. Придумай никнейм и сохрани изменения."
    );
}

saveButton.addEventListener("click", async () => {
    if (!currentUser || !profileReady) return;

    const nickname = nicknameInput.value.trim();

    if (nickname.length < 3) {
        setStatus("Никнейм должен содержать минимум 3 символа.");
        nicknameInput.focus();
        return;
    }

    if (nickname.length > 20) {
        setStatus("Никнейм не должен быть длиннее 20 символов.");
        return;
    }

    saveButton.disabled = true;
    setStatus("Сохраняем профиль…");

    try {
        const ref = doc(db, "users", currentUser.uid);

        await updateDoc(ref, {
            nickname,
            avatar: selectedAvatar,
            updatedAt: serverTimestamp()
        });

        renderProfile({
            nickname,
            avatar: selectedAvatar,
            stats: {
                played: Number($("gamesPlayed").textContent),
                won: Number($("gamesWon").textContent),
                lost: Number($("gamesLost").textContent),
                drawn: Number($("gamesDrawn").textContent)
            }
        }, currentUser.uid);

        setStatus("Профиль сохранён!");
    } catch (error) {
        console.error("Ошибка сохранения профиля:", error);

        setStatus(
            "Не удалось сохранить. Проверь подключение и правила Firestore."
        );
    } finally {
        saveButton.disabled = false;
    }
});

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;

        try {
            await loadOrCreateProfile(user);
        } catch (error) {
            console.error("Ошибка загрузки профиля:", error);

            setStatus(
                "Не удалось подключиться к Firestore. Проверь правила базы данных."
            );
        }
    } else {
        try {
            await signInAnonymously(auth);
        } catch (error) {
            console.error("Ошибка гостевого входа:", error);

            setStatus(
                "Не удалось создать гостевой аккаунт. Проверь Anonymous sign-in в Firebase."
            );
        }
    }
});
