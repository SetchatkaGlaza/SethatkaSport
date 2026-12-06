/* Онбординг: создание профиля, цель, частота, расчёт норм, подбор программы */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  let step = 0, d = {}, editMode = false;
  const STEPS = ['welcome', 'name', 'goal', 'place', 'days', 'level', 'body', 'activity', 'result'];

  F.pickProgram = (p) => {
    const list = PROGRAMS.filter((x) => !x.extra && !x.my && !x.grp && x.place === p.place);
    let best = list[0], bd = 99;
    list.forEach((x) => { const dd = Math.abs(x.days - p.days); if (dd < bd) { bd = dd; best = x; } });
    return best.id;
  };

  const opt = (key, val, title, sub, cls = '') => `<button class="opt ${cls} ${d[key] === val ? 'on' : ''}" data-set="${key}" data-val="${val}"><span class="ck"></span><h3>${title}</h3>${sub ? `<p class="mu sm">${sub}</p>` : ''}</button>`;
  const imgOpt = (key, val, img, title, sub) => `<button class="opt img ${d[key] === val ? 'on' : ''}" data-set="${key}" data-val="${val}"><img src="img/${img}.webp" alt=""><span class="ck"></span><div class="t"><h3>${title}</h3><p class="sm" style="color:#d8d3ea">${sub}</p></div></button>`;

  const body = () => {
    const s = STEPS[step];
    if (s === 'welcome') return `<div class="hero"><img src="img/hero.webp" alt=""></div><div class="welcome">
      <div class="logo"><img src="img/icon.webp" alt=""><span>Setchatka<span class="gt">Sport</span></span></div>
      <h1>Тренировки и питание <span class="gt">в одном месте</span></h1>
      <p class="mu" style="font-size:16px">Программа под вашу цель, дневник тренировок в одно касание, калории и БЖУ, графики прогресса. Всё работает без интернета.</p>
      <button class="btn block" data-next style="margin-top:26px">Создать профиль</button>
      <button class="btn ghost block" data-import style="margin-top:10px">У меня есть резервная копия</button>
      <p class="mu2 xs center" style="margin-top:14px">Данные хранятся только на вашем телефоне</p></div>`;
    if (s === 'name') return `<h1>Как вас зовут?</h1><p class="mu" style="margin-top:8px">Так приложение будет к вам обращаться.</p>
      <div class="field"><input class="inp" id="nm" maxlength="30" placeholder="Ваше имя" value="${esc(d.name || '')}" autocomplete="off"></div>
      <div class="field"><label>Пол (для расчёта калорий)</label><div class="seg"><button data-set="sex" data-val="m" class="${d.sex === 'm' ? 'on' : ''}">Мужской</button><button data-set="sex" data-val="f" class="${d.sex === 'f' ? 'on' : ''}">Женский</button></div></div>`;
    if (s === 'goal') return `<h1>Ваша главная цель</h1><p class="mu" style="margin-top:8px">От неё зависят программа, подходы и норма калорий. Поменять можно в любой момент.</p>
      <div class="pick two" style="margin-top:18px">${Object.entries(F.GOALS).map(([k, g]) => imgOpt('goal', k, g.img, g.name, g.sub)).join('')}</div>`;
    if (s === 'place') return `<h1>Где будете заниматься?</h1><p class="mu" style="margin-top:8px">Подберём упражнения под ваш инвентарь.</p>
      <div class="pick" style="margin-top:18px">${imgOpt('place', 'gym', 'goal_strength', 'В зале', 'Штанги, гантели, тренажёры')}${imgOpt('place', 'home', 'home', 'Дома', 'Коврик и пара гантелей')}</div>`;
    if (s === 'days') return `<h1>Сколько раз в неделю?</h1><p class="mu" style="margin-top:8px">Выберите честно. Лучше 2 тренировки каждую неделю, чем 5 одну неделю и потом ничего.</p>
      <div class="num-pick" style="margin-top:20px">${[2, 3, 4, 5].map((n) => `<button data-set="days" data-val="${n}" class="${d.days === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="tip" style="margin-top:16px">${d.days ? ['', '', '<b>2 раза</b>: тренировки на всё тело. Отличный старт, мало времени.', '<b>3 раза</b>: классика для прогресса. Каждая мышца работает 3 раза в неделю.', '<b>4 раза</b>: сплит «верх / низ». Больше объёма на каждую мышцу.', '<b>5 раз</b>: для опытных и тех, кому нравится часто тренироваться.'][d.days] : 'Каждая тренировка займёт <b>45–60 минут</b>.'}</div>`;
    if (s === 'level') return `<h1>Ваш опыт</h1><p class="mu" style="margin-top:8px">Новичкам дадим меньше подходов и больше подсказок.</p>
      <div class="pick" style="margin-top:18px">${opt('level', 'beginner', 'Новичок', 'Не занимался или был перерыв больше года')}${opt('level', 'intermediate', 'Есть опыт', 'Тренируюсь от полугода, знаю базовые упражнения')}${opt('level', 'expert', 'Продвинутый', 'Занимаюсь годами, слежу за рабочими весами')}</div>`;
    if (s === 'body') return `<h1>Параметры тела</h1><p class="mu" style="margin-top:8px">Нужны для точного расчёта калорий и БЖУ.</p>
      <div class="grid2"><div class="field"><label>Возраст</label><input class="inp" id="age" inputmode="numeric" placeholder="лет" value="${d.age || ''}"></div>
      <div class="field"><label>Рост</label><input class="inp" id="ht" inputmode="numeric" placeholder="см" value="${d.height || ''}"></div></div>
      <div class="grid2"><div class="field"><label>Вес сейчас</label><input class="inp" id="wt" inputmode="decimal" placeholder="кг" value="${d.weight || ''}"></div>
      <div class="field"><label>Желаемый вес</label><input class="inp" id="gw" inputmode="decimal" placeholder="кг (необяз.)" value="${d.goalWeight || ''}"></div></div>`;
    if (s === 'activity') return `<h1>Активность вне зала</h1><p class="mu" style="margin-top:8px">Как проходит обычный день без учёта тренировок?</p>
      <div class="pick" style="margin-top:18px">${opt('activity', 'low', 'Сидячая', 'Работа за компьютером, мало хожу')}${opt('activity', 'mid', 'Умеренная', 'Хожу пешком, бываю на ногах')}${opt('activity', 'high', 'Высокая', 'Физическая работа, весь день на ногах')}</div>`;
    if (s === 'result') {
      const t = F.calcTargets(d); const pid = d.program || F.pickProgram(d); d.program = pid; const pr = PROGRAMS.find((x) => x.id === pid);
      return `<h1>${esc(d.name)}, ваш план готов</h1><p class="mu" style="margin-top:8px">Мы посчитали норму по формуле Миффлина–Сан Жеора и подобрали программу.</p>
      <div class="card glow" style="margin-top:18px"><div class="row" style="align-items:flex-start"><div class="sp"><p class="mu sm">Калории в день</p><div class="disp gt" style="font-size:38px;line-height:1.1;margin-top:4px">${F.fmt(t.kcal)}</div><p class="mu2 xs" style="margin-top:4px">${{ lose: 'дефицит ≈17% для мягкого похудения', mass: 'профицит ≈10% для набора мышц', strength: 'небольшой профицит для силы', fit: 'поддержание веса' }[d.goal]}</p></div><img src="img/${F.GOALS[d.goal].img}.webp" style="width:76px;height:76px;border-radius:18px;object-fit:cover" alt=""></div>
      <div class="stats" style="margin-top:14px"><div class="stat"><b style="color:#7dd3fc">${t.p} г</b><span>Белки</span></div><div class="stat"><b style="color:var(--gd)">${t.f} г</b><span>Жиры</span></div><div class="stat"><b style="color:#d8b4fe">${t.c} г</b><span>Углеводы</span></div></div>
      <div class="kv" style="margin-top:10px"><span class="mu">Вода</span><b>${(t.water / 1000).toFixed(2).replace('.', ',')} л</b></div><div class="kv"><span class="mu">Индекс массы тела</span><b>${String(t.bmi).replace('.', ',')}</b></div></div>
      <div class="sec"><h2>Ваша программа</h2><button class="link" data-chprog>Другая</button></div>
      <div class="art" style="height:150px"><img src="img/${pr.img}.webp" alt=""><div class="cap"><span class="tag cy">${pr.days} ${F.plural(pr.days, 'тренировка', 'тренировки', 'тренировок')} в неделю</span><h2 style="margin-top:6px">${esc(pr.name)}</h2></div></div>
      <p class="mu sm" style="margin-top:10px">${esc(pr.about)}</p>
      <div class="tip" style="margin-top:14px"><b>Совет:</b> первые 2 недели берите веса полегче и учитесь технике. Приложение само подскажет, когда прибавлять.</div>`;
    }
  };

  const valid = () => {
    const s = STEPS[step];
    if (s === 'name') { d.name = ($('#nm').value || '').trim(); if (!d.name) return 'Введите имя'; if (!d.sex) return 'Выберите пол'; }
    if (s === 'goal' && !d.goal) return 'Выберите цель';
    if (s === 'place' && !d.place) return 'Выберите место';
    if (s === 'days' && !d.days) return 'Выберите количество тренировок';
    if (s === 'level' && !d.level) return 'Выберите опыт';
    if (s === 'body') {
      d.age = Math.round(F.num($('#age').value)); d.height = Math.round(F.num($('#ht').value)); d.weight = F.r1(F.num($('#wt').value)); d.goalWeight = F.r1(F.num($('#gw').value)) || null;
      if (d.age < 12 || d.age > 100) return 'Проверьте возраст'; if (d.height < 120 || d.height > 230) return 'Проверьте рост'; if (d.weight < 30 || d.weight > 300) return 'Проверьте вес';
    }
    if (s === 'activity' && !d.activity) return 'Выберите активность';
    return null;
  };

  const finish = () => {
    const S = F.S, first = !S.profile;
    const oldProg = S.profile && S.profile.program;
    if (!d.program || !PROGRAMS.some((x) => x.id === d.program)) d.program = F.pickProgram(d);
    S.profile = { name: d.name, sex: d.sex, goal: d.goal, place: d.place, days: d.days, level: d.level, age: d.age, height: d.height, weight: d.weight, goalWeight: d.goalWeight, activity: d.activity, program: d.program, ava: S.profile ? S.profile.ava : undefined, since: (S.profile && S.profile.since) || Date.now() };
    S.targets = F.calcTargets(S.profile);
    if (oldProg !== d.program) S.progDay = 0;
    if (first || !S.weights.length || S.weights[S.weights.length - 1].v !== d.weight) S.weights.push({ d: Date.now(), v: d.weight });
    F.save(true);
    F.go('today', {}, { root: true });
    F.toast(first ? 'Добро пожаловать в SetchatkaSport!' : 'План обновлён');
    if (first) { F.confetti(); setTimeout(F.startTour, 1300); }
  };

  F.screens.onboard = {
    back: () => { if (step > (editMode ? 1 : 0)) { step--; F.rerender(); return true; } return false; },
    html: (p) => {
      if (p.reset) { step = p.edit ? 1 : 0; editMode = !!p.edit; d = p.edit && F.S.profile ? Object.assign({}, F.S.profile) : {}; delete p.reset; }
      const s = STEPS[step];
      if (s === 'welcome') return body();
      const n = STEPS.length - 1;
      return `<div class="ob"><div class="row" style="margin-bottom:14px"><button class="back" data-obback></button><div class="sp"></div>${editMode ? '<button class="link" data-cancel>Отмена</button>' : ''}</div>
        <div class="prog">${Array.from({ length: n }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div>
        <div class="body">${body()}</div>
        <div class="foot"><button class="btn block" data-next>${s === 'result' ? (editMode ? 'Сохранить' : 'Начать!') : 'Дальше'}</button></div></div>`;
    },
    bind: (v) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-set],[data-next],[data-obback],[data-chprog],[data-import],[data-cancel]'); if (!t) return;
        if (t.dataset.set) { const k = t.dataset.set; let val = t.dataset.val; if (k === 'days') val = +val; d[k] = val; if (k === 'place' || k === 'days') d.program = null; const nm = $('#nm'); if (nm) d.name = nm.value; F.rerender(); return; }
        if (t.hasAttribute('data-obback')) { F.back(); return; }
        if (t.hasAttribute('data-cancel')) { F.go('profile', {}, { root: true }); return; }
        if (t.hasAttribute('data-import')) { F.importData(); return; }
        if (t.hasAttribute('data-chprog')) {
          F.sheet(`<h2>Выберите программу</h2><div class="list" style="margin-top:8px">${PROGRAMS.filter((x) => !x.extra && !x.grp).map((x) => `<div class="li" data-pp="${x.id}"><img class="th" src="img/${x.img}.webp" alt=""><div class="tx"><b>${esc(x.name)}</b><span>${x.place === 'gym' ? 'Зал' : 'Дом'} · ${x.days} в неделю</span></div>${x.id === d.program ? '<span class="tag ok">выбрана</span>' : ''}</div>`).join('')}</div>`, (pn) => {
            $$('[data-pp]', pn).forEach((el) => (el.onclick = () => { d.program = el.dataset.pp; F.closeSheet(); F.rerender(); }));
          });
          return;
        }
        if (t.hasAttribute('data-next')) {
          const err = valid(); if (err) { F.toast(err); return; }
          if (STEPS[step] === 'result') { finish(); return; }
          step++; F.render();
        }
      };
      const nm = $('#nm'); if (nm && !nm.value) setTimeout(() => nm.focus(), 400);
    }
  };
})();
