/* ============================================================
   TASKBAR: bottom bar with start button, window buttons, tray.
   Listens to WM events to keep window buttons in sync.
   ============================================================ */
(function () {
    let clockInterval = null;

    function init() {
        renderTaskbar();
        startClock();

        // keep window buttons in sync with WM state
        const wmEvents = ['window-created', 'window-closed', 'window-minimized',
                          'window-restored', 'window-focused'];
        wmEvents.forEach(ev => DSM_State.on(ev, updateWindowButtons));

        DSM_State.on('lang-change', updateLangIndicator);
    }

    function renderTaskbar() {
        const taskbar = document.getElementById('taskbar');
        taskbar.innerHTML = '';

        // start button
        const startBtn = document.createElement('button');
        startBtn.id = 'start-button';
        startBtn.className = 'taskbar-start retro-outset';
        startBtn.innerHTML = `<img src="./data/icons/LOGO URL.png" alt="" class="start-icon"><span>start</span>`;
        startBtn.addEventListener('click', e => {
            e.stopPropagation();
            DSM_State.emit('toggle-start-menu');
        });
        taskbar.appendChild(startBtn);

        taskbar.appendChild(createSep('taskbar-sep'));

        // window buttons area
        const winBtns = document.createElement('div');
        winBtns.id = 'taskbar-windows';
        winBtns.className = 'taskbar-section';
        taskbar.appendChild(winBtns);

        // spacer
        const spacer = document.createElement('div');
        spacer.style.flex = '1';
        taskbar.appendChild(spacer);

        // system tray
        const tray = document.createElement('div');
        tray.id = 'system-tray';
        tray.className = 'taskbar-section';

        const langBtn = document.createElement('button');
        langBtn.id = 'tray-lang';
        langBtn.className = 'tray-item';
        langBtn.textContent = DSM_State.lang;
        langBtn.addEventListener('click', () => DSM_State.cycleLang());
        tray.appendChild(langBtn);

        tray.appendChild(createSep('tray-sep'));

        const clock = document.createElement('span');
        clock.id = 'tray-clock';
        clock.className = 'tray-item tray-clock';
        tray.appendChild(clock);

        taskbar.appendChild(tray);
    }

    /** Create a separator element (taskbar-sep or tray-sep) */
    function createSep(className) {
        const sep = document.createElement('div');
        sep.className = className;
        return sep;
    }

    function updateWindowButtons() {
        const container = document.getElementById('taskbar-windows');
        if (!container) return;
        container.innerHTML = '';

        WM.getAllWindows().forEach((win, id) => {
            const btn = document.createElement('button');
            btn.className = 'taskbar-win-btn retro-outset';
            if (!win.minimized && !win.el.classList.contains('inactive')) {
                btn.classList.add('active');
            }
            if (win.minimized) {
                btn.classList.add('minimized');
            }

            const icon = document.createElement('img');
            icon.src = win.el.querySelector('.win7-titlebar-icon')?.src || '';
            icon.className = 'taskbar-win-icon';

            const label = document.createElement('span');
            label.textContent = win.titleText.textContent;

            btn.appendChild(icon);
            btn.appendChild(label);

            btn.addEventListener('click', () => {
                if (win.minimized) {
                    WM.restoreWindow(id);
                } else if (!win.el.classList.contains('inactive')) {
                    WM.minimizeWindow(id);
                } else {
                    WM.focusWindow(id);
                }
            });

            container.appendChild(btn);
        });
    }

    function updateLangIndicator() {
        const el = document.getElementById('tray-lang');
        if (el) el.textContent = DSM_State.lang;
    }

    function startClock() {
        function tick() {
            const el = document.getElementById('tray-clock');
            if (!el) return;
            const now = new Date();
            el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        tick();
        // align updates to the start of each minute
        const msToNextMinute = (60 - new Date().getSeconds()) * 1000;
        setTimeout(() => {
            tick();
            clockInterval = setInterval(tick, 60000);
        }, msToNextMinute);
    }

    window.Taskbar = { init };
})();
