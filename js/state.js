/* ============================================================
   GLOBAL STATE MANAGER
   Centralized state for the SPA — replaces URL-param navigation.
   Persists mode + lang in the URL hash and localStorage.

   Events emitted:
     mode-change      (mode: string)     — after mode switches
     lang-change      (code: string)     — after language switches
     open-project     (project: object)  — request to open a project
     toggle-start-menu ()                — toggle start menu visibility
     window-created   (state: object)    — WM created a window
     window-closed    ({ id })           — WM closed a window
     window-minimized ({ id })           — WM minimized a window
     window-restored  ({ id })           — WM restored a window
     window-focused   ({ id })           — WM focused a window
   ============================================================ */
(function () {
    const listeners = {};

    const State = {
        mode: 'portfolio',
        lang: 'ES',
        appData: null,

        /* ---- event bus ---- */

        on(event, cb) {
            (listeners[event] || (listeners[event] = [])).push(cb);
        },

        emit(event, data) {
            (listeners[event] || []).forEach(cb => cb(data));
        },

        /* ---- mode ---- */

        setMode(mode) {
            if (!DSM_SHARED.VALID_MODES.has(mode) || mode === State.mode) return;
            State.mode = mode;
            document.body.classList.toggle('mode-personal', mode === 'personal');
            State._syncHash();
            State.emit('mode-change', mode);
        },

        /* ---- language ---- */

        setLang(code) {
            const normalized = DSM_SHARED.normalizeLanguageCode(code);
            if (!normalized || normalized === State.lang) return;
            State.lang = normalized;
            document.documentElement.lang = DSM_SHARED.languageCodeToHtml(normalized);
            localStorage.setItem('dsm_lang', normalized);
            State._syncHash();
            State.emit('lang-change', normalized);
        },

        cycleLang() {
            const langs = DSM_SHARED.LANGS;
            const idx = langs.indexOf(State.lang);
            State.setLang(langs[(idx + 1) % langs.length]);
        },

        /* ---- hash sync ---- */

        _syncHash() {
            const parts = [`mode=${State.mode}`, `lang=${State.lang}`];
            history.replaceState(null, '', '#' + parts.join('&'));
        },

        /* ---- init from hash / localStorage ---- */

        initFromHash() {
            const hash = window.location.hash.replace('#', '');
            const params = new URLSearchParams(hash);

            const mode = DSM_SHARED.normalizeMode(params.get('mode'));
            if (mode) State.mode = mode;

            const lang = DSM_SHARED.normalizeLanguageCode(
                params.get('lang') || localStorage.getItem('dsm_lang')
            );
            if (lang) State.lang = lang;

            document.body.classList.toggle('mode-personal', State.mode === 'personal');
            document.documentElement.lang = DSM_SHARED.languageCodeToHtml(State.lang);
            State._syncHash();
        },

        /* ---- helpers ---- */

        getModeData() {
            if (!State.appData) return null;
            return State.appData.modes && State.appData.modes[State.mode];
        },

        getVisibleProjects() {
            if (!State.appData) return [];
            const modeData = State.getModeData();
            const categories = (modeData && modeData.categories) || [];
            return State.appData.projects.filter(
                p => categories.includes(p.tipo) && p.visible !== false
            );
        }
    };

    window.DSM_State = State;
})();
