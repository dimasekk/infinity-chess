
"use strict";

// ==========================================
// INFINITY CHESS — MODIFIED CHESS
// ==========================================

const formatCards = document.querySelectorAll(".format-card");

formatCards.forEach(card => {
    card.addEventListener("click", () => {
        const format = card.dataset.format;

        const messages = {
            online: "Онлайн-режим пока находится в разработке.",
            bot: "Игра с ботом пока находится в разработке.",
            local: "Локальная игра пока находится в разработке."
        };

        showMessage(messages[format] || "Режим скоро появится.");
    });
});

function showMessage(message) {
    let notification = document.querySelector(".custom-notification");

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
