/* Course engine: routing, progress tracking, lesson/quiz/exam/certificate views. */
(function () {
  const { h } = DME.util;
  const MODULES = DME.modules;
  const PASS = 0.8;
  const EXAM_SIZE = 20;
  const app = document.getElementById('app');

  /* ---------- Progress store (per-browser) ---------- */
  const store = {
    key: 'dme-fundamentals-progress-v1',
    data: { lessons: {}, quizzes: {}, exam: null, name: '' },
    load() {
      try { const raw = localStorage.getItem(this.key); if (raw) Object.assign(this.data, JSON.parse(raw)); } catch (e) { /* storage unavailable */ }
    },
    save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { /* ignore */ } },
  };
  store.load();

  const lessonKey = (m, l) => `${m.id}/${l.id}`;
  const isLessonDone = (m, l) => !!store.data.lessons[lessonKey(m, l)];
  const quizRes = (m) => store.data.quizzes[m.id];
  function moduleProgress(m) {
    const total = m.lessons.length + 1;
    const done = m.lessons.filter((l) => isLessonDone(m, l)).length + (quizRes(m)?.passed ? 1 : 0);
    return { done, total, pct: done / total, complete: done === total };
  }
  function courseProgress() {
    let done = 0, total = 0;
    MODULES.forEach((m) => { const p = moduleProgress(m); done += p.done; total += p.total; });
    total += 1; if (store.data.exam?.passed) done += 1;
    return total ? done / total : 0;
  }
  function updatePill() {
    document.getElementById('progress-pill').textContent = Math.round(courseProgress() * 100) + '% complete';
  }

  /* ---------- Ordered list of course items ---------- */
  function items() {
    const list = [];
    MODULES.forEach((m) => {
      m.lessons.forEach((l) => list.push({ type: 'lesson', m, l, href: `#/learn/${m.id}/${l.id}` }));
      list.push({ type: 'quiz', m, href: `#/quiz/${m.id}` });
    });
    list.push({ type: 'exam', href: '#/exam' });
    return list;
  }
  function nextIncomplete() {
    return items().find((it) =>
      it.type === 'lesson' ? !isLessonDone(it.m, it.l) : it.type === 'quiz' ? !quizRes(it.m)?.passed : !store.data.exam?.passed
    ) || items()[0];
  }

  /* ---------- Diagram lifecycle ---------- */
  let cleanups = [];
  function teardown() { cleanups.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); cleanups = []; }
  function mountDiagrams(root) {
    root.querySelectorAll('[data-diagram]').forEach((el) => {
      const name = el.dataset.diagram;
      const fn = DME.diagrams[name];
      if (!fn) { el.textContent = `Missing diagram: ${name}`; return; }
      let opts = {};
      try { opts = el.dataset.opts ? JSON.parse(el.dataset.opts) : {}; } catch (e) { /* ignore */ }
      try {
        const d = fn(el, opts);
        if (typeof d === 'function') cleanups.push(d);
      } catch (e) { console.error(e); el.textContent = `Diagram failed to load: ${name}`; }
    });
  }

  /* ---------- Views ---------- */
  function ring(pct) {
    const r = 62, c = 2 * Math.PI * r;
    const svgNS = 'http://www.w3.org/2000/svg';
    const wrap = document.createElementNS(svgNS, 'svg');
    wrap.setAttribute('viewBox', '0 0 150 150'); wrap.setAttribute('class', 'ring'); wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', `${Math.round(pct * 100)} percent complete`);
    wrap.innerHTML = `<circle cx="75" cy="75" r="${r}" class="ring-bg"/>
      <circle cx="75" cy="75" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/>
      <text x="75" y="70" class="ring-text">${Math.round(pct * 100)}%</text>
      <text x="75" y="96" class="ring-sub">complete</text>`;
    return wrap;
  }

  function viewHome() {
    const pct = courseProgress();
    const totalMin = MODULES.reduce((a, m) => a + m.lessons.reduce((b, l) => b + (l.minutes || 0), 0), 0);
    const nxt = nextIncomplete();
    const started = pct > 0;
    const wrap = h('div', { class: 'wrap' });
    wrap.append(
      h('section', { class: 'hero' },
        h('div', {},
          h('div', { class: 'eyebrow' }, 'Self-paced course · Navigation engineering'),
          h('h1', {}, 'Fundamentals of Distance Measuring Equipment Theory'),
          h('p', { class: 'lead' }, 'How a pulse pair becomes a distance: slant range, pulse shape and channels, search and track, transponder loading, siting and multipath, integrity monitoring, and the DME/DME networks that back up GPS.'),
          h('div', { class: 'hero-meta' },
            h('span', {}, h('b', {}, String(MODULES.length)), ' modules'),
            h('span', {}, h('b', {}, String(MODULES.reduce((a, m) => a + m.lessons.length, 0))), ' lessons'),
            h('span', {}, h('b', {}, `~${Math.round(totalMin / 60 * 10) / 10} h`), ' of study'),
            h('span', {}, h('b', {}, String(MODULES.length)), ' quizzes + final exam')
          ),
          h('a', { class: 'btn btn-primary', href: nxt.href }, started ? 'Continue learning →' : 'Start the course →')
        ),
        h('div', { class: 'hero-progress' }, ring(pct), h('div', { class: 'small' }, 'Progress is saved in this browser'))
      ),
      h('h2', { class: 'section-title' }, 'What you will learn'),
      h('ul', { class: 'learn-grid' },
        ['Convert round-trip time to slant range and account for the reply delay', 'Work out any DME channel: frequencies, pulse codes and VHF pairing', 'Relate pulse shape to spectrum and timing accuracy', 'Explain jitter, search, track and squitter', 'Predict reply efficiency from traffic and dead time', 'Estimate coverage from EIRP, horizon and vertical lobing', 'Recognize multipath errors and the role of echo suppression', 'State executive monitor limits and assess DME/DME geometry']
          .map((t) => h('li', {}, t))
      ),
      h('h2', { class: 'section-title' }, 'Course modules')
    );
    const list = h('div', { class: 'module-list' });
    MODULES.forEach((m, i) => {
      const p = moduleProgress(m);
      const q = quizRes(m);
      const first = m.lessons.find((l) => !isLessonDone(m, l));
      list.append(
        h('article', { class: 'module-card' + (p.complete ? ' done' : '') },
          h('div', { class: 'module-num', 'aria-hidden': 'true' }, p.complete ? '✓' : String(i + 1)),
          h('div', {},
            h('h3', {}, h('a', { href: `#/learn/${m.id}/${m.lessons[0].id}`, style: 'color:inherit;text-decoration:none' }, `Module ${i + 1}: ${m.title}`)),
            h('p', {}, m.summary),
            h('ul', { class: 'module-items' },
              m.lessons.map((l) => h('li', { class: isLessonDone(m, l) ? 'ok' : '' }, (isLessonDone(m, l) ? '✓ ' : '○ ') + l.title)),
              h('li', { class: q?.passed ? 'ok' : '' }, (q?.passed ? '✓ ' : '○ ') + 'Quiz' + (q ? ` (best ${Math.round(q.best * 100)}%)` : ''))
            )
          ),
          h('div', { class: 'module-side' },
            h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': Math.round(p.pct * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': `Module ${i + 1} progress` }, h('span', { style: `width:${p.pct * 100}%` })),
            h('span', { class: 'small' }, `${p.done} of ${p.total} complete`),
            h('a', { class: 'btn btn-sm', href: first ? `#/learn/${m.id}/${first.id}` : `#/quiz/${m.id}` }, p.complete ? 'Review' : p.done ? 'Continue' : 'Start')
          )
        )
      );
    });
    wrap.append(list);
    const ex = store.data.exam;
    wrap.append(
      h('div', { class: 'exam-card' },
        h('div', {},
          h('h3', {}, 'Final exam & certificate'),
          h('p', {}, `${EXAM_SIZE} questions drawn from all modules. Score ${PASS * 100}% or better to earn a printable completion certificate.` + (ex ? ` Best score: ${Math.round(ex.best * 100)}%.` : ''))
        ),
        h('div', { class: 'dg-buttons', style: 'margin:0' },
          ex?.passed ? h('a', { class: 'btn', href: '#/certificate' }, 'View certificate') : null,
          h('a', { class: 'btn btn-primary', href: '#/exam' }, ex ? 'Retake exam' : 'Take the exam')
        )
      )
    );
    const reset = h('button', { class: 'btn btn-sm', type: 'button', style: 'margin-top:24px' }, 'Reset my progress');
    reset.addEventListener('click', () => {
      if (confirm('Clear all lesson, quiz and exam progress saved in this browser?')) {
        store.data = { lessons: {}, quizzes: {}, exam: null, name: '' }; store.save(); render();
      }
    });
    wrap.append(reset);
    return wrap;
  }

  function sidebar(active) {
    const aside = h('aside', { class: 'sidebar', 'aria-label': 'Course outline' });
    const toggle = h('button', { class: 'sidebar-toggle', type: 'button', 'aria-expanded': 'false' }, h('span', {}, 'Course outline'), h('span', {}, '▾'));
    toggle.addEventListener('click', () => { aside.classList.toggle('open'); toggle.setAttribute('aria-expanded', aside.classList.contains('open')); });
    const inner = h('div', { class: 'side-inner' });
    MODULES.forEach((m, i) => {
      const sec = h('div', { class: 'side-mod' }, h('h4', {}, `Module ${i + 1} · ${m.title}`));
      m.lessons.forEach((l) => {
        const done = isLessonDone(m, l);
        sec.append(h('a', { href: `#/learn/${m.id}/${l.id}`, class: active === lessonKey(m, l) ? 'active' : '', 'aria-current': active === lessonKey(m, l) ? 'page' : null },
          h('span', { class: 'side-ico' + (done ? ' ok' : ''), 'aria-hidden': 'true' }, done ? '✓' : ''), h('span', {}, l.title, done ? h('span', { class: 'sr-only' }, ' (completed)') : null)));
      });
      const q = quizRes(m);
      sec.append(h('a', { href: `#/quiz/${m.id}`, class: active === `quiz/${m.id}` ? 'active' : '' },
        h('span', { class: 'side-ico quiz' + (q?.passed ? ' ok' : ''), 'aria-hidden': 'true' }, q?.passed ? '✓' : '?'), h('span', {}, 'Module quiz')));
      inner.append(sec);
    });
    inner.append(h('div', { class: 'side-mod' }, h('h4', {}, 'Wrap-up'),
      h('a', { href: '#/exam', class: active === 'exam' ? 'active' : '' }, h('span', { class: 'side-ico quiz' + (store.data.exam?.passed ? ' ok' : '') }, store.data.exam?.passed ? '✓' : '★'), h('span', {}, 'Final exam'))));
    aside.append(toggle, inner);
    return aside;
  }

  function courseShell(activeKey, content) {
    return h('div', { class: 'course' }, sidebar(activeKey), content);
  }

  function viewLesson(mid, lid) {
    const m = MODULES.find((x) => x.id === mid);
    const l = m && m.lessons.find((x) => x.id === lid);
    if (!l) return viewNotFound();
    const mi = MODULES.indexOf(m);
    const all = items();
    const idx = all.findIndex((it) => it.type === 'lesson' && it.m === m && it.l === l);
    const prev = all[idx - 1], next = all[idx + 1];
    const body = h('div', { class: 'lesson-body', html: l.html });
    const done = isLessonDone(m, l);
    const completeBtn = h('a', { class: 'btn btn-primary', href: next ? next.href : '#/' }, done ? 'Next →' : 'Mark complete & continue →');
    completeBtn.addEventListener('click', () => { store.data.lessons[lessonKey(m, l)] = true; store.save(); });
    const article = h('article', { class: 'lesson' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Course'), ` / Module ${mi + 1}: ${m.title}`),
      h('h1', {}, l.title),
      h('div', { class: 'lesson-meta' }, `Lesson ${m.lessons.indexOf(l) + 1} of ${m.lessons.length} · about ${l.minutes} min` + (done ? ' · ✓ completed' : '')),
      body,
      h('nav', { class: 'lesson-nav', 'aria-label': 'Lesson navigation' },
        prev ? h('a', { class: 'btn', href: prev.href }, '← Previous') : h('span'),
        completeBtn)
    );
    const view = courseShell(lessonKey(m, l), article);
    setTimeout(() => mountDiagrams(body), 0);
    return view;
  }

  /* ---------- Quizzes ---------- */
  // Randomize option order so answer position gives nothing away between attempts.
  function shuffleOptions(q) {
    const order = shuffle(q.options.map((_, i) => i));
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  }
  function quizForm(source, { onGraded, retakeHref }) {
    const questions = source.map(shuffleOptions);
    const wrap = h('div');
    const form = h('form', { novalidate: true });
    const resultSlot = h('div');
    const answers = new Array(questions.length).fill(null);
    questions.forEach((q, qi) => {
      const fs = h('fieldset');
      fs.append(h('legend', { html: `${qi + 1}. ${q.q}` }));
      q.options.forEach((opt, oi) => {
        const input = h('input', { type: 'radio', name: `q${qi}`, value: oi });
        input.addEventListener('change', () => (answers[qi] = oi));
        fs.append(h('label', { class: 'quiz-opt' }, input, h('span', { html: opt })));
      });
      form.append(h('div', { class: 'quiz-q', id: `q-${qi}` }, fs));
    });
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Submit answers');
    const msg = h('span', { class: 'small', 'aria-live': 'polite' });
    form.append(h('div', { class: 'dg-buttons' }, submit, msg));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const missing = answers.findIndex((a) => a === null);
      if (missing >= 0) { msg.textContent = `Please answer question ${missing + 1}.`; document.getElementById(`q-${missing}`).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      let correct = 0;
      questions.forEach((q, qi) => {
        const box = form.querySelector(`#q-${qi}`);
        const opts = box.querySelectorAll('.quiz-opt');
        opts.forEach((o, oi) => { o.querySelector('input').disabled = true; if (oi === q.answer) o.classList.add('correct'); else if (oi === answers[qi]) o.classList.add('wrong'); });
        const ok = answers[qi] === q.answer;
        if (ok) correct++;
        box.append(h('div', { class: 'quiz-explain' }, h('b', { class: ok ? 'ok' : 'no' }, ok ? 'Correct. ' : 'Not quite. '), h('span', { html: q.explain || '' })));
      });
      submit.remove(); msg.remove();
      const score = correct / questions.length;
      const passed = score >= PASS;
      onGraded(score, passed);
      resultSlot.append(h('div', { class: 'quiz-result ' + (passed ? 'pass' : 'fail') },
        h('div', { class: 'quiz-score' }, `${Math.round(score * 100)}%`),
        h('div', {}, h('strong', {}, passed ? 'Passed!' : `Not yet — ${PASS * 100}% needed to pass.`), h('div', { class: 'small' }, `${correct} of ${questions.length} correct. Review the explanations below.`)),
        h('div', { class: 'dg-buttons', style: 'margin:0 0 0 auto' }, h('a', { class: 'btn', href: retakeHref, onclick: () => setTimeout(render, 0) }, 'Retake'))
      ));
      updatePill();
      resultSlot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    wrap.append(resultSlot, form);
    return { el: wrap, resultSlot };
  }

  function viewQuiz(mid) {
    const m = MODULES.find((x) => x.id === mid);
    if (!m) return viewNotFound();
    const mi = MODULES.indexOf(m);
    const all = items();
    const idx = all.findIndex((it) => it.type === 'quiz' && it.m === m);
    const next = all[idx + 1];
    const q = quizForm(m.quiz, {
      retakeHref: `#/quiz/${m.id}`,
      onGraded(score, passed) {
        const prev = store.data.quizzes[m.id];
        store.data.quizzes[m.id] = { best: Math.max(score, prev?.best || 0), passed: passed || !!prev?.passed };
        store.save();
        if (next) q.resultSlot.after(h('p', {}, h('a', { class: 'btn btn-primary', href: next.href }, next.type === 'exam' ? 'Go to the final exam →' : `Continue to Module ${mi + 2} →`)));
      },
    });
    const prevRes = quizRes(m);
    const article = h('article', { class: 'lesson' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Course'), ` / Module ${mi + 1}: ${m.title}`),
      h('h1', {}, `Module ${mi + 1} quiz`),
      h('div', { class: 'lesson-meta' }, `${m.quiz.length} questions · ${PASS * 100}% to pass` + (prevRes ? ` · best so far ${Math.round(prevRes.best * 100)}%` : '')),
      q.el
    );
    return courseShell(`quiz/${m.id}`, article);
  }

  function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  function viewExam() {
    // Draw evenly from each module, then fill randomly.
    const per = Math.floor(EXAM_SIZE / MODULES.length);
    let pool = [], rest = [];
    MODULES.forEach((m) => { const sh = shuffle(m.quiz); pool.push(...sh.slice(0, per)); rest.push(...sh.slice(per)); });
    pool = shuffle(pool.concat(shuffle(rest).slice(0, EXAM_SIZE - pool.length)));
    const q = quizForm(pool, {
      retakeHref: '#/exam',
      onGraded(score, passed) {
        const prev = store.data.exam;
        store.data.exam = { best: Math.max(score, prev?.best || 0), passed: passed || !!prev?.passed, date: passed ? new Date().toISOString() : prev?.date };
        store.save();
        if (store.data.exam.passed) q.resultSlot.after(h('p', {}, h('a', { class: 'btn btn-primary', href: '#/certificate' }, 'View your certificate →')));
      },
    });
    const article = h('article', { class: 'lesson' },
      h('div', { class: 'crumbs' }, h('a', { href: '#/' }, 'Course'), ' / Final exam'),
      h('h1', {}, 'Final exam'),
      h('div', { class: 'lesson-meta' }, `${pool.length} questions from all modules · ${PASS * 100}% to pass · questions change on each attempt`),
      q.el
    );
    return courseShell('exam', article);
  }

  function viewCertificate() {
    const ex = store.data.exam;
    const wrap = h('div', { class: 'wrap' });
    if (!ex?.passed) {
      wrap.append(h('h1', {}, 'Certificate'), h('p', {}, 'Pass the final exam to unlock your certificate of completion.'), h('a', { class: 'btn btn-primary', href: '#/exam' }, 'Take the final exam'));
      return wrap;
    }
    const nameEl = h('div', { class: 'cert-name' }, store.data.name || 'Your Name');
    const input = h('input', { class: 'cert-input', type: 'text', placeholder: 'Name as it should appear', value: store.data.name || '', 'aria-label': 'Name on certificate' });
    input.addEventListener('input', () => { store.data.name = input.value; nameEl.textContent = input.value || 'Your Name'; store.save(); });
    const date = new Date(ex.date || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    wrap.append(
      h('div', { class: 'dg-buttons no-print', style: 'justify-content:center;margin-bottom:20px' }, input, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => window.print() }, 'Print / save as PDF')),
      h('div', { class: 'cert' },
        h('div', { class: 'eyebrow' }, 'Certificate of completion'),
        h('h1', {}, 'Fundamentals of DME Theory'),
        h('p', {}, 'This certifies that'),
        nameEl,
        h('p', {}, `has completed all ${MODULES.length} modules and passed the final examination with a best score of ${Math.round(ex.best * 100)}%.`),
        h('p', { class: 'small' }, date),
        h('p', { class: 'small' }, 'Self-paced training record. Not an FAA certification or qualification.')
      )
    );
    return wrap;
  }

  function viewNotFound() {
    return h('div', { class: 'wrap' }, h('h1', {}, 'Page not found'), h('p', {}, h('a', { href: '#/' }, 'Back to the course home')));
  }

  /* ---------- Router ---------- */
  function render() {
    teardown();
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
    let view;
    if (!parts.length) view = viewHome();
    else if (parts[0] === 'learn') view = viewLesson(parts[1], parts[2]);
    else if (parts[0] === 'quiz') view = viewQuiz(parts[1]);
    else if (parts[0] === 'exam') view = viewExam();
    else if (parts[0] === 'certificate') view = viewCertificate();
    else view = viewNotFound();
    app.innerHTML = '';
    app.append(view);
    window.scrollTo(0, 0);
    updatePill();
    const h1 = app.querySelector('h1');
    document.title = (h1 && parts.length ? h1.textContent + ' · ' : '') + 'DME Fundamentals';
  }
  window.addEventListener('hashchange', render);
  render();
})();
