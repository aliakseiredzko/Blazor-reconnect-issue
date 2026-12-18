export function beforeStart(options) {
    let openedOnce = false;
    options.circuitHandlers ??= [];
    options.circuitHandlers.push({
        onCircuitOpened() {
            if (openedOnce) {
                window.__blazorCircuitResumed = true;
            }
            openedOnce = true;
        }
    });
}
