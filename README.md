# Blazor Server (.NET 10) — Unresponsive UI After Tab Freeze / Inactivity

## Root Cause

In .NET 10, when a Blazor Server tab stays disconnected longer than `ClientTimeoutInterval` (30s) + `DisconnectedCircuitRetentionPeriod` (3 min), the server evicts the circuit from memory and persists its state for resumption.

When the tab wakes up (e.g. after browser tab freezing / sleeping tabs):
1. `ConnectCircuit` returns `false` because the old circuit is gone.
2. `blazor.server.js` falls back to `ResumeCircuit`, which creates a new circuit on the server and returns `true`.
3. In the legacy Blazor Server hosting model (`_Host.cshtml` + `blazor.server.js`), the client component manager does not implement `onComponentReload`, so root components are never reattached to the new circuit.
4. The reconnect modal hides as if reconnection succeeded, while UI events fail in the browser console with `There is no event handler associated with this event`.

## Solution Overview

Blazor startup (`blazor.server.js`) and `Program.cs` remain untouched:
- `wwwroot/BlazorServerApp.lib.module.js` — Blazor JS initializer that registers an `onCircuitOpened` circuit handler. Normal reconnection (`ConnectCircuit`) does not trigger `onCircuitOpened`; a second invocation only happens on `ResumeCircuit` and sets `window.__blazorSessionExpired = true`.
- `Shared/ReconnectModal.razor` + `Shared/ReconnectModal.razor.css` — custom `<dialog id="components-reconnect-modal">` adapted from the Blazor Web App template with a `components-reconnect-rejected` state.
- `wwwroot/js/blazor-reconnect.js` — listens to `components-reconnect-state-changed`; when the circuit is `rejected` or `__blazorSessionExpired` is set, it keeps the dialog open with `"You were inactive for too long, please refresh the page"` and **Reload** / **Close** buttons.

## Porting to Another Project

1. Copy these files into your project:
   - `Shared/ReconnectModal.razor`
   - `Shared/ReconnectModal.razor.css`
   - `wwwroot/js/blazor-reconnect.js`
   - `wwwroot/BlazorServerApp.lib.module.js` — **rename** it to `wwwroot/<AssemblyName>.lib.module.js` (the prefix must match your project's assembly name so Blazor discovers the initializer automatically).
2. In `Pages/_Layout.cshtml`, render the modal and load `js/blazor-reconnect.js` **before** `blazor.server.js`:
   ```cshtml
   <component type="typeof(<Namespace>.Shared.ReconnectModal)" render-mode="Static" />

   <script src="js/blazor-reconnect.js"></script>
   <script src="_framework/blazor.server.js"></script>
   ```
3. Make sure the CSS isolation bundle (`<AssemblyName>.styles.css`) is linked in `<head>` so `ReconnectModal.razor.css` is applied.
4. No changes to `Program.cs` are required. Optionally, you can increase `DisconnectedCircuitRetentionPeriod` in `AddServerSideBlazor(...)` so shorter periods of inactivity reconnect seamlessly without showing the expired-session dialog.
