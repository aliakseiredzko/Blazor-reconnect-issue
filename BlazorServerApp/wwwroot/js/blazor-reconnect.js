(() => {
    const reconnectModal = document.getElementById("components-reconnect-modal");
    if (!reconnectModal) return;

    const retryButton = document.getElementById("components-reconnect-button");
    const reloadButton = document.getElementById("components-reload-button");
    const closeButton = document.getElementById("components-close-button");

    reconnectModal.addEventListener("components-reconnect-state-changed", handleReconnectStateChanged);
    retryButton.addEventListener("click", retry);
    reloadButton.addEventListener("click", () => location.reload());
    closeButton.addEventListener("click", () => reconnectModal.close());

    function showExpired() {
        reconnectModal.className = "components-reconnect-rejected";
        if (!reconnectModal.open) {
            reconnectModal.showModal();
        }
    }

    function handleReconnectStateChanged(event) {
        if (window.__blazorSessionExpired) {
            showExpired();
            return;
        }

        if (event.detail.state === "show") {
            if (!reconnectModal.open) {
                reconnectModal.showModal();
            }
        } else if (event.detail.state === "hide") {
            if (reconnectModal.open) {
                reconnectModal.close();
            }
        } else if (event.detail.state === "failed") {
            document.addEventListener("visibilitychange", retryWhenDocumentBecomesVisible);
        } else if (event.detail.state === "rejected") {
            showExpired();
        }
    }

    async function retry() {
        document.removeEventListener("visibilitychange", retryWhenDocumentBecomesVisible);

        try {
            const successful = await Blazor.reconnect();
            if (!successful) {
                showExpired();
            }
        } catch {
            document.addEventListener("visibilitychange", retryWhenDocumentBecomesVisible);
        }
    }

    async function retryWhenDocumentBecomesVisible() {
        if (document.visibilityState === "visible") {
            await retry();
        }
    }
})();
