/* SetchatkaSport — ядро: утилиты, хранилище, навигация, расчёты, графики */
(function () {
  'use strict';
  const F = (window.F = {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  F.$ = $; F.$$ = $$;
  F.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  F.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  F.r1 = (n) => Math.round(n * 10) / 10;
  F.fmt = (n) => { n = Math.round(n); return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  F.num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  F.plural = (n, a, b, c) => { n = Math.abs(n) % 100; const d = n % 10; if (n > 10 && n < 20) return c; if (d > 1 && d < 5) return b; if (d === 1) return a; return c; };

  /* ---------- даты ---------- */
  F.dk = (d = new Date()) => { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  F.fromDk = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  F.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  F.weekStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x; };
  F.MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  F.MON_S = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
  F.WD = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  F.WD_L = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
  F.dateHuman = (d) => { d = new Date(d); const t = F.dk(), k = F.dk(d); if (k === t) return 'Сегодня'; if (k === F.dk(F.addDays(new Date(), -1))) return 'Вчера'; if (k === F.dk(F.addDays(new Date(), 1))) return 'Завтра'; return d.getDate() + ' ' + F.MONTHS[d.getMonth()]; };
  F.dur = (ms) => { if (ms < 60000) return Math.max(0, Math.round(ms / 1000)) + ' сек'; const m = Math.round(ms / 60000); if (m < 60) return m + ' мин'; return Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + (m % 60) + ' мин' : ''); };
  F.clock = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

  /* ---------- хранилище ---------- */
  const KEY = 'forma.v1';
  F.blank = () => ({
    v: 1, profile: null, targets: null, progDay: 0,
    workouts: [], active: null, food: {}, weights: [], measures: [],
    custom: [], recipes: [], fav: [], recent: [], myprogs: [], tips: {},
    settings: { rest: 90, sound: true, vib: true, keepOn: true },
    ach: {}, created: Date.now()
  });
  F.load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return Object.assign(F.blank(), s); } catch (e) {} return F.blank(); };
  F.S = F.load();
  let saveT = 0;
  F.save = (now) => {
    clearTimeout(saveT);
    const go = () => { try { localStorage.setItem(KEY, JSON.stringify(F.S)); } catch (e) { F.toast('Не хватает памяти для сохранения'); } };
    if (now) go(); else saveT = setTimeout(go, 250);
  };
  window.addEventListener('pagehide', () => F.save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) F.save(true); });

  /* IndexedDB для фото прогресса */
  F.idb = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('forma', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => { const t = db.transaction('photos', mode); const st = t.objectStore('photos'); const out = fn(st); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }));
    return { put: (o) => tx('readwrite', (s) => s.put(o)), del: (id) => tx('readwrite', (s) => s.delete(id)), all: () => tx('readonly', (s) => s.getAll()) };
  })();

  /* ---------- мост к Android ---------- */
  const A = window.Android;
  F.native = !!A;
  F.vibrate = (ms) => { if (!F.S.settings.vib) return; try { if (A && A.vibrate) A.vibrate(String(Array.isArray(ms) ? ms.join(',') : ms)); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  F.keepOn = (on) => { try { A && A.keepScreenOn && A.keepScreenOn(!!(on && F.S.settings.keepOn)); } catch (e) {} };
  F.openUrl = (u) => { if (A && A.openUrl) A.openUrl(u); else window.open(u, '_blank'); };
  let actx = null;
  F.beep = (n = 3) => {
    if (!F.S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < n; i++) {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.22;
        o.type = 'sine'; o.frequency.value = i === n - 1 ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.2);
      }
    } catch (e) {}
  };

  /* ---------- справочники ---------- */
  F.MUS = { quadriceps: 'Квадрицепсы', shoulders: 'Плечи', abdominals: 'Пресс', chest: 'Грудь', hamstrings: 'Бицепс бедра', triceps: 'Трицепс', biceps: 'Бицепс', lats: 'Широчайшие', 'middle back': 'Середина спины', calves: 'Икры', 'lower back': 'Поясница', forearms: 'Предплечья', glutes: 'Ягодицы', traps: 'Трапеции', adductors: 'Приводящие бедра', neck: 'Шея', abductors: 'Отводящие бедра' };
  F.GROUPS = { 'Грудь': ['chest'], 'Спина': ['lats', 'middle back', 'lower back', 'traps'], 'Ноги': ['quadriceps', 'hamstrings', 'calves', 'adductors', 'abductors'], 'Ягодицы': ['glutes'], 'Плечи': ['shoulders'], 'Руки': ['biceps', 'triceps', 'forearms'], 'Пресс': ['abdominals'], 'Шея': ['neck'] };
  F.groupOf = (m) => { for (const g in F.GROUPS) if (F.GROUPS[g].includes(m)) return g; return 'Другое'; };
  F.EQ = { barbell: 'Штанга', dumbbell: 'Гантели', other: 'Другое', 'body only': 'Свой вес', cable: 'Блок', machine: 'Тренажёр', kettlebells: 'Гиря', bands: 'Резина', 'medicine ball': 'Медбол', 'exercise ball': 'Фитбол', 'foam roll': 'Ролл', 'e-z curl bar': 'EZ-гриф', none: 'Без инвентаря' };
  F.CAT = { strength: 'Силовые', stretching: 'Растяжка', plyometrics: 'Прыжковые', powerlifting: 'Пауэрлифтинг', olympic: 'Тяжёлая атлетика', strongman: 'Стронгмен', cardio: 'Кардио' };
  F.LVL = { beginner: 'Новичок', intermediate: 'Средний', expert: 'Опытный' };
  F.GOALS = {
    lose: { name: 'Похудеть', sub: 'Сбросить жир, сохранить мышцы', img: 'goal_lose' },
    mass: { name: 'Набрать массу', sub: 'Больше мышц и объёма', img: 'goal_mass' },
    strength: { name: 'Стать сильнее', sub: 'Рост рабочих весов', img: 'goal_strength' },
    fit: { name: 'Быть в форме', sub: 'Здоровье, тонус, энергия', img: 'goal_fit' }
  };

  /* ---------- упражнения ---------- */
  F.EXM = {};
  F.initEx = () => { (window.EX || []).forEach((e) => (F.EXM[e.i] = e)); };
  F.ex = (id) => F.EXM[id] || { i: id, n: id.replace(/_/g, ' '), e: id, c: 'strength', q: 'other', m: [], s: [], t: [], te: [] };
  F.img = (id, k = 0) => 'ex/' + id + '_' + k + '.webp';
  const TIMED = new Set(['Plank', 'Side_Bridge', 'Childs_Pose', 'Dead_Bug_Hold']);
  F.mode = (id) => { const e = F.ex(id); if (e.c === 'cardio' || id === 'Rope_Jumping') return 'min'; if (TIMED.has(id) || e.c === 'stretching') return 't'; if (e.q === 'body only' || e.q === 'none' || !e.q) return 'r'; return 'wr'; };
  F.step = (id) => { const q = F.ex(id).q; return q === 'dumbbell' || q === 'kettlebells' ? 1 : 2.5; };
  F.e1rm = (w, r) => (w > 0 && r > 0 ? (r === 1 ? w : w * (1 + Math.min(r, 12) / 30)) : 0);

  /* схема подходов по цели и уровню */
  F.scheme = (type, goal, level, id) => {
    const md = F.mode(id);
    if (type === 'k' || md === 'min') return { sets: 1, r: goal === 'lose' ? 20 : 12, range: goal === 'lose' ? '15–20 мин' : '10–15 мин', rest: 0 };
    if (md === 't') return { sets: 3, r: level === 'beginner' ? 30 : 45, range: (level === 'beginner' ? 30 : 45) + ' сек', rest: 45 };
    if (type === 'c') return { sets: 3, r: 15, range: '12–20', rest: goal === 'lose' ? 30 : 45 };
    const T = {
      strength: { m: [5, 5, '3–5', 180], a: [3, 10, '8–10', 90] },
      mass: { m: [4, 8, '6–10', 120], a: [3, 12, '10–12', 75] },
      lose: { m: [3, 12, '10–12', 75], a: [3, 15, '12–15', 45] },
      fit: { m: [3, 10, '8–12', 90], a: [3, 12, '12', 60] }
    }[goal || 'fit'][type === 'm' ? 'm' : 'a'];
    let sets = T[0];
    if (level === 'beginner') sets = Math.min(sets, 3);
    if (level === 'expert' && type !== 'm') sets += 1;
    return { sets, r: T[1], range: T[2], rest: T[3] };
  };

  /* последний результат упражнения и рекорды */
  F.lastSets = (id, beforeTs) => {
    const W = F.S.workouts;
    for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; if (beforeTs && w.start >= beforeTs) continue; const e = w.ex.find((x) => x.id === id); if (e && e.sets.some((s) => s.done)) return e.sets.filter((s) => s.done); }
    return null;
  };
  F.records = (id, excludeId) => {
    let best = { e1: 0, w: 0, r: 0, vol: 0 };
    F.S.workouts.forEach((w) => { if (w.id === excludeId) return; w.ex.forEach((e) => { if (e.id !== id) return; e.sets.forEach((s) => { if (!s.done) return; const e1 = F.e1rm(s.w, s.r); if (e1 > best.e1) best.e1 = e1; if (s.w > best.w) best.w = s.w; if (s.r > best.r) best.r = s.r; const v = s.w * s.r; if (v > best.vol) best.vol = v; }); }); });
    return best;
  };
  F.volume = (w) => w.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.done && s.w > 0 ? s.w * s.r : 0), 0), 0);
  F.doneSets = (w) => w.ex.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);

  /* ---------- расчёт норм ---------- */
  F.calcTargets = (p) => {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
    const act = { low: 1.2, mid: 1.3, high: 1.45 }[p.activity] || 1.25;
    const tdee = bmr * (act + p.days * 0.035);
    const k = { lose: 0.83, mass: 1.1, strength: 1.05, fit: 1 }[p.goal] || 1;
    let kcal = Math.round((tdee * k) / 10) * 10;
    kcal = Math.max(kcal, p.sex === 'm' ? 1500 : 1200);
    const h = p.height / 100, bmi = p.weight / (h * h);
    const refW = bmi > 30 ? 25 * h * h : p.weight;
    const pk = { lose: 2.0, mass: 1.8, strength: 1.8, fit: 1.6 }[p.goal] || 1.6;
    const prot = Math.round(refW * pk);
    let fat = Math.round(refW * 0.9);
    if (fat * 9 < kcal * 0.22) fat = Math.round((kcal * 0.22) / 9);
    const carb = Math.max(50, Math.round((kcal - prot * 4 - fat * 9) / 4));
    const water = Math.round((p.weight * 33) / 250) * 250;
    return { kcal, p: prot, f: fat, c: carb, water, bmr: Math.round(bmr), tdee: Math.round(tdee), bmi: F.r1(bmi) };
  };

  /* ---------- питание ---------- */
  F.MEALS = [['b', 'Завтрак'], ['l', 'Обед'], ['d', 'Ужин'], ['s', 'Перекусы']];
  F.day = (k, create) => { let d = F.S.food[k]; if (!d && create) d = F.S.food[k] = { meals: { b: [], l: [], d: [], s: [] }, water: 0 }; return d || { meals: { b: [], l: [], d: [], s: [] }, water: 0 }; };
  F.itemMacros = (it) => { const m = it.g / 100; return { k: it.k * m, p: it.p * m, f: it.f * m, c: it.c * m }; };
  F.dayTotals = (k) => { const d = F.day(k); const t = { k: 0, p: 0, f: 0, c: 0, n: 0 }; F.MEALS.forEach(([m]) => (d.meals[m] || []).forEach((it) => { const x = F.itemMacros(it); t.k += x.k; t.p += x.p; t.f += x.f; t.c += x.c; t.n++; })); return t; };
  F.foodList = () => {
    if (F._foods) return F._foods;
    const out = [];
    (window.FOODS || []).forEach((r, i) => out.push({ key: 'b' + i, cat: r[0], n: r[1], k: r[2], p: r[3], f: r[4], c: r[5], pn: r[6], pg: r[7] }));
    /* товары из магазинов (Open Food Facts, ODbL): [штрихкод, название, бренд, ккал, Б, Ж, У, порция г] */
    (window.PRODUCTS || []).forEach((r) => out.push({ key: 'off:' + r[0], bc: r[0], cat: 'Товары из магазинов', n: r[1] + (r[2] ? ' (' + r[2] + ')' : ''), k: r[3], p: r[4], f: r[5], c: r[6], pn: 'порция', pg: r[7] || 0 }));
    F._foods = out; return out;
  };
  F.allFoods = () => F.foodList().filter((x) => !x.bc || !F.S.custom.some((c) => c.key === x.key)).concat(F.S.custom.map((c) => Object.assign({ cat: 'Мои продукты' }, c)), F.S.recipes.map((r) => Object.assign({ cat: 'Мои рецепты' }, F.recipeFood(r))));
  F.recipeFood = (r) => { const t = { k: 0, p: 0, f: 0, c: 0 }; let g = 0; r.items.forEach((it) => { const x = F.itemMacros(it); t.k += x.k; t.p += x.p; t.f += x.f; t.c += x.c; g += it.g; }); const tw = r.total || g || 100; const m = 100 / tw; return { key: r.key, n: r.n, k: F.r1(t.k * m), p: F.r1(t.p * m), f: F.r1(t.f * m), c: F.r1(t.c * m), pn: 'порция', pg: Math.round(tw / (r.portions || 1)), recipe: true }; };
  F.findFood = (key) => F.allFoods().find((x) => x.key === key);

  /* ---------- серии ---------- */
  F.weekCount = (ws) => { const a = +ws, b = +F.addDays(ws, 7); return F.S.workouts.filter((w) => w.start >= a && w.start < b).length; };
  F.weekStreak = () => {
    const goal = (F.S.profile && F.S.profile.days) || 3;
    let ws = F.weekStart(), n = 0;
    if (F.weekCount(ws) >= goal) n = 1;
    ws = F.addDays(ws, -7);
    for (let i = 0; i < 520; i++) { if (F.weekCount(ws) >= goal) { n++; ws = F.addDays(ws, -7); } else break; }
    return n;
  };
  F.foodStreak = () => { let d = new Date(), n = 0; if (!F.dayTotals(F.dk(d)).n) d = F.addDays(d, -1); while (F.dayTotals(F.dk(d)).n) { n++; d = F.addDays(d, -1); } return n; };

  /* ---------- UI ---------- */
  let toastT = 0;
  F.toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); };
  F.confetti = () => {
    const c = document.createElement('div'); c.className = 'celebrate';
    const cols = ['#22d3ee', '#8b5cf6', '#ec4899', '#ffd479', '#34d399'];
    for (let i = 0; i < 60; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = cols[i % 5]; s.style.animationDelay = Math.random() * 0.5 + 's'; s.style.animationDuration = 1.6 + Math.random() * 1.4 + 's'; c.appendChild(s); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 3400);
  };
  /* нижняя шторка */
  let sheetGen = 0;
  F.sheet = (html, onBind) => {
    sheetGen++;
    const sh = $('#sheet'); $('#sheet .body').innerHTML = html; sh.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.add('show')));
    if (onBind) onBind($('#sheet .pn'));
  };
  F.closeSheet = () => { const sh = $('#sheet'); if (!sh.classList.contains('on')) return false; sh.classList.remove('show'); const g = sheetGen; setTimeout(() => { if (g !== sheetGen) return; sh.classList.remove('on'); $('#sheet .body').innerHTML = ''; }, 320); return true; };
  F.confirm = (text, yes, okLabel = 'Да', danger, sub) => {
    F.vibrate(10);
    F.sheet(`<div class="confirm-ic ${danger ? 'danger' : ''}">${danger ? '!' : '?'}</div><h2 style="margin-bottom:10px;text-align:center">${F.esc(text)}</h2>${sub ? `<p class="mu sm center">${sub}</p>` : ''}<div class="col" style="margin-top:18px"><button class="btn block ${danger ? 'danger' : ''}" data-yes>${okLabel}</button><button class="btn ghost block" data-no>Отмена</button></div>`, (p) => {
      $('[data-yes]', p).onclick = () => { F.closeSheet(); yes(); };
      $('[data-no]', p).onclick = F.closeSheet;
    });
  };
  /* числовой ввод в шторке */
  F.ask = (title, val, unit, cb, opts = {}) => {
    F.sheet(`<h2>${F.esc(title)}</h2>${opts.sub ? `<p class="mu sm" style="margin-top:6px">${opts.sub}</p>` : ''}<div class="field"><input class="inp" id="askv" inputmode="decimal" value="${val == null ? '' : val}" placeholder="${unit || ''}" style="font-size:24px;text-align:center;font-weight:800"></div><button class="btn block" id="askok" style="margin-top:16px">Сохранить</button>`, (p) => {
      const i = $('#askv', p); setTimeout(() => { i.focus(); i.select(); }, 350);
      const ok = () => { const v = F.num(i.value); if (!v && !opts.allowZero) { F.toast('Введите число'); return; } F.closeSheet(); cb(v); };
      $('#askok', p).onclick = ok; i.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    });
  };

  /* ---------- навигация ---------- */
  F.stack = [];
  F.screens = {};
  F.TABS = [['today', 'Сегодня'], ['train', 'Тренировки'], ['food', 'Питание'], ['progress', 'Прогресс'], ['profile', 'Профиль']];
  F.go = (name, params = {}, opts = {}) => {
    if (opts.replace) F.stack.pop();
    if (opts.root) F.stack = [];
    F.stack.push({ name, params });
    F.render();
  };
  F.back = () => {
    if (F._scanClose) { F._scanClose(); return true; }
    if (F.closeSheet()) return true;
    if (F._tourEnd) { F._tourEnd(); return true; }
    const top = F.stack[F.stack.length - 1]; const ts = top && F.screens[top.name];
    if (ts && ts.onBack && ts.onBack(top.params)) return true;
    if (F.stack.length > 1) { const cur = F.stack[F.stack.length - 1]; if (cur.name === 'onboard' && F.screens.onboard.back && F.screens.onboard.back()) return true; F.stack.pop(); F.render(); return true; }
    const cur = F.stack[0];
    if (cur && cur.name === 'onboard' && F.screens.onboard.back && F.screens.onboard.back()) return true;
    if (cur && cur.name !== 'today' && F.S.profile) { F.go('today', {}, { root: true }); return true; }
    return false;
  };
  window.formaBack = () => F.back();
  F.cur = () => F.stack[F.stack.length - 1];
  F.render = (keepScroll) => {
    const c = F.cur(); if (!c) return;
    const scr = F.screens[c.name]; const view = $('#view');
    const st = view.scrollTop;
    if (F._cleanup) { try { F._cleanup(); } catch (e) {} F._cleanup = null; }
    const html = scr.html(c.params);
    view.innerHTML = `<div class="screen${keepScroll ? '" style="animation:none' : ''}">${html}</div>`;
    const isTab = F.TABS.some((t) => t[0] === c.name);
    $('#nav').classList.toggle('hide', !isTab);
    view.classList.toggle('noNav', !isTab);
    $$('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === c.name));
    if (scr.bind) scr.bind(view, c.params);
    view.scrollTop = keepScroll ? st : 0;
  };
  F.rerender = () => F.render(true);
  const NAV_IC = {
    today: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    train: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.2 1.3-3.5 4-3.5 7.5 0 2 1.2 3 3.5 3"/>',
    progress: '<path d="M3.5 20.5h17"/><path d="M5 16l4.5-5 3.5 3 6-7"/><path d="M15 7h4v4"/>',
    profile: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'
  };
  F.navHtml = () => F.TABS.map(([id, label]) => `<button data-tab="${id}"><span class="nic"><svg viewBox="0 0 24 24">${NAV_IC[id]}</svg></span><span>${label}</span></button>`).join('');
  /* аватар пользователя: фото (data URL), готовый аватар или инициалы */
  F.AVAS = ['goal_mass', 'goal_fit', 'goal_lose', 'goal_strength', 'hero', 'home'];
  F.AVA_COLORS = ['linear-gradient(135deg,#22d3ee,#8b5cf6)', 'linear-gradient(135deg,#8b5cf6,#ec4899)', 'linear-gradient(135deg,#ec4899,#f59e0b)', 'linear-gradient(135deg,#10b981,#22d3ee)', 'linear-gradient(135deg,#f43f5e,#8b5cf6)', 'linear-gradient(135deg,#64748b,#1e293b)'];
  F.ava = (size = 76, radius = 24, a) => {
    const p = F.S.profile || {}; a = a === undefined ? p.ava : a;
    const st = `width:${size}px;height:${size}px;border-radius:${radius}px;flex:none`;
    if (a && a.startsWith('data:')) return `<img class="ava" src="${a}" style="${st};object-fit:cover" alt="">`;
    if (a && a.startsWith('img:')) return `<img class="ava" src="img/${a.slice(4)}.webp" style="${st};object-fit:cover" alt="">`;
    if (a && a.startsWith('ini:')) { const ini = (p.name || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(); return `<div class="ava" style="${st};display:grid;place-items:center;background:${F.AVA_COLORS[+a.slice(4)] || F.AVA_COLORS[0]};font:800 ${Math.round(size * 0.36)}px Unbounded;color:#fff">${F.esc(ini)}</div>`; }
    return `<img class="ava" src="img/${(F.GOALS[p.goal] || F.GOALS.fit).img}.webp" style="${st};object-fit:cover" alt="">`;
  };
  /* свои программы пользователя живут в общем списке PROGRAMS с флагом my */
  F.syncProgs = () => {
    for (let i = PROGRAMS.length - 1; i >= 0; i--) if (PROGRAMS[i].my) PROGRAMS.splice(i, 1);
    (F.S.myprogs || []).forEach((p) => PROGRAMS.push(Object.assign({ my: true, extra: false }, p)));
  };
  /* обучение: подсветка элемента и подсказка */
  F.tour = (steps, onEnd) => {
    let i = 0; const ov = document.createElement('div'); ov.className = 'tour'; document.body.appendChild(ov);
    const end = () => { ov.remove(); F._tourEnd = null; if (onEnd) onEnd(); };
    F._tourEnd = end;
    const show = () => {
      const st = steps[i]; const el = st.sel ? $(st.sel) : null;
      if (el && st.scroll !== false) el.scrollIntoView({ block: 'center' });
      setTimeout(() => {
        const r = el ? el.getBoundingClientRect() : null; const pad = st.pad == null ? 6 : st.pad;
        const hole = r ? `<div class="hole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border-radius:${st.rad || 18}px"></div>` : '<div class="hole" style="left:50%;top:40%;width:0;height:0"></div>';
        const below = !r || r.top + r.height / 2 < innerHeight / 2;
        const pos = r ? (below ? `top:${Math.min(innerHeight - 230, r.bottom + pad + 14)}px` : `bottom:${Math.max(20, innerHeight - r.top + pad + 14)}px`) : 'top:30%';
        ov.innerHTML = `${hole}<div class="tip-card" style="${pos}"><div class="row"><span class="tag pk">${i + 1} / ${steps.length}</span><span class="sp"></span><button class="link" data-skip style="color:var(--mu2)">Пропустить</button></div><h3 style="margin-top:8px">${st.title}</h3><p class="mu sm" style="margin-top:6px">${st.text}</p><button class="btn block sm" data-next style="margin-top:14px">${i === steps.length - 1 ? 'Понятно, начинаем!' : 'Дальше'}</button></div>`;
        ov.querySelector('[data-next]').onclick = () => { i++; if (i >= steps.length) end(); else show(); };
        ov.querySelector('[data-skip]').onclick = end;
      }, el ? 260 : 0);
    };
    show();
  };
  F.top = (title, sub) => `<div class="top"><button class="back" data-back aria-label="Назад"></button><div class="sp"><h1 style="font-size:21px">${title}</h1>${sub ? `<p class="mu sm">${sub}</p>` : ''}</div></div>`;

  /* ---------- графики (canvas) ---------- */
  const setup = (cv) => { const dpr = window.devicePixelRatio || 1; const r = cv.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); return [g, r.width, r.height]; };
  F.ring = (cv, frac, opts = {}) => {
    const [g, w, h] = setup(cv); const cx = w / 2, cy = h / 2, rad = Math.min(w, h) / 2 - 9;
    g.lineCap = 'round'; g.lineWidth = opts.lw || 11;
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
    const f = Math.min(frac, 1); if (f <= 0) return;
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#22d3ee'); gr.addColorStop(0.5, '#8b5cf6'); gr.addColorStop(1, '#ec4899');
    g.strokeStyle = frac > 1.08 ? '#f43f5e' : gr; g.shadowColor = 'rgba(139,92,246,.6)'; g.shadowBlur = 14;
    g.beginPath(); g.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); g.stroke();
  };
  F.lineChart = (cv, pts, opts = {}) => {
    const [g, w, h] = setup(cv);
    const pad = { l: 36, r: 10, t: 14, b: 22 };
    if (!pts.length) { g.fillStyle = '#77728f'; g.font = '600 13px Manrope'; g.textAlign = 'center'; g.fillText('Пока нет данных', w / 2, h / 2); return; }
    let ys = pts.map((p) => p.y); if (opts.target) ys = ys.concat(opts.target);
    let min = Math.min(...ys), max = Math.max(...ys); if (min === max) { min -= 1; max += 1; } const sp = max - min; min -= sp * 0.12; max += sp * 0.12;
    const x0 = pts[0].x, x1 = pts[pts.length - 1].x || x0 + 1, xs = x1 - x0 || 1;
    const X = (x) => pad.l + (pts.length === 1 ? (w - pad.l - pad.r) / 2 : ((x - x0) / xs) * (w - pad.l - pad.r));
    const Y = (y) => pad.t + (1 - (y - min) / (max - min)) * (h - pad.t - pad.b);
    g.font = '600 10.5px Manrope'; g.fillStyle = '#77728f'; g.textAlign = 'right'; g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
    for (let i = 0; i <= 3; i++) { const v = min + ((max - min) * i) / 3, y = Y(v); g.beginPath(); g.moveTo(pad.l, y); g.lineTo(w - pad.r, y); g.stroke(); g.fillText(v >= 100 ? Math.round(v) : F.r1(v), pad.l - 6, y + 3); }
    g.textAlign = 'center';
    const lab = (x) => { const d = new Date(x); return d.getDate() + ' ' + F.MON_S[d.getMonth()]; };
    g.fillText(lab(x0), X(x0) + 14, h - 5); if (pts.length > 1) g.fillText(lab(x1), X(x1) - 18, h - 5);
    if (opts.target) { g.setLineDash([5, 5]); g.strokeStyle = 'rgba(52,211,153,.6)'; g.beginPath(); g.moveTo(pad.l, Y(opts.target)); g.lineTo(w - pad.r, Y(opts.target)); g.stroke(); g.setLineDash([]); }
    const gr = g.createLinearGradient(pad.l, 0, w, 0); gr.addColorStop(0, '#22d3ee'); gr.addColorStop(0.5, '#8b5cf6'); gr.addColorStop(1, '#ec4899');
    const ar = g.createLinearGradient(0, pad.t, 0, h); ar.addColorStop(0, 'rgba(139,92,246,.35)'); ar.addColorStop(1, 'rgba(139,92,246,0)');
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))));
    if (pts.length > 1) { g.lineTo(X(x1), h - pad.b); g.lineTo(X(x0), h - pad.b); g.closePath(); g.fillStyle = ar; g.fill(); }
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))));
    g.strokeStyle = gr; g.lineWidth = 2.5; g.lineJoin = 'round'; g.shadowColor = 'rgba(139,92,246,.6)'; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0;
    pts.forEach((p, i) => { if (pts.length > 40 && i !== pts.length - 1) return; g.beginPath(); g.arc(X(p.x), Y(p.y), i === pts.length - 1 ? 4.5 : 3, 0, Math.PI * 2); g.fillStyle = i === pts.length - 1 ? '#ec4899' : '#f1eefa'; g.fill(); });
  };
  F.barChart = (cv, vals, labels, opts = {}) => {
    const [g, w, h] = setup(cv);
    const pad = { l: 8, r: 8, t: 18, b: 22 };
    const max = Math.max(1, ...vals, opts.target || 0) * 1.1;
    const n = vals.length, bw = (w - pad.l - pad.r) / n;
    const Y = (v) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
    if (opts.target) { g.setLineDash([5, 5]); g.strokeStyle = 'rgba(52,211,153,.6)'; g.beginPath(); g.moveTo(pad.l, Y(opts.target)); g.lineTo(w - pad.r, Y(opts.target)); g.stroke(); g.setLineDash([]); }
    g.font = '600 10.5px Manrope'; g.textAlign = 'center';
    vals.forEach((v, i) => {
      const x = pad.l + i * bw + bw * 0.18, bwi = bw * 0.64, y = Y(v), hh = h - pad.b - y;
      const gr = g.createLinearGradient(0, y, 0, h - pad.b); gr.addColorStop(0, opts.color2 || '#ec4899'); gr.addColorStop(1, opts.color1 || '#8b5cf6');
      g.fillStyle = v ? gr : 'rgba(255,255,255,.06)';
      const rr = Math.min(6, bwi / 2), hv = Math.max(hh, v ? 4 : 3), yy = h - pad.b - hv;
      g.beginPath(); g.moveTo(x, h - pad.b); g.lineTo(x, yy + rr); g.quadraticCurveTo(x, yy, x + rr, yy); g.lineTo(x + bwi - rr, yy); g.quadraticCurveTo(x + bwi, yy, x + bwi, yy + rr); g.lineTo(x + bwi, h - pad.b); g.fill();
      g.fillStyle = '#77728f'; g.fillText(labels[i], x + bwi / 2, h - 6);
      if (v && opts.showVals) { g.fillStyle = '#f1eefa'; g.fillText(opts.fmt ? opts.fmt(v) : Math.round(v), x + bwi / 2, yy - 5); }
    });
  };
})();
