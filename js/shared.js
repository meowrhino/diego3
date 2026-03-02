/* ============================================================
   SHARED UTILITIES
   Adapted from diegosanmarcos/shared.js for SPA architecture
   ============================================================ */
(function () {
    const LANG_SUFFIX = { ES: 'es', EN: 'en', FR: 'fr' };
    const VALID_MODES = new Set(['portfolio', 'personal']);
    const SITE_TITLE = 'diego san marcos';

    function normalizeLanguageCode(value) {
        const upper = (value || '').toUpperCase();
        return LANG_SUFFIX[upper] ? upper : null;
    }

    function languageCodeToHtml(code) {
        return LANG_SUFFIX[code] || 'es';
    }

    function normalizeMode(value) {
        return VALID_MODES.has(value) ? value : null;
    }

    function setMetaContent(selector, value) {
        if (!value) return;
        const el = document.querySelector(selector);
        if (el) el.setAttribute('content', value);
    }

    function setCanonicalHref(url) {
        if (!url) return;
        const el = document.getElementById('canonical-url');
        if (el) el.setAttribute('href', url);
    }

    function updateFavicon() {
        let link = document.querySelector("link[rel='icon']");
        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }
        link.type = 'image/png';
        link.href = './data/icons/LOGO URL.png';
    }

    /** Localized field accessor */
    function loc(obj, field, lang) {
        const l = (lang || 'es').toLowerCase();
        return obj[field + '_' + l] ?? obj[field + '_es'] ?? obj[field] ?? [];
    }

    function getProjectTitle(project) {
        return project.titulo_proyecto ?? project.titulo_home ?? project.slug;
    }

    /** Icon path for a project type (about → svg, rest → png) */
    function getProjectIcon(project) {
        const ext = project.tipo === 'about' ? 'svg' : 'png';
        return `./data/icons/${project.tipo}.${ext}`;
    }

    /** Available language codes, derived from LANG_SUFFIX */
    const LANGS = Object.keys(LANG_SUFFIX);

    window.DSM_SHARED = {
        LANG_SUFFIX,
        LANGS,
        VALID_MODES,
        SITE_TITLE,
        normalizeLanguageCode,
        languageCodeToHtml,
        normalizeMode,
        setMetaContent,
        setCanonicalHref,
        updateFavicon,
        loc,
        getProjectTitle,
        getProjectIcon
    };
})();
