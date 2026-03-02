/* ============================================================
   WINDOW MANAGER
   Handles window lifecycle, drag, resize, focus, minimize/maximize.

   Events emitted (via DSM_State):
     window-created   { id, el, content, ... }
     window-closed    { id }
     window-minimized { id }
     window-restored  { id }
     window-focused   { id }

   createWindow(opts):
     id        — unique window identifier
     title     — titlebar text
     icon      — titlebar icon URL (defaults to logo)
     width/height — initial size (clamped to desktop)
     x/y       — position (auto-cascade if omitted)
     onContent(contentEl, statusbarEl) — populate the window body
     onClose() — callback when window is closed
   ============================================================ */
(function () {
    const windows = new Map();
    let zCounter = 100;
    const TASKBAR_H = 40;
    const MIN_W = 280;
    const MIN_H = 200;
    const CASCADE_OFFSET = 30;
    let cascadeIndex = 0;

    /* ---- helpers ---- */

    function desktopBounds() {
        return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight - TASKBAR_H };
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function nextCascade() {
        const b = desktopBounds();
        const x = 40 + (cascadeIndex * CASCADE_OFFSET) % (b.w * 0.3);
        const y = 40 + (cascadeIndex * CASCADE_OFFSET) % (b.h * 0.3);
        cascadeIndex++;
        return { x, y };
    }

    /** Extract pointer coordinates from mouse or touch event */
    function pointerXY(e) {
        if (e.touches && e.touches.length) {
            return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
        return { x: e.clientX, y: e.clientY };
    }

    /* ---- create window ---- */

    function createWindow(opts) {
        if (windows.has(opts.id)) {
            focusWindow(opts.id);
            return windows.get(opts.id);
        }

        const b = desktopBounds();
        const w = opts.width || Math.min(600, b.w * 0.45);
        const h = opts.height || Math.min(500, b.h * 0.75);
        const pos = (opts.x != null) ? { x: opts.x, y: opts.y } : nextCascade();

        const el = document.createElement('div');
        el.className = 'win7-window retro-outset';
        el.dataset.wid = opts.id;
        el.style.left = pos.x + 'px';
        el.style.top = pos.y + 'px';
        el.style.width = w + 'px';
        el.style.height = h + 'px';
        el.style.zIndex = ++zCounter;

        // titlebar
        const tb = document.createElement('div');
        tb.className = 'win7-titlebar';

        const dots = document.createElement('div');
        dots.className = 'win7-dots';
        ['close', 'minimize', 'maximize'].forEach(type => {
            const dot = document.createElement('span');
            dot.className = `dot dot-${type}`;
            dot.dataset.action = type;
            dots.appendChild(dot);
        });

        const titleIcon = document.createElement('img');
        titleIcon.className = 'win7-titlebar-icon';
        titleIcon.src = opts.icon || './data/icons/LOGO URL.png';
        titleIcon.alt = '';

        const titleText = document.createElement('span');
        titleText.className = 'win7-titlebar-text';
        titleText.textContent = opts.title || '';

        tb.appendChild(dots);
        tb.appendChild(titleIcon);
        tb.appendChild(titleText);

        // content
        const content = document.createElement('div');
        content.className = 'win7-content retro-inset';

        // statusbar
        const statusbar = document.createElement('div');
        statusbar.className = 'win7-statusbar';
        statusbar.innerHTML = '<span></span>';

        el.appendChild(tb);
        el.appendChild(content);
        el.appendChild(statusbar);

        // resize handles
        ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(dir => {
            const handle = document.createElement('div');
            handle.className = `win7-resize win7-resize-${dir}`;
            handle.dataset.dir = dir;
            el.appendChild(handle);
        });

        document.getElementById('windows-layer').appendChild(el);

        const state = {
            id: opts.id,
            el,
            content,
            statusbar,
            titleText,
            minimized: false,
            maximized: false,
            prevGeo: null,
            onClose: opts.onClose || null
        };
        windows.set(opts.id, state);

        // ---- titlebar drag (mouse + touch) ----
        tb.addEventListener('mousedown', e => {
            if (e.target.closest('.dot')) return;
            startDrag(opts.id, e);
        });
        tb.addEventListener('touchstart', e => {
            if (e.target.closest('.dot')) return;
            startDrag(opts.id, e);
        }, { passive: false });

        tb.addEventListener('dblclick', e => {
            if (e.target.closest('.dot')) return;
            toggleMaximize(opts.id);
        });

        // ---- dot actions ----
        dots.addEventListener('click', e => {
            const dot = e.target.closest('.dot');
            if (!dot) return;
            const action = dot.dataset.action;
            if (action === 'close') closeWindow(opts.id);
            else if (action === 'minimize') minimizeWindow(opts.id);
            else if (action === 'maximize') toggleMaximize(opts.id);
        });

        // ---- focus on any interaction ----
        el.addEventListener('mousedown', () => focusWindow(opts.id));
        el.addEventListener('touchstart', () => focusWindow(opts.id), { passive: true });

        // ---- resize handles (mouse + touch) ----
        el.querySelectorAll('.win7-resize').forEach(handle => {
            handle.addEventListener('mousedown', e => {
                e.stopPropagation();
                startResize(opts.id, e, handle.dataset.dir);
            });
            handle.addEventListener('touchstart', e => {
                e.stopPropagation();
                startResize(opts.id, e, handle.dataset.dir);
            }, { passive: false });
        });

        // populate content
        if (opts.onContent) opts.onContent(content, statusbar);

        focusWindow(opts.id);
        DSM_State.emit('window-created', state);
        return state;
    }

    /* ---- close ---- */

    function closeWindow(id) {
        const win = windows.get(id);
        if (!win) return;
        win.el.style.transition = 'opacity 0.15s, transform 0.15s';
        win.el.style.opacity = '0';
        win.el.style.transform = 'scale(0.95)';
        setTimeout(() => {
            win.el.remove();
            windows.delete(id);
            if (win.onClose) win.onClose();
            DSM_State.emit('window-closed', { id });
        }, 150);
    }

    /* ---- minimize / restore ---- */

    function minimizeWindow(id) {
        const win = windows.get(id);
        if (!win || win.minimized) return;
        win.minimized = true;
        win.el.style.display = 'none';
        DSM_State.emit('window-minimized', { id });
    }

    function restoreWindow(id) {
        const win = windows.get(id);
        if (!win) return;
        if (win.minimized) {
            win.minimized = false;
            win.el.style.display = '';
        }
        focusWindow(id);
        DSM_State.emit('window-restored', { id });
    }

    /* ---- maximize ---- */

    function toggleMaximize(id) {
        const win = windows.get(id);
        if (!win) return;
        if (win.maximized) {
            if (win.prevGeo) {
                win.el.style.left = win.prevGeo.x + 'px';
                win.el.style.top = win.prevGeo.y + 'px';
                win.el.style.width = win.prevGeo.w + 'px';
                win.el.style.height = win.prevGeo.h + 'px';
            }
            win.maximized = false;
            win.el.classList.remove('maximized');
        } else {
            win.prevGeo = {
                x: parseInt(win.el.style.left),
                y: parseInt(win.el.style.top),
                w: parseInt(win.el.style.width),
                h: parseInt(win.el.style.height)
            };
            const b = desktopBounds();
            win.el.style.left = '0px';
            win.el.style.top = '0px';
            win.el.style.width = b.w + 'px';
            win.el.style.height = b.h + 'px';
            win.maximized = true;
            win.el.classList.add('maximized');
        }
        focusWindow(id);
    }

    /* ---- focus ---- */

    function focusWindow(id) {
        const win = windows.get(id);
        if (!win) return;
        windows.forEach(w => w.el.classList.add('inactive'));
        win.el.classList.remove('inactive');
        win.el.style.zIndex = ++zCounter;
        DSM_State.emit('window-focused', { id });
    }

    /* ---- drag (mouse + touch) ---- */

    function startDrag(id, e) {
        const win = windows.get(id);
        if (!win || win.maximized) return;
        e.preventDefault();
        focusWindow(id);

        const start = pointerXY(e);
        const origX = parseInt(win.el.style.left);
        const origY = parseInt(win.el.style.top);

        function onMove(ev) {
            const pt = pointerXY(ev);
            const dx = pt.x - start.x;
            const dy = pt.y - start.y;
            const b = desktopBounds();
            win.el.style.left = clamp(origX + dx, -win.el.offsetWidth + 80, b.w - 80) + 'px';
            win.el.style.top = clamp(origY + dy, 0, b.h - 30) + 'px';
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('touchend', onUp);
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onUp);
    }

    /* ---- resize (mouse + touch) ---- */

    function startResize(id, e, dir) {
        const win = windows.get(id);
        if (!win || win.maximized) return;
        e.preventDefault();
        focusWindow(id);

        const start = pointerXY(e);
        const origRect = {
            x: parseInt(win.el.style.left),
            y: parseInt(win.el.style.top),
            w: parseInt(win.el.style.width),
            h: parseInt(win.el.style.height)
        };

        function onMove(ev) {
            const pt = pointerXY(ev);
            const dx = pt.x - start.x;
            const dy = pt.y - start.y;
            let { x, y, w, h } = origRect;

            if (dir.includes('e')) w = Math.max(MIN_W, w + dx);
            if (dir.includes('s')) h = Math.max(MIN_H, h + dy);
            if (dir.includes('w')) {
                const newW = Math.max(MIN_W, w - dx);
                x = x + (w - newW);
                w = newW;
            }
            if (dir.includes('n')) {
                const newH = Math.max(MIN_H, h - dy);
                y = y + (h - newH);
                h = newH;
            }

            win.el.style.left = x + 'px';
            win.el.style.top = y + 'px';
            win.el.style.width = w + 'px';
            win.el.style.height = h + 'px';
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('touchend', onUp);
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onUp);
    }

    /* ---- statusbar helper ---- */

    /** Set statusbar text for a window by id */
    function setStatus(id, text) {
        const win = windows.get(id);
        if (!win) return;
        const span = win.statusbar.querySelector('span');
        if (span) span.textContent = text;
    }

    /* ---- public API ---- */

    window.WM = {
        createWindow,
        closeWindow,
        minimizeWindow,
        restoreWindow,
        toggleMaximize,
        focusWindow,
        setStatus,
        getWindow: id => windows.get(id),
        getAllWindows: () => windows,
        desktopBounds,
        resetCascade() { cascadeIndex = 0; }
    };
})();
