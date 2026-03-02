/* ============================================================
   WINDOW CONTENT: Media Viewer
   Shows principal video/images for a project.
   All visual styles live in window-content.css.
   ============================================================ */
(function () {

    /** Video/image file extensions */
    const RE_VIDEO = /\.(mp4|webm|ogg)$/i;
    const RE_IMAGE = /\.(jpg|jpeg|png|gif|webp)$/i;

    function openMediaWindow(project, x, y, w, h) {
        const title = DSM_SHARED.getProjectTitle(project);

        return WM.createWindow({
            id: project.slug + '-media',
            title: title + ' — media',
            icon: DSM_SHARED.getProjectIcon(project),
            x, y,
            width: w,
            height: h,
            onContent(content, statusbar) {
                populateMedia(content, statusbar, project);
            }
        });
    }

    function populateMedia(container, statusbar, project) {
        container.classList.add('media-container');

        const principalFiles = (project.principal || []).filter(Boolean);

        if (principalFiles.length === 0) {
            renderFallback(container, project);
        } else {
            let fileCount = 0;
            principalFiles.forEach(file => {
                const path = `./data/projects/${project.slug}/${file}`;

                if (RE_VIDEO.test(file)) {
                    const video = document.createElement('video');
                    video.src = path;
                    video.controls = true;
                    video.autoplay = false;
                    container.appendChild(video);
                    fileCount++;
                } else if (RE_IMAGE.test(file)) {
                    const img = document.createElement('img');
                    img.src = path;
                    img.alt = DSM_SHARED.getProjectTitle(project);
                    container.appendChild(img);
                    fileCount++;
                }
            });

            WM.setStatus(project.slug + '-media',
                `${fileCount} archivo${fileCount !== 1 ? 's' : ''}`);
        }
    }

    /** Fallback: show first gallery image or "no content" message */
    function renderFallback(container, project) {
        const galleryFiles = project.galeria || [];
        if (galleryFiles.length > 0) {
            const img = document.createElement('img');
            img.className = 'media-fallback-img';
            img.src = `./data/projects/${project.slug}/${galleryFiles[0]}`;
            img.alt = DSM_SHARED.getProjectTitle(project);
            container.appendChild(img);
            WM.setStatus(project.slug + '-media', galleryFiles[0]);
        } else {
            const msg = document.createElement('p');
            msg.className = 'media-empty';
            msg.textContent = 'sin contenido multimedia';
            container.appendChild(msg);
        }
    }

    window.WindowMedia = { openMediaWindow };
})();
