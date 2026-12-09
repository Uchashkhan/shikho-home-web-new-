/* Pre-registration lesson player (lesson.html?id=<YouTube id>[&class=6..10]), opened from an animated lesson
   on discover.html. Plays the real lesson (the YouTube video shikho.com links it to) after a tap, never on
   its own. When it ends, an end card offers registration or a replay. Below: the lesson's details, the
   class's other animated lessons and the sticky registration CTA. Back returns to discovery, which restores
   its class filter and scroll. */
(() => {
  const main = document.querySelector('[data-lesson]');
  const ALL = window.SHIKHO_ANIMATED_LESSONS || [];
  if (!main || !ALL.length) return;
  const { esc } = window.ShikhoSheet;
  const toast = (m) => window.ShikhoToast?.(m);

  // Same levels as discover.js: SSC lessons belong to class 9, 10 and the SSC chip, HSC lessons to the HSC chip.
  const LEVEL = { ssc: { label: 'SSC', classes: ['9', '10', 'ssc'] }, hsc: { label: 'HSC', classes: ['hsc'] }, c6: { label: 'ক্লাস ৬', classes: ['6'] }, c7: { label: 'ক্লাস ৭', classes: ['7'] }, c8: { label: 'ক্লাস ৮', classes: ['8'] } };
  const LESSONS = ALL.filter((l) => LEVEL[l.level]);
  const q = new URLSearchParams(location.search);
  const REG = ['6', '7', '8', '9', '10']; // the classes registration (signup.js) takes; SSC and HSC are never passed to it
  const cls = [...REG, 'ssc', 'hsc'].includes(q.get('class')) ? q.get('class') : '';
  const lesson = LESSONS.find((l) => l.youtube === q.get('id'));
  if (!lesson) { location.replace('discover.html'); return; }
  document.title = `${lesson.title} | Shikho`;

  const BN = '০১২৩৪৫৬৭৮৯';
  const bnDigits = (s) => String(s).replace(/\d/g, (d) => BN[d]);
  const signupHref = REG.includes(cls) ? `signup.html?class=${cls}` : 'signup.html'; // the class picked on discovery, as its lessons do
  const PLAY = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>';
  const REPLAY = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- Player: poster until tapped, then the YouTube player (IFrame API, to know when it ends) ----------
  const box = main.querySelector('[data-ls-player]');
  box.innerHTML = `
    <div class="ls-frame" data-ls-frame>
      <img class="ls-poster" src="${esc(lesson.thumb)}" alt="" width="640" height="360">
      <button type="button" class="ls-play" data-ls-play aria-label="লেসনটি চালাও: ${esc(lesson.title)}">${PLAY}</button>
      ${lesson.duration ? `<span class="video-duration ls-duration">${esc(lesson.duration)}</span>` : ''}
      <div class="ls-end" data-ls-end hidden>
        <p class="ls-end-h">এভাবেই শিখতে থাকো শিখোর সাথে</p>
        <a class="btn-primary ls-end-cta" href="${signupHref}">আরও লেসন দেখো</a>
        <button type="button" class="ls-end-replay" data-ls-replay>${REPLAY}আবার দেখো</button>
      </div>
    </div>`;
  const frame = box.querySelector('[data-ls-frame]');
  const endCard = box.querySelector('[data-ls-end]');
  let yt = null;

  function loadApi() {
    if (window.YT?.Player) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = reject;
      document.head.append(s);
      setTimeout(() => (window.YT?.Player ? resolve() : reject(new Error('timeout'))), 10000);
    });
  }
  function failed() {
    frame.classList.remove('is-loading');
    toast('লেসনটি এখন চালানো যাচ্ছে না, ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো');
  }
  async function play() {
    if (yt) { endCard.hidden = true; yt.seekTo(0, true); yt.playVideo(); return; }
    frame.classList.add('is-loading');
    try { await loadApi(); } catch (err) { failed(); return; }
    const slot = document.createElement('div');
    frame.append(slot);
    yt = new window.YT.Player(slot, {
      videoId: lesson.youtube,
      host: 'https://www.youtube-nocookie.com',
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, hl: 'bn' },
      events: {
        onReady: (e) => { frame.classList.remove('is-loading'); frame.classList.add('is-playing'); e.target.playVideo(); },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.ENDED) {
            endCard.hidden = false;
            endCard.querySelector('.ls-end-cta').focus({ preventScroll: true });
          } else if (e.data === window.YT.PlayerState.PLAYING) endCard.hidden = true;
        },
        onError: failed,
      },
    });
  }
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-ls-play]')) play();
    if (e.target.closest('[data-ls-replay]')) play();
  });
  addEventListener('pagehide', () => { try { yt?.pauseVideo(); } catch (err) { /* player gone */ } });

  // ---------- Details ----------
  main.querySelector('[data-ls-info]').innerHTML = `
    <h1>${esc(lesson.title)}</h1>
    <p class="dc-lesson-meta"><span>${esc(lesson.subject)}</span><i aria-hidden="true"></i><span>${LEVEL[lesson.level].label}</span>${lesson.duration ? `<i aria-hidden="true"></i><span>${bnDigits(Math.max(1, Math.round(lesson.duration.split(':').reduce((a, n) => a * 60 + Number(n), 0) / 60)))} মিনিট</span>` : ''}</p>`;

  // ---------- The class's other lessons (a horizontal row of the discovery lesson card) and its courses (the discovery course list) ----------
  const PLAY_S = '<svg aria-hidden="true" width="11" height="11" viewBox="0 0 14 14" fill="#fff"><path d="M3.5 2.2v9.6L11.6 7 3.5 2.2Z"/></svg>';
  const others = LESSONS.filter((l) => l !== lesson && (!cls || LEVEL[l.level].classes.includes(cls)));
  if (others.length) {
    main.querySelector('[data-ls-more]').hidden = false;
    const row = main.querySelector('[data-ls-list]');
    row.innerHTML = others.map((l) => `
      <a class="video-card dc-lesson ls-card" href="lesson.html?id=${encodeURIComponent(l.youtube)}${cls ? `&class=${cls}` : ''}" data-ls-next>
        <span class="video-thumb">
          <img src="${esc(l.thumb)}" alt="" width="640" height="360" loading="lazy">
          ${l.duration ? `<span class="video-duration">${esc(l.duration)}</span>` : ''}
          <span class="video-play">${PLAY_S}</span>
        </span>
        <span class="video-body">
          <span class="dc-lesson-meta"><span>${esc(l.subject)}</span><i aria-hidden="true"></i><span>${LEVEL[l.level].label}</span></span>
          <span class="video-title">${esc(l.title)}</span>
        </span>
      </a>`).join('');
    // one lesson page in history: back always returns to discovery
    row.addEventListener('click', (e) => {
      const a = e.target.closest('[data-ls-next]');
      if (!a) return;
      e.preventDefault();
      location.replace(a.href);
    });
  }

  // Courses for this lesson's class: the class picked on discovery, else the lesson's own level (SSC or HSC).
  // Same data and registration links as discovery.
  const CC = window.SHIKHO_CLASS_COURSES || {};
  const seen = new Set();
  const courses = (CC[cls || LEVEL[lesson.level].classes.at(-1)] || [])
    .filter((c) => !seen.has(c.url) && seen.add(c.url))
    .sort((a, b) => (a.cls ? 0 : 1) - (b.cls ? 0 : 1)); // courses for every class (ক্লাস ৬-১০) after the class's own
  const courseHref = (c) => {
    const p = new URLSearchParams();
    const k = c.cls || cls;
    if (REG.includes(k)) p.set('class', k);
    const nineTen = c.cls === '9' || c.cls === '10'; // registration asks group + batch only for 9/10
    if (nineTen && c.group) p.set('group', c.group);
    if (nineTen && c.year) p.set('batch', c.year);
    return p.size ? `signup.html?${p}` : 'signup.html';
  };
  if (courses.length) {
    main.querySelector('[data-ls-courses]').hidden = false;
    main.querySelector('[data-ls-course-list]').innerHTML = courses.map((c) => `
      <a class="dc-course" href="${esc(courseHref(c))}">
        <img src="${esc(c.thumb)}" alt="" width="112" height="63" loading="lazy">
        <span class="dc-course-body"><span class="dc-course-title">${esc(c.title)}</span><span class="dc-course-meta">${esc(c.meta)}</span></span>
        <svg class="dc-course-end" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
      </a>`).join('');
  }
})();
