/* Главная «Сегодня» и «Прогресс» */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  const S = () => F.S;

  const TIPS = [
    'Записывайте каждый подход. То, что измеряется, растёт.',
    'Сон 7–9 часов делает для мышц больше, чем любые добавки.',
    'Прибавляйте вес, только когда все подходы получились чисто.',
    'Белок в каждом приёме пищи: творог, яйца, мясо, рыба, бобовые.',
    'Пропустили тренировку? Не страшно. Главное не пропустить две подряд.',
    'Разминка 5–10 минут снижает риск травм и улучшает результат.',
    'Вес тела скачет на 1–2 кг в день из-за воды. Смотрите на тренд за неделю.',
    'Пейте воду в течение дня, а не всю норму залпом вечером.',
    'Прогресс не всегда линейный. Иногда неделя «на месте» и есть подготовка к рывку.',
    'Шаги тоже считаются: 7–10 тысяч в день заметно помогают похудению.',
    'Техника важнее веса. Лучше 40 кг чисто, чем 60 кг с «читингом».',
    'Фото раз в 2 недели при одинаковом свете покажут изменения лучше зеркала.'
  ];

  F.screens.today = {
    html: () => {
      const s = S(), p = s.profile, T = s.targets; const h = new Date().getHours();
      const hi = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
      const pr = F.program(), nd = F.nextDay(); const ws = F.weekStart(); const wc = F.weekCount(ws); const streak = F.weekStreak();
      const days = Array.from({ length: 7 }, (_, i) => { const d = F.addDays(ws, i); const k = F.dk(d); const done = s.workouts.some((w) => F.dk(w.start) === k); return `<div class="${done ? 'done' : ''} ${k === F.dk() ? 'today' : ''}">${F.WD[i]}<b>${d.getDate()}</b></div>`; }).join('');
      const t = F.dayTotals(F.dk()); const lastW = s.weights[s.weights.length - 1];
      const tip = TIPS[Math.floor(Date.now() / 864e5) % TIPS.length];
      return `<div class="row" style="gap:12px"><button data-go="pedit" style="padding:0;border:0;background:none" aria-label="Профиль">${F.ava(48, 16)}</button><div class="sp" style="min-width:0"><p class="mu sm">${hi},</p><h1 class="ell">${esc(p.name)}</h1></div><div class="row" style="gap:6px;background:var(--card);border:1px solid var(--line2);padding:6px 12px 6px 6px;border-radius:999px" data-go="achievements"><img src="img/streak.webp" style="width:34px;height:34px;border-radius:50%;object-fit:cover" alt=""><div><b class="disp" style="font-size:15px">${streak}</b><div class="mu2" style="font-size:10px;line-height:1">${F.plural(streak, 'неделя', 'недели', 'недель')}</div></div></div></div>
        ${s.active ? `<div class="card glow" style="margin-top:16px"><div class="row"><div class="sp"><span class="tag pk">Тренировка идёт</span><h3 style="margin-top:6px">${esc(s.active.name)}</h3><p class="mu xs">${F.doneSets(s.active)} подходов сделано</p></div><button class="btn sm" data-go="workout">Продолжить</button></div></div>` : `
        <div class="art" id="t-start" style="height:250px;margin-top:16px"><img src="img/${pr.img}.webp" alt=""><div class="cap"><span class="tag cy">${esc(pr.name)}</span><h2 style="margin-top:6px">${esc(nd.name)}</h2><p class="sm" style="color:#d8d3ea;margin:4px 0 12px">${nd.ex.length} ${F.plural(nd.ex.length, 'упражнение', 'упражнения', 'упражнений')} · около ${nd.ex.length * 8} мин</p><button class="btn block" data-startw>Начать тренировку</button></div></div>`}
        <div class="card" style="margin-top:12px"><div class="row" style="margin-bottom:12px"><h3 class="sp">Неделя</h3><span class="mu sm">${wc} из ${p.days} ${wc >= p.days ? '· цель выполнена' : ''}</span></div><div class="week">${days}</div></div>
        <div style="margin-top:12px" id="t-lvl">${F.levelCard(true)}</div>
        <div class="card" id="t-food" data-go="food"><div class="row" style="margin-bottom:12px"><h3 class="sp">Питание сегодня</h3><button class="plus" data-addfood aria-label="Добавить еду"></button></div>${F.macroBlock(t, T)}</div>
        <div class="card" id="t-water">${F.waterBlock(F.dk())}</div>
        <div class="grid2" style="margin-top:12px"><div class="card" data-weigh style="margin:0"><p class="mu sm">Вес</p><div class="disp" style="font-size:22px;margin-top:4px">${lastW ? String(lastW.v).replace('.', ',') : '—'} <span class="mu sm">кг</span></div><p class="link" style="padding:4px 0 0">Взвеситься</p></div>
          <div class="card" data-go="progress" style="margin:0"><p class="mu sm">Всего тренировок</p><div class="disp" style="font-size:22px;margin-top:4px">${s.workouts.length}</div><p class="link" style="padding:4px 0 0">Прогресс</p></div></div>
        <div class="tip" style="margin-top:12px"><b>Совет дня.</b> ${tip}</div>`;
    },
    bind: (v) => {
      F.paintRings(v);
      v.onclick = (e) => {
        const t = e.target.closest('[data-water],[data-addfood],[data-startw],[data-weigh],[data-go]'); if (!t) return;
        if (t.dataset.water) { F.waterClick(F.dk(), t.dataset.water); return; }
        if (t.hasAttribute('data-addfood')) { F.setFoodDay(F.dk()); const h = new Date().getHours(); F.go('foodsearch', { meal: h < 11 ? 'b' : h < 16 ? 'l' : h < 21 ? 'd' : 's', day: F.dk() }); return; }
        if (t.hasAttribute('data-startw')) { F.startWorkout(); return; }
        if (t.hasAttribute('data-weigh')) { F.addWeight(); return; }
        if (t.dataset.go) { const g = t.dataset.go; if (g === 'food') F.setFoodDay(F.dk()); F.go(g, {}, { root: ['food', 'progress'].includes(g) }); }
      };
    }
  };

  F.startTour = () => {
    if (!F.cur() || F.cur().name !== 'today') F.go('today', {}, { root: true });
    setTimeout(() => F.tour([
      { sel: S().active ? null : '#t-start', title: 'Тренировка на сегодня', text: 'Здесь следующий день вашей программы. Нажмите «Начать тренировку»: упражнения, подходы и вес уже подобраны под вашу цель.' },
      { sel: '#t-lvl', title: 'Уровень и опыт', text: 'За тренировки, рекорды, дневник питания и взвешивания начисляется опыт. Растите от «Новичка» до «Легенды»!' },
      { sel: '#t-food', title: 'Питание', text: 'Плюс справа добавляет еду: поиск по базе, штрихкод с упаковки или быстрый ввод калорий. Кольца показывают, сколько осталось до нормы.' },
      { sel: '#t-water', title: 'Вода', text: 'Нажимайте на стаканы (по 250 мл) или на «+ своё», чтобы вписать любое количество.' },
      { sel: '#nav [data-tab="train"]', scroll: false, rad: 14, title: 'Тренировки', text: 'Ваша программа по дням, готовые и свои программы, база из 1000+ упражнений с фото и техникой, история.' },
      { sel: '#nav [data-tab="food"]', scroll: false, rad: 14, title: 'Дневник питания', text: 'Завтрак, обед, ужин и перекусы, свои продукты и рецепты, меню на день.' },
      { sel: '#nav [data-tab="progress"]', scroll: false, rad: 14, title: 'Прогресс', text: 'Вес, замеры, фото «до и после», рекорды и графики.' },
      { sel: '#nav [data-tab="profile"]', scroll: false, rad: 14, title: 'Профиль', text: 'Аватар и ваши данные, нормы, видео авторов, достижения и резервная копия. Это обучение можно пройти снова в настройках.' }
    ].filter((x) => x.sel), () => { S().tips.tour = 1; F.save(); }), 350);
  };

  F.addWeight = () => {
    const last = S().weights[S().weights.length - 1];
    F.ask('Ваш вес сегодня', last ? last.v : '', 'кг', (v) => {
      if (v < 30 || v > 300) return F.toast('Проверьте вес');
      const today = F.dk(); const W = S().weights; const i = W.findIndex((x) => F.dk(x.d) === today);
      if (i >= 0) W[i].v = v; else W.push({ d: Date.now(), v });
      S().profile.weight = v; S().targets = F.calcTargets(S().profile);
      F.save(true); F.checkAch(); F.toast('Вес записан. Норма калорий обновлена'); F.rerender();
    }, { sub: 'Лучше взвешиваться утром натощак' });
  };

  /* ---------- Прогресс ---------- */
  let tab = 'body';
  const MEAS = [['waist', 'Талия'], ['chest', 'Грудь'], ['hips', 'Бёдра (ягодицы)'], ['arm', 'Бицепс'], ['thigh', 'Бедро'], ['neck', 'Шея']];
  const bodyTab = () => {
    const W = S().weights; const p = S().profile; const last = W[W.length - 1], first = W[0];
    const diff = last && first ? F.r1(last.v - first.v) : 0; const m = S().measures; const lm = m[m.length - 1] || {}; const fm = m[0] || {};
    return `<div class="card"><div class="row"><div class="sp"><h3>Вес</h3><p class="mu sm">${last ? `Сейчас ${String(last.v).replace('.', ',')} кг${W.length > 1 ? ` · ${diff > 0 ? '+' : ''}${String(diff).replace('.', ',')} кг с начала` : ''}` : 'Нет данных'}</p></div><button class="btn sm" data-weigh>+ Вес</button></div>
      <canvas class="chart" id="wch" style="margin-top:10px"></canvas>${p.goalWeight ? `<p class="mu2 xs">Пунктир: цель ${String(p.goalWeight).replace('.', ',')} кг</p>` : ''}</div>
      <div class="card"><div class="row"><div class="sp"><h3>Замеры</h3><p class="mu sm">${m.length ? 'Последний: ' + F.dateHuman(lm.d) : 'Обхваты в сантиметрах'}</p></div><button class="btn sm ghost" data-meas>+ Замер</button></div>
      ${m.length ? MEAS.filter(([k]) => lm[k]).map(([k, n]) => { const d = fm[k] && m.length > 1 ? F.r1(lm[k] - fm[k]) : null; return `<div class="kv"><span class="mu">${n}</span><b>${String(lm[k]).replace('.', ',')} см${d ? ` <span style="color:${d < 0 ? 'var(--ok)' : 'var(--pk)'};font-weight:700">${d > 0 ? '+' : ''}${String(d).replace('.', ',')}</span>` : ''}</b></div>`; }).join('') : '<p class="mu sm" style="margin-top:10px">Сантиметр часто честнее весов: при наборе мышц вес может стоять, а талия уменьшаться.</p>'}</div>
      <div class="card"><div class="row"><div class="sp"><h3>Фото прогресса</h3><p class="mu sm">Хранятся только на телефоне</p></div><label class="btn sm ghost" style="position:relative;overflow:hidden">+ Фото<input type="file" accept="image/*" id="ph" style="position:absolute;inset:0;opacity:0"></label></div><div id="phs" class="grid2" style="margin-top:12px;grid-template-columns:repeat(3,1fr);gap:8px"></div></div>`;
  };
  const strengthTab = () => {
    const ids = {}; S().workouts.forEach((w) => w.ex.forEach((e) => { if (F.mode(e.id) === 'wr') ids[e.id] = (ids[e.id] || 0) + 1; }));
    const list = Object.keys(ids).map((id) => ({ id, n: ids[id], r: F.records(id) })).sort((a, b) => b.n - a.n);
    if (!list.length) return '<div class="card empty"><img src="img/goal_strength.webp" style="width:120px;height:120px;border-radius:50%;object-fit:cover;margin:0 auto 14px" alt=""><h3>Рекорды появятся после тренировок</h3><p class="mu sm" style="margin-top:6px">Мы считаем расчётный максимум (1ПМ) по формуле Эпли: вес, который вы могли бы поднять один раз.</p></div>';
    return `<div class="tip"><b>1ПМ</b>: расчётный максимум на один повтор. Растёт 1ПМ, значит растёт сила, даже если вы работаете на 8–12 повторов.</div>
      <div class="card" style="margin-top:12px;padding:4px 14px"><div class="list">${list.map((x) => `<div class="li" data-info="${x.id}"><img class="th" src="${F.img(x.id)}" alt="" loading="lazy"><div class="tx"><b>${esc(F.ex(x.id).n)}</b><span>Макс. ${F.r1(x.r.w)} кг · ${x.n} ${F.plural(x.n, 'тренировка', 'тренировки', 'тренировок')}</span></div><div class="center"><b class="disp gt" style="font-size:17px">${F.r1(x.r.e1)}</b><div class="mu2" style="font-size:10px">1ПМ, кг</div></div></div>`).join('')}</div></div>`;
  };
  const trainTab = () => {
    const W = S().workouts; const tot = W.reduce((a, w) => a + (w.end - w.start), 0); const vol = W.reduce((a, w) => a + (w.vol || 0), 0);
    const ws0 = F.weekStart(); const weeks = Array.from({ length: 8 }, (_, i) => F.addDays(ws0, -7 * (7 - i)));
    const mus = {}; const since = Date.now() - 30 * 864e5; W.filter((w) => w.start > since).forEach((w) => w.ex.forEach((e) => { const g = F.groupOf(F.ex(e.id).m[0]); mus[g] = (mus[g] || 0) + e.sets.length; }));
    const mx = Math.max(1, ...Object.values(mus));
    const start = F.addDays(F.weekStart(), -7 * 11); const cnt = {}; W.forEach((w) => { const k = F.dk(w.start); cnt[k] = (cnt[k] || 0) + 1; });
    const cells = Array.from({ length: 84 }, (_, i) => { const d = F.addDays(start, i); const k = F.dk(d); const c = cnt[k] || 0; return `<i class="${c ? (c > 1 ? 'l2' : 'l1') : ''} ${k === F.dk() ? 'today' : ''}">${d > new Date() ? '' : d.getDate()}</i>`; }).join('');
    return `<div class="stats"><div class="stat"><b>${W.length}</b><span>Тренировок</span></div><div class="stat"><b>${Math.round(tot / 36e5)}</b><span>Часов</span></div><div class="stat"><b>${vol >= 1e4 ? F.r1(vol / 1000) + ' т' : F.fmt(vol)}</b><span>Тоннаж${vol >= 1e4 ? '' : ', кг'}</span></div></div>
      <div style="margin-top:12px">${F.weekMapCard()}</div>
      <div class="card"><h3>Тренировки по неделям</h3><canvas class="chart" id="wkch" style="height:160px"></canvas></div>
      <div class="card"><h3>Календарь за 12 недель</h3><div class="cal" style="margin-top:12px">${F.WD.map((d) => `<i class="h">${d}</i>`).join('')}${cells}</div></div>
      <div class="card"><h3>Подходы по мышцам за 30 дней</h3>${Object.keys(mus).length ? Object.entries(mus).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<div style="margin-top:12px"><div class="row" style="justify-content:space-between;font-size:13px"><span>${g}</span><b>${n}</b></div><div class="bar" style="margin-top:6px"><i style="width:${(n / mx) * 100}%"></i></div></div>`).join('') : '<p class="mu sm" style="margin-top:8px">Нет данных за последний месяц</p>'}</div>`;
  };
  const foodTab = () => {
    const T = S().targets; const days = Array.from({ length: 14 }, (_, i) => F.dk(F.addDays(new Date(), i - 13)));
    const tots = days.map((k) => F.dayTotals(k)); const logged = tots.filter((t) => t.n);
    const avg = (f) => (logged.length ? logged.reduce((a, t) => a + t[f], 0) / logged.length : 0);
    return `<div class="stats"><div class="stat"><b>${F.fmt(avg('k'))}</b><span>Ср. ккал</span></div><div class="stat"><b>${Math.round(avg('p'))}</b><span>Ср. белок, г</span></div><div class="stat"><b>${F.foodStreak()}</b><span>Дней подряд</span></div></div>
      <div class="card" style="margin-top:12px"><h3>Калории за 14 дней</h3><canvas class="chart" id="kch" style="height:170px"></canvas><p class="mu2 xs">Пунктир: ваша норма ${F.fmt(T.kcal)} ккал</p></div>
      <div class="card"><h3>Белок за 14 дней</h3><canvas class="chart" id="pch" style="height:150px"></canvas><p class="mu2 xs">Пунктир: норма ${T.p} г</p></div>
      <div class="card"><h3>Ваши нормы</h3><div class="kv"><span class="mu">Калории</span><b>${F.fmt(T.kcal)} ккал</b></div><div class="kv"><span class="mu">Белки / жиры / углеводы</span><b>${T.p} / ${T.f} / ${T.c} г</b></div><div class="kv"><span class="mu">Базовый обмен</span><b>${F.fmt(T.bmr)} ккал</b></div><div class="kv"><span class="mu">Расход с активностью</span><b>${F.fmt(T.tdee)} ккал</b></div></div>`;
  };

  F.screens.progress = {
    html: () => `<h1>Прогресс</h1><div class="seg" style="margin-top:14px">${[['body', 'Тело'], ['strength', 'Сила'], ['train', 'Тренировки'], ['food', 'Питание']].map(([k, n]) => `<button data-pt="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div style="margin-top:14px">${{ body: bodyTab, strength: strengthTab, train: trainTab, food: foodTab }[tab]()}</div>`,
    bind: (v) => {
      if (tab === 'body') {
        const cv = $('#wch'); F.lineChart(cv, S().weights.map((w) => ({ x: w.d, y: w.v })), { target: S().profile.goalWeight || null });
        drawPhotos();
        $('#ph').onchange = (e) => { const f = e.target.files[0]; if (f) addPhoto(f); };
      }
      if (tab === 'train') { const ws0 = F.weekStart(); const weeks = Array.from({ length: 8 }, (_, i) => F.addDays(ws0, -7 * (7 - i))); F.barChart($('#wkch'), weeks.map((w) => F.weekCount(w)), weeks.map((w) => w.getDate() + '.' + String(w.getMonth() + 1).padStart(2, '0')), { target: S().profile.days, showVals: true }); }
      if (tab === 'food') { const days = Array.from({ length: 14 }, (_, i) => F.addDays(new Date(), i - 13)); const tots = days.map((d) => F.dayTotals(F.dk(d))); const lb = days.map((d, i) => (i % 2 ? '' : String(d.getDate()))); F.barChart($('#kch'), tots.map((t) => Math.round(t.k)), lb, { target: S().targets.kcal }); F.barChart($('#pch'), tots.map((t) => Math.round(t.p)), lb, { target: S().targets.p, color1: '#22d3ee', color2: '#60a5fa' }); }
      v.onclick = (e) => {
        const t = e.target.closest('[data-pt],[data-weigh],[data-meas],[data-info],[data-photo]'); if (!t) return;
        if (t.dataset.pt) { tab = t.dataset.pt; F.rerender(); return; }
        if (t.hasAttribute('data-weigh')) { F.addWeight(); return; }
        if (t.hasAttribute('data-meas')) { measSheet(); return; }
        if (t.dataset.info) { F.go('exinfo', { id: t.dataset.info }); return; }
        if (t.dataset.photo) { photoSheet(t.dataset.photo); return; }
      };
    }
  };
  const measSheet = () => {
    const lm = S().measures[S().measures.length - 1] || {};
    F.sheet(`<h2>Новый замер</h2><p class="mu sm" style="margin-top:4px">Сантиметры. Заполните то, что измерили.</p><div class="grid2">${MEAS.map(([k, n]) => `<div class="field"><label>${n}</label><input class="inp" data-mk="${k}" inputmode="decimal" placeholder="${lm[k] || 'см'}"></div>`).join('')}</div><button class="btn block" id="msave" style="margin-top:16px">Сохранить</button>`, (p) => {
      $('#msave', p).onclick = () => { const o = { d: Date.now() }; let any = 0; $$('[data-mk]', p).forEach((i) => { const v = F.num(i.value); if (v) { o[i.dataset.mk] = v; any = 1; } }); if (!any) return F.toast('Введите хотя бы один замер'); S().measures.push(o); F.save(); F.closeSheet(); F.toast('Замер сохранён'); F.rerender(); };
    });
  };
  const drawPhotos = () => {
    F.idb.all().then((all) => { const el = $('#phs'); if (!el) return; all.sort((a, b) => b.d - a.d); el.innerHTML = all.length ? all.map((p) => `<div data-photo="${p.id}" style="position:relative;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:var(--bg3)"><img src="${p.src}" style="width:100%;height:100%;object-fit:cover" alt=""><span class="xs" style="position:absolute;left:6px;bottom:4px;font-weight:800;text-shadow:0 1px 4px #000">${new Date(p.d).getDate()} ${F.MON_S[new Date(p.d).getMonth()]}</span></div>`).join('') : '<p class="mu sm" style="grid-column:1/-1">Сделайте первое фото: спереди и сбоку, при одном свете.</p>'; }).catch(() => {});
  };
  const addPhoto = (file) => {
    const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); F.idb.put({ id: F.uid(), d: Date.now(), src: c.toDataURL('image/jpeg', 0.82) }).then(() => { F.toast('Фото сохранено'); drawPhotos(); }); }; img.src = r.result; }; r.readAsDataURL(file);
  };
  const photoSheet = (id) => {
    F.idb.all().then((all) => { const p = all.find((x) => x.id === id); if (!p) return; F.sheet(`<img src="${p.src}" style="width:100%;border-radius:16px" alt=""><p class="mu center" style="margin-top:10px">${F.dateHuman(p.d)}</p><button class="btn danger block" id="pdel" style="margin-top:12px">Удалить фото</button>`, (pn) => { $('#pdel', pn).onclick = () => F.idb.del(id).then(() => { F.closeSheet(); drawPhotos(); }); }); });
  };
})();
