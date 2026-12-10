/* Pre-registration discovery (discover.html): a new student from the bKash Learning Center browses
   Shikho's animated lessons and courses before making a profile. One class filter drives both
   sections. A lesson opens its player (lesson.html); a course or the sticky CTA opens the existing
   registration page.
   Class: ?class=6..10 (as if bKash passed it), else the one from earlier this visit, else SSC.
   Lessons play on lesson.html, whose end card and CTA lead to registration. */
(() => {
  const main = document.querySelector('[data-discover]');
  if (!main) return;
  const { esc, bn } = window.ShikhoSheet;
  const KEY = 'shikho-discover';
  // Class 6 up to HSC, in school order. SSC gathers class 9 and 10's SSC lessons and courses. Registration (signup.js)
  // takes class 6-10 only, so SSC and HSC are never passed to it (an SSC course still carries its own class 9 or 10).
  const CLASSES = ['6', '7', '8', '9', '10', 'ssc', 'hsc'];
  const DEFAULT = 'ssc'; // the first visit opens on SSC, which has lessons and the most courses
  const REG = ['6', '7', '8', '9', '10'];
  const FIRST = 4; // lessons shown before "সব লেসন দেখো"

  // ---------- Content ----------
  // Animated lessons from the shikho.com homepage (data/animated-lessons.json). They are tagged SSC or
  // HSC there: SSC covers class 9, 10 and the SSC chip, HSC the HSC chip.
  // Classes 6-8 have none on the website yet, so their section is hidden; add them to the JSON (with level 'c6'..'c8') when they exist.
  const LEVEL = { ssc: { label: 'SSC', classes: ['9', '10', 'ssc'] }, hsc: { label: 'HSC', classes: ['hsc'] }, c6: { label: 'ক্লাস ৬', classes: ['6'] }, c7: { label: 'ক্লাস ৭', classes: ['7'] }, c8: { label: 'ক্লাস ৮', classes: ['8'] } };
  const LESSONS = (window.SHIKHO_ANIMATED_LESSONS || []).filter((l) => LEVEL[l.level]);
  const lessonsFor = (cls) => (cls === EMPTY_EXAMPLE ? [] : LESSONS.filter((l) => LEVEL[l.level].classes.includes(cls)));

  // Courses per class from shikho.com (on-sale, website order: data/courses-by-class.json via build.py).
  const COURSES = { ...(window.SHIKHO_CLASS_COURSES || {}) };
  // Prototype example of the empty state: ক্লাস ৭ is shown with no lessons and no courses (its real courses stay in
  // data/courses-by-class.json). Set to null to show class 7's courses again.
  const EMPTY_EXAMPLE = '7';
  if (EMPTY_EXAMPLE) COURSES[EMPTY_EXAMPLE] = [];

  // ---------- State (kept for this visit so coming back from registration resumes) ----------
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (err) { /* storage blocked */ }
  const fromUrl = new URLSearchParams(location.search).get('class');
  const st = {
    cls: CLASSES.includes(fromUrl) ? fromUrl : CLASSES.includes(saved.cls) ? saved.cls : DEFAULT,
    more: false,
  };
  if ((saved.cls || '') === st.cls) st.more = !!saved.more;
  const save = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ cls: st.cls, more: st.more, scroll: Math.round(scrollY) })); } catch (err) { /* this page only */ }
  };

  // Registration link. A course carries its own class, and for class 9/10 its group and SSC batch.
  // A lesson passes the class picked here on to its player, whose registration links carry it.
  const signupHref = (c = {}) => {
    const q = new URLSearchParams();
    const cls = c.cls || st.cls;
    if (REG.includes(cls)) q.set('class', cls);
    const nineTen = c.cls === '9' || c.cls === '10'; // registration asks group + batch only for 9/10
    if (nineTen && c.group) q.set('group', c.group);
    if (nineTen && c.year) q.set('batch', c.year);
    return q.size ? `signup.html?${q}` : 'signup.html';
  };
  const label = (c) => ({ ssc: 'SSC', hsc: 'HSC' }[c] || `ক্লাস ${bn(c)}`);
  const PLAY = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="#fff"><path d="M3.5 2.2v9.6L11.6 7 3.5 2.2Z"/></svg>';

  // ---------- Class filter ----------
  const chipsBox = main.querySelector('[data-dc-classes]');
  function renderClasses() {
    chipsBox.innerHTML = CLASSES.map((c) => {
      const on = c === st.cls;
      return `<button type="button" class="chip${on ? ' is-active' : ''}" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-dc-class="${c}">${label(c)}</button>`;
    }).join('');
  }
  function pickClass(c) {
    if (c === st.cls) return;
    st.cls = c;
    st.more = false;
    renderClasses();
    renderLessons();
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
    const now = chipsBox.querySelector(`[data-dc-class="${to.dataset.dcClass}"]`);
    now.focus();
    now.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  // ---------- Animated lessons (two-column grid, first four, then "সব লেসন দেখো") ----------
  const grid = main.querySelector('[data-dc-lessons]');
  const lessonsSec = main.querySelector('[data-dc-lessons-sec]');
  const moreBtn = main.querySelector('[data-dc-more]');
  function renderLessons() {
    const all = lessonsFor(st.cls);
    const shown = st.more ? all : all.slice(0, FIRST);
    grid.innerHTML = shown.map((l) => `
      <a class="video-card dc-lesson" href="lesson.html?id=${encodeURIComponent(l.youtube)}${st.cls ? `&class=${st.cls}` : ''}" data-dc-leave>
        <span class="video-thumb">
          <img src="${esc(l.thumb)}" alt="" width="640" height="360" loading="lazy">
          ${l.duration ? `<span class="video-duration">${esc(l.duration)}</span>` : ''}
          <span class="video-play">${PLAY}</span>
        </span>
        <span class="video-body">
          <span class="dc-lesson-meta"><span>${esc(l.subject)}</span><i aria-hidden="true"></i><span>${LEVEL[l.level].label}</span></span>
          <span class="video-title">${esc(l.title)}</span>
        </span>
      </a>`).join('');
    lessonsSec.hidden = !all.length; // a class with no animated lessons shows its courses only
    moreBtn.hidden = st.more || all.length <= FIRST;
  }
  moreBtn.addEventListener('click', () => {
    st.more = true;
    renderLessons();
    grid.querySelectorAll('.dc-lesson')[FIRST]?.focus({ preventScroll: true }); // keyboard lands on the first new lesson
    save();
  });

  // ---------- Courses ----------
  const emptyBox = main.querySelector('[data-dc-empty]');
  function renderCourses() {
    const list = COURSES[st.cls] || [];
    main.querySelector('[data-dc-courses-sec]').hidden = !list.length;
    // a class with neither lessons nor courses: one empty state in their place
    emptyBox.hidden = !!(list.length || lessonsFor(st.cls).length);
    if (!emptyBox.hidden) emptyBox.querySelector('[data-dc-empty-title]').textContent = `${label(st.cls)}-এর অ্যানিমেটেড লেসন আর কোর্স আসছে শিগগিরই!`;
    main.querySelector('[data-dc-courses]').innerHTML = list.map((c) => `
      <a class="dc-course" href="${esc(signupHref(c))}" data-dc-signup>
        <img src="${c.thumb}" alt="" width="112" height="63" loading="lazy">
        <span class="dc-course-body"><span class="dc-course-title">${esc(c.title)}</span><span class="dc-course-meta">${esc(c.meta)}</span></span>
        <svg class="dc-course-end" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
      </a>`).join('');
  }
  // The sticky CTA stays a plain signup.html: the student picks their class on registration.

  // ---------- Leaving and coming back ----------
  main.addEventListener('click', (e) => { if (e.target.closest('[data-dc-signup], [data-dc-leave]')) save(); });
  addEventListener('pagehide', save);

  renderClasses();
  renderLessons();
  renderCourses();
  requestAnimationFrame(() => chipsBox.querySelector('.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  if (saved.scroll && (saved.cls || '') === st.cls) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    requestAnimationFrame(() => scrollTo({ top: saved.scroll, behavior: 'instant' }));
  }
})();
