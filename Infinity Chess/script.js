
const toast = document.getElementById("toast");

let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("visible");
    }, 3000);
}

function scrollToModes() {
    document.getElementById("modes").scrollIntoView({
        behavior: "smooth"
    });
}

function selectMode(mode) {
    if (mode === "classic") {
        window.location.href = "game.html";
        return;
    }

    const messages = {
        bot: "Режим игры с ботом скоро появится!",
        custom: "Конструктор модификаций скоро появится!"
    };

    showToast(messages[mode] || "Режим скоро появится!");
}

function showAbout() {
    document.getElementById("about").scrollIntoView({
        behavior: "smooth"
    });
}

document.getElementById("profileButton").addEventListener("click", () => {
    showToast("Система профилей появится в следующих версиях.");
});

console.log("Infinity Chess успешно запущен!");
