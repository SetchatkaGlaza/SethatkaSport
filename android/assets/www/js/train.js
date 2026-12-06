/* Тренировки: программа, активная тренировка, таймер отдыха, история, база упражнений */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  const S = () => F.S;

  F.program = () => PROGRAMS.find((p) => p.id === (S().profile && S().profile.program)) || PROGRAMS[1];
  F.nextDay = () => { const pr = F.program(); return pr.plan[(S().progDay || 0) % pr.plan.length]; };

  /* ---------- построение тренировки из дня программы ---------- */
  const buildEx = (id, type) => {
    const p = S().profile || {}; const sc = F.scheme(type, p.goal, p.level, id);
    const last = F.lastSets(id); const md = F.mode(id);
    let w = 0, hint = '';
    if (last && last.length) {
      w = Math.max(...last.map((s) => s.w || 0));
      const allHit = last.length >= sc.sets && last.every((s) => s.r >= sc.r);
      if (md === 'wr' && w > 0 && allHit) { w = w + F.step(id); hint = 'up'; }
    }
    const sets = Array.from({ length: sc.sets }, (_, i) => { const ls = last && last[i]; return { w: md === 'wr' ? w : 0, r: ls && !hint ? ls.r : sc.r, done: false }; });
    return { id, type, target: sc.range, rest: sc.rest, sets, note: '', hint };
  };
  F.startWorkout = (dayIdx, opts = {}) => {
    if (S().active) { F.go('workout'); return; }
    const pr = F.program(); const p = S().profile || {};
    let w;
    if (opts.empty) w = { id: F.uid(), name: 'Свободная тренировка', start: Date.now(), ex: [], prog: null };
    else {
      const prog = opts.program ? PROGRAMS.find((x) => x.id === opts.program) : pr;
      const di = dayIdx == null ? (S().progDay || 0) % prog.plan.length : dayIdx;
      const day = prog.plan[di];
      const ex = day.ex.map(([id, t]) => buildEx(id, t));
      if (p.goal === 'lose' && !day.ex.some((e) => e[1] === 'k')) ex.push(buildEx(FINISHER[prog.place] || 'Rope_Jumping', 'k'));
      w = { id: F.uid(), name: day.name, progName: prog.name, start: Date.now(), ex, prog: prog.id, day: di };
    }
    S().active = w; F.save(true); F.keepOn(true);
    F.go('workout');
  };

  /* ---------- таймер отдыха ---------- */
  const R = { end: 0, total: 0, t: 0 };
  const restEl = () => $('#rest');
  F.restStart = (sec) => {
    if (!sec) return;
    R.total = sec; R.end = Date.now() + sec * 1000; restEl().classList.add('on'); restEl().classList.remove('end'); tick();
    clearInterval(R.t); R.t = setInterval(tick, 250);
  };
  F.restStop = () => { clearInterval(R.t); R.end = 0; restEl().classList.remove('on', 'end'); };
  const tick = () => {
    const left = (R.end - Date.now()) / 1000; const el = restEl();
    $('.t', el).textContent = F.clock(Math.max(0, Math.ceil(left)));
    $('.rb', el).style.width = Math.max(0, (left / R.total) * 100) + '%';
    if (left <= 0) { clearInterval(R.t); el.classList.add('end'); $('.t', el).textContent = 'Пора!'; F.vibrate([300, 150, 300]); F.beep(3); setTimeout(() => { if (el.classList.contains('end')) F.restStop(); }, 6000); }
  };
  F.restAdd = (s) => { if (!R.end) return; R.end += s * 1000; R.total = Math.max(R.total + s, 1); if (R.end < Date.now()) R.end = Date.now(); restEl().classList.remove('end'); clearInterval(R.t); R.t = setInterval(tick, 250); tick(); };

  /* ---------- активная тренировка ---------- */
  const unitOf = (md) => (md === 't' ? 'сек' : md === 'min' ? 'мин' : 'повт');
  const setRow = (ei, si, s, md, id) => {
    const w = `<div class="stp"><button data-dw="${ei}:${si}">−</button><input data-w="${ei}:${si}" inputmode="decimal" value="${s.w || ''}" placeholder="кг"><button data-uw="${ei}:${si}">+</button></div>`;
    const r = `<div class="stp"><button data-dr="${ei}:${si}">−</button><input data-r="${ei}:${si}" inputmode="numeric" value="${s.r || ''}" placeholder="${unitOf(md)}"><button data-ur="${ei}:${si}">+</button></div>`;
    return `<div class="set ${s.done ? 'done' : ''}" data-row="${ei}:${si}"><div class="n">${si + 1}</div>${md === 'wr' ? w + r : `<div style="grid-column:2/4">${r}</div>`}<button class="done-btn" data-done="${ei}:${si}" aria-label="Готово"></button>${s.pr ? '<div class="prev" style="color:var(--gd);font-weight:800">Новый рекорд!</div>' : ''}</div>`;
  };
  const exCard = (e, ei) => {
    const x = F.ex(e.id), md = F.mode(e.id); const last = F.lastSets(e.id, S().active.start);
    const lastTxt = (() => {
      if (!last || !last.length) return '';
      const reps = last.map((s) => s.r).join(', ');
      if (md === 't') return reps + ' сек'; if (md === 'min') return reps + ' мин'; if (md === 'r') return reps + ' повт.';
      const ws = [...new Set(last.map((s) => s.w || 0))];
      if (ws.length === 1) return ws[0] ? `${String(ws[0]).replace('.', ',')} кг × ${reps}` : reps + ' повт.';
      return last.map((s) => `${String(s.w || 0).replace('.', ',')}×${s.r}`).join(', ') + ' (кг×повт.)';
    })();
    const doneN = e.sets.filter((s) => s.done).length;
    return `<div class="card ex" id="ex${ei}"><div class="eh" data-info="${e.id}"><img src="${F.img(e.id)}" alt="" loading="lazy"><div class="sp" style="min-width:0"><b>${esc(x.n)}</b><span class="mu xs">${e.target ? 'Цель: ' + e.sets.length + ' × ' + e.target : ''}${e.rest ? ' · отдых ' + F.clock(e.rest) : ''}</span>${lastTxt ? `<div class="mu2 xs ell">Прошлый раз: ${lastTxt}</div>` : ''}</div><span class="tag ${doneN === e.sets.length && doneN ? 'ok' : ''}">${doneN}/${e.sets.length}</span></div>
      ${e.hint === 'up' ? `<div class="note" style="color:var(--ok)">↑ В прошлый раз всё получилось: вес увеличен на ${F.step(e.id)} кг</div>` : ''}
      ${!last && md === 'wr' ? '<div class="note">Первый раз? Возьмите лёгкий вес, с которым сделаете все повторы чисто.</div>' : ''}
      ${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}
      <div class="sets"><div class="set hd"><span class="center">#</span>${md === 'wr' ? '<span class="center">Вес, кг</span><span class="center">Повторы</span>' : `<span class="center" style="grid-column:2/4">${md === 't' ? 'Время, сек' : md === 'min' ? 'Минуты' : 'Повторы'}</span>`}<span></span></div>
      ${e.sets.map((s, si) => setRow(ei, si, s, md, e.id)).join('')}</div>
      <div class="ex-actions"><button class="chip" data-addset="${ei}">+ Подход</button>${F.isBar(e.id) ? `<button class="chip" data-plates="${ei}">Блины</button>` : ''}<button class="chip" data-exmenu="${ei}">Ещё…</button></div></div>`;
  };

  const HELP_WK = (closable) => `<div class="help">${closable ? '<button class="x" data-hidehelp aria-label="Скрыть">✕</button>' : ''}<b>Как проходит тренировка</b><ol>
    <li>Сделайте подход упражнения. Нажмите на фото, чтобы посмотреть <b>технику</b>.</li>
    <li>Проверьте <b>вес и повторы</b>: мы подставили их сами. Кнопки − и + меняют значения.</li>
    <li>Нажмите <b>круглую галочку</b> справа: подход записан, запустится <b>таймер отдыха</b>.</li>
    <li>Отдохнули — следующий подход. Когда все упражнения готовы, нажмите <b>«Завершить тренировку»</b>.</li></ol>
    <p class="mu xs" style="margin-top:8px">Не обязательно делать всё: незакрытые подходы просто не сохранятся. Кнопка «Ещё…» меняет или удаляет упражнение.</p></div>`;
  F.screens.workout = {
    onBack: () => {
      if (!S().active) return false;
      F.sheet(`<div class="confirm-ic">?</div><h2 class="center">Выйти из тренировки?</h2><p class="mu sm center" style="margin-top:6px">Можно свернуть её и вернуться позже: подходы сохранятся.</p><div class="col" style="margin-top:18px"><button class="btn block" data-l="min">Свернуть, продолжу позже</button><button class="btn ghost block" data-l="fin">Завершить тренировку</button><button class="btn danger block" data-l="cancel">Отменить без сохранения</button><button class="btn ghost block" data-l="stay">Остаться</button></div>`, (p) => {
        p.onclick = (e) => {
          const l = e.target.dataset && e.target.dataset.l; if (!l) return;
          if (l === 'stay') { F.closeSheet(); return; }
          if (l === 'min') { F.closeSheet(); F.restStop(); F.stack.pop(); if (!F.stack.length) F.stack.push({ name: 'today', params: {} }); F.render(); F.toast('Тренировка свёрнута. Продолжить можно с главного экрана'); return; }
          if (l === 'fin') { finishAsk(); return; }
          if (l === 'cancel') cancelAsk();
        };
      });
      return true;
    },
    html: () => {
      const w = S().active; if (!w) return '<div class="empty">Нет активной тренировки</div>';
      const total = w.ex.reduce((a, e) => a + e.sets.length, 0), done = F.doneSets(w);
      return `<div class="wk-head"><div class="row"><button class="back" data-back></button><div class="sp" style="min-width:0"><div class="mu xs ell">${esc(w.progName || 'Тренировка')}</div><h3 class="ell">${esc(w.name)}</h3></div><div class="wk-time" id="wkt">0:00</div><button class="qbtn" data-help aria-label="Как это работает">?</button></div>
        <div class="bar" style="margin-top:10px"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div><div class="mu2 xs" style="margin-top:6px">Выполнено ${done} из ${total} ${F.plural(total, 'подхода', 'подходов', 'подходов')}</div></div>
        ${!S().tips.wk ? HELP_WK(true) : ''}
        ${w.ex.length ? w.ex.map(exCard).join('') : `<div class="card empty"><img src="img/goal_strength.webp" style="width:120px;height:120px;border-radius:50%;object-fit:cover;margin:0 auto 14px" alt=""><h3>Добавьте первое упражнение</h3><p class="mu sm" style="margin-top:6px">${EX.length} упражнений с фото и техникой</p></div>`}
        <button class="btn ghost block" data-addex style="margin-top:14px">+ Добавить упражнение</button>
        <button class="btn block" data-finish style="margin-top:10px">Завершить тренировку</button>
        <button class="link" data-cancelwk style="display:block;margin:14px auto 0;color:var(--mu2)">Отменить тренировку</button>`;
    },
    bind: (v) => {
      const w = S().active; if (!w) return;
      const tk = () => { const el = $('#wkt'); if (el) el.textContent = F.clock((Date.now() - w.start) / 1000); };
      tk(); const iv = setInterval(tk, 1000); F._cleanup = () => clearInterval(iv);
      const ij = (s) => s.split(':').map(Number);
      const upd = () => { F.save(); };
      v.oninput = (e) => {
        const t = e.target; if (t.dataset.w) { const [a, b] = ij(t.dataset.w); w.ex[a].sets[b].w = F.num(t.value); upd(); }
        if (t.dataset.r) { const [a, b] = ij(t.dataset.r); w.ex[a].sets[b].r = Math.round(F.num(t.value)); upd(); }
      };
      v.onclick = (e) => {
        const t = e.target.closest('button,[data-info]'); if (!t) return; const ds = t.dataset;
        if (ds.dw || ds.uw) { const [a, b] = ij(ds.dw || ds.uw); const s = w.ex[a].sets[b]; const st = F.step(w.ex[a].id); s.w = Math.max(0, F.r1((s.w || 0) + (ds.uw ? st : -st))); $(`[data-w="${a}:${b}"]`).value = s.w || ''; propagate(a, b, 'w'); upd(); F.vibrate(8); return; }
        if (ds.dr || ds.ur) { const [a, b] = ij(ds.dr || ds.ur); const s = w.ex[a].sets[b]; const md = F.mode(w.ex[a].id); const st = md === 't' ? 5 : 1; s.r = Math.max(0, (s.r || 0) + (ds.ur ? st : -st)); $(`[data-r="${a}:${b}"]`).value = s.r || ''; upd(); F.vibrate(8); return; }
        if (ds.done) { toggleDone(...ij(ds.done)); return; }
        if (ds.addset) { const a = +ds.addset; const ex = w.ex[a]; const ls = ex.sets[ex.sets.length - 1] || { w: 0, r: 10 }; ex.sets.push({ w: ls.w, r: ls.r, done: false }); upd(); F.rerender(); return; }
        if (ds.exmenu) { exMenu(+ds.exmenu); return; }
        if (ds.plates) { const ex = w.ex[+ds.plates]; const s = ex.sets.find((x) => !x.done) || ex.sets[ex.sets.length - 1]; F.plateCalc(s && s.w); return; }
        if (ds.info) { F.go('exinfo', { id: ds.info }); return; }
        if (t.hasAttribute('data-addex')) { F.go('exbase', { pick: 'add' }); return; }
        if (t.hasAttribute('data-finish')) { finishAsk(); return; }
        if (t.hasAttribute('data-cancelwk')) { cancelAsk(); return; }
        if (t.hasAttribute('data-hidehelp')) { S().tips.wk = 1; F.save(); F.rerender(); F.toast('Подсказка всегда доступна по кнопке «?»'); return; }
        if (t.hasAttribute('data-help')) { F.sheet(HELP_WK(false) + '<button class="btn block" style="margin-top:14px" data-ok>Понятно</button>', (p) => { $('[data-ok]', p).onclick = F.closeSheet; }); return; }
      };
      /* при изменении веса в первом подходе подставляем его в следующие невыполненные */
      const propagate = (a, b, f) => { const ex = w.ex[a]; for (let i = b + 1; i < ex.sets.length; i++) { if (ex.sets[i].done) break; ex.sets[i][f] = ex.sets[b][f]; const el = $(`[data-${f}="${a}:${i}"]`); if (el) el.value = ex.sets[i][f] || ''; } };
      v.addEventListener('change', (e) => { const t = e.target; if (t.dataset.w) { const [a, b] = ij(t.dataset.w); propagate(a, b, 'w'); upd(); } });
      const toggleDone = (a, b) => {
        const ex = w.ex[a], s = ex.sets[b], md = F.mode(ex.id);
        if (!s.done && !s.r) { F.toast('Укажите ' + (md === 't' ? 'время' : md === 'min' ? 'минуты' : 'повторы')); return; }
        s.done = !s.done; s.pr = false;
        if (s.done) {
          s.at = Date.now();
          if (md === 'wr' && s.w > 0) { const rec = F.records(ex.id, w.id); const e1 = F.e1rm(s.w, s.r); const prevBest = Math.max(0, ...ex.sets.filter((x, i) => i !== b && x.done).map((x) => F.e1rm(x.w, x.r))); if (rec.e1 > 0 && e1 > rec.e1 && e1 > prevBest) { s.pr = true; F.toast('Новый рекорд в упражнении!'); F.vibrate([40, 60, 40]); } }
          F.vibrate(25);
          const isLast = ex.sets.every((x) => x.done);
          F.restStart(isLast && a === w.ex.length - 1 ? 0 : ex.rest || S().settings.rest);
        }
        upd(); F.rerender();
        if (s.done && ex.sets.every((x) => x.done) && a < w.ex.length - 1) setTimeout(() => { const n = $('#ex' + (a + 1)); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350);
      };
    }
  };

  const exMenu = (a) => {
    const w = S().active, ex = w.ex[a];
    F.sheet(`<h2>${esc(F.ex(ex.id).n)}</h2><div class="col" style="margin-top:16px">
      <button class="btn ghost block" data-m="info">Техника и видео</button>
      <button class="btn ghost block" data-m="note">${ex.note ? 'Изменить заметку' : 'Добавить заметку'}</button>
      <button class="btn ghost block" data-m="swap">Заменить упражнение</button>
      ${ex.sets.length > 1 ? '<button class="btn ghost block" data-m="delset">Убрать последний подход</button>' : ''}
      ${a > 0 ? '<button class="btn ghost block" data-m="up">Переместить выше</button>' : ''}
      <button class="btn danger block" data-m="del">Удалить из тренировки</button></div>`, (p) => {
      p.onclick = (e) => {
        const m = e.target.dataset && e.target.dataset.m; if (!m) return;
        F.closeSheet();
        if (m === 'info') F.go('exinfo', { id: ex.id });
        if (m === 'swap') F.go('exbase', { pick: 'swap', idx: a, group: F.groupOf(F.ex(ex.id).m[0]) });
        if (m === 'del') setTimeout(() => F.confirm('Удалить упражнение из тренировки?', () => { w.ex.splice(a, 1); F.save(); F.rerender(); }, 'Удалить', true, esc(F.ex(ex.id).n) + (ex.sets.some((x) => x.done) ? ': отмеченные подходы тоже удалятся.' : '')), 340);
        if (m === 'delset') { const ls = ex.sets[ex.sets.length - 1]; const go = () => { ex.sets.pop(); F.save(); F.rerender(); }; if (ls.done) setTimeout(() => F.confirm('Убрать выполненный подход?', go, 'Убрать', true), 340); else go(); }
        if (m === 'up') { w.ex.splice(a - 1, 0, w.ex.splice(a, 1)[0]); F.save(); F.rerender(); }
        if (m === 'note') setTimeout(() => F.sheet(`<h2>Заметка</h2><div class="field"><textarea class="inp" id="nt" placeholder="Например: сиденье на 4, хват шире">${esc(ex.note)}</textarea></div><button class="btn block" id="ntok" style="margin-top:14px">Сохранить</button>`, (pn) => { $('#ntok', pn).onclick = () => { ex.note = $('#nt', pn).value.trim(); F.save(); F.closeSheet(); F.rerender(); }; }), 340);
      };
    });
  };

  const cancelAsk = () => F.confirm('Отменить тренировку?', () => { S().active = null; F.save(true); F.restStop(); F.keepOn(false); F.go('train', {}, { root: true }); }, 'Да, отменить', true, 'Записанные подходы не сохранятся.');
  const finishAsk = () => {
    const w = S().active; const done = F.doneSets(w), total = w.ex.reduce((a, e) => a + e.sets.length, 0);
    if (!done) { F.closeSheet(); F.toast('Отметьте хотя бы один подход галочкой'); return; }
    const left = total - done;
    F.confirm('Точно завершаем?', () => setTimeout(finishSheet, 30), 'Да, завершить', false,
      left ? `Выполнено ${done} из ${total} подходов. Ещё ${left} ${F.plural(left, 'подход не отмечен', 'подхода не отмечены', 'подходов не отмечены')} и не сохранится.` : `Все ${total} ${F.plural(total, 'подход', 'подхода', 'подходов')} выполнены. Отличная работа!`);
  };
  const FEEL = [[1, 'Тяжко'], [2, 'Так себе'], [3, 'Норм'], [4, 'Хорошо'], [5, 'Огонь']];
  const finishSheet = () => {
    const w = S().active; const done = F.doneSets(w);
    if (!done) { F.toast('Отметьте хотя бы один подход галочкой'); return; }
    let feel = 4;
    F.sheet(`<div class="center"><img src="img/streak.webp" style="width:96px;height:96px;border-radius:50%;object-fit:cover;margin:0 auto 10px;box-shadow:0 0 40px rgba(236,72,153,.5)" alt=""><h2>Тренировка завершена!</h2></div>
      <div class="stats" style="margin-top:16px"><div class="stat"><b>${F.clock((Date.now() - w.start) / 1000)}</b><span>Время</span></div><div class="stat"><b>${done}</b><span>Подходов</span></div><div class="stat"><b>${F.fmt(F.volume(w))}</b><span>Тоннаж, кг</span></div></div>
      <div class="field"><label>Как самочувствие?</label><div class="feel">${FEEL.map(([n, l]) => `<button data-f="${n}" class="${n === feel ? 'on' : ''}"><b>${n}</b>${l}</button>`).join('')}</div></div>
      <div class="field"><label>Комментарий (необязательно)</label><textarea class="inp" id="wcm" placeholder="Что получилось, что болело, что поменять"></textarea></div>
      <button class="btn block" id="wsave" style="margin-top:16px">Сохранить</button><button class="btn ghost block" id="wback" style="margin-top:10px">Вернуться к тренировке</button>`, (p) => {
      $$('[data-f]', p).forEach((b) => (b.onclick = () => { feel = +b.dataset.f; $$('[data-f]', p).forEach((x) => x.classList.toggle('on', x === b)); }));
      $('#wback', p).onclick = F.closeSheet;
      $('#wsave', p).onclick = () => {
        w.end = Date.now(); w.feel = feel; w.comment = $('#wcm', p).value.trim();
        w.ex = w.ex.filter((e) => e.sets.some((s) => s.done)).map((e) => ({ id: e.id, note: e.note, sets: e.sets.filter((s) => s.done).map((s) => ({ w: s.w || 0, r: s.r || 0, done: true, pr: !!s.pr })) }));
        w.vol = F.volume(w); w.prs = w.ex.reduce((a, e) => a + e.sets.filter((s) => s.pr).length, 0);
        S().workouts.push(w); S().active = null;
        if (w.prog && w.prog === (S().profile && S().profile.program)) S().progDay = ((w.day || 0) + 1) % F.program().plan.length;
        F.save(true); F.restStop(); F.keepOn(false); F.closeSheet();
        const newA = F.checkAch();
        F.confetti(); F.vibrate([60, 80, 60]);
        F.go('wdone', { id: w.id, ach: newA }, { root: true });
      };
    });
  };

  F.screens.wdone = {
    html: ({ id, ach }) => {
      const w = S().workouts.find((x) => x.id === id); if (!w) return '';
      const st = F.weekStreak(), wc = F.weekCount(F.weekStart()), goal = S().profile.days;
      return `<div class="art" style="height:230px"><img src="img/progress.webp" alt=""><div class="cap"><span class="tag ok">Сохранено</span><h1 style="margin-top:8px">Отличная работа, ${esc(S().profile.name)}!</h1></div></div>
        <div class="stats" style="margin-top:14px"><div class="stat"><b>${F.dur(w.end - w.start)}</b><span>Длительность</span></div><div class="stat"><b>${F.fmt(w.vol)}</b><span>Тоннаж, кг</span></div><div class="stat"><b>${w.prs || 0}</b><span>Рекордов</span></div></div>
        <div class="card" style="margin-top:12px"><div class="row"><img src="img/streak.webp" style="width:54px;height:54px;border-radius:50%;object-fit:cover" alt=""><div class="sp"><h3>${wc > goal ? wc + ' ' + F.plural(wc, 'тренировка', 'тренировки', 'тренировок') + ' за неделю' : wc + ' из ' + goal + ' на этой неделе'}</h3><p class="mu sm">${wc > goal ? 'Больше плана: цель перевыполнена!' : wc >= goal ? 'Недельная цель выполнена!' : 'Осталось ' + (goal - wc) + ' ' + F.plural(goal - wc, 'тренировка', 'тренировки', 'тренировок')}${st > 1 ? ' · серия ' + st + ' ' + F.plural(st, 'неделя', 'недели', 'недель') : ''}</p></div></div></div>
        ${(() => { const before = F.level(F.xp(w.id)), now = F.level(), got = now.xp - before.xp; return `<div class="card lvl ${now.L > before.L ? 'up' : ''}" data-xp style="margin-top:12px"><div class="lvl-badge"><b>${now.L}</b><span>ур.</span></div><div class="sp" style="min-width:0"><div class="row" style="justify-content:space-between"><h3>${now.L > before.L ? 'Новый уровень: ' + now.title + '!' : now.title}</h3><b class="gt">+${got} XP</b></div><div class="bar" style="margin-top:8px"><i style="width:${now.pct}%"></i></div><p class="mu2 xs" style="margin-top:6px">${F.fmt(now.left)} XP до уровня ${now.L + 1}</p></div></div>`; })()}
        <div class="card"><h3>Сегодня работали</h3><div class="center" style="margin-top:6px">${F.bodyMap(F.loadLevels(F.muscleLoad([w]), 6), 220)}</div></div>
        <button class="btn ghost block" data-share style="margin-top:4px">Поделиться результатом</button>
        ${ach && ach.length ? `<div class="sec"><h2>Новые достижения</h2></div><div class="ach">${ach.map((a) => F.achCard(a, true)).join('')}</div>` : ''}
        <div class="sec"><h2>Что сделано</h2></div><div class="card">${w.ex.map((e) => `<div class="kv"><span>${esc(F.ex(e.id).n)}</span><b>${e.sets.length} ${F.plural(e.sets.length, 'подход', 'подхода', 'подходов')}${e.sets.some((s) => s.pr) ? '<span class="pr-badge">РЕКОРД</span>' : ''}</b></div>`).join('')}</div>
        <button class="btn block" data-tab="today" style="margin-top:16px">На главную</button>`;
    },
    bind: (v, { id }) => { v.onclick = (e) => { if (e.target.closest('[data-share]')) { F.shareWorkout(S().workouts.find((x) => x.id === id)); return; } if (e.target.closest('[data-xp]')) { F.xpHelp(); return; } const t = e.target.closest('[data-tab]'); if (t) F.go(t.dataset.tab, {}, { root: true }); }; }
  };

  /* ---------- вкладка «Тренировки» ---------- */
  const dayCard = (pr, d, i, isNext) => `<div class="card ${isNext ? 'glow' : ''}"><div class="row"><div class="sp"><span class="tag ${isNext ? 'pk' : ''}">${isNext ? 'Следующая' : 'День ' + (i + 1)}</span><h3 style="margin-top:6px">${esc(d.name)}</h3></div><button class="btn sm ${isNext ? '' : 'ghost'}" data-start="${i}">Начать</button></div>
    <div class="list" style="margin-top:6px">${d.ex.map(([id]) => `<div class="li" data-info="${id}" style="padding:8px 0"><img class="th" style="width:44px;height:44px;border-radius:12px" src="${F.img(id)}" loading="lazy" alt=""><div class="tx"><b class="ell" style="font-size:14px">${esc(F.ex(id).n)}</b><span>${F.ex(id).m.map((m) => F.MUS[m]).join(', ')}</span></div></div>`).join('')}</div></div>`;
  F.screens.train = {
    html: () => {
      const pr = F.program(); const nd = (S().progDay || 0) % pr.plan.length;
      const hist = S().workouts.slice(-30).reverse();
      return `<h1>Тренировки</h1>
        ${S().active ? `<div class="card glow" style="margin-top:14px"><div class="row"><div class="sp"><span class="tag pk">Идёт сейчас</span><h3 style="margin-top:6px">${esc(S().active.name)}</h3></div><button class="btn sm" data-cont>Продолжить</button></div></div>` : ''}
        <div class="art" style="height:170px;margin-top:14px" data-prog="${pr.id}"><img src="img/${pr.img}.webp" alt=""><div class="cap"><div class="row"><div class="sp"><span class="tag cy">Моя программа</span><h2 style="margin-top:6px">${esc(pr.name)}</h2></div><span class="chev" style="border-color:#fff"></span></div></div></div>
        <div class="grid2" style="margin:12px 0 14px"><button class="btn ghost sm" data-progs>Все программы</button><button class="btn ghost sm" data-empty>Своя тренировка</button></div>
        ${pr.plan.map((d, i) => dayCard(pr, d, i, i === nd)).join('')}
        <div class="sec"><h2>База упражнений</h2><button class="link" data-base>Все ${EX.length}</button></div>
        <div class="chips">${Object.keys(F.GROUPS).map((g) => `<button class="chip" data-group="${g}">${g}</button>`).join('')}</div>
        <div class="sec"><h2>История</h2><span class="mu sm">${S().workouts.length} ${F.plural(S().workouts.length, 'тренировка', 'тренировки', 'тренировок')}</span></div>
        <div class="card">${hist.length ? `<div class="list">${hist.map((w) => `<div class="li" data-hist="${w.id}"><div class="tx"><b>${esc(w.name)}</b><span>${F.dateHuman(w.start)} · ${F.dur(w.end - w.start)} · ${F.fmt(w.vol || 0)} кг${w.prs ? ' · рекордов: ' + w.prs : ''}</span></div><span class="tag ${w.feel >= 4 ? 'ok' : w.feel <= 2 ? 'pk' : ''}">${['', 'Тяжко', 'Так себе', 'Норм', 'Хорошо', 'Огонь'][w.feel || 3]}</span></div>`).join('')}</div>` : '<div class="empty">Здесь появятся ваши тренировки</div>'}</div>`;
    },
    bind: (v) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-start],[data-cont],[data-prog],[data-progs],[data-empty],[data-base],[data-group],[data-hist],[data-info]'); if (!t) return; const d = t.dataset;
        if (d.start != null) F.startWorkout(+d.start);
        else if (t.hasAttribute('data-cont')) F.go('workout');
        else if (d.prog) F.go('progdetail', { id: d.prog });
        else if (t.hasAttribute('data-progs')) F.go('programs');
        else if (t.hasAttribute('data-empty')) F.startWorkout(null, { empty: true });
        else if (t.hasAttribute('data-base')) F.go('exbase', {});
        else if (d.group) F.go('exbase', { group: d.group });
        else if (d.hist) F.go('whist', { id: d.hist });
        else if (d.info) F.go('exinfo', { id: d.info });
      };
    }
  };

  /* ---------- детали прошедшей тренировки ---------- */
  F.screens.whist = {
    html: ({ id }) => {
      const w = S().workouts.find((x) => x.id === id); if (!w) return F.top('Не найдено');
      const d = new Date(w.start);
      return F.top(esc(w.name), `${d.getDate()} ${F.MONTHS[d.getMonth()]}, ${F.WD_L[d.getDay()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`) +
        `<div class="stats"><div class="stat"><b>${F.dur(w.end - w.start)}</b><span>Время</span></div><div class="stat"><b>${F.fmt(w.vol || 0)}</b><span>Тоннаж, кг</span></div><div class="stat"><b>${['', 'Тяжко', 'Так себе', 'Норм', 'Хорошо', 'Огонь'][w.feel || 3]}</b><span>Самочувствие</span></div></div>
        ${w.comment ? `<div class="tip" style="margin-top:12px">${esc(w.comment)}</div>` : ''}
        ${w.ex.map((e) => { const md = F.mode(e.id); return `<div class="card" data-info="${e.id}"><div class="row"><img src="${F.img(e.id)}" style="width:52px;height:52px;border-radius:12px;object-fit:cover;background:#fff" alt=""><div class="sp"><h3>${esc(F.ex(e.id).n)}</h3>${e.note ? `<p class="mu xs">${esc(e.note)}</p>` : ''}</div></div><div style="margin-top:10px">${e.sets.map((s, i) => `<div class="kv"><span class="mu">Подход ${i + 1}</span><b>${md === 'wr' ? s.w + ' кг × ' + s.r : s.r + ' ' + unitOf(md)}${s.pr ? '<span class="pr-badge">РЕКОРД</span>' : ''}</b></div>`).join('')}</div></div>`; }).join('')}
        <div class="card"><h3>Мышцы в этой тренировке</h3><div class="center" style="margin-top:6px">${F.bodyMap(F.loadLevels(F.muscleLoad([w]), 6), 200)}</div></div>
        <button class="btn block" data-share style="margin-top:14px">Поделиться картинкой</button>
        <button class="btn ghost block" data-repeat style="margin-top:10px">Повторить эту тренировку</button>
        <button class="btn danger block" data-del style="margin-top:10px">Удалить запись</button>`;
    },
    bind: (v, { id }) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-info],[data-del],[data-repeat],[data-share]'); if (!t) return;
        if (t.hasAttribute('data-share')) { F.shareWorkout(S().workouts.find((x) => x.id === id)); return; }
        if (t.dataset.info) F.go('exinfo', { id: t.dataset.info });
        if (t.hasAttribute('data-del')) F.confirm('Удалить эту тренировку из истории?', () => { S().workouts = S().workouts.filter((x) => x.id !== id); F.save(true); F.back(); }, 'Удалить', true);
        if (t.hasAttribute('data-repeat')) {
          if (S().active) { F.toast('Сначала завершите текущую тренировку'); return; }
          const w = S().workouts.find((x) => x.id === id);
          S().active = { id: F.uid(), name: w.name, progName: 'Повтор', start: Date.now(), prog: null, ex: w.ex.map((e) => ({ id: e.id, type: 'a', target: '', rest: S().settings.rest, note: e.note || '', sets: e.sets.map((s) => ({ w: s.w, r: s.r, done: false })) })) };
          F.save(true); F.keepOn(true); F.go('workout', {}, { root: true });
        }
      };
    }
  };

  /* ---------- программы ---------- */
  F.screens.programs = {
    html: () => {
      const cur = S().profile.program;
      const card = (p) => `<div class="card" data-prog="${p.id}" style="padding:0"><div class="art" style="height:120px;border:0;border-radius:0"><img src="img/${p.img}.webp" alt=""><div class="cap"><div class="row">${p.my ? '<span class="tag pk">Моя</span>' : ''}${p.author ? `<span class="tag gd">${esc(p.author)}</span>` : ''}<span class="tag cy">${p.place === 'gym' ? 'Зал' : p.place === 'home' ? 'Дом' : 'Где угодно'}</span><span class="tag">${p.days} в неделю</span>${p.id === cur ? '<span class="tag ok">Текущая</span>' : ''}</div></div></div><div style="padding:12px 16px 16px"><h3>${esc(p.name)}</h3><p class="mu sm" style="margin-top:4px">${esc(p.about)}</p></div></div>`;
      const my = PROGRAMS.filter((p) => p.my);
      return F.top('Программы', 'Подходы и повторы подстраиваются под вашу цель') +
        `<div class="card glow" style="margin-top:4px"><div class="row"><div class="sp"><h3>Своя программа</h3><p class="mu sm" style="margin-top:4px">Соберите несколько тренировочных дней из 1000+ упражнений: приложение будет чередовать их само.</p></div></div><button class="btn block sm" data-newprog style="margin-top:12px">+ Создать программу</button></div>
        ${my.length ? `<div class="sec"><h2>Мои программы</h2></div>${my.map(card).join('')}` : ''}
        <div class="sec" style="margin-top:4px"><h2>Основные</h2></div>${PROGRAMS.filter((p) => !p.extra && !p.my && !p.grp).map(card).join('')}
        <div class="sec"><h2>Ещё программы</h2><span class="mu sm">новое</span></div>${PROGRAMS.filter((p) => p.grp === 'more' && !p.extra).map(card).join('')}
         <div class="sec"><h2>Дополнительные</h2></div>${PROGRAMS.filter((p) => p.extra).map(card).join('')}`;
    },
    bind: (v) => { v.onclick = (e) => { if (e.target.closest('[data-newprog]')) { F.editProg(); return; } const t = e.target.closest('[data-prog]'); if (t) F.go('progdetail', { id: t.dataset.prog }); }; }
  };
  F.screens.progdetail = {
    html: ({ id }) => {
      const p = PROGRAMS.find((x) => x.id === id); if (!p) return F.top('Программа не найдена'); const pf = S().profile; const cur = pf.program === id;
      return `<div class="art" style="height:210px;margin:-14px -16px 0;border-radius:0 0 26px 26px;border:0"><img src="img/${p.img}.webp" alt=""><button class="back" data-back style="position:absolute;top:calc(14px + var(--safe-t));left:16px;z-index:3;background:rgba(7,6,13,.6)"></button><div class="cap"><span class="tag cy">${p.days} ${F.plural(p.days, 'день', 'дня', 'дней')} в неделю</span><h1 style="margin-top:6px">${esc(p.name)}</h1></div></div>
        <p class="mu" style="margin-top:14px">${esc(p.about)}</p>
        <div class="tip" style="margin-top:12px">Под вашу цель «${F.GOALS[pf.goal].name.toLowerCase()}»: базовые упражнения <b>${F.scheme('m', pf.goal, pf.level, 'Barbell_Squat').sets} × ${F.scheme('m', pf.goal, pf.level, 'Barbell_Squat').range}</b>, остальные <b>${F.scheme('a', pf.goal, pf.level, 'Barbell_Curl').sets} × ${F.scheme('a', pf.goal, pf.level, 'Barbell_Curl').range}</b>.</div>
        ${p.plan.map((d, i) => `<div class="card"><div class="row"><h3 class="sp">${esc(d.name)}</h3>${p.extra || !cur ? `<button class="btn sm ghost" data-once="${i}">Сделать сейчас</button>` : ''}</div><div class="list" style="margin-top:6px">${d.ex.map(([eid, t]) => { const sc = F.scheme(t, pf.goal, pf.level, eid); return `<div class="li" data-info="${eid}" style="padding:8px 0"><img class="th" style="width:44px;height:44px;border-radius:12px" src="${F.img(eid)}" loading="lazy" alt=""><div class="tx"><b class="ell" style="font-size:14px">${esc(F.ex(eid).n)}</b><span>${sc.sets} × ${sc.range}</span></div></div>`; }).join('')}</div></div>`).join('')}
        ${p.watch ? `<div class="sec"><h2>Видео по теме</h2></div><div class="card" style="padding:4px 14px"><div class="list">${p.watch.map(([n, q]) => `<div class="li"><div class="tx"><b>${esc(n)}</b></div><button class="chip" data-url="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">YouTube</button><button class="chip" data-url="https://rutube.ru/search/?query=${encodeURIComponent(q)}">RuTube</button></div>`).join('')}</div></div>` : ''}
        ${p.src ? `<p class="mu2 xs" style="margin-top:12px">Источник идеи: ${esc(p.src)}. Упражнения подобраны из базы приложения.</p>` : ''}
        ${!p.extra ? (cur ? '<p class="center mu" style="margin-top:16px">Это ваша текущая программа</p>' : `<button class="btn block" data-set style="margin-top:16px">Сделать моей программой</button>`) : ''}
        ${p.my ? '<div class="grid2" style="margin-top:12px"><button class="btn ghost" data-editp>Изменить</button><button class="btn danger" data-delp>Удалить</button></div>' : '<button class="btn ghost block" data-copyp style="margin-top:12px">Скопировать и изменить под себя</button>'}`;
    },
    bind: (v, { id }) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-info],[data-set],[data-once],[data-editp],[data-delp],[data-copyp],[data-url]'); if (!t) return;
        if (t.dataset.url) { F.openUrl(t.dataset.url); return; }
        const p = PROGRAMS.find((x) => x.id === id);
        if (t.dataset.info) F.go('exinfo', { id: t.dataset.info });
        if (t.hasAttribute('data-set')) F.confirm('Сменить программу?', () => { F.setProgram(id); F.toast('Программа изменена'); F.go('train', {}, { root: true }); }, 'Да, сменить', false, `Новая программа «${esc(p.name)}» начнётся с первого дня. История тренировок и рекорды сохранятся.`);
        if (t.hasAttribute('data-editp')) F.editProg(p);
        if (t.hasAttribute('data-copyp')) F.editProg(Object.assign(JSON.parse(JSON.stringify(p)), { id: null, name: p.name + ' (моя)', my: true, extra: false }));
        if (t.hasAttribute('data-delp')) F.confirm('Удалить программу?', () => {
          S().myprogs = S().myprogs.filter((x) => x.id !== id); F.syncProgs();
          if (S().profile.program === id) { S().profile.program = F.pickProgram(S().profile); S().progDay = 0; }
          F.save(true); F.toast('Программа удалена'); F.go('programs', {}, { replace: true });
        }, 'Удалить', true, `«${esc(p.name)}» исчезнет из списка. Прошедшие тренировки останутся в истории.`);
        if (t.dataset.once != null) F.startWorkout(+t.dataset.once, { program: id });
      };
    }
  };

  /* ---------- база упражнений ---------- */
  let exState = { q: '', group: '', eq: '', lim: 40 };
  const matchEx = () => {
    const q = exState.q.trim().toLowerCase();
    const gm = exState.group ? F.GROUPS[exState.group] : null;
    let res = EX.filter((x) => (!gm || x.m.some((m) => gm.includes(m))) && (!exState.eq || x.q === exState.eq) && (!q || x.n.toLowerCase().includes(q) || x.e.toLowerCase().includes(q)));
    const pop = new Set(PROGRAMS.flatMap((p) => p.plan.flatMap((d) => d.ex.map((e) => e[0]))));
    res.sort((a, b) => (pop.has(b.i) - pop.has(a.i)) || ((a.c === 'strength' ? 0 : 1) - (b.c === 'strength' ? 0 : 1)));
    return res;
  };
  const exItems = (list) => list.slice(0, exState.lim).map((x) => `<div class="li" data-ex="${x.i}"><img class="th" src="${F.img(x.i)}" loading="lazy" alt=""><div class="tx"><b>${esc(x.n)}</b><span>${x.m.map((m) => F.MUS[m]).join(', ')} · ${F.EQ[x.q] || ''}</span></div>${exPick ? '<button class="plus" aria-label="Добавить"></button>' : '<span class="chev"></span>'}</div>`).join('');
  let exPick = null;
  F.screens.exbase = {
    html: (p) => {
      exPick = p.pick ? p : null;
      if (p.group !== undefined && !p._g) { exState.group = p.group; p._g = 1; } else if (!p._g) { p._g = 1; exState.group = ''; }
      exState.lim = 40;
      const list = matchEx();
      return F.top(p.pick ? (p.pick === 'swap' ? 'Заменить на…' : 'Добавить упражнение') : 'База упражнений', p.pick === 'prog' ? 'Нажимайте на упражнения, затем «Назад»' : `${EX.length} упражнений с фото`) +
        `<div class="search"><input class="inp" id="exq" placeholder="Поиск: жим, присед, бицепс…" value="${esc(exState.q)}"></div>
        <div class="chips" style="margin-top:12px"><button class="chip ${!exState.group ? 'on' : ''}" data-g="">Все</button>${Object.keys(F.GROUPS).map((g) => `<button class="chip ${exState.group === g ? 'on' : ''}" data-g="${g}">${g}</button>`).join('')}</div>
        <div class="chips"><button class="chip ${!exState.eq ? 'on' : ''}" data-q="">Любой инвентарь</button>${['body only', 'dumbbell', 'barbell', 'machine', 'cable', 'kettlebells', 'bands'].map((q) => `<button class="chip ${exState.eq === q ? 'on' : ''}" data-q="${q}">${F.EQ[q]}</button>`).join('')}</div>
        <p class="mu sm" id="excnt" style="margin:6px 2px 0">Найдено: ${list.length}</p>
        <div class="card" style="margin-top:8px;padding:4px 14px"><div class="list" id="exlist">${exItems(list) || '<div class="empty">Ничего не найдено</div>'}</div></div>
        <button class="btn ghost block ${list.length > exState.lim ? '' : 'hide'}" id="exmore" style="margin-top:12px">Показать ещё</button>`;
    },
    bind: (v, p) => {
      const refresh = () => { const l = matchEx(); $('#exlist').innerHTML = exItems(l) || '<div class="empty">Ничего не найдено</div>'; $('#excnt').textContent = 'Найдено: ' + l.length; $('#exmore').classList.toggle('hide', l.length <= exState.lim); };
      let qt = 0;
      $('#exq').oninput = (e) => { clearTimeout(qt); qt = setTimeout(() => { exState.q = e.target.value; exState.lim = 40; refresh(); }, 150); };
      v.onclick = (e) => {
        const t = e.target.closest('[data-g],[data-q],[data-ex],#exmore'); if (!t) return;
        if (t.dataset.g !== undefined) { exState.group = t.dataset.g; exState.lim = 40; $$('[data-g]').forEach((b) => b.classList.toggle('on', b === t)); refresh(); return; }
        if (t.dataset.q !== undefined) { exState.eq = t.dataset.q; exState.lim = 40; $$('[data-q]').forEach((b) => b.classList.toggle('on', b === t)); refresh(); return; }
        if (t.id === 'exmore') { exState.lim += 60; refresh(); return; }
        if (t.dataset.ex) {
          const id = t.dataset.ex;
          if (exPick && exPick.pick === 'prog') {
            const d = F._pdraft && F._pdraft.plan[exPick.day]; if (!d) { F.back(); return; }
            d.ex.push([id, F.exType(id)]); F._pdraft.dirty = 1; F.vibrate(10);
            F.toast(`Добавлено в «${d.name}»: ${F.ex(id).n} (всего ${d.ex.length})`); return;
          }
          if (exPick && e.target.closest('.plus') || exPick && exPick.pick) {
            const w = S().active; if (!w) { F.back(); return; }
            const ne = buildEx(id, F.exType(id));
            if (exPick.pick === 'swap') { w.ex[exPick.idx] = ne; F.toast('Упражнение заменено'); }
            else { w.ex.push(ne); F.toast('Добавлено: ' + F.ex(id).n); }
            F.save(); F.back(); return;
          }
          F.go('exinfo', { id });
        }
      };
    }
  };

  /* ---------- карточка упражнения ---------- */
  F.screens.exinfo = {
    html: ({ id, en }) => {
      const x = F.ex(id); const rec = F.records(id); const md = F.mode(id); const cues = CUES[id];
      const hist = []; S().workouts.forEach((w) => w.ex.forEach((e) => { if (e.id === id) { const b = Math.max(...e.sets.map((s) => F.e1rm(s.w, s.r))); hist.push({ x: w.start, y: md === 'wr' ? F.r1(b) : Math.max(...e.sets.map((s) => s.r)) }); } }));
      const q = encodeURIComponent(x.n + ' техника выполнения');
      return F.top(esc(x.n), esc(x.e)) +
        `<div class="exphoto">${x.one ? `<img src="${F.img(id, 0)}" alt="" style="animation:none;opacity:1">` : `<img src="${F.img(id, 0)}" alt=""><img class="b" src="${F.img(id, 1)}" alt="">`}</div>
        <div class="row wrap" style="margin-top:12px">${x.m.map((m) => `<span class="tag pk">${F.MUS[m]}</span>`).join('')}${x.s.map((m) => `<span class="tag">${F.MUS[m]}</span>`).join('')}<span class="tag cy">${F.EQ[x.q] || ''}</span>${x.l ? `<span class="tag gd">${F.LVL[x.l]}</span>` : ''}</div>
        <div class="card" style="margin-top:12px"><div class="row"><h3 class="sp">Какие мышцы работают</h3>${F.isBar(id) ? '<button class="link" data-plates>Блины</button>' : ''}</div><div class="center" style="margin-top:6px">${F.bodyMap(Object.assign({}, ...x.s.map((m) => ({ [m]: 0.4 })), ...x.m.map((m) => ({ [m]: 1 }))), 220)}</div><p class="mu2 xs center"><b style="color:var(--pk)">●</b> основные · <b style="color:var(--vi)">●</b> помогают</p></div>
        ${rec.e1 || rec.r ? `<div class="stats" style="margin-top:14px">${md === 'wr' ? `<div class="stat"><b>${F.r1(rec.w)}</b><span>Макс. вес, кг</span></div><div class="stat"><b>${F.r1(rec.e1)}</b><span>Расч. 1ПМ, кг</span></div>` : ''}<div class="stat"><b>${rec.r}</b><span>Макс. ${unitOf(md)}</span></div></div>` : ''}
        ${hist.length > 1 ? `<div class="card" style="margin-top:12px"><h3>${md === 'wr' ? 'Расчётный максимум (1ПМ)' : 'Лучший результат'}</h3><canvas class="chart" id="exch"></canvas></div>` : ''}
        ${cues ? `<div class="sec"><h2>Как делать</h2></div><div class="card"><ol class="steps">${cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></div>` : ''}
        <div class="sec"><h2>Видео техники</h2></div>
        <div class="grid2"><button class="btn ghost" data-url="https://www.youtube.com/results?search_query=${q}">YouTube</button><button class="btn ghost" data-url="https://rutube.ru/search/?query=${q}">RuTube</button></div>
        ${!x.t.length && x.te && x.te.length ? `<div class="sec"><h2>Описание</h2><span class="mu xs">на английском, wger.de</span></div><div class="card"><ol class="steps">${x.te.map((c) => `<li class="sm">${esc(c)}</li>`).join('')}</ol></div>` : ''}
        ${x.src === 'wger' ? '<p class="mu2 xs" style="margin-top:10px">Фото: wger.de, лицензия CC BY-SA</p>' : ''}
        ${x.t.length ? `<div class="sec"><h2>Подробно</h2><button class="link" data-en>${en ? 'По-русски' : 'Оригинал (EN)'}</button></div><div class="card"><ol class="steps">${(en ? x.te : x.t).map((c) => `<li class="sm">${esc(c)}</li>`).join('')}</ol>${en ? '' : '<p class="mu2 xs" style="margin-top:12px">Подробное описание переведено автоматически</p>'}</div>` : ''}`;
    },
    bind: (v, p) => {
      const md = F.mode(p.id);
      const cv = $('#exch'); if (cv) { const pts = []; S().workouts.forEach((w) => w.ex.forEach((e) => { if (e.id === p.id) pts.push({ x: w.start, y: md === 'wr' ? F.r1(Math.max(...e.sets.map((s) => F.e1rm(s.w, s.r)))) : Math.max(...e.sets.map((s) => s.r)) }); })); F.lineChart(cv, pts); }
      v.onclick = (e) => { const t = e.target.closest('[data-url],[data-en],[data-plates]'); if (!t) return; if (t.hasAttribute('data-plates')) { F.plateCalc(F.records(p.id).w || 60); return; } if (t.dataset.url) F.openUrl(t.dataset.url); if (t.hasAttribute('data-en')) { p.en = !p.en; F.rerender(); } };
    }
  };
})();
