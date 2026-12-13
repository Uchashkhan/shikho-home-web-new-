(() => {
  /* Signed-in student: data/user.js in this prototype; ?guest previews signed-out */
  const user = new URLSearchParams(location.search).has('guest') ? null : (window.SHIKHO_USER || null);

  /* App routes. Only the home page is built in this prototype; the others are real app
     routes (verified on app.shikho.dev) but are deliberately not linked to the live site. */
  const ROUTES = {
    home: { path: '/student/home', local: 'index.html' },
    profile: { path: '/student/profile', local: 'profile.html' },
    courses: { path: '/student/courses', local: 'courses.html' },
    ai: { path: 'ai.shikho.com', local: 'ai-chat.html' }, // the শিখো AI tab opens the doubt screen directly
    importantClasses: { path: '/student/videos/PopularVideo', local: 'important-classes.html' },
    guidelines: { path: '/student/videos/GuidelineVideo', local: 'guidelines.html' },
    course: { path: '/student/courses/[id]', local: 'course.html' },
    program: { path: '/student/my-courses/[id]?type=academic&phaseId=[id]', local: 'program.html' }, // current quarter's subjects
    programSubject: { path: '/student/my-courses/[id]?type=academic&phaseId=[id]&subId=[id]', local: null },
    quarterSyllabus: { path: '/student/my-courses/[id]?type=academic&phaseId=[id]&showSyllabus=yes', local: null },
    supportGroup: { path: 'facebook.com/groups/1295699510805542', local: null },
    courseOther: { path: '/student/courses/[id]', local: null }, // only one course detail is built
    programDetail: { path: '/student/academic-program/[id]?wp=yes&purchase=1', local: 'program-detail.html' }, // কোর্স tab বিস্তারিত দেখো
    programVideo: { path: null, local: null }, // the program's intro video
    routineDownload: { path: null, local: null }, // live: routine not published yet ("রুটিন শীঘ্রই আসছে")
    terms: { path: '/terms-and-conditions', local: null }, // enrolment drawer agreement links
    refund: { path: '/refund-policy', local: null },
    video: { path: '/student/watch', local: 'watch.html' },
    paymentVideo: { path: null, local: null },
    helpCall: { path: 'tel:', local: null }, // homepage কল করো; the prototype doesn't dial
    aiChat: { path: 'ai.shikho.com/doubt-solving', local: 'ai-chat.html' },
    admission: { path: '/student/profile?selected=2', local: 'profile-info.html?tab=admission' },
    practiceQuiz: { path: null, local: 'quiz.html' }, // build the quiz first (Figma 180:18267), then exam.html
    chapterExam: { path: null, local: 'exam.html?type=chapter' }, // same test journey, opened from the routine
    modelTest: { path: null, local: 'exam.html?type=model' }, // the routine's মডেল টেস্ট, same test journey
    routine: { path: '/student/routine', local: 'routine.html' },
    calendar: { path: '/student/calendar', local: 'calendar.html' },
    liveClass: { path: '/student/live-class', local: 'live.html' },
    homework: { path: null, local: null },
    reportCard: { path: '/student/report-card', local: null },
    syllabus: { path: '/student/profile?selected=1', local: 'profile-info.html?tab=syllabus' },
    login: { path: null, local: 'signup.html' }, // sign-up / profile setup from the reference
    editProfile: { path: '/student/profile', local: 'profile-info.html' }, // তোমার তথ্য tabs
    logout: { path: null, local: 'discover.html' }, // prototype: forget the saved profile, start again as a new student
  };

  const toast = document.getElementById('proto-toast');
  let toastTimer;
  const notify = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };
  window.ShikhoToast = notify; // used by the journey scripts (watch, exam, AI, sheet)

  document.querySelectorAll('[data-route]').forEach((link) => {
    const route = ROUTES[link.dataset.route];
    if (route?.local && link.tagName === 'A') link.setAttribute('href', route.local);
    else link.dataset.unavailable = '';
  });
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-route]');
    if (!link) return;
    // Destructive actions (log out) ask first, inline
    if (link.dataset.confirm && !link.dataset.confirmed) { e.preventDefault(); askConfirm(link); return; }
    const route = ROUTES[link.dataset.route];
    if (link.dataset.route === 'logout') { try { localStorage.removeItem('shikho-profile'); } catch (err) { /* ignore */ } }
    if (route?.local && link.tagName !== 'A') { e.preventDefault(); location.href = route.local; return; } // buttons
    if (route?.local && !link.hasAttribute('aria-current')) return; // real link: let the browser follow it
    e.preventDefault();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (route?.local) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    else notify('এটি এখনো প্রোটোটাইপে চালু হয়নি');
  });

  const askConfirm = (link) => {
    const row = document.createElement('div');
    row.className = 'confirm-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', link.dataset.confirm);
    row.innerHTML = `<p>${link.dataset.confirm}</p><div class="confirm-actions">
      <button type="button" class="btn-secondary btn-sm" data-no>না</button>
      <button type="button" class="btn-danger" data-yes>হ্যাঁ, লগ আউট</button></div>`;
    link.hidden = true;
    link.after(row);
    const close = () => { row.remove(); link.hidden = false; };
    row.querySelector('[data-no]').addEventListener('click', () => { close(); link.focus(); });
    row.querySelector('[data-yes]').addEventListener('click', () => {
      close();
      link.dataset.confirmed = '1';
      link.click();
      delete link.dataset.confirmed;
    });
    row.querySelector('[data-no]').focus();
  };

  /* Homepage back arrow: only shown when there is a prototype page to go back to */
  const cameFromHere = document.referrer && new URL(document.referrer).origin === location.origin
    && new URL(document.referrer).pathname !== location.pathname;
  document.querySelectorAll('[data-back-optional]').forEach((a) => { a.hidden = !cameFromHere; });

  /* Inner pages: back goes to the previous page when it was part of this prototype */
  document.querySelectorAll('[data-back]').forEach((a) => a.addEventListener('click', (e) => {
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  }));

  const bnNumber = new Intl.NumberFormat('bn-BD'); // Bangla digits for counts read to screen readers

  /* The chosen subject filter is kept in the URL (?subject=…), so it can be shared and survives reload */
  const subjectParam = new URLSearchParams(location.search).get('subject');
  const setSubjectParam = (subject) => {
    const url = new URL(location.href);
    if (subject) url.searchParams.set('subject', subject); else url.searchParams.delete('subject');
    history.replaceState(null, '', url.toString().replace(/=(?=&|$)/g, ''));
  };

  /* List pages: subject chips filter the cards */
  document.querySelectorAll('.chip-row').forEach((row) => {
    const list = row.parentElement.querySelector('[data-filter-list]');
    const empty = row.parentElement.querySelector('.filter-empty');
    if (!list) return;
    const norm = (s) => (s || '').replace(/ী/g, 'ি').trim(); // ইংরেজী / ইংরেজি
    const apply = (chip) => {
      row.querySelectorAll('[data-filter]').forEach((c) => {
        c.classList.toggle('is-active', c === chip);
        c.setAttribute('aria-pressed', String(c === chip));
      });
      const want = norm(chip.dataset.filter);
      let shown = 0;
      list.querySelectorAll('[data-subject]').forEach((card) => {
        const on = !want || norm(card.dataset.subject) === want;
        card.hidden = !on;
        shown += on;
      });
      if (empty) empty.hidden = shown > 0;
    };
    row.querySelectorAll('[data-filter]').forEach((chip) => chip.addEventListener('click', () => {
      apply(chip);
      setSubjectParam(chip.dataset.filter);
    }));
    const start = subjectParam && [...row.querySelectorAll('[data-filter]')].find((c) => norm(c.dataset.filter) === norm(subjectParam));
    if (start) apply(start);
  });

  /* Simple swipe slider ([data-slider]: [data-slides] scroller + [data-dots]), like the live program
     page's carousels: one dot per snap point (the items whose CSS scroll-snap-align isn't none) */
  document.querySelectorAll('[data-slider]').forEach((root) => {
    const track = root.querySelector('[data-slides]');
    const dotsBox = root.querySelector('[data-dots]');
    if (!track || !dotsBox) return;
    const stops = () => [...track.children].filter((li) => getComputedStyle(li).scrollSnapAlign.trim() !== 'none');
    const offset = (li) => {
      const align = getComputedStyle(li).scrollSnapAlign.trim();
      const left = li.offsetLeft - track.offsetLeft;
      return align.endsWith('center') ? left - (track.clientWidth - li.offsetWidth) / 2 : left;
    };
    const current = (list) => {
      let best = 0, bd = Infinity;
      list.forEach((li, i) => { const d = Math.abs(offset(li) - track.scrollLeft); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const render = () => {
      const list = stops();
      if (dotsBox.children.length !== list.length) {
        dotsBox.innerHTML = list.map((_, i) => `<button type="button" aria-label="${i + 1} নম্বর"></button>`).join('');
        [...dotsBox.children].forEach((b, i) => b.addEventListener('click', () => track.scrollTo({ left: offset(stops()[i]), behavior: 'smooth' })));
        dotsBox.classList.toggle('pd-dots--many', list.length > 8);
      }
      dotsBox.hidden = list.length < 2;
      const at = current(list);
      [...dotsBox.children].forEach((b, i) => b.setAttribute('aria-current', String(i === at)));
    };
    track.addEventListener('scroll', () => requestAnimationFrame(render), { passive: true });
    addEventListener('resize', render);
    render();
  });

  /* Course detail: section tabs follow the scroll position */
  const tabs = [...document.querySelectorAll('.course-tabs a')];
  if (tabs.length && 'IntersectionObserver' in window) {
    const setTab = (id) => tabs.forEach((t) => {
      const on = t.getAttribute('href') === `#${id}`;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    setTab(tabs[0].getAttribute('href').slice(1));
    tabs.forEach((t) => t.addEventListener('click', () => setTab(t.getAttribute('href').slice(1))));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setTab(en.target.id); });
    }, { rootMargin: '-120px 0px -60% 0px' });
    tabs.forEach((t) => { const s = document.querySelector(t.getAttribute('href')); if (s) io.observe(s); });
  }

  /* Prototype free/paid switch: same link, view changes in place and the URL follows */
  const planButtons = document.querySelectorAll('[data-plan-set]');
  const showPlan = (plan) => {
    document.documentElement.dataset.plan = plan;
    try { sessionStorage.setItem('shikho-plan', plan); } catch (err) { /* this page only */ }
    planButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.planSet === plan)));
  };
  planButtons.forEach((b) => b.addEventListener('click', () => {
    if (document.documentElement.dataset.plan === b.dataset.planSet) return;
    // free ↔ paid crossfades like a tab switch
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try { document.startViewTransition({ update: () => showPlan(b.dataset.planSet), types: ['tab'] }); }
      catch (err) { document.startViewTransition(() => showPlan(b.dataset.planSet)); } // older Chrome: no types
    } else showPlan(b.dataset.planSet);
    const url = new URL(location.href);
    url.searchParams.delete('paid');
    url.searchParams.delete('free');
    url.searchParams.set(b.dataset.planSet, '');
    history.replaceState(null, '', url.toString().replace(/=(?=&|$)/g, ''));
    window.scrollTo(0, 0);
  }));
  if (planButtons.length) showPlan(document.documentElement.dataset.plan || 'free');

  /* Personalised header and profile */
  const join = (parts) => parts.filter(Boolean).join(' | ');
  const firstLetter = (name) => {
    if (window.Intl?.Segmenter) return new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(name)[Symbol.iterator]().next().value?.segment || '';
    return [...name][0] || '';
  };
  document.querySelectorAll('[data-auth]').forEach((el) => { el.hidden = (el.dataset.auth === 'in') !== !!user; });
  if (user) {
    const name = (user.name || '').trim();
    // Missing values are hidden, or shown as a muted fallback where the element has one
    const fill = (key, text) => document.querySelectorAll(`[data-user="${key}"]`).forEach((el) => {
      const fallback = el.dataset.fallback;
      el.textContent = text || fallback || '';
      el.title = text || '';
      el.hidden = !text && !fallback;
      el.classList.toggle('is-missing', !text && !!fallback);
    });
    fill('name', name);
    fill('class-line', join([user.className, user.group]));
    fill('details', join([user.className, user.group, user.exam]));
    fill('class', user.className || '');
    fill('group', user.group || '');
    fill('exam', user.exam || '');
    fill('institution', user.institution || '');
    document.querySelectorAll('[data-user="avatar"]').forEach((el) => {
      if (user.avatarUrl) {
        const img = new Image();
        img.src = user.avatarUrl;
        img.alt = '';
        img.className = 'size-full object-cover';
        el.replaceChildren(img);
      } else if (name) {
        el.textContent = firstLetter(name); // otherwise keep the default person icon
      }
    });
  }

  const leftOf = (el) => {
    if (el.classList.contains('left-0')) return 0;
    const m = el.className.match(/left-\[(-?[\d.]+)px\]/);
    return m ? parseFloat(m[1]) : null;
  };
  const mod = (v, m) => ((v % m) + m) % m;

  /* Card rows & carousels: tracks of absolutely positioned slides */
  const carousels = new Map();
  const tracks = [...document.querySelectorAll('div[class*="w-["]')].filter((t) => {
    const slides = [...t.children].filter((c) => c.classList.contains('absolute') && leftOf(c) !== null);
    return slides.length > 1 && /w-\[\d{4,}px\]/.test(t.className);
  });

  // Infinite loop like the live slick carousels: slides rotate through the fixed
  // Figma slots; the slide that wraps around jumps off-screen without animating.
  tracks.forEach((track) => {
    const all = [...track.children].filter((c) => leftOf(c) !== null).sort((a, b) => leftOf(a) - leftOf(b));
    const design = all.map(leftOf);
    const designStep = design[1] - design[0];
    let slots = design, own = new Map(all.map((s) => [s, leftOf(s)])), step = designStep;
    // Slides may be narrower than the 412px Figma on small phones (styles.css):
    // space the slots by the slide's rendered width instead of the Figma offsets
    const fit = () => {
      const w = all[0].offsetWidth;
      if (!w) return;
      const k = w / designStep;
      const o = design.find((x) => x + designStep > 0) ?? 0; // first on-screen slot keeps its Figma offset
      slots = design.map((x) => o + (x - o) * k);
      own = new Map(all.map((s, i) => [s, slots[i]]));
      step = w;
      all.forEach((s, i) => { s.style.left = `${slots[i]}px`; });
    };
    fit();
    const viewport = track.parentElement;
    // First slot that shows on screen; slots before it sit off-screen to the left
    // (from the Figma offsets: layout may not be styled yet when this runs)
    const base = Math.max(0, slots.findIndex((x) => x + step > 0));

    // Pagination dots live in the nearest ancestor that also holds "List Item" dots
    let dotsHost = viewport;
    while (dotsHost && !dotsHost.querySelector('[data-name="List Item"].rounded-\\[50px\\], [data-name="List Item"].rounded-\\[10px\\]')) {
      dotsHost = dotsHost.parentElement;
      if (dotsHost?.tagName === 'SECTION') { dotsHost = null; break; }
    }
    const dots = dotsHost ? [...dotsHost.querySelectorAll('[data-name="List Item"]')].filter((d) => d.className.includes('h-[6px]') || d.className.includes('size-[6px]')) : [];
    // Dot colours come from the markup (the wide dot is the active one), so each carousel keeps its own
    // palette: Shikho pink/blue-grey in the free-trial section, Fold elsewhere
    const bgOf = (d) => (d ? [...d.classList].find((c) => /^bg-\[#/.test(c)) : undefined);
    const initialDot = Math.max(0, dots.findIndex((d) => d.classList.contains('w-[12px]')));
    const dotOn = dots[initialDot] && bgOf(dots[initialDot]);
    const dotOff = bgOf(dots.find((d, i) => i !== initialDot)) || dotOn;

    let visible = all, start = 0, index = 0;
    const EASE = 'transform 350ms ease';
    track.style.transition = EASE;
    viewport.style.touchAction = 'pan-y';
    const slotOf = (j, k) => start + mod(j - k, visible.length);
    const looping = () => visible.length >= 3;

    const render = (prev = index, instant = false) => {
      track.style.transform = 'translateX(0px)';
      visible.forEach((s, j) => {
        const from = slotOf(j, prev), to = slotOf(j, index);
        s.style.transition = instant || Math.abs(to - from) > 1 ? 'none' : EASE;
        s.style.transform = `translateX(${slots[to] - own.get(s)}px)`;
      });
      if (!dots.length) return;
      const active = mod(index + initialDot, dots.length);
      dots.forEach((d, i) => {
        const on = i === active;
        d.classList.toggle(dotOn, on);
        d.classList.toggle(dotOff, !on);
        d.classList.toggle('w-[12px]', on);
        d.classList.toggle('h-[6px]', on);
        d.classList.toggle('rounded-[50px]', on);
        d.classList.toggle('size-[6px]', !on);
        d.classList.toggle('rounded-[10px]', !on);
      });
    };
    // Step one slot at a time so only off-screen slides ever wrap
    const go = (target) => {
      const dir = Math.sign(target - index);
      if (!dir || !looping()) return render();
      const tick = () => {
        const prev = index;
        index += dir;
        render(prev);
        if (index !== target) setTimeout(tick, 60);
      };
      tick();
    };

    // Show only some slides (subject filter); null shows all of them again
    const empty = document.createElement('p');
    empty.className = 'filter-empty';
    empty.hidden = true;
    empty.textContent = 'এই বিষয়ের কোনো ক্লাস এখন নেই';
    viewport.after(empty);
    const subjectOf = (s) => s.querySelector('.rounded-\\[1000px\\].p-\\[6px\\] p')?.textContent.trim();
    const filter = (subject) => {
      const list = subject ? all.filter((s) => subjectOf(s) === subject) : all;
      all.forEach((s) => { s.style.display = list.includes(s) ? '' : 'none'; });
      // Keep one matching slide parked off-screen on the left so wrapping stays invisible
      if (list === all) {
        visible = all;
        start = 0;
      } else {
        const lead = Math.min(base, Math.max(0, list.length - 3));
        visible = [...list.slice(list.length - lead), ...list.slice(0, list.length - lead)];
        start = base - lead;
      }
      index = 0;
      viewport.hidden = !list.length;
      empty.hidden = !!list.length;
      if (list.length) render(index, true);
    };
    carousels.set(track, { filter });

    // Dots are keyboard buttons too
    dots.forEach((d, i) => {
      const goTo = () => go(index + (i - mod(index + initialDot, dots.length)));
      d.style.cursor = 'pointer';
      d.setAttribute('role', 'button');
      d.tabIndex = 0;
      d.setAttribute('aria-label', `স্লাইড ${bnNumber.format(i + 1)}`);
      d.addEventListener('click', goTo);
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTo(); } });
    });

    // Keyboard alternative to swiping: arrow keys when the row is focused
    viewport.style.overscrollBehaviorX = 'contain';
    if (looping()) {
      const heading = viewport.closest('section')?.querySelector('h2, [data-name^="Heading"] p')?.textContent.trim();
      viewport.dataset.carousel = '';
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-roledescription', 'ক্যারোসেল');
      if (heading) viewport.setAttribute('aria-label', heading);
      viewport.addEventListener('keydown', (e) => {
        if (e.target !== viewport) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      });
    }

    // Swipe / drag
    let startX = null, dx = 0;
    viewport.addEventListener('pointerdown', (e) => {
      startX = e.clientX; dx = 0;
      track.style.transition = 'none';
    });
    window.addEventListener('pointermove', (e) => {
      if (startX === null) return;
      dx = e.clientX - startX;
      track.style.transform = `translateX(${dx}px)`;
    });
    window.addEventListener('pointerup', () => {
      if (startX === null) return;
      startX = null;
      track.style.transition = EASE;
      if (looping() && Math.abs(dx) > step / 5) go(index + (dx < 0 ? 1 : -1)); else render();
    });
    viewport.addEventListener('click', (e) => { if (Math.abs(dx) > 5) e.preventDefault(); }, true);
    viewport.querySelectorAll('img').forEach((img) => (img.draggable = false));
    render();
    // Tailwind styles arrive after this runs, and the width changes with the screen
    new ResizeObserver(() => { fit(); render(index, true); }).observe(all[0]);
  });

  /* Subject filter chips: scrollable row with a single active chip that filters the cards */
  const CHIP_ACTIVE = { border: 'border-[#E2136E]', bg: 'bg-[#FEF3F8]', text: 'text-[#E2136E]' };
  const CHIP_IDLE = { border: 'border-[#DDDDDD]', bg: 'bg-white', text: 'text-[#505050]' };

  document.querySelectorAll('.overflow-clip.justify-center.h-\\[40px\\]').forEach((row) => {
    row.classList.replace('justify-center', 'justify-start');
    row.classList.add('h-scroll');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'বিষয় অনুযায়ী ফিল্টার');
    // Figma markup draws chips as <div>s: swap each for a real <button> with the same look and content
    const chips = [...row.children].map((div) => {
      const b = document.createElement('button');
      b.type = 'button';
      for (const a of div.attributes) b.setAttribute(a.name, a.value);
      b.append(...div.childNodes);
      div.replaceWith(b);
      return b;
    });
    const section = row.closest('section');
    const carousel = [...carousels].find(([track]) => section?.contains(track))?.[1];
    const isActive = (chip) => chip.classList.contains(CHIP_ACTIVE.border);
    const setChip = (chip, s) => {
      const from = s === CHIP_ACTIVE ? CHIP_IDLE : CHIP_ACTIVE;
      chip.classList.replace(from.border, s.border);
      chip.querySelector('[aria-hidden]')?.classList.replace(from.bg, s.bg);
      const label = chip.querySelector('p');
      label?.classList.replace(from.text, s.text);
      // active chip in Semi Bold: pink on Bloom reads more clearly at 12px
      label?.classList.toggle('font-semibold', s === CHIP_ACTIVE);
      label?.classList.toggle('font-medium', s !== CHIP_ACTIVE);
      chip.setAttribute('aria-pressed', String(s === CHIP_ACTIVE));
    };
    const label = (chip) => chip.querySelector('p')?.textContent.trim();
    const select = (chip) => {
      chips.forEach((c) => setChip(c, c === chip ? CHIP_ACTIVE : CHIP_IDLE));
      carousel?.filter(chip === chips[0] ? null : label(chip)); // first chip is "সব"
    };
    chips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(isActive(chip)));
      chip.addEventListener('click', () => {
        select(chip);
        setSubjectParam(chip === chips[0] ? null : label(chip));
      });
    });
    chips.forEach((c) => setChip(c, isActive(c) ? CHIP_ACTIVE : CHIP_IDLE)); // apply the weight to the initial chip
    const start = subjectParam && chips.find((c) => label(c) === subjectParam);
    if (start) select(start);
    row.scrollLeft = 0;
  });

  /* Homepage class and guideline cards open the video player (watch.html). Cards are matched
     to data/videos.js by title; a swipe on the carousel is not a tap. */
  const VIDEOS = window.SHIKHO_VIDEOS;
  if (VIDEOS) {
    const norm = (t) => (t || '').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
    [['s02_important', 'important'], ['s03_guideline', 'guideline']].forEach(([section, key]) => {
      const titles = VIDEOS[key].videos.map((v) => norm(v.title));
      const seen = new Set();
      document.querySelectorAll(`[data-section="${section}"] [data-name="Container:transform"] > div > div`).forEach((card) => {
        const i = titles.indexOf(norm(card.querySelector('[data-name="Heading 3"]')?.textContent));
        if (i < 0) return;
        const href = `watch.html?list=${key}&v=${i}`;
        card.classList.add('is-tappable');
        card.setAttribute('role', 'link');
        card.setAttribute('aria-label', `${VIDEOS[key].videos[i].title} দেখো`);
        let x0 = 0;
        card.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
        card.addEventListener('click', (e) => { if (Math.abs(e.clientX - x0) < 10) location.href = href; });
        card.addEventListener('keydown', (e) => { if (e.key === 'Enter') location.href = href; });
        // the loop repeats each card; only its first copy is a tab stop
        card.tabIndex = seen.has(i) ? -1 : 0;
        seen.add(i);
      });
    });
  }

  /* তোমার প্রোগ্রাম: days left until the current program ends (the program picked on the profile) */
  document.querySelectorAll('[data-program-days]').forEach((el) => {
    let pick = 0;
    try { pick = Number(localStorage.getItem('shikho-program')) || 0; } catch (err) { /* first program */ }
    const programs = (user && user.programs) || [];
    const p = programs[Math.min(pick, programs.length - 1)];
    if (!p?.ends) return;
    const [y, m, d] = p.ends.split('-').map(Number);
    const now = new Date();
    const days = Math.max(0, Math.ceil((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5));
    el.textContent = `${String(days).replace(/\d/g, (n) => '০১২৩৪৫৬৭৮৯'[n])} দিন!`;
  });

  /* Today's routine: activity tabs filter the cards */
  document.querySelectorAll('[data-routine-list]').forEach((list) => {
    const tabs = [...list.closest('section').querySelectorAll('.routine-tab')];
    const apply = (activity) => {
      let shown = 0;
      list.querySelectorAll('.routine-card').forEach((c) => {
        const on = !activity || c.dataset.activity === activity;
        c.hidden = !on;
        shown += on;
      });
      list.querySelector('.routine-empty').hidden = shown > 0;
    };
    // The tabs scroll sideways when they don't fit: a fade on the side that has more, and the picked tab is scrolled into view
    const wrap = list.closest('section').querySelector('[data-tabs-scroll]');
    const row = wrap?.querySelector('.routine-tabs');
    const edges = () => {
      if (!row) return;
      const max = row.scrollWidth - row.clientWidth;
      wrap.classList.toggle('has-more-start', row.scrollLeft > 2);
      wrap.classList.toggle('has-more-end', row.scrollLeft < max - 2);
    };
    row?.addEventListener('scroll', edges, { passive: true });
    // the arrow on the faded side scrolls the row most of a screen that way
    wrap?.addEventListener('click', (e) => {
      const arrow = e.target.closest('[data-tabs-arrow]');
      if (!arrow) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      row.scrollBy({ left: Number(arrow.dataset.tabsArrow) * row.clientWidth * 0.7, behavior: reduce ? 'auto' : 'smooth' });
    });
    addEventListener('resize', edges);
    edges();
    const pick = (t) => {
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
      apply(t.dataset.activity);
      t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const n = tabs[(i + step + tabs.length) % tabs.length];
        n.focus();
        pick(n);
      });
    });
  });
})();
