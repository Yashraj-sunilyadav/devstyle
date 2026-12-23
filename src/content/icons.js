// =====================================================
// ICONS
// One line-icon set (16px, 1.6 stroke, currentColor) so the
// UI looks the same on every system, instead of emoji.
// =====================================================

const ICON_PATHS = {
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    type: '<path d="M4 7V5h16v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
    palette:
        '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 22 9.7C22 5.9 17.5 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
    border: '<rect x="3" y="3" width="18" height="18" rx="5"/><rect x="8" y="8" width="8" height="8" rx="1.5" stroke-dasharray="2 2"/>',
    spacing: '<path d="M21 3H3M21 21H3"/><path d="m9 9 3-3 3 3M9 15l3 3 3-3"/>',
    effects:
        '<path d="M12 3c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7Z"/><path d="M19 17c.2 1.4.6 1.8 2 2-1.4.2-1.8.6-2 2-.2-1.4-.6-1.8-2-2 1.4-.2 1.8-.6 2-2Z"/>',
    box: '<rect x="2.5" y="2.5" width="19" height="19" rx="2" stroke-dasharray="2.5 2.5"/><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>',
    flex: '<rect x="3" y="5" width="5" height="14" rx="1.5"/><rect x="10" y="5" width="5" height="14" rx="1.5"/><rect x="17" y="5" width="4" height="14" rx="1.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    tree: '<rect x="3" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="10" width="7" height="5" rx="1.5"/><rect x="14" y="17" width="7" height="4" rx="1.5"/><path d="M6.5 8v10.5H14M6.5 12.5H14"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    compact: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    pick: '<path d="m4 4 7 16 2.5-6.5L20 11 4 4Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    braces: '<path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.6 5.1A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.8 0 3.4-.5 4.8-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    play: '<path d="M7 5v14l12-7Z"/>',
    alignLeft: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
    alignCenter: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
    alignRight: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
    alignJustify: '<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
    italic: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
    sideAll: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
    sideTop:
        '<path d="M5 5h14" stroke-width="2.6"/><path d="M5 9v10h14V9" stroke-dasharray="2 2.4" opacity=".55"/>',
    sideRight:
        '<path d="M19 5v14" stroke-width="2.6"/><path d="M15 5H5v14h10" stroke-dasharray="2 2.4" opacity=".55"/>',
    sideBottom:
        '<path d="M5 19h14" stroke-width="2.6"/><path d="M5 15V5h14v10" stroke-dasharray="2 2.4" opacity=".55"/>',
    sideLeft:
        '<path d="M5 5v14" stroke-width="2.6"/><path d="M9 5h10v14H9" stroke-dasharray="2 2.4" opacity=".55"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    fullPage: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    sparkle:
        '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7Z"/>',
    dots: '<circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/>',
};

function icon(name, size = 16, className = "devstyle-icon") {
    const paths = ICON_PATHS[name] || ICON_PATHS.layout;

    return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true" focusable="false">${paths}</svg>`;
}

// =====================================================
// LOGO (Mark 4)
// Gradient ids get a suffix so several logos can live in
// one shadow root.
// =====================================================

let logoCount = 0;

function logoSVG(size = 24) {
    const id = `ds-logo-${++logoCount}`;

    return `<svg class="devstyle-logo" width="${size}" height="${size}" viewBox="0 0 128 128" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#30303c"/><stop offset="1" stop-color="#07070a"/>
            </linearGradient>
            <linearGradient id="${id}-accent" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#7dd3fc"/><stop offset="0.5" stop-color="#818cf8"/><stop offset="1" stop-color="#c084fc"/>
            </linearGradient>
        </defs>
        <rect width="128" height="128" rx="29" fill="url(#${id}-bg)"/>
        <rect x="1.5" y="1.5" width="125" height="125" rx="27.5" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3"/>
        <path d="M60 16 C63 46 75 58 104 61 C75 64 63 76 60 106 C57 76 45 64 16 61 C45 58 57 46 60 16 Z" fill="#fff"/>
        <circle cx="102" cy="102" r="14" fill="url(#${id}-accent)"/>
    </svg>`;
}
