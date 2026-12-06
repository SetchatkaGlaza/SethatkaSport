/* Конструктор своих программ: несколько тренировочных дней, упражнения из базы */
(function () {
  'use strict';
  const { $, esc } = F;
  const S = () => F.S;
  const COVERS = ['goal_strength', 'goal_mass', 'goal_fit', 'goal_lose', 'p_machine', 'p_glutes', 'p_bands', 'p_hiit', 'home', 'hero', 'progress'];

  /* тип упражнения для схемы подходов: m базовое, a изолирующее, k кардио */
  F.exType = (id) => { const x = F.ex(id) || {}; if (x.c === 'cardio') return 'k'; if (x.c === 'stretching') return 'c'; return x.k === 'compound' ? 'm' : 'a'; };
  F.setProgram = (id) => {
    const p = PROGRAMS.find((x) => x.id === id); if (!p) return;
    const pf = S().profile; pf.program = id; pf.days = Math.min(7, Math.max(1, p.days)); if (p.place === 'gym' || p.place === 'home') pf.place = p.place;
    S().progDay = 0; S().targets = F.calcTargets(pf); F.save(true);
  };

  F.editProg = (src) => {
    const base = src ? JSON.parse(JSON.stringify(src)) : { id: null, name: '', place: (S().profile && S().profile.place) || 'gym', img: 'goal_strength', about: '', plan: [{ name: 'День 1', ex: [] }] };
    if (!base.plan.length) base.plan.push({ name: 'День 1', ex: [] });
    F._pdraft = { id: base.id && src.my ? base.id : null, name: base.name, place: base.place === 'home' ? 'home' : 'gym', img: base.img || 'goal_strength', about: base.about || '', plan: base.plan.map((d) => ({ name: d.name, ex: d.ex.map((e) => [e[0], e[1]]) })), dirty: 0 };
    F.go('progedit', {});
  };

  const dayHtml = (d, i, n) => `<div class="pday"><div class="row" style="gap:8px"><input class="inp" data-dname="${i}" value="${esc(d.name)}" maxlength="40" style="min-height:42px;font-weight:800"><button class="mini" data-dup="${i}" aria-label="Выше" ${i ? '' : 'disabled style="opacity:.3"'}>↑</button><button class="mini" data-ddel="${i}" aria-label="Удалить день" ${n > 1 ? '' : 'disabled style="opacity:.3"'}>✕</button></div>
    <div class="list" style="margin-top:6px">${d.ex.length ? d.ex.map(([id], j) => `<div class="li"><img class="th" style="width:44px;height:44px;border-radius:12px" src="${F.img(id)}" loading="lazy" alt=""><div class="tx"><b class="ell" style="font-size:14px">${esc(F.ex(id).n)}</b><span>${F.ex(id).m.map((m) => F.MUS[m]).join(', ')}</span></div><button class="mini" data-eup="${i}:${j}" ${j ? '' : 'disabled style="opacity:.3"'}>↑</button><button class="mini" data-edel="${i}:${j}">✕</button></div>`).join('') : '<p class="mu sm" style="padding:10px 0">Пока пусто: добавьте упражнения</p>'}</div>
    <button class="btn ghost sm block" data-eadd="${i}" style="margin-top:8px">+ Упражнение</button></div>`;

  F.screens.progedit = {
    onBack: () => {
      const d = F._pdraft; if (!d || !d.dirty) return false;
      F.confirm('Выйти без сохранения?', () => { d.dirty = 0; F.back(); }, 'Выйти', true, 'Изменения в программе пропадут.');
      return true;
    },
    html: () => {
      const d = F._pdraft; if (!d) return F.top('Программа');
      const total = d.plan.reduce((a, x) => a + x.ex.length, 0);
      return F.top(d.id ? 'Изменить программу' : 'Новая программа', `${d.plan.length} ${F.plural(d.plan.length, 'день', 'дня', 'дней')} · ${total} ${F.plural(total, 'упражнение', 'упражнения', 'упражнений')}`) +
        `<div class="field"><label>Название</label><input class="inp" id="pn" maxlength="40" placeholder="Например: Верх / низ" value="${esc(d.name)}"></div>
        <div class="field"><label>Где тренируетесь</label><div class="chips" style="margin-top:6px"><button class="chip ${d.place === 'gym' ? 'on' : ''}" data-pl="gym">В зале</button><button class="chip ${d.place === 'home' ? 'on' : ''}" data-pl="home">Дома</button></div></div>
        <div class="field"><label>Обложка</label><div class="chips" style="margin-top:6px">${COVERS.map((c) => `<button data-cv="${c}" style="flex:none;width:58px;height:58px;padding:0;border-radius:16px;overflow:hidden;border:2px solid ${d.img === c ? 'var(--pk)' : 'transparent'};background:none"><img src="img/${c}.webp" style="width:100%;height:100%;object-fit:cover" alt=""></button>`).join('')}</div></div>
        <div class="field"><label>Описание (необязательно)</label><input class="inp" id="pa" maxlength="140" placeholder="Цель, особенности, кому подходит" value="${esc(d.about)}"></div>
        <div class="tip" style="margin-top:14px">Каждый день — отдельная тренировка. Приложение будет предлагать их по очереди. Подходы, повторы и отдых подберутся под вашу цель автоматически.</div>
        ${d.plan.map((x, i) => dayHtml(x, i, d.plan.length)).join('')}
        ${d.plan.length < 7 ? '<button class="btn ghost block" data-dadd style="margin-top:12px">+ Добавить день</button>' : ''}
        <button class="btn block" data-psave style="margin-top:16px">Сохранить программу</button>`;
    },
    bind: (v) => {
      const d = F._pdraft; if (!d) return;
      v.oninput = (e) => {
        const t = e.target; d.dirty = 1;
        if (t.id === 'pn') d.name = t.value; else if (t.id === 'pa') d.about = t.value; else if (t.dataset.dname) d.plan[+t.dataset.dname].name = t.value;
      };
      const ij = (s) => s.split(':').map(Number);
      v.onclick = (e) => {
        const t = e.target.closest('button'); if (!t || t.disabled) return; const ds = t.dataset;
        if (ds.pl) { d.place = ds.pl; d.dirty = 1; F.rerender(); }
        else if (ds.cv) { d.img = ds.cv; d.dirty = 1; F.rerender(); }
        else if (ds.eadd != null) F.go('exbase', { pick: 'prog', day: +ds.eadd, group: '' });
        else if (ds.edel) { const [i, j] = ij(ds.edel); F.confirm('Убрать упражнение из дня?', () => { d.plan[i].ex.splice(j, 1); d.dirty = 1; F.rerender(); }, 'Убрать', true, esc(F.ex(d.plan[i].ex[j][0]).n)); }
        else if (ds.eup) { const [i, j] = ij(ds.eup); const a = d.plan[i].ex; a.splice(j - 1, 0, a.splice(j, 1)[0]); d.dirty = 1; F.rerender(); }
        else if (ds.dup) { const i = +ds.dup; d.plan.splice(i - 1, 0, d.plan.splice(i, 1)[0]); d.dirty = 1; F.rerender(); }
        else if (ds.ddel) { const i = +ds.ddel; F.confirm(`Удалить «${esc(d.plan[i].name)}»?`, () => { d.plan.splice(i, 1); d.dirty = 1; F.rerender(); }, 'Удалить день', true, d.plan[i].ex.length ? `В нём ${d.plan[i].ex.length} ${F.plural(d.plan[i].ex.length, 'упражнение', 'упражнения', 'упражнений')}.` : ''); }
        else if (t.hasAttribute('data-dadd')) { d.plan.push({ name: 'День ' + (d.plan.length + 1), ex: [] }); d.dirty = 1; F.rerender(); setTimeout(() => { const l = v.querySelectorAll('.pday'); l[l.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); }
        else if (t.hasAttribute('data-psave')) save();
      };
      const save = () => {
        const name = d.name.trim(); if (!name) { F.toast('Введите название программы'); $('#pn').focus(); return; }
        const empty = d.plan.findIndex((x) => !x.ex.length); if (empty >= 0) { F.toast(`Добавьте упражнения в «${d.plan[empty].name || 'День ' + (empty + 1)}»`); return; }
        const isNew = !d.id;
        const prog = { id: d.id || 'my_' + F.uid(), name, place: d.place, img: d.img, about: d.about.trim() || 'Моя программа: ' + d.plan.map((x) => x.name.trim() || 'День').join(' · '), days: d.plan.length, plan: d.plan.map((x, i) => ({ name: x.name.trim() || 'День ' + (i + 1), ex: x.ex })) };
        const arr = S().myprogs || (S().myprogs = []); const k = arr.findIndex((x) => x.id === prog.id);
        if (k >= 0) arr[k] = prog; else arr.push(prog);
        F.syncProgs(); d.dirty = 0; F._pdraft = null;
        if (S().profile.program === prog.id) { S().progDay = (S().progDay || 0) % prog.plan.length; S().profile.days = prog.days; }
        F.save(true);
        F.go('progdetail', { id: prog.id }, { replace: true });
        if (isNew) setTimeout(() => F.confirm('Сделать её текущей программой?', () => { F.setProgram(prog.id); F.toast('Теперь это ваша программа'); F.go('train', {}, { root: true }); }, 'Да, тренируюсь по ней', false, 'Тренировки на главном экране будут идти по её дням.'), 200);
        else F.toast('Программа сохранена');
      };
    }
  };
})();
