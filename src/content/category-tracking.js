function setupResponsiveStickyCategory() {
    if (!panel) {
        return;
    }

    // Keep a reference to this panel: the global `panel` changes
    // (or becomes null) when the panel is re-rendered or closed.
    const observedPanel = panel;

    const resizeObserver = new ResizeObserver(() => {
        if (!observedPanel.isConnected) {
            resizeObserver.disconnect();
            return;
        }

        const width = observedPanel.getBoundingClientRect().width;

        // Large / normal panel
        if (width >= 340) {
            observedPanel.classList.remove("devstyle-small-panel");

            observedPanel.classList.remove("devstyle-medium-panel");
        }

        // Medium panel
        else if (width >= 290) {
            observedPanel.classList.remove("devstyle-small-panel");

            observedPanel.classList.add("devstyle-medium-panel");
        }

        // Small panel
        else {
            observedPanel.classList.remove("devstyle-medium-panel");

            observedPanel.classList.add("devstyle-small-panel");
        }
    });

    resizeObserver.observe(panel);

    // Store observer so it can be cleaned up
    panel._devstyleResizeObserver = resizeObserver;
}
