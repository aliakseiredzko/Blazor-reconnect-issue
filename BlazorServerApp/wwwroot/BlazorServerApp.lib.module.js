export function beforeStart(options) {
    let openedOnce = false;
    options.circuitHandlers ??= [];
    options.circuitHandlers.push({
        onCircuitOpened() {
            if (openedOnce) {
                window.__blazorSessionExpired = true;
            }
            openedOnce = true;
        }
    });
}
