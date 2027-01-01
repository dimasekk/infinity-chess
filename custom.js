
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

let currentPlayer = 0;
let remainingTime = 60;
let timerInterval = null;

const playerChoices = [false, false];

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
    playerChoices[0] = false;
    playerChoices[1] = false;

    formatSection.classList.add("hidden");
    catalogSection.classList.add("hidden");
    comingSoon.classList.add("hidden");
    handoffSection.classList.add("hidden");
    revealSection.classList.add("hidden");

    preparationSection.classList.remove("hidden");

    beginPlayerSelection();
}

// ==========================================
// ВЫБОР ИГРОКА
// ==========================================

function beginPlayerSelection() {
    clearInterval(timerInterval);

    remainingTime = 60;

    preparationTitle.textContent = "Подготовка армии";
    preparationDescription.textContent =
        "Выбери модификации для своей армии. Твой выбор будет скрыт от соперника.";

    playerLabel.textContent = `ИГРОК ${currentPlayer + 1}`;

    updateSelection();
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
// ВЫБОР МИМИКА
// ==========================================

mimicSelect.addEventListener("click", () => {
    playerChoices[currentPlayer] =
        !playerChoices[currentPlayer];

    updateSelection();
});

function updateSelection() {
    const selected = playerChoices[currentPlayer];

    mimicSelect.classList.toggle("selected", selected);

    mimicIndicator.textContent = selected ? "✓" : "+";

    if (selected) {
        selectionStatus.textContent =
            "Мимик выбран — одна пешка будет заменена.";

        selectionStatus.classList.add("active");
    } else {
        selectionStatus.textContent =
            "Модификации не выбраны. Останется стандартная армия.";

        selectionStatus.classList.remove("active");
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
});

// ==========================================
// РАСКРЫТИЕ АРМИЙ
// ==========================================

function showRevealedArmies() {
    revealSection.classList.remove("hidden");

    $("playerOneArmy").textContent =
        playerChoices[0]
            ? "♟ Мимик + стандартная армия"
            : "Стандартная армия";

    $("playerTwoArmy").textContent =
        playerChoices[1]
            ? "♟ Мимик + стандартная армия"
            : "Стандартная армия";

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

    playerChoices[0] = false;
    playerChoices[1] = false;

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
