(function () {
    "use strict";

    const overlay = document.getElementById("scene-loading");
    const status = overlay.querySelector("[role=status]");
    const retry = overlay.querySelector("a");
    let slowTimer;

    function wait(message = status.textContent) {
        clearTimeout(slowTimer);
        overlay.dataset.state = "pending";
        overlay.removeAttribute("aria-hidden");
        status.textContent = message;
        retry.hidden = true;
        slowTimer = setTimeout(() => {
            overlay.dataset.state = "slow";
            status.textContent = "场景仍在加载。你可以继续等待，或重新加载。";
            retry.hidden = false;
        }, 20000);
    }

    function ready() {
        clearTimeout(slowTimer);
        overlay.dataset.state = "ready";
        overlay.setAttribute("aria-hidden", "true");
        retry.hidden = true;
    }

    function fail(message) {
        clearTimeout(slowTimer);
        overlay.dataset.state = "error";
        overlay.removeAttribute("aria-hidden");
        status.textContent = message;
        retry.hidden = false;
    }

    // A failed module import cannot report its own error.
    window.addEventListener("error", event => {
        if (event.target?.id === "scene-entry") {
            fail("场景资源加载失败。请检查网络后重试。");
        }
    }, true);

    window.sceneLoading = { wait, ready, fail };
    wait();
})();
