/* Профиль, достижения, видео, настройки, резервная копия */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  const S = () => F.S;

  /* ---------- достижения ---------- */
  const W = () => S().workouts;
  const totalVol = () => W().reduce((a, w) => a + (w.vol || 0), 0);
  const prs = () => W().reduce((a, w) => a + (w.prs || 0), 0);
  const foodDays = () => Object.keys(S().food).filter((k) => F.dayTotals(k).n).length;
  const waterDays = () => Object.keys(S().food).filter((k) => (S().food[k].water || 0) >= S().targets.water).length;
  F.ACH = [
    ['w1', 'Первый шаг', 'Первая тренировка', 'streak', 0, () => W().length >= 1],
    ['w5', 'Втянулся', '5 тренировок', 'goal_strength', 0, () => W().length >= 5],
    ['w10', 'Десятка', '10 тренировок', 'goal_mass', 0, () => W().length >= 10],
    ['w25', 'Привычка', '25 тренировок', 'goal_strength', 60, () => W().length >= 25],
    ['w50', 'Железный', '50 тренировок', 'goal_mass', 200, () => W().length >= 50],
    ['w100', 'Легенда зала', '100 тренировок', 'progress', 0, () => W().length >= 100],
    ['s2', 'Две недели', 'Серия 2 недели подряд', 'streak', 40, () => F.weekStreak() >= 2],
    ['s4', 'Месяц без пропусков', 'Серия 4 недели', 'streak', 120, () => F.weekStreak() >= 4],
    ['s12', 'Квартал силы', 'Серия 12 недель', 'streak', 200, () => F.weekStreak() >= 12],
    ['pr1', 'Рекордсмен', 'Первый личный рекорд', 'goal_strength', 300, () => prs() >= 1],
    ['pr10', 'Растущая сила', '10 личных рекордов', 'goal_strength', 160, () => prs() >= 10],
    ['t10', '10 тонн', 'Суммарный тоннаж 10 т', 'goal_mass', 260, () => totalVol() >= 1e4],
    ['t100', '100 тонн', 'Суммарный тоннаж 100 т', 'progress', 300, () => totalVol() >= 1e5],
    ['f3', 'Осознанное питание', 'Дневник питания 3 дня', 'food', 0, () => foodDays() >= 3],
    ['f7', 'Неделя учёта', 'Дневник питания 7 дней', 'food', 60, () => foodDays() >= 7],
    ['f30', 'Мастер КБЖУ', 'Дневник питания 30 дней', 'food', 200, () => foodDays() >= 30],
    ['wa', 'Водный баланс', 'Норма воды 7 дней', 'goal_lose', 0, () => waterDays() >= 7],
    ['wg', 'На весах', '5 взвешиваний', 'goal_fit', 0, () => S().weights.length >= 5],
    ['early', 'Ранняя пташка', 'Тренировка до 9 утра', 'goal_fit', 300, () => W().some((w) => new Date(w.start).getHours() < 9)],
    ['night', 'Ночной режим', 'Тренировка после 21:00', 'home', 0, () => W().some((w) => new Date(w.start).getHours() >= 21)],
    ['goalw', 'Цель достигнута', 'Желаемый вес', 'progress', 120, () => { const p = S().profile; const l = S().weights[S().weights.length - 1]; const f = S().weights[0]; return !!(p.goalWeight && l && f && f.v !== p.goalWeight && Math.abs(l.v - p.goalWeight) <= 0.3); }]
  ];
  F.checkAch = () => {
    const got = []; F.ACH.forEach((a) => { if (!S().ach[a[0]] && a[5]()) { S().ach[a[0]] = Date.now(); got.push(a[0]); } });
    if (got.length) { F.save(); const a = F.ACH.find((x) => x[0] === got[0]); setTimeout(() => F.toast('Достижение: ' + a[1]), 600); }
    return got;
  };
  F.achCard = (id, force) => { const a = F.ACH.find((x) => x[0] === id); const on = force || S().ach[id]; return `<div class="${on ? 'on' : ''}"><img src="img/${a[3]}.webp" style="${on && a[4] ? `filter:hue-rotate(${a[4]}deg)` : ''}" alt=""><b>${a[1]}</b><span>${a[2]}</span></div>`; };
  F.screens.achievements = {
    html: () => { const n = Object.keys(S().ach).length; return F.top('Достижения', `Открыто ${n} из ${F.ACH.length}`) + `<div data-xp>${F.levelCard()}</div><button class="link" data-xp style="display:block;margin:-4px 0 14px">Как получать опыт?</button><div class="bar" style="margin-bottom:16px"><i style="width:${(n / F.ACH.length) * 100}%"></i></div><div class="ach">${F.ACH.map((a) => F.achCard(a[0])).join('')}</div>`; }
  ,
    bind: (v) => { v.onclick = (e) => { if (e.target.closest('[data-xp]')) { e.stopPropagation(); F.xpHelp(); } }; }
  };

  /* ---------- видео ---------- */
  /* [имя, описание, поисковый запрос, прямая ссылка на канал (если точно известна)] по разделам */
  const AUTH_GROUPS = [
    ['Блогеры и спортсмены', [
      ['Мини Пекка (Егор Харченко)', 'Бодибилдинг, тренировки, питание и коллабы с другими блогерами', 'МИНИ ПЕККА тренировка', 'https://www.youtube.com/channel/UCsNn10NI-vA30b5YKIRKWZw'],
      ['Татвол (Дамир Садыков)', 'Тренировки, диеты и челленджи, коллабы со Спасокукоцким и Сарычевым', 'Татвол тренировка', 'https://www.youtube.com/@tatwole'],
      ['Кирилл Сарычев', 'Пауэрлифтинг, жим лёжа, силовые тренировки', 'Кирилл Сарычев тренировка'],
      ['Юрий Спасокукоцкий', 'Техника, программы и питание для натурального атлета', 'Юрий Спасокукоцкий техника'],
      ['Денис Семенихин', 'Базовые упражнения, тренировки и мотивация', 'Денис Семенихин тренировка'],
      ['Владимир Шмонденко', 'Тренировки, питание и образ жизни', 'Владимир Шмонденко тренировка'],
      ['Дмитрий Голубочкин', 'Бодибилдинг, подготовка к соревнованиям', 'Голубочкин тренировка'],
      ['Виктор Блуд', 'Бодибилдинг: тренировки и питание', 'Виктор Блуд тренировка'],
      ['Ярослав Брин', 'Тренер по бодибилдингу: методика и питание', 'Ярослав Брин тренировка']
    ]],
    ['Тренеры и наука', [
      ['Сергей Югай', 'Тренировки для новичков, разбор упражнений в зале', 'Сергей Югай тренировка для новичка'],
      ['Борис Цацулин', 'Методика, программы, наука о тренировках', 'Борис Цацулин тренировки'],
      ['Иван Красавин', 'Безопасная техника упражнений', 'Иван Красавин техника'],
      ['Алексей Смирнов', 'Тесты упражнений с датчиками ЭМГ', 'Алексей Смирнов ЭМГ упражнения'],
      ['Александр Федоров', 'Тренер по бодибилдингу: программы и питание', 'Александр Федоров бодибилдинг тренировка'],
      ['Игорь Войтенко', 'Фитнес и питание простым языком', 'Игорь Войтенко тренировка'],
      ['Фёдор Серков', 'Кроссфит и функциональный тренинг', 'Федор Серков кроссфит'],
      ['Jeff Nippard', 'Научный подход к тренировкам (англ., есть субтитры)', 'Jeff Nippard'],
      ['Athlean-X', 'Техника и профилактика травм (англ.)', 'Athlean-X']
    ]],
    ['Дома и для девушек', [
      ['Таня Федорищева (TGYM)', 'Тренировки для девушек дома и в зале', 'TGYM Таня Федорищева тренировка'],
      ['Катя Медушкина', 'Тренировки и питание для девушек', 'Катя Медушкина тренировка'],
      ['Кристина Мацкевич', 'Домашние тренировки', 'Кристина Мацкевич тренировка дома'],
      ['Мирослава Лебедева', 'Фитнес-тренировки для девушек', 'Мирослава Лебедева тренировка'],
      ['Анастасия Лунегова', 'Мягкие тренировки дома', 'Анастасия Лунегова тренировка'],
      ['Екатерина Кононова', 'Домашние тренировки на всё тело', 'Екатерина Кононова тренировка'],
      ['Самира Мустафаева', 'Пилатес и растяжка', 'Самира Мустафаева пилатес'],
      ['Chloe Ting', 'Челленджи и тренировки дома (англ.)', 'Chloe Ting workout'],
      ['MadFit', 'Короткие тренировки дома (англ.)', 'MadFit workout']
    ]],
    ['Спина, растяжка, йога', [
      ['Сергей Бубновский', 'Здоровье спины и суставов', 'Бубновский упражнения'],
      ['TOPSTRETCHING', 'Растяжка и гибкость', 'TOPSTRETCHING растяжка'],
      ['Yoga With Adriene', 'Йога для начинающих (англ.)', 'Yoga With Adriene'],
      ['FitnessBlender', 'Бесплатные тренировки любой длительности (англ.)', 'FitnessBlender workout'],
      ['Растяжка после зала', 'Заминка и гибкость после тренировки', 'растяжка после тренировки 10 минут']
    ]]
  ];
  const AUTHORS = AUTH_GROUPS.flatMap((g) => g[1]);
  const TOPICS = [['Как делать присед', 'присед со штангой техника'], ['Жим лёжа без травм', 'жим лежа техника'], ['Становая тяга', 'становая тяга техника для новичков'], ['Подтягивания с нуля', 'как научиться подтягиваться с нуля'], ['Отжимания с нуля', 'как научиться отжиматься с нуля'], ['Разминка перед залом', 'разминка перед тренировкой в зале'], ['Первая тренировка в зале', 'первая тренировка в зале новичку'], ['Как считать калории', 'как считать калории и бжу новичку'], ['Сколько нужно белка', 'сколько белка нужно в день для роста мышц'], ['Как похудеть без срывов', 'как похудеть без срывов дефицит калорий'], ['Сон и восстановление', 'сон и восстановление после тренировок'], ['Тренировка дома без инвентаря', 'тренировка дома без инвентаря 30 минут']];
  let vidQ = '';
  const authorLi = ([n, d, q, url]) => `<div class="li" style="flex-direction:column;align-items:stretch;gap:10px"><div class="tx"><b>${esc(n)}</b><span>${esc(d)}</span></div><div style="display:flex;gap:8px">${url ? `<button class="chip on" style="flex:1;justify-content:center;text-align:center" data-url="${esc(url)}">Канал</button>` : ''}<button class="chip" style="flex:1;justify-content:center;text-align:center" data-yt="${esc(q)}">YouTube</button><button class="chip" style="flex:1;justify-content:center;text-align:center" data-rt="${esc(q)}">RuTube</button></div></div>`;
  F.screens.videos = {
    html: () => F.top('Видео и авторы', `${AUTHORS.length} авторов · бесплатные ролики`) +
      `<div class="art" style="height:150px"><img src="img/goal_strength.webp" alt=""><div class="cap"><h2>Учитесь у лучших</h2><p class="sm" style="color:#d8d3ea">Блогеры, тренеры и спортсмены. Кнопки ведут на свежие бесплатные ролики автора.</p></div></div>
      <div class="search" style="margin-top:12px"><input class="inp" id="vq" placeholder="Найти автора или тему" value="${esc(vidQ)}"></div>
      <div id="vlist">${vidList()}</div>
      <p class="mu2 xs center" style="margin-top:12px">Если YouTube не открывается или тормозит, попробуйте RuTube. У каждого упражнения в базе тоже есть кнопки «Видео техники».</p>`,
    bind: (v) => {
      $('#vq').oninput = (e) => { vidQ = e.target.value; $('#vlist').innerHTML = vidList(); };
      v.onclick = (e) => { const t = e.target.closest('[data-yt],[data-rt],[data-url]'); if (!t) return; if (t.dataset.url) { F.openUrl(t.dataset.url); return; } const q = encodeURIComponent(t.dataset.yt || t.dataset.rt); F.openUrl(t.dataset.yt ? 'https://www.youtube.com/results?search_query=' + q : 'https://rutube.ru/search/?query=' + q); };
    }
  };
  const vidList = () => {
    const q = vidQ.trim().toLowerCase(); const hit = (a) => !q || (a[0] + ' ' + a[1]).toLowerCase().includes(q);
    let html = AUTH_GROUPS.map(([g, list]) => { const l = list.filter(hit); return l.length ? `<div class="sec"><h2>${g}</h2><span class="mu sm">${l.length}</span></div><div class="card" style="padding:4px 14px"><div class="list">${l.map(authorLi).join('')}</div></div>` : ''; }).join('');
    const tl = TOPICS.filter((t) => !q || t[0].toLowerCase().includes(q));
    if (tl.length) html += `<div class="sec"><h2>Полезные темы</h2></div><div class="card" style="padding:4px 14px"><div class="list">${tl.map(([n, qq]) => `<div class="li"><div class="tx"><b>${n}</b></div><button class="chip" data-yt="${esc(qq)}">YouTube</button><button class="chip" data-rt="${esc(qq)}">RuTube</button></div>`).join('')}</div></div>`;
    if (!html && q) html = `<div class="card empty" style="margin-top:12px">Не нашли в списке. <button class="link" data-yt="${esc(vidQ)}">Искать «${esc(vidQ)}» на YouTube</button></div>`;
    return html;
  };

  /* ---------- профиль ---------- */
  F.screens.profile = {
    html: () => {
      const p = S().profile, T = S().targets, g = F.GOALS[p.goal]; const pr = F.program();
      const items = [['programs', 'Программы', `${PROGRAMS.filter((x) => !x.my).length} готовых + свои программы`, 'goal_strength'], ['exbase', 'База упражнений', `${EX.length} упражнений с фото и техникой`, 'goal_mass'], ['videos', 'Видео и авторы', `${AUTHORS.length} авторов: блогеры, тренеры, спортсмены`, 'progress'], ['tour', 'Как пользоваться', 'Короткое обучение по приложению', 'hero'], ['achievements', 'Достижения', `Открыто ${Object.keys(S().ach).length} из ${F.ACH.length}`, 'streak'], ['settings', 'Настройки и данные', 'Таймер, звук, резервная копия', 'home']];
      return `<div class="row" style="gap:14px"><button class="ava-wrap" data-pedit style="border:0;background:none;padding:0;box-shadow:0 0 0 2px var(--vi),0 10px 30px -8px rgba(236,72,153,.6);border-radius:24px">${F.ava(76, 24)}<span class="cam"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span></button><div class="sp" style="min-width:0"><h1 class="ell">${esc(p.name)}</h1><div class="row wrap" style="gap:6px;margin-top:6px"><span class="tag pk">${g.name}</span><span class="tag cy">${p.place === 'gym' ? 'Зал' : 'Дом'} · ${p.days} в неделю</span></div></div></div>
        <button class="btn ghost sm block" data-pedit style="margin-top:14px">Редактировать профиль</button>
        <div style="margin-top:16px" data-xp>${F.levelCard()}</div>
        <div class="card glow" style="margin-top:16px"><div class="row"><h3 class="sp">Мои нормы на день</h3><button class="link" data-edit>Изменить</button></div>
        <div class="stats" style="margin-top:12px"><div class="stat"><b class="gt">${F.fmt(T.kcal)}</b><span>ккал</span></div><div class="stat"><b style="color:#7dd3fc">${T.p}</b><span>белки, г</span></div><div class="stat"><b style="color:var(--gd)">${T.f}</b><span>жиры, г</span></div></div>
        <div class="kv" style="margin-top:8px"><span class="mu">Углеводы</span><b>${T.c} г</b></div><div class="kv"><span class="mu">Вода</span><b>${(T.water / 1000).toFixed(2).replace('.', ',')} л</b></div><div class="kv"><span class="mu">Программа</span><b>${esc(pr.name)}</b></div>
        <button class="btn ghost sm block" data-manual style="margin-top:10px">Задать нормы вручную</button></div>
        <div class="card" style="padding:4px 14px;margin-top:12px"><div class="list">${items.map(([id, n, d, img]) => `<div class="li" data-go="${id}"><img class="th" src="img/${img}.webp" style="width:48px;height:48px" alt=""><div class="tx"><b>${n}</b><span>${d}</span></div><span class="chev"></span></div>`).join('')}</div></div>
        <div class="kv" style="margin-top:14px"><span class="mu">Возраст / рост / вес</span><b>${p.age} лет · ${p.height} см · ${String(p.weight).replace('.', ',')} кг</b></div>
        <p class="mu2 xs center" style="margin-top:22px">SetchatkaSport · версия 2.0 · сделано SetchatkaGlaza</p>`;
    },
    bind: (v) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-go],[data-edit],[data-manual],[data-pedit]'); if (!t) return;
        if (t.hasAttribute('data-pedit')) { F.go('pedit', {}); return; }
        if (t.dataset.go === 'tour') { F.startTour(); return; }
        if (t.dataset.go) F.go(t.dataset.go, {});
        if (t.hasAttribute('data-edit')) F.go('pedit', {});
        if (t.hasAttribute('data-manual')) manualTargets();
      };
    }
  };
  const manualTargets = () => {
    const T = S().targets;
    F.sheet(`<h2>Нормы вручную</h2><p class="mu sm" style="margin-top:4px">Если вам их рассчитал тренер или диетолог.</p><div class="grid2"><div class="field"><label>Ккал</label><input class="inp" id="tk" inputmode="numeric" value="${T.kcal}"></div><div class="field"><label>Белки, г</label><input class="inp" id="tp" inputmode="numeric" value="${T.p}"></div><div class="field"><label>Жиры, г</label><input class="inp" id="tf" inputmode="numeric" value="${T.f}"></div><div class="field"><label>Углеводы, г</label><input class="inp" id="tc" inputmode="numeric" value="${T.c}"></div></div><div class="field"><label>Вода, мл</label><input class="inp" id="tw" inputmode="numeric" value="${T.water}"></div><button class="btn block" id="tok" style="margin-top:16px">Сохранить</button>`, (p) => {
      $('#tok', p).onclick = () => { const n = (id) => Math.round(F.num($(id, p).value)); const o = Object.assign({}, T, { kcal: n('#tk'), p: n('#tp'), f: n('#tf'), c: n('#tc'), water: n('#tw') }); if (o.kcal < 800) return F.toast('Слишком мало калорий'); S().targets = o; F.save(true); F.closeSheet(); F.rerender(); F.toast('Нормы сохранены'); };
    });
  };

  /* ---------- настройки ---------- */
  F.screens.settings = {
    html: () => {
      const st = S().settings; const sw = (k, n, d) => `<div class="li" data-sw="${k}"><div class="tx"><b>${n}</b><span>${d}</span></div><span class="chip ${st[k] ? 'on' : ''}" style="min-width:64px;justify-content:center">${st[k] ? 'Вкл' : 'Выкл'}</span></div>`;
      return F.top('Настройки и данные') +
        `<div class="card" style="padding:4px 14px"><div class="list"><div class="li" data-remind><div class="tx"><b>Напоминания о тренировках</b><span>${F.remindText()}</span></div><span class="chip ${st.remind && st.remind.on ? 'on' : ''}" style="min-width:64px;justify-content:center">${st.remind && st.remind.on ? 'Вкл' : 'Выкл'}</span></div><div class="li" data-rest><div class="tx"><b>Отдых по умолчанию</b><span>Для упражнений без своей настройки</span></div><span class="tag">${F.clock(st.rest)}</span></div>${sw('sound', 'Звук таймера', 'Сигнал в конце отдыха')}${sw('vib', 'Вибрация', 'При отметке подхода и в конце отдыха')}${sw('keepOn', 'Не гасить экран', 'Во время тренировки')}</div></div>
        <div class="sec"><h2>Резервная копия</h2></div>
        <div class="card"><p class="mu sm">Все данные хранятся только на этом телефоне. Сохраняйте копию в файл раз в пару недель: её можно перенести на новый телефон.</p><div class="col" style="margin-top:12px"><button class="btn block" data-export>Сохранить копию в файл</button><button class="btn ghost block" data-import>Восстановить из файла</button></div></div>
        <div class="sec"><h2>О приложении</h2></div>
        <div class="card"><div class="row"><img src="img/icon.webp" style="width:52px;height:52px;border-radius:14px" alt=""><div class="sp"><h3>SetchatkaSport 2.0</h3><p class="mu xs">Дневник тренировок и питания</p></div></div>
        <p class="mu sm" style="margin-top:12px">Разработчик: Валерий Корепин (SetchatkaGlaza). Упражнения и фото: free-exercise-db (общественное достояние) и wger (CC BY-SA 4.0). Товары и штрихкоды: Open Food Facts (ODbL).</p>
        <p class="mu2 xs" style="margin-top:10px">Приложение не заменяет консультацию врача. При болезнях сердца, суставов, беременности и других состояниях посоветуйтесь со специалистом перед началом тренировок и изменением питания.</p></div>
        <button class="btn danger block" data-wipe style="margin-top:16px">Удалить все данные</button>`;
    },
    bind: (v) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-sw],[data-rest],[data-export],[data-import],[data-wipe],[data-remind]'); if (!t) return;
        if (t.hasAttribute('data-remind')) { F.remindSheet(); return; }
        if (t.dataset.sw) { S().settings[t.dataset.sw] = !S().settings[t.dataset.sw]; F.save(); F.rerender(); }
        if (t.hasAttribute('data-rest')) {
          F.sheet(`<h2>Отдых между подходами</h2><div class="chips" style="flex-wrap:wrap;margin-top:12px">${[45, 60, 90, 120, 150, 180, 240].map((s) => `<button class="chip ${S().settings.rest === s ? 'on' : ''}" data-s="${s}">${F.clock(s)}</button>`).join('')}</div>`, (p) => { p.onclick = (ev) => { const b = ev.target.closest('[data-s]'); if (!b) return; S().settings.rest = +b.dataset.s; F.save(); F.closeSheet(); F.rerender(); }; });
        }
        if (t.hasAttribute('data-export')) F.exportData();
        if (t.hasAttribute('data-import')) F.importData();
        if (t.hasAttribute('data-wipe')) F.confirm('Удалить все тренировки, питание и профиль? Это нельзя отменить.', () => { localStorage.clear(); F.idb.all().then((a) => a.forEach((p) => F.idb.del(p.id))); F.S = F.blank(); F.save(true); F.go('onboard', { reset: 1 }, { root: true }); }, 'Удалить всё', true);
      };
    }
  };

  /* ---------- экспорт / импорт ---------- */
  F.exportData = () => {
    F.idb.all().catch(() => []).then((photos) => {
      const data = JSON.stringify({ app: 'forma', v: 1, at: Date.now(), state: F.S, photos });
      const name = 'setchatkasport-backup-' + F.dk() + '.json';
      if (window.Android && Android.saveFile) { Android.saveFile(name, data); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); F.toast('Файл сохранён');
    });
  };
  window.onFormaSaved = (ok) => F.toast(ok ? 'Копия сохранена' : 'Не удалось сохранить файл');
  const applyImport = (text) => {
    try {
      const j = JSON.parse(text); if (j.app !== 'forma' || !j.state) throw 0;
      F.S = Object.assign(F.blank(), j.state); F.syncProgs(); F.save(true);
      (j.photos || []).forEach((p) => F.idb.put(p).catch(() => {}));
      F.toast('Данные восстановлены'); F.go(F.S.profile ? 'today' : 'onboard', { reset: 1 }, { root: true });
    } catch (e) { F.toast('Это не файл резервной копии SetchatkaSport'); }
  };
  window.onFormaOpened = (text) => { if (text) applyImport(text); };
  F.importData = () => {
    if (window.Android && Android.openFile) { Android.openFile(); return; }
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json'; i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => applyImport(r.result); r.readAsText(f); }; i.click();
  };
})();
