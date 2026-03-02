/* ============================================================
   START MENU
   Anchored to bottom-left above the taskbar.
   Sections: mode switch, project list, language, player.
   ============================================================ */
(function () {
    let isOpen = false;

    /** Localized UI labels (module-level constant) */
    const LABELS = {
        es: { mode: 'modo', lang: 'idioma', projects: 'proyectos', player: 'reproductor' },
        en: { mode: 'mode', lang: 'language', projects: 'projects', player: 'player' },
        fr: { mode: 'mode', lang: 'langue', projects: 'projets', player: 'lecteur' }
    };

    function init() {
        DSM_State.on('toggle-start-menu', toggle);
        DSM_State.on('mode-change', () => { if (isOpen) renderBody(); });
        DSM_State.on('lang-change', () => { if (isOpen) renderBody(); });

        document.addEventListener('mousedown', e => {
            if (!isOpen) return;
            const menu = document.getElementById('start-menu');
            const startBtn = document.getElementById('start-button');
            if (menu && !menu.contains(e.target) && startBtn && !startBtn.contains(e.target)) {
                close();
            }
        });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && isOpen) close();
        });
    }

    function toggle() { isOpen ? close() : open(); }

    function open() {
        const menu = document.getElementById('start-menu');
        menu.innerHTML = '';

        // header
        const header = document.createElement('div');
        header.className = 'start-header';

        const headerImg = document.createElement('img');
        headerImg.src = './data/icons/LOGO URL.png';
        headerImg.alt = '';

        const headerTitle = document.createElement('span');
        headerTitle.className = 'start-header-title';
        headerTitle.textContent = DSM_SHARED.SITE_TITLE;

        header.appendChild(headerImg);
        header.appendChild(headerTitle);
        menu.appendChild(header);

        // body
        const body = document.createElement('div');
        body.className = 'start-body';
        body.id = 'start-body';
        menu.appendChild(body);

        renderBody();
        menu.classList.remove('hidden');
        isOpen = true;
    }

    function close() {
        const menu = document.getElementById('start-menu');
        if (menu) menu.classList.add('hidden');
        isOpen = false;
    }

    function renderBody() {
        const body = document.getElementById('start-body');
        if (!body) return;
        body.innerHTML = '';

        const lang = DSM_SHARED.languageCodeToHtml(DSM_State.lang);
        const L = LABELS[lang] || LABELS.es;

        // -- mode section --
        body.appendChild(sectionLabel(L.mode));

        ['portfolio', 'personal'].forEach(mode => {
            const modeData = DSM_State.appData.modes[mode];
            const item = createItem(
                () => { DSM_State.setMode(mode); close(); }
            );
            if (mode === DSM_State.mode) item.classList.add('active-mode');

            const img = document.createElement('img');
            img.src = `./data/icons/${modeData.switchIcon}`;
            img.alt = '';

            const text = document.createElement('span');
            text.className = 'start-item-text';
            text.textContent = mode;

            item.appendChild(img);
            item.appendChild(text);
            body.appendChild(item);
        });

        body.appendChild(separator());

        // -- projects section --
        body.appendChild(sectionLabel(L.projects));

        DSM_State.getVisibleProjects().forEach(project => {
            const item = createItem(
                () => { DSM_State.emit('open-project', project); close(); }
            );

            const img = document.createElement('img');
            img.src = DSM_SHARED.getProjectIcon(project);
            img.alt = '';

            const text = document.createElement('span');
            text.className = 'start-item-text';
            text.textContent = DSM_SHARED.getProjectTitle(project);

            item.appendChild(img);
            item.appendChild(text);
            body.appendChild(item);
        });

        body.appendChild(separator());

        // -- language --
        const langItem = createItem(() => DSM_State.cycleLang());

        const langIcon = document.createElement('span');
        langIcon.className = 'start-item-icon-text';
        langIcon.textContent = DSM_State.lang;

        const langText = document.createElement('span');
        langText.className = 'start-item-text';
        langText.textContent = L.lang;

        langItem.appendChild(langIcon);
        langItem.appendChild(langText);
        body.appendChild(langItem);

        body.appendChild(separator());

        // -- player --
        const playerItem = createItem(() => {
            if (DSM_Player.hasContent()) {
                DSM_Player.show();
            } else {
                const bgm = DSM_State.appData.bgm;
                if (bgm && bgm.file) {
                    DSM_Player.loadBgm(bgm.file, bgm.title, bgm.project);
                }
            }
            close();
        });

        const playerIcon = document.createElement('span');
        playerIcon.className = 'start-item-icon-text';
        playerIcon.textContent = '\u266B';

        const playerText = document.createElement('span');
        playerText.className = 'start-item-text';
        playerText.textContent = L.player;

        playerItem.appendChild(playerIcon);
        playerItem.appendChild(playerText);
        body.appendChild(playerItem);
    }

    /* ---- helpers ---- */

    function createItem(onClick) {
        const btn = document.createElement('button');
        btn.className = 'start-item';
        btn.addEventListener('click', onClick);
        return btn;
    }

    function sectionLabel(text) {
        const el = document.createElement('div');
        el.className = 'start-section-label';
        el.textContent = text;
        return el;
    }

    function separator() {
        const el = document.createElement('div');
        el.className = 'start-separator';
        return el;
    }

    window.StartMenu = { init };
})();
