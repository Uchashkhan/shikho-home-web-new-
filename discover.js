/* Pre-registration discovery (discover.html): a new student from the bKash Learning Center watches a
   sample lesson and sees their class's courses before making a profile. Every way forward (course row,
   end-card CTA, sticky CTA) opens the existing registration page with the class carried along.
   Class: ?class=6..10 (as if bKash passed it), else the one from earlier this visit, else none
   (a curated general preview that doesn't claim to be personal).
   Class streams need a login, so playback is simulated with a clock over the poster, like watch.js. */
(() => {
  const main = document.querySelector('[data-discover]');
  const V = window.SHIKHO_VIDEOS;
  if (!main || !V) return;
  const { esc, bn } = window.ShikhoSheet;
  const KEY = 'shikho-discover';
  const CLASSES = ['6', '7', '8', '9', '10'];

  // ---------- Content: featured lessons are mock picks from existing videos ----------
  const find = (list, title) => V[list].videos.find((v) => v.title === title);
  const FEATURED = {
    '': find('guideline', 'পরীক্ষাভীতি কাটাবে কীভাবে?'), // no class known: a guideline video for everyone
    6: find('important', 'কপোতাক্ষ নদ'),
    7: find('important', 'Narration'),
    8: find('important', 'বীজগাণিতিক রাশি পর্ব-১'),
    9: find('important', 'কোষ বিভাজন পর্ব-২'),
    10: find('important', 'বল পর্ব-৫'),
  };
  // Courses per class from shikho.com (on-sale, website order: data/courses-by-class.json via build.py).
  // No class picked: a mix across classes, not presented as personal.
  const CC = window.SHIKHO_CLASS_COURSES || {};
  const bySlug = (cls, slug) => (CC[cls] || []).find((c) => c.url.endsWith(`/${slug}`));
  const COURSES = {
    ...CC,
    '': [bySlug('10', 'ssc-27-science-rev-mt'), bySlug('9', 'ssc-28-science'), bySlug('8', 'c8-ssc-29'),
      bySlug('6', 'spoken-english-c6-c10'), bySlug('6', 'thinkai-learning-module')].filter(Boolean),
  };

  // ---------- State (kept for this visit so coming back from registration resumes) ----------
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (err) { /* storage blocked */ }
  const fromUrl = new URLSearchParams(location.search).get('class');
  const st = {
    cls: CLASSES.includes(fromUrl) ? fromUrl : CLASSES.includes(saved.cls) ? saved.cls : '',
    // the lesson follows the class known on arrival; the chips above the courses only change the courses
    vcls: CLASSES.includes(fromUrl) ? fromUrl : CLASSES.includes(saved.vcls) ? saved.vcls : '',
    t: 0, total: 0, playing: false, muted: false, ended: false, timer: 0,
  };
  const video = () => FEATURED[st.vcls] || FEATURED[''];
  if (saved.vid === video().title && saved.t > 0) st.t = saved.t; // same lesson: resume where they left
  const save = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ cls: st.cls, vcls: st.vcls, vid: video().title, t: st.t, scroll: Math.round(scrollY) })); } catch (err) { /* this page only */ }
  };
  // Registration link. A course row carries its own class, and for class 9/10 its group and SSC batch
  // (from the course data); the end-card CTA carries the class picked on the page.
  const signupHref = (c = {}) => {
    const q = new URLSearchParams();
    const cls = c.cls || st.cls;
    if (cls) q.set('class', cls);
    const nineTen = c.cls === '9' || c.cls === '10'; // registration asks group + batch only for 9/10
    if (nineTen && c.group) q.set('group', c.group);
    if (nineTen && c.year) q.set('batch', c.year);
    return q.size ? `signup.html?${q}` : 'signup.html';
  };

  // ---------- Player (watch.js markup and styles, trimmed to one lesson) ----------
  const ICON = {
    play: '<path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
    back10: '<path d="M12 5V2L7.5 5.5 12 9V6a6 6 0 1 1-6 6H4.5A7.5 7.5 0 1 0 12 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><text x="12" y="15.5" font-size="6.5" font-weight="700" text-anchor="middle" fill="currentColor">10</text>',
    fwd10: '<path d="M12 5V2l4.5 3.5L12 9V6a6 6 0 1 0 6 6h1.5A7.5 7.5 0 1 1 12 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><text x="12" y="15.5" font-size="6.5" font-weight="700" text-anchor="middle" fill="currentColor">10</text>',
    vol: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/><path d="m16 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const icon = (n, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const toSec = (d) => d.split(':').reduce((a, n) => a * 60 + Number(n), 0);
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (s, long) => (long ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`);
  const label = (c) => `ক্লাস ${bn(c)}`;

  const box = main.querySelector('[data-dc-video]');
  function renderVideo() {
    stop();
    const v = video();
    st.total = toSec(v.duration);
    st.t = Math.min(st.t, st.total);
    st.ended = false;
    const long = st.total >= 3600;
    const who = st.vcls ? label(st.vcls) : 'সবার জন্য';
    box.innerHTML = `
      <div class="player dc-player" data-player>
        <img class="pl-poster" src="${v.thumb}" alt="" width="640" height="360">
        <div class="pl-top">
          <button type="button" data-pl="mute" aria-pressed="${st.muted}" aria-label="মিউট">${icon(st.muted ? 'mute' : 'vol')}</button>
        </div>
        <div class="pl-mid">
          <button type="button" data-pl="back10" aria-label="১০ সেকেন্ড পিছনে">${icon('back10', 28)}</button>
          <button type="button" class="pl-play" data-pl="play" aria-label="প্লে">${icon('play', 30)}</button>
          <button type="button" data-pl="fwd10" aria-label="১০ সেকেন্ড সামনে">${icon('fwd10', 28)}</button>
        </div>
        <div class="pl-bottom">
          <span class="pl-cur">${fmt(0, long)}</span>
          <div class="pl-bar" data-pl="seek" role="slider" tabindex="0" aria-label="ভিডিওর অগ্রগতি" aria-valuemin="0" aria-valuemax="${st.total}" aria-valuenow="0"><i></i></div>
          <span>${v.duration}</span>
          <button type="button" data-pl="full" aria-label="ফুলস্ক্রিন">${icon('full', 22)}</button>
        </div>
        <div class="dc-end" data-dc-end hidden>
          <p class="dc-end-h">এভাবেই শিখতে থাকো শিখোর সাথে</p>
          <a class="btn-primary dc-end-cta" href="${signupHref()}" data-dc-signup>আরও ক্লাস দেখো</a>
          <button type="button" class="dc-end-replay" data-pl="replay">${icon('replay', 18)}আবার দেখো</button>
        </div>
      </div>
      <div class="dc-info">
        <h2 id="dc-video-title">${esc(v.title)}</h2>
        <p class="dc-meta"><span>${who}</span>${v.subject ? `<i aria-hidden="true"></i><span>${esc(v.subject)}</span>` : ''}</p>
      </div>`;
    paint();
  }

  function paint() {
    const el = box.querySelector('[data-player]');
    const long = st.total >= 3600;
    el.querySelector('.pl-bar i').style.width = `${st.total ? (st.t / st.total) * 100 : 0}%`;
    el.querySelector('.pl-cur').textContent = fmt(st.t, long);
    const bar = el.querySelector('.pl-bar');
    bar.setAttribute('aria-valuenow', st.t);
    bar.setAttribute('aria-valuetext', fmt(st.t, long));
    const play = el.querySelector('[data-pl="play"]');
    play.innerHTML = icon(st.playing ? 'pause' : 'play', 30);
    play.setAttribute('aria-label', st.playing ? 'পজ' : 'প্লে');
    el.classList.toggle('playing', st.playing);
    el.classList.toggle('dc-done', st.ended);
    el.querySelector('[data-dc-end]').hidden = !st.ended;
    el.querySelectorAll('.pl-top, .pl-mid, .pl-bottom').forEach((x) => { x.inert = st.ended; });
  }
  function stop() { clearInterval(st.timer); st.playing = false; }
  function finish() {
    stop();
    st.ended = true;
    paint();
    box.querySelector('.dc-end-cta').focus({ preventScroll: true });
  }
  function start() {
    st.ended = false;
    if (st.t >= st.total) st.t = 0;
    st.playing = true;
    st.timer = setInterval(() => {
      st.t = Math.min(st.total, st.t + 1);
      if (st.t >= st.total) return finish();
      paint();
    }, 1000);
    paint();
  }
  const seek = (t) => {
    st.t = Math.max(0, Math.min(st.total, Math.round(t)));
    if (st.t >= st.total) return finish();
    st.ended = false;
    paint();
  };

  // ---------- Class chips (under the courses heading) + courses ----------
  const chipsBox = main.querySelector('[data-dc-classes]');
  function renderClasses() {
    chipsBox.innerHTML = CLASSES.map((c) => {
      const on = c === st.cls;
      return `<button type="button" class="chip${on ? ' is-active' : ''}" role="radio" aria-checked="${on}" tabindex="${on || (!st.cls && c === CLASSES[0]) ? 0 : -1}" data-dc-class="${c}">${label(c)}</button>`;
    }).join('');
  }
  function pickClass(c) {
    if (c === st.cls) return;
    st.cls = c;
    renderClasses();
    renderCourses();
    save();
  }
  chipsBox.addEventListener('click', (e) => { const b = e.target.closest('[data-dc-class]'); if (b) pickClass(b.dataset.dcClass); });
  chipsBox.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const all = [...chipsBox.querySelectorAll('[role="radio"]')];
    const i = all.indexOf(document.activeElement) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
    const to = all[(i + all.length) % all.length];
    pickClass(to.dataset.dcClass);
    chipsBox.querySelector(`[data-dc-class="${to.dataset.dcClass}"]`).focus();
  });
  function renderCourses() {
    main.querySelector('[data-dc-courses]').innerHTML = (COURSES[st.cls] || COURSES['']).map((c) => `
      <a class="dc-course" href="${esc(signupHref(c))}" data-dc-signup>
        <img src="${c.thumb}" alt="" width="112" height="63" loading="lazy">
        <span class="dc-course-body"><span class="dc-course-title">${esc(c.title)}</span><span class="dc-course-meta">${esc(c.meta)}</span></span>
        <svg class="dc-course-end" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
      </a>`).join('');
    // the sticky CTA stays a plain signup.html: the student picks their class on registration
    main.querySelectorAll('.dc-end-cta').forEach((a) => { a.href = signupHref(); });
  }
  // ---------- Events ----------
  main.addEventListener('click', (e) => {
    if (e.target.closest('[data-dc-signup]')) { stop(); save(); return; } // link goes on to registration
    const btn = e.target.closest('[data-pl]');
    if (!btn) return;
    const act = btn.dataset.pl;
    if (act === 'play') { if (st.playing) { stop(); paint(); } else start(); }
    if (act === 'replay') { st.t = 0; start(); box.querySelector('[data-pl="play"]').focus({ preventScroll: true }); }
    if (act === 'back10') seek(st.t - 10);
    if (act === 'fwd10') seek(st.t + 10);
    if (act === 'mute') { st.muted = !st.muted; btn.setAttribute('aria-pressed', String(st.muted)); btn.innerHTML = icon(st.muted ? 'mute' : 'vol'); }
    if (act === 'full') {
      const el = box.querySelector('[data-player]');
      if (document.fullscreenElement) document.exitFullscreen?.();
      else el.requestFullscreen?.().catch(() => window.ShikhoToast?.('এই ব্রাউজারে ফুলস্ক্রিন চালু হয়নি'));
    }
    if (act === 'seek') { const r = btn.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * st.total); }
  });
  main.addEventListener('keydown', (e) => {
    if (!e.target.matches('[data-pl="seek"]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); seek(st.t + 10); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); seek(st.t - 10); }
  });
  // Leaving (registration, close, background): pause and remember class, progress and scroll
  addEventListener('pagehide', () => { stop(); save(); if (box.querySelector('[data-player]')) paint(); });
  addEventListener('pageshow', (e) => { if (e.persisted && box.querySelector('[data-player]')) paint(); });

  renderVideo();
  renderClasses();
  renderCourses();
  if (saved.scroll && (saved.cls || '') === st.cls) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    requestAnimationFrame(() => scrollTo({ top: saved.scroll, behavior: 'instant' }));
  }
})();
