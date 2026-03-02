/* ============================================================
   APP.JS — Main orchestrator
   Loads data, initializes all modules, wires events
   ============================================================ */
(function () {
    document.addEventListener('DOMContentLoaded', async () => {
        // load data
        try {
            const res = await fetch('./data/data.json');
            if (!res.ok) throw new Error('data.json fetch failed');
            DSM_State.appData = await res.json();
        } catch (err) {
            console.error('Error loading data:', err);
            return;
        }

        // init state from URL hash / localStorage
        DSM_State.initFromHash();

        // init modules
        DSM_SHARED.updateFavicon();
        Taskbar.init();
        StartMenu.init();
        Desktop.init();

        // wire: open project → create 2 windows
        DSM_State.on('open-project', project => {
            openProjectWindows(project);
        });
    });

    function openProjectWindows(project) {
        const b = WM.desktopBounds();
        const gap = 8;
        const isNarrow = b.w < 900;

        if (isNarrow) {
            // Stack vertically on narrow viewports
            const winW = Math.min(600, b.w - gap * 2);
            const winH = Math.min(400, (b.h - gap * 3) / 2);
            const x = (b.w - winW) / 2;

            WindowMedia.openMediaWindow(project, x, gap, winW, winH);
            WindowDetails.openDetailsWindow(project, x, winH + gap * 2, winW, winH);
        } else {
            // Side by side on wide viewports
            const winW = Math.min(600, (b.w - gap * 3) / 2);
            const winH = Math.min(550, b.h * 0.78);
            const startY = Math.max(20, (b.h - winH) / 2);
            const leftX = (b.w - winW * 2 - gap) / 2;
            const rightX = leftX + winW + gap;

            WindowMedia.openMediaWindow(project, leftX, startY, winW, winH);
            WindowDetails.openDetailsWindow(project, rightX, startY, winW, winH);
        }
    }
})();
