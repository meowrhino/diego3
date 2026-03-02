/* ============================================================
   WINDOW CONTENT: Details
   Shows text, audio, gallery, credits for a project.
   All visual styles live in window-content.css.
   ============================================================ */
(function () {

    function openDetailsWindow(project, x, y, w, h) {
        const title = DSM_SHARED.getProjectTitle(project);

        return WM.createWindow({
            id: project.slug + '-details',
            title: title + ' — info',
            icon: DSM_SHARED.getProjectIcon(project),
            x, y,
            width: w,
            height: h,
            onContent(content, statusbar) {
                populateDetails(content, statusbar, project);
            }
        });
    }

    /* ---- main renderer ---- */

    function populateDetails(container, statusbar, project) {
        container.classList.add('detail-container');

        const lang = DSM_SHARED.languageCodeToHtml(DSM_State.lang);

        // title
        const h1 = document.createElement('h1');
        h1.className = 'detail-title';
        h1.textContent = DSM_SHARED.getProjectTitle(project);
        container.appendChild(h1);

        // texto 1
        renderTextBlock(container, project, 'texto1', lang);

        // audio
        if (project.audio && project.audio.length > 0) {
            const section = createSection('audio');
            project.audio.forEach((audioFile, index) => {
                const item = document.createElement('div');
                item.className = 'detail-audio-item';

                const icon = document.createElement('span');
                icon.className = 'detail-audio-icon';
                icon.textContent = '\u25B6';

                const name = document.createElement('span');
                name.className = 'detail-audio-name';
                name.textContent = audioFile.replace(/\.(wav|mp3)$/i, '');

                item.appendChild(icon);
                item.appendChild(name);

                item.addEventListener('click', () => {
                    const playlist = project.audio.map(f => ({
                        file: f,
                        title: f.replace(/\.(wav|mp3)$/i, ''),
                        project: DSM_SHARED.getProjectTitle(project)
                    }));
                    if (window.DSM_Player) {
                        DSM_Player.loadPlaylist(playlist, project.slug, index);
                    }
                });
                section.appendChild(item);
            });
            container.appendChild(section);
        }

        // texto 2
        renderTextBlock(container, project, 'texto2', lang);

        // gallery
        if (project.galeria && project.galeria.length > 0) {
            const section = createSection('galeria');
            const grid = document.createElement('div');
            grid.className = 'detail-gallery-grid';
            project.galeria.forEach(imgName => {
                let imgPath = `./data/projects/${project.slug}/${imgName}`;
                if (!imgName.match(/\.(jpg|jpeg|png|gif|webp)$/i)) imgPath += '.jpg';

                const img = document.createElement('img');
                img.src = imgPath;
                img.alt = imgName;
                img.loading = 'lazy';
                img.className = 'detail-gallery-img';
                img.onerror = () => {
                    if (imgPath.endsWith('.jpg')) img.src = imgPath.replace('.jpg', '.png');
                };
                grid.appendChild(img);
            });
            section.appendChild(grid);
            container.appendChild(section);
        }

        // credits
        const creditos = DSM_SHARED.loc(project, 'creditos', lang);
        if (creditos && creditos.length > 0) {
            const section = createSection('creditos');
            creditos.forEach(c => {
                const p = document.createElement('p');
                p.className = 'detail-credit';
                p.textContent = c;
                section.appendChild(p);
            });
            container.appendChild(section);
        }

        // statusbar
        WM.setStatus(project.slug + '-details',
            `${countElements(project)} — ${project.tipo}`);
    }

    /* ---- helpers ---- */

    /** Render a localized text array (texto1, texto2, etc.) into a section */
    function renderTextBlock(container, project, field, lang) {
        const lines = DSM_SHARED.loc(project, field, lang);
        if (!lines || lines.length === 0) return;

        const section = createSection();
        section.classList.add('detail-text');
        lines.forEach(t => {
            const p = document.createElement('p');
            p.textContent = t;
            section.appendChild(p);
        });
        container.appendChild(section);
    }

    function createSection(label) {
        const section = document.createElement('div');
        section.className = 'detail-section';
        if (label) {
            const h2 = document.createElement('h2');
            h2.className = 'detail-section-label';
            h2.textContent = label;
            section.appendChild(h2);
        }
        return section;
    }

    function countElements(project) {
        let count = 0;
        if (project.audio) count += project.audio.length;
        if (project.galeria) count += project.galeria.length;
        return `${count} elemento${count !== 1 ? 's' : ''}`;
    }

    window.WindowDetails = { openDetailsWindow };
})();
