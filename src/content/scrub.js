// =====================================================
// NUMBER FIELD HELPERS (like pro design tools)
// - Drag a field's label left/right to change the value
//   (Shift = steps of 10, Alt = steps of 0.1)
// - Shift + ↑/↓ in a field changes it by 10
// The field's own "input" event applies the change, so
// undo and saving work as usual.
// =====================================================

function setupNumberScrubbing() {
    panel
        .querySelectorAll('.devstyle-field input[type="number"][data-property]')
        .forEach((input) => {
            const field = input.closest(".devstyle-field");
            const label = field?.querySelector(":scope > label");

            if (!label) {
                return;
            }

            field.classList.add("is-scrubbable");
            label.title = "Drag left or right to change";

            label.addEventListener("pointerdown", (event) => {
                if (event.button !== 0) return;

                event.preventDefault();

                const startX = event.clientX;
                const startValue = parseFloat(input.value) || 0;
                const decimals = (input.step || "1").includes(".") || startValue % 1 ? 2 : 0;

                label.setPointerCapture(event.pointerId);
                panel.classList.add("is-scrubbing");

                const move = (moveEvent) => {
                    const step = moveEvent.shiftKey ? 10 : moveEvent.altKey ? 0.1 : 1;
                    // 2px of mouse movement per step feels controlled.
                    const delta = Math.round((moveEvent.clientX - startX) / 2) * step;
                    const next = +(startValue + delta).toFixed(moveEvent.altKey ? 1 : decimals);

                    if (String(next) !== input.value) {
                        input.value = next;
                        input.dispatchEvent(new Event("input", { bubbles: true }));
                    }
                };

                // Chrome batches pointermove to the next frame, so a quick
                // drag can end before any move arrives: apply the final
                // position on release too.
                const end = (endEvent) => {
                    if (endEvent?.type === "pointerup") move(endEvent);

                    label.removeEventListener("pointermove", move);
                    label.removeEventListener("pointerup", end);
                    label.removeEventListener("pointercancel", end);
                    panel?.classList.remove("is-scrubbing");
                };

                label.addEventListener("pointermove", move);
                label.addEventListener("pointerup", end);
                label.addEventListener("pointercancel", end);
            });

            // Shift + arrow = ±10 (plain arrows already step by 1).
            input.addEventListener("keydown", (event) => {
                if (!event.shiftKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) {
                    return;
                }

                event.preventDefault();

                const value = (parseFloat(input.value) || 0) + (event.key === "ArrowUp" ? 10 : -10);

                input.value = value;
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
        });
}

// Brief ✓ on a copy button after copying.
function flashCopied(button) {
    if (!button) {
        return;
    }

    const label = button.textContent;

    button.classList.add("is-done");
    button.textContent = "✓ Copied";

    clearTimeout(button._devstyleFlash);

    button._devstyleFlash = setTimeout(() => {
        if (button.isConnected) {
            button.classList.remove("is-done");
            button.textContent = label;
        }
    }, 1400);
}
