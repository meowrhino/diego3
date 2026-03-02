/* ============================================================
   AUDIO PLAYER
   Simplified player for diego3 — opens as a WM window.
   Audio continues playing even when the window is closed.
   All visual styles live in player.css.

   Public API (window.DSM_Player):
     loadPlaylist(list, slug, startIndex) — load tracks and open player
       list: [{ file, title, project }]
       slug: project slug for resolving relative paths
       startIndex: index to start from (default 0)
     loadBgm(file, title, projectName)   — load a single background track
     play() / pause() / toggle()         — playback control
     next() / prev()                     — track navigation
     hasContent()                        — true if playlist is non-empty
     show()                              — open/focus the player window
   ============================================================ */
(function () {
    let audio = null;
    let playlist = [];
    let currentIndex = 0;
    let currentSlug = '';
    const windowId = 'player';
    let isPlaying = false;

    function ensureAudio() {
        if (!audio) {
            audio = new Audio();
            audio.addEventListener('ended', () => next());
            audio.addEventListener('play', () => { isPlaying = true; updateUI(); });
            audio.addEventListener('pause', () => { isPlaying = false; updateUI(); });
            audio.addEventListener('timeupdate', updateProgress);
        }
    }

    function loadPlaylist(list, slug, startIndex) {
        ensureAudio();
        playlist = list;
        currentSlug = slug;
        currentIndex = startIndex || 0;
        loadTrack(currentIndex);
        openPlayerWindow();
    }

    function loadBgm(file, title, projectName) {
        ensureAudio();
        playlist = [{ file, title: title || 'BGM', project: projectName || '' }];
        currentSlug = '';
        currentIndex = 0;
        loadTrack(0);
        openPlayerWindow();
    }

    function loadTrack(index) {
        if (index < 0 || index >= playlist.length) return;
        currentIndex = index;
        const track = playlist[index];

        let src;
        if (track.file.startsWith('./') || track.file.startsWith('/') || track.file.startsWith('http')) {
            src = track.file;
        } else {
            src = `./data/projects/${currentSlug}/${track.file}`;
        }

        audio.src = src;
        audio.play().catch(() => {});
        updateUI();
    }

    function play()   { if (audio) audio.play().catch(() => {}); }
    function pause()  { if (audio) audio.pause(); }
    function toggle() { if (isPlaying) pause(); else play(); }
    function next()   { if (playlist.length) loadTrack((currentIndex + 1) % playlist.length); }
    function prev()   { if (playlist.length) loadTrack((currentIndex - 1 + playlist.length) % playlist.length); }

    function hasContent() { return playlist.length > 0; }
    function show()       { openPlayerWindow(); }

    /* ---- window ---- */

    function openPlayerWindow() {
        const existing = WM.getWindow(windowId);
        if (existing) {
            WM.restoreWindow(windowId);
            WM.focusWindow(windowId);
            updateUI();
            return;
        }

        const b = WM.desktopBounds();
        const w = Math.min(360, b.w - 20);
        const h = Math.min(420, b.h - 40);

        WM.createWindow({
            id: windowId,
            title: 'reproductor',
            icon: './data/icons/LOGO URL.png',
            width: w,
            height: h,
            x: b.w - w - 10,
            y: 10,
            onContent(container) {
                renderPlayerUI(container);
            }
        });

        updateUI();
    }

    /* ---- UI (classes from player.css, no inline styles) ---- */

    function renderPlayerUI(container) {
        container.id = 'player-container';
        container.style.cssText = 'display:flex;flex-direction:column;padding:0;height:100%;';

        container.innerHTML = `
            <div class="player-display retro-inset">
                <div id="player-title" class="player-track-title">\u2014</div>
                <div id="player-project" class="player-track-project">\u2014</div>
            </div>
            <div style="padding:0 12px;">
                <div class="player-progress-row">
                    <span id="player-time-current" class="player-time">0:00</span>
                    <div id="player-progress-track" class="player-progress-track retro-inset">
                        <div id="player-progress-fill" class="player-progress-fill"></div>
                    </div>
                    <span id="player-time-total" class="player-time player-time-total">0:00</span>
                </div>
                <div class="player-controls">
                    <button class="btn retro-outset player-btn player-btn-prev" id="player-prev">\u25C0\u25C0</button>
                    <button class="btn retro-outset player-btn player-btn-toggle" id="player-toggle">\u25B6</button>
                    <button class="btn retro-outset player-btn player-btn-next" id="player-next">\u25B6\u25B6</button>
                </div>
            </div>
            <div class="player-playlist-wrap retro-inset">
                <div id="player-playlist" class="player-playlist"></div>
            </div>
        `;

        // wire controls
        container.querySelector('#player-prev').addEventListener('click', prev);
        container.querySelector('#player-toggle').addEventListener('click', toggle);
        container.querySelector('#player-next').addEventListener('click', next);

        // progress seek
        container.querySelector('#player-progress-track').addEventListener('click', e => {
            if (!audio || !audio.duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = (e.clientX - rect.left) / rect.width;
            audio.currentTime = pct * audio.duration;
        });

        updateUI();
    }

    function updateUI() {
        const titleEl = document.getElementById('player-title');
        const projectEl = document.getElementById('player-project');
        const toggleBtn = document.getElementById('player-toggle');
        const playlistEl = document.getElementById('player-playlist');

        if (!titleEl) return;

        const track = playlist[currentIndex];
        if (track) {
            titleEl.textContent = track.title || track.file;
            projectEl.textContent = track.project || '';
        } else {
            titleEl.textContent = '\u2014';
            projectEl.textContent = '\u2014';
        }

        if (toggleBtn) {
            toggleBtn.textContent = isPlaying ? '\u275A\u275A' : '\u25B6';
        }

        if (playlistEl) {
            playlistEl.innerHTML = '';
            playlist.forEach((item, i) => {
                const row = document.createElement('div');
                row.className = 'player-playlist-item';
                if (i === currentIndex) row.classList.add('active');
                row.textContent = item.title || item.file;
                row.addEventListener('click', () => loadTrack(i));
                playlistEl.appendChild(row);
            });
        }
    }

    function updateProgress() {
        if (!audio) return;
        const cur = document.getElementById('player-time-current');
        const tot = document.getElementById('player-time-total');
        const fill = document.getElementById('player-progress-fill');
        if (!cur) return;

        cur.textContent = fmtTime(audio.currentTime);
        tot.textContent = fmtTime(audio.duration || 0);
        if (audio.duration) {
            fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
        }
    }

    function fmtTime(s) {
        if (!s || isNaN(s)) return '0:00';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return m + ':' + (sec < 10 ? '0' : '') + sec;
    }

    window.DSM_Player = {
        loadPlaylist,
        loadBgm,
        play,
        pause,
        toggle,
        next,
        prev,
        hasContent,
        show
    };
})();
