/* ============================================================
   DESKTOP: wallpaper + project icons
   ============================================================ */
(function () {
    let selectedSlug = null;
    let lastClickTime = 0;
    let lastClickSlug = null;
    let initialized = false;

    function init() {
        if (initialized) return;
        initialized = true;

        // click on empty desktop = deselect (bound once, not per render)
        document.getElementById('desktop').addEventListener('mousedown', e => {
            if (e.target.id === 'desktop') deselectAll();
        });

        DSM_State.on('mode-change', render);
        render();
    }

    function render() {
        renderWallpaper();
        renderIcons();
    }

    function renderWallpaper() {
        const wp = document.getElementById('wallpaper');
        const modeData = DSM_State.getModeData();
        if (modeData && modeData.background) {
            wp.style.backgroundImage = `url('./data/backgrounds/${modeData.background}')`;
        } else {
            wp.style.backgroundImage = '';
        }
    }

    function renderIcons() {
        const desktop = document.getElementById('desktop');
        desktop.innerHTML = '';
        selectedSlug = null;

        const projects = DSM_State.getVisibleProjects();

        projects.forEach((project, i) => {
            const icon = document.createElement('div');
            icon.className = 'desktop-icon';
            icon.dataset.slug = project.slug;

            const img = document.createElement('img');
            img.className = 'desktop-icon-img';
            img.src = DSM_SHARED.getProjectIcon(project);
            img.alt = project.tipo;

            const label = document.createElement('span');
            label.className = 'desktop-icon-label';
            label.textContent = DSM_SHARED.getProjectTitle(project);

            icon.appendChild(img);
            icon.appendChild(label);

            // staggered entrance animation
            icon.style.animationDelay = (i * 0.04) + 's';

            icon.addEventListener('mousedown', e => {
                e.stopPropagation();
                const now = Date.now();
                const isDoubleClick = (lastClickSlug === project.slug && now - lastClickTime < 400);
                lastClickTime = now;
                lastClickSlug = project.slug;

                if (isDoubleClick) {
                    DSM_State.emit('open-project', project);
                } else {
                    selectIcon(project.slug);
                }
            });

            desktop.appendChild(icon);
        });
    }

    function selectIcon(slug) {
        deselectAll();
        selectedSlug = slug;
        const icon = document.querySelector(`.desktop-icon[data-slug="${slug}"]`);
        if (icon) icon.classList.add('selected');
    }

    function deselectAll() {
        selectedSlug = null;
        document.querySelectorAll('.desktop-icon.selected').forEach(el => el.classList.remove('selected'));
    }

    window.Desktop = { init, render };
})();
