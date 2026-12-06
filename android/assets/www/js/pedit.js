/* Редактирование профиля и аватар */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  const S = () => F.S;
  let D = null;

  /* фото -> квадрат 256 px JPEG (data URL), чтобы влезало в хранилище */
  const pickPhoto = (cb) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => {
      const file = inp.files && inp.files[0]; if (!file) return;
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        const s = Math.min(img.width, img.height), cv = document.createElement('canvas'); cv.width = cv.height = 256;
        cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
        URL.revokeObjectURL(url); cb(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); F.toast('Не удалось открыть фото'); };
      img.src = url;
    };
    inp.click();
  };
  F.avatarSheet = (cur, cb) => {
    const opts = [].concat(F.AVAS.map((a) => 'img:' + a), F.AVA_COLORS.map((_, i) => 'ini:' + i));
    F.sheet(`<h2>Аватар</h2><button class="btn block" data-photo style="margin-top:14px">Выбрать своё фото</button>
      <p class="mu sm" style="margin-top:14px">Или готовый вариант:</p>
      <div class="ava-grid">${opts.map((a) => `<button data-a="${a}" class="${cur === a ? 'on' : ''}">${F.ava(64, 20, a)}</button>`).join('')}</div>
      ${cur ? '<button class="btn ghost block" data-a="" style="margin-top:14px">Как было (фото цели)</button>' : ''}`, (p) => {
      p.onclick = (e) => {
        const t = e.target.closest('[data-a],[data-photo]'); if (!t) return;
        if (t.hasAttribute('data-photo')) { F.closeSheet(); pickPhoto(cb); return; }
        F.closeSheet(); cb(t.dataset.a || undefined);
      };
    });
  };

  const seg = (k, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${String(D[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  F.screens.pedit = {
    onBack: () => { if (D && D._dirty) { F.confirm('Выйти без сохранения?', () => { D = null; F.back(); }, 'Выйти', true, 'Изменения профиля пропадут.'); return true; } D = null; return false; },
    html: (prm) => {
      if (!D || prm.fresh !== D._fresh) { D = Object.assign({}, S().profile, { _fresh: prm.fresh = prm.fresh || Date.now() }); }
      const T = F.calcTargets(D);
      return F.top('Мой профиль', 'Данные для расчёта норм и программы') +
        `<div class="center" style="margin-top:4px"><button class="ava-wrap" data-ava style="border:0;background:none;padding:0">${F.ava(104, 34, D.ava)}<span class="cam"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span></button><p class="mu xs" style="margin-top:8px">Нажмите, чтобы сменить аватар</p></div>
        <div class="field"><label>Имя</label><input class="inp" data-in="name" maxlength="30" value="${esc(D.name)}"></div>
        <div class="field"><label>Пол</label>${seg('sex', [['m', 'Мужской'], ['f', 'Женский']])}</div>
        <div class="grid2"><div class="field"><label>Возраст</label><input class="inp" data-in="age" inputmode="numeric" value="${D.age || ''}"></div><div class="field"><label>Рост, см</label><input class="inp" data-in="height" inputmode="numeric" value="${D.height || ''}"></div></div>
        <div class="grid2"><div class="field"><label>Вес, кг</label><input class="inp" data-in="weight" inputmode="decimal" value="${D.weight || ''}"></div><div class="field"><label>Желаемый вес</label><input class="inp" data-in="goalWeight" inputmode="decimal" value="${D.goalWeight || ''}" placeholder="необяз."></div></div>
        <div class="sec"><h2>Цель и тренировки</h2></div>
        <div class="field"><label>Цель</label>${seg('goal', Object.entries(F.GOALS).map(([k, g]) => [k, g.name.replace('Набрать массу', 'Масса').replace('Стать сильнее', 'Сила').replace('Быть в форме', 'Форма')]))}</div>
        <div class="field"><label>Где тренируетесь</label>${seg('place', [['gym', 'В зале'], ['home', 'Дома']])}</div>
        <div class="field"><label>Тренировок в неделю</label>${seg('days', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']])}</div>
        <div class="field"><label>Опыт</label>${seg('level', [['beginner', 'Новичок'], ['intermediate', 'Есть опыт'], ['expert', 'Продвинутый']])}</div>
        <div class="field"><label>Активность вне зала</label>${seg('activity', [['low', 'Сидячая'], ['mid', 'Умеренная'], ['high', 'Высокая']])}</div>
        <div class="card glow" style="margin-top:16px"><p class="mu sm">Новые нормы на день</p><div class="row" style="margin-top:6px"><b class="disp gt" style="font-size:24px">${F.fmt(T.kcal)} ккал</b><span class="sp"></span><span class="mu sm">Б ${T.p} · Ж ${T.f} · У ${T.c}</span></div></div>
        <button class="btn block" data-save style="margin-top:16px">Сохранить</button>
        <button class="btn ghost block" data-wizard style="margin-top:10px">Пройти анкету заново</button>`;
    },
    bind: (v) => {
      const num = (k, val) => (['age', 'height'].includes(k) ? Math.round(F.num(val)) : k === 'name' ? val : F.r1(F.num(val)) || (k === 'goalWeight' ? null : 0));
      v.oninput = (e) => { const k = e.target.dataset.in; if (!k) return; D[k] = num(k, e.target.value); D._dirty = 1; };
      v.onchange = ((e) => { if (e.target.dataset.in && e.target.dataset.in !== 'name') F.rerender(); });
      v.onclick = (e) => {
        const t = e.target.closest('[data-k],[data-ava],[data-save],[data-wizard]'); if (!t) return;
        if (t.dataset.k) { const k = t.dataset.k; D[k] = k === 'days' ? +t.dataset.v : t.dataset.v; D._dirty = 1; F.rerender(); return; }
        if (t.hasAttribute('data-ava')) { F.avatarSheet(D.ava, (a) => { D.ava = a; D._dirty = 1; F.rerender(); }); return; }
        if (t.hasAttribute('data-wizard')) { D = null; F.go('onboard', { reset: 1, edit: 1 }); return; }
        if (t.hasAttribute('data-save')) {
          D.name = String(D.name || '').trim();
          if (!D.name) return F.toast('Введите имя');
          if (D.age < 12 || D.age > 100) return F.toast('Проверьте возраст'); if (D.height < 120 || D.height > 230) return F.toast('Проверьте рост'); if (D.weight < 30 || D.weight > 300) return F.toast('Проверьте вес');
          const old = S().profile; const o = Object.assign({}, D); delete o._dirty; delete o._fresh;
          const placeChanged = old.place !== o.place, daysChanged = old.days !== o.days;
          const cur = PROGRAMS.find((x) => x.id === o.program);
          let note = 'Профиль сохранён';
          if (cur && !cur.my && (placeChanged || daysChanged) && !cur.extra) { o.program = F.pickProgram(o); if (o.program !== old.program) { S().progDay = 0; note = 'Сохранено. Новая программа: ' + PROGRAMS.find((x) => x.id === o.program).name; } }
          if (old.weight !== o.weight) { const W = S().weights; const today = F.dk(); const i = W.findIndex((x) => F.dk(x.d) === today); if (i >= 0) W[i].v = o.weight; else W.push({ d: Date.now(), v: o.weight }); }
          S().profile = o; S().targets = F.calcTargets(o); D = null; F.save(true); F.checkAch(); F.toast(note); F.back();
        }
      };
    }
  };
})();
