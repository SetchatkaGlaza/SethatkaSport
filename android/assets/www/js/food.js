/* Питание: дневник, поиск продуктов, свои продукты и рецепты, вода, пример меню */
(function () {
  'use strict';
  const { $, $$, esc } = F;
  const S = () => F.S;
  let curDay = F.dk();
  F.foodDay = () => curDay;
  F.setFoodDay = (k) => (curDay = k);

  F.macroBlock = (t, T) => {
    const bar = (v, max, cls, name, color) => `<div class="macro"><div class="row"><span class="mu">${name}</span><b style="color:${color}">${Math.round(v)}<span class="mu2" style="font-weight:600"> / ${max} г</span></b></div><div class="bar ${cls} ${v > max * 1.1 ? 'over' : ''}"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></div></div>`;
    const left = T.kcal - t.k;
    return `<div class="row" style="gap:16px"><div class="ring"><canvas data-ring="${t.k / T.kcal}"></canvas><div class="v"><b>${F.fmt(Math.abs(left))}</b><span>${left >= 0 ? 'ккал осталось' : 'ккал сверх нормы'}</span></div></div>
      <div class="col sp" style="gap:12px">${bar(t.p, T.p, 'p', 'Белки', '#7dd3fc')}${bar(t.f, T.f, 'f', 'Жиры', 'var(--gd)')}${bar(t.c, T.c, 'c', 'Углеводы', '#d8b4fe')}</div></div>
      <div class="row mu sm" style="justify-content:space-between;margin-top:12px"><span>Съедено <b style="color:var(--tx)">${F.fmt(t.k)}</b></span><span>Норма <b style="color:var(--tx)">${F.fmt(T.kcal)}</b> ккал</span></div>`;
  };
  F.paintRings = (root) => $$('canvas[data-ring]', root).forEach((c) => F.ring(c, +c.dataset.ring));

  F.waterBlock = (k) => {
    const d = F.day(k), goal = S().targets.water, w = d.water || 0, n = Math.ceil(goal / 250), full = Math.floor(w / 250), part = (w % 250) / 250;
    const cnt = Math.max(n, Math.ceil(w / 250));
    return `<div class="row"><h3 class="sp">Вода</h3><span class="kc" style="color:var(--cy)">${(w / 1000).toFixed(2).replace('.', ',')} / ${(goal / 1000).toFixed(1).replace('.', ',')} л</span></div>
      <div class="water" style="margin-top:12px;grid-template-columns:repeat(${Math.min(cnt, 10)},1fr)">${Array.from({ length: cnt }, (_, i) => `<button data-water="${i}" class="${i < full ? 'on' : ''}" ${i === full && part > 0 ? `style="background:linear-gradient(0deg,rgba(34,211,238,.55) ${Math.round(part * 100)}%,transparent ${Math.round(part * 100)}%)"` : ''} aria-label="Стакан ${i + 1}"></button>`).join('')}</div>
      <div class="chips" style="margin-top:10px;flex-wrap:nowrap"><button class="chip" data-water="a150">+150</button><button class="chip" data-water="a330">+330</button><button class="chip" data-water="a500">+500</button><button class="chip on" data-water="custom">+ своё</button></div>
      <p class="mu2 xs" style="margin-top:6px">Стакан = 250 мл. Кнопки ниже добавляют бутылку, кружку или любое своё количество в мл.</p>`;
  };
  F.waterClick = (k, v) => {
    const d = F.day(k, true); const w = d.water || 0; const full = Math.floor(w / 250);
    const done = (msg) => { d.water = Math.max(0, Math.min(20000, Math.round(d.water))); F.save(); F.vibrate(10); F.checkAch(); F.rerender(); if (msg) F.toast(msg); };
    v = String(v);
    if (v === 'custom') {
      F.sheet(`<h2>Сколько выпили?</h2><p class="mu sm" style="margin-top:4px">Сейчас: ${w} мл. Введите количество в миллилитрах.</p><div class="field"><input class="inp" id="wml" inputmode="numeric" placeholder="мл" style="font-size:24px;text-align:center;font-weight:800"></div><div class="chips" style="margin-top:10px;flex-wrap:wrap">${[100, 200, 300, 400, 750, 1000].map((x) => `<button class="chip" data-ml="${x}">${x}</button>`).join('')}</div><div class="grid2" style="margin-top:14px"><button class="btn ghost" id="wsub">Убрать</button><button class="btn" id="wadd">Добавить</button></div>`, (p) => {
        const inp = $('#wml', p); setTimeout(() => inp.focus(), 350);
        p.querySelectorAll('[data-ml]').forEach((b) => (b.onclick = () => { inp.value = b.dataset.ml; }));
        const go = (sign) => { const ml = Math.round(F.num(inp.value)); if (ml <= 0 || ml > 5000) { F.toast('Введите от 1 до 5000 мл'); return; } F.closeSheet(); d.water = w + sign * ml; done(sign > 0 ? `+${ml} мл воды` : `−${ml} мл`); };
        $('#wadd', p).onclick = () => go(1); $('#wsub', p).onclick = () => go(-1);
        inp.onkeydown = (e) => { if (e.key === 'Enter') go(1); };
      });
      return;
    }
    if (v[0] === 'a') { d.water = w + +v.slice(1); done(`+${v.slice(1)} мл воды`); return; }
    const i = +v; d.water = i < full ? w - (full - i) * 250 : w + (i + 1 - full) * 250 - (w % 250 && i >= full ? w % 250 : 0); done();
  };

  F.screens.food = {
    html: () => {
      const T = S().targets, t = F.dayTotals(curDay), d = F.day(curDay);
      return `<div class="row"><h1 class="sp">Питание</h1></div>
        <div class="row" style="margin-top:12px;justify-content:space-between"><button class="back" data-dd="-1"></button><div class="center"><h3>${F.dateHuman(F.fromDk(curDay))}</h3><span class="mu xs">${F.WD_L[F.fromDk(curDay).getDay()]}</span></div><button class="back" data-dd="1" style="transform:scaleX(-1)"></button></div>
        <div class="card glow" style="margin-top:14px">${F.macroBlock(t, T)}</div>
        ${F.MEALS.map(([m, name]) => { const items = d.meals[m] || []; const mk = items.reduce((a, it) => a + F.itemMacros(it).k, 0); return `<div class="card meal"><div class="mh"><h3>${name}</h3><span class="kc mu">${Math.round(mk)} ккал</span><button class="plus" data-add="${m}" aria-label="Добавить"></button></div>
          ${items.map((it, i) => { const x = F.itemMacros(it); return `<div class="fi" data-item="${m}:${i}"><div class="sp" style="min-width:0"><b class="ell" style="display:block;font-weight:700">${esc(it.n)}</b><span class="mu xs">${Math.round(it.g)} г · Б ${F.r1(x.p)} · Ж ${F.r1(x.f)} · У ${F.r1(x.c)}</span></div><span class="kc">${Math.round(x.k)}</span></div>`; }).join('')}</div>`; }).join('')}
        <div class="card">${F.waterBlock(curDay)}</div>
        <div class="grid2" style="margin-top:12px"><button class="btn ghost sm" data-copy>Как вчера</button><button class="btn ghost sm" data-menu>Пример меню</button></div>
        <div class="grid2" style="margin-top:10px"><button class="btn ghost sm" data-my>Мои продукты</button><button class="btn ghost sm" data-recipes>Рецепты</button></div>
        <div class="art dim" style="height:120px;margin-top:16px"><img src="img/food.webp" alt=""><div class="cap"><p class="sm"><b>${S().targets.p} г белка в день</b>: главный секрет красивой формы. Старайтесь добирать белок в каждом приёме пищи.</p></div></div>`;
    },
    bind: (v) => {
      F.paintRings(v);
      v.onclick = (e) => {
        const t = e.target.closest('[data-dd],[data-add],[data-item],[data-water],[data-copy],[data-menu],[data-my],[data-recipes]'); if (!t) return; const d = t.dataset;
        if (d.dd) { curDay = F.dk(F.addDays(F.fromDk(curDay), +d.dd)); F.rerender(); return; }
        if (d.add) { F.go('foodsearch', { meal: d.add, day: curDay }); return; }
        if (d.water) { F.waterClick(curDay, d.water); return; }
        if (d.item) { const [m, i] = d.item.split(':'); itemSheet(curDay, m, +i); return; }
        if (t.hasAttribute('data-copy')) { copyYesterday(); return; }
        if (t.hasAttribute('data-menu')) { F.go('menu', {}); return; }
        if (t.hasAttribute('data-my')) { F.go('myfoods', {}); return; }
        if (t.hasAttribute('data-recipes')) { F.go('recipes', {}); return; }
      };
    }
  };

  const copyYesterday = () => {
    const y = F.dk(F.addDays(F.fromDk(curDay), -1)); const yd = F.day(y);
    const n = F.MEALS.reduce((a, [m]) => a + (yd.meals[m] || []).length, 0);
    if (!n) { F.toast('За предыдущий день записей нет'); return; }
    F.confirm(`Добавить ${n} ${F.plural(n, 'продукт', 'продукта', 'продуктов')} из предыдущего дня?`, () => {
      const d = F.day(curDay, true); F.MEALS.forEach(([m]) => (yd.meals[m] || []).forEach((it) => d.meals[m].push(Object.assign({}, it)))); F.save(); F.rerender(); F.toast('Готово');
    }, 'Добавить');
  };

  const itemSheet = (k, m, i) => {
    const it = F.day(k).meals[m][i];
    F.sheet(`<h2>${esc(it.n)}</h2><p class="mu sm" style="margin-top:4px">${F.MEALS.find((x) => x[0] === m)[1]}</p>
      <div class="field"><label>Количество, г</label><input class="inp" id="ig" inputmode="decimal" value="${Math.round(it.g)}"></div>
      <div class="col" style="margin-top:16px"><button class="btn block" id="isave">Сохранить</button><button class="btn danger block" id="idel">Удалить</button></div>`, (p) => {
      $('#isave', p).onclick = () => { const g = F.num($('#ig', p).value); if (g <= 0) return F.toast('Введите вес'); it.g = g; F.save(); F.closeSheet(); F.rerender(); };
      $('#idel', p).onclick = () => F.confirm('Удалить из дневника?', () => { F.day(k).meals[m].splice(i, 1); F.save(); F.rerender(); F.toast('Удалено'); }, 'Удалить', true, `${esc(it.n)}, ${Math.round(it.g)} г · ${Math.round((it.k * it.g) / 100)} ккал`);
    });
  };

  /* ---------- поиск продуктов ---------- */
  let fq = '', ftab = 'recent';
  const foodLi = (f) => `<div class="li" data-food="${esc(f.key)}"><div class="tx"><b>${esc(f.n)}</b><span>${Math.round(f.k)} ккал · Б ${f.p} · Ж ${f.f} · У ${f.c} <span class="mu2">на 100 г</span></span></div><button class="plus" aria-label="Добавить"></button></div>`;
  const searchList = () => {
    const all = F.allFoods(); const q = fq.trim().toLowerCase();
    if (q) { const words = q.split(/\s+/); return all.filter((f) => words.every((w) => f.n.toLowerCase().includes(w))).sort((a, b) => a.n.toLowerCase().indexOf(q) - b.n.toLowerCase().indexOf(q)).slice(0, 80); }
    if (ftab === 'recent') return S().recent.map((k) => all.find((f) => f.key === k)).filter(Boolean);
    if (ftab === 'fav') return S().fav.map((k) => all.find((f) => f.key === k)).filter(Boolean);
    return all;
  };
  const renderFoodList = () => {
    const l = searchList(); const q = fq.trim();
    let html = '';
    if (!q && ftab === 'all') { let cat = ''; l.forEach((f) => { if (f.cat !== cat) { cat = f.cat; html += `<div class="mu xs" style="padding:14px 0 2px;font-weight:800;text-transform:uppercase;letter-spacing:.08em">${esc(cat)}</div>`; } html += foodLi(f); }); }
    else html = l.map(foodLi).join('');
    if (!l.length) html = `<div class="empty">${q ? 'В базе не нашлось. Попробуйте поиск в интернете или создайте свой продукт.' : ftab === 'fav' ? 'Нажмите на звёздочку у продукта, чтобы добавить в избранное' : 'Здесь появятся продукты, которые вы добавляли'}</div>`;
    $('#flist').innerHTML = html;
    $('#offbox').classList.toggle('hide', !q);
  };
  F.screens.foodsearch = {
    html: (p) => {
      const mealName = F.MEALS.find((x) => x[0] === p.meal)[1];
      return F.top('Добавить: ' + mealName.toLowerCase(), F.dateHuman(F.fromDk(p.day))) +
        `<div class="row" style="gap:10px"><div class="search sp"><input class="inp" id="fq" placeholder="Гречка, творог, банан…" value="${esc(fq)}" autocomplete="off"></div><button class="scanbtn" data-scan aria-label="Сканировать штрихкод"><svg viewBox="0 0 24 24"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><path d="M7 8v8M10 8v8M13 8v8M16.5 8v8"/></svg></button></div>
        <div class="seg" style="margin-top:12px"><button data-ft="recent" class="${ftab === 'recent' ? 'on' : ''}">Недавние</button><button data-ft="fav" class="${ftab === 'fav' ? 'on' : ''}">Избранное</button><button data-ft="all" class="${ftab === 'all' ? 'on' : ''}">Все</button></div>
        <div class="card" style="margin-top:12px;padding:4px 14px"><div class="list" id="flist"></div></div>
        <div id="offbox" class="hide" style="margin-top:12px"><button class="btn ghost block" id="offbtn">Искать в интернете (Open Food Facts)</button><div id="offres"></div></div>
        <div class="dock-pad"></div>`;
    },
    bind: (v, p) => {
      renderFoodList();
      /* кнопки закреплены внизу экрана поверх списка */
      const dock = document.createElement('div'); dock.className = 'dock';
      dock.innerHTML = '<button class="btn ghost sm" data-newfood>Свой продукт</button><button class="btn ghost sm" data-quick>Быстро: только ккал</button>';
      document.body.appendChild(dock); dock.onclick = (e) => v.onclick(e);
      F._cleanup = () => dock.remove();
      let qt = 0;
      $('#fq').oninput = (e) => { clearTimeout(qt); qt = setTimeout(() => { fq = e.target.value; renderFoodList(); $('#offres').innerHTML = ''; }, 120); };
      v.onclick = (e) => {
        const t = e.target.closest('[data-ft],[data-food],#offbtn,[data-newfood],[data-quick],[data-off],[data-scan]'); if (!t) return;
        if (t.hasAttribute('data-scan')) { F.scanFood(p); return; }
        if (t.dataset.ft) { ftab = t.dataset.ft; fq = ''; $('#fq').value = ''; $$('[data-ft]').forEach((b) => b.classList.toggle('on', b === t)); renderFoodList(); return; }
        if (t.dataset.food) { const f = F.findFood(t.dataset.food); if (f) amountSheet(f, p); return; }
        if (t.dataset.off) { const f = offCache[+t.dataset.off]; if (f) amountSheet(f, p); return; }
        if (t.id === 'offbtn') { offSearch(fq); return; }
        if (t.hasAttribute('data-newfood')) { F.go('newfood', { back: true, add: p, name: fq.trim() }); return; }
        if (t.hasAttribute('data-quick')) {
          F.ask('Сколько калорий?', '', 'ккал', (k) => { const d = F.day(p.day, true); d.meals[p.meal].push({ key: 'quick', n: 'Быстрая запись', g: 100, k, p: 0, f: 0, c: 0 }); F.save(); F.toast('Добавлено'); F.back(); });
        }
      };
    }
  };

  let offCache = [];
  const offSearch = (q) => {
    const box = $('#offres'); if (!q.trim()) return;
    box.innerHTML = '<p class="mu sm center" style="padding:16px">Ищем…</p>';
    const url = 'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_ru,brands,nutriments,serving_quantity&lc=ru&cc=ru&search_terms=' + encodeURIComponent(q);
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
    fetch(url, { signal: ctl.signal }).then((r) => r.json()).then((j) => {
      clearTimeout(to);
      offCache = (j.products || []).map((x) => { const n = x.nutriments || {}; const k = n['energy-kcal_100g'] || (n.energy_100g ? n.energy_100g / 4.184 : 0); return { key: 'off:' + x.code, n: ((x.product_name_ru || x.product_name || '').trim() + (x.brands ? ' (' + x.brands.split(',')[0] + ')' : '')).trim(), k: F.r1(k), p: F.r1(n.proteins_100g || 0), f: F.r1(n.fat_100g || 0), c: F.r1(n.carbohydrates_100g || 0), pn: 'порция', pg: Math.round(x.serving_quantity || 0) || 100 }; }).filter((x) => x.n && x.k > 0);
      box.innerHTML = offCache.length ? `<div class="card" style="margin-top:12px;padding:4px 14px"><div class="list">${offCache.map((f, i) => `<div class="li" data-off="${i}"><div class="tx"><b>${esc(f.n)}</b><span>${Math.round(f.k)} ккал · Б ${f.p} · Ж ${f.f} · У ${f.c}</span></div><button class="plus"></button></div>`).join('')}</div></div><p class="mu2 xs" style="margin-top:8px">Данные: Open Food Facts (ODbL). Проверяйте значения по этикетке.</p>` : '<p class="mu sm center" style="padding:16px">Ничего не найдено</p>';
    }).catch(() => { clearTimeout(to); box.innerHTML = '<p class="mu sm center" style="padding:16px">Нет интернета или сервис недоступен</p>'; });
  };

  /* добавление продукта с количеством */
  const amountSheet = (f, p) => {
    let g = f.pg || 100; let meal = p.meal;
    const fav = () => S().fav.includes(f.key);
    const calc = () => { const m = g / 100; return `<div class="stats" style="margin-top:14px"><div class="stat"><b class="gt">${Math.round(f.k * m)}</b><span>ккал</span></div><div class="stat"><b style="color:#7dd3fc">${F.r1(f.p * m)}</b><span>белки, г</span></div><div class="stat"><b style="color:var(--gd)">${F.r1(f.f * m)}</b><span>жиры, г</span></div></div><p class="mu xs center" style="margin-top:6px">углеводы ${F.r1(f.c * m)} г</p>`; };
    F.sheet(`<div class="row"><h2 class="sp">${esc(f.n)}</h2>${f.key.startsWith('off:') || f.key === 'quick' ? '' : `<button class="chip ${fav() ? 'on' : ''}" id="fav">${fav() ? '★ В избранном' : '☆ В избранное'}</button>`}</div>
      <div class="field"><label>Сколько, грамм</label><input class="inp" id="ag" inputmode="decimal" value="${g}" style="font-size:22px;font-weight:800;text-align:center"></div>
      <div class="chips" style="margin-top:10px">${f.pg ? `<button class="chip" data-g="${f.pg}">${esc(f.pn)} · ${f.pg} г</button><button class="chip" data-g="${f.pg / 2}">½ ${esc(f.pn)}</button><button class="chip" data-g="${f.pg * 2}">2 × ${esc(f.pn)}</button>` : ''}<button class="chip" data-g="100">100 г</button><button class="chip" data-g="50">50 г</button><button class="chip" data-g="200">200 г</button></div>
      <div id="acalc">${calc()}</div>
      <div class="field"><label>Приём пищи</label><div class="seg">${F.MEALS.map(([m, n]) => `<button data-m="${m}" class="${m === meal ? 'on' : ''}">${n.replace('Перекусы', 'Перекус')}</button>`).join('')}</div></div>
      <button class="btn block" id="aok" style="margin-top:16px">Добавить</button>`, (pn) => {
      const inp = $('#ag', pn);
      const upd = () => { $('#acalc', pn).innerHTML = calc(); };
      inp.oninput = () => { g = F.num(inp.value); upd(); };
      pn.onclick = (e) => {
        const t = e.target.closest('[data-g],[data-m],#fav,#aok'); if (!t) return;
        if (t.dataset.g) { g = F.r1(+t.dataset.g); inp.value = g; upd(); }
        if (t.dataset.m) { meal = t.dataset.m; $$('[data-m]', pn).forEach((b) => b.classList.toggle('on', b === t)); }
        if (t.id === 'fav') { const S0 = S(); if (fav()) S0.fav = S0.fav.filter((k) => k !== f.key); else S0.fav.unshift(f.key); F.save(); t.classList.toggle('on', fav()); t.textContent = fav() ? '★ В избранном' : '☆ В избранное'; }
        if (t.id === 'aok') {
          if (g <= 0) return F.toast('Введите вес');
          if (f.key.startsWith('off:') && !S().custom.some((c) => c.key === f.key) && !F.foodList().some((x) => x.key === f.key)) S().custom.push({ key: f.key, bc: f.bc || f.key.slice(4), n: f.n, k: f.k, p: f.p, f: f.f, c: f.c, pn: f.pn, pg: f.pg });
          const d = F.day(p.day, true); d.meals[meal].push({ key: f.key, n: f.n, g, k: f.k, p: f.p, f: f.f, c: f.c });
          S().recent = [f.key].concat(S().recent.filter((k) => k !== f.key)).slice(0, 40);
          F.save(); F.closeSheet(); F.vibrate(15); F.toast(`Добавлено: ${Math.round((f.k * g) / 100)} ккал`); F.checkAch();
          if (p.stay) return; F.back();
        }
      };
    });
  };
  F.amountSheet = amountSheet;

  /* ---------- свои продукты ---------- */
  F.screens.myfoods = {
    html: () => F.top('Мои продукты', 'Свои продукты и найденные в интернете') +
      `<button class="btn block" data-new>+ Создать продукт</button>
      <div class="card" style="margin-top:12px;padding:4px 14px"><div class="list">${S().custom.length ? S().custom.map((c) => `<div class="li" data-edit="${esc(c.key)}"><div class="tx"><b>${esc(c.n)}</b><span>${Math.round(c.k)} ккал · Б ${c.p} · Ж ${c.f} · У ${c.c} на 100 г</span></div><span class="chev"></span></div>`).join('') : '<div class="empty">Пока пусто. Добавьте продукт с этикетки: КБЖУ указаны на упаковке.</div>'}</div></div>`,
    bind: (v) => { v.onclick = (e) => { const t = e.target.closest('[data-new],[data-edit]'); if (!t) return; F.go('newfood', t.dataset.edit ? { key: t.dataset.edit } : {}); }; }
  };
  F.screens.newfood = {
    html: ({ key, bc, name }) => {
      const c = key ? S().custom.find((x) => x.key === key) : { bc: bc || '', n: name || '' };
      const fld = (id, label, val, ph) => `<div class="field"><label>${label}</label><input class="inp" id="${id}" inputmode="decimal" value="${val == null ? '' : val}" placeholder="${ph}"></div>`;
      return F.top(key ? 'Изменить продукт' : 'Новый продукт', 'Значения на 100 г, как на этикетке') +
        `<div class="field"><label>Название</label><input class="inp" id="nn" value="${esc(c.n || '')}" placeholder="Например: Сырок Б.Ю. Александров"></div>
        <div class="grid2">${fld('nk', 'Ккал', c.k, '0')}${fld('np', 'Белки, г', c.p, '0')}</div><div class="grid2">${fld('nf', 'Жиры, г', c.f, '0')}${fld('nc', 'Углеводы, г', c.c, '0')}</div>
        <div class="grid2"><div class="field"><label>Порция (назв.)</label><input class="inp" id="npn" value="${esc(c.pn || 'порция')}"></div>${fld('npg', 'Порция, г', c.pg || 100, '100')}</div>
        <div class="field"><label>Штрихкод (необязательно)</label><div class="row" style="gap:10px"><input class="inp sp" id="nbc" inputmode="numeric" maxlength="14" value="${esc(c.bc || '')}" placeholder="Отсканируйте или введите цифры"><button class="scanbtn" data-nscan aria-label="Сканировать"><svg viewBox="0 0 24 24"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><path d="M7 8v8M10 8v8M13 8v8M16.5 8v8"/></svg></button></div></div>
        ${bc ? '<div class="tip" style="margin-top:12px">Перепишите КБЖУ с этикетки (на 100 г). Код запомнится: в следующий раз продукт найдётся по скану сразу.</div>' : ''}
        <p class="mu2 xs" style="margin-top:10px">Калории можно не вводить: посчитаем по БЖУ.</p>
        <button class="btn block" id="nsave" style="margin-top:16px">Сохранить</button>${key ? '<button class="btn danger block" id="ndel" style="margin-top:10px">Удалить</button>' : ''}`;
    },
    bind: (v, prm) => {
      const { key } = prm;
      $('[data-nscan]').onclick = () => F.scanBarcode((code) => {
        const dup = S().custom.find((x) => x.bc === code && x.key !== key);
        $('#nbc').value = code; if (dup) F.toast('Этот код уже есть у продукта «' + dup.n + '»'); else F.toast('Код ' + code + ' добавлен');
        if (!$('#nn').value.trim()) F.lookupBarcode(code).then((f) => { if (f && f.n && !$('#nn').value.trim()) { $('#nn').value = f.n; if (f.key) { $('#nk').value = f.k; $('#np').value = f.p; $('#nf').value = f.f; $('#nc').value = f.c; F.toast('Нашли в базе: проверьте значения'); } } });
      });
      $('#nsave').onclick = () => {
        const n = $('#nn').value.trim(); if (!n) return F.toast('Введите название');
        const p = F.num($('#np').value), f = F.num($('#nf').value), c = F.num($('#nc').value); let k = F.num($('#nk').value); if (!k) k = Math.round(p * 4 + f * 9 + c * 4);
        if (!k) return F.toast('Укажите калории или БЖУ');
        const bcv = $('#nbc').value.replace(/\D/g, '');
        const o = { key: key || 'c' + F.uid(), n, k, p, f, c, pn: $('#npn').value.trim() || 'порция', pg: Math.round(F.num($('#npg').value)) || 100 }; if (bcv) o.bc = bcv;
        if (key) S().custom = S().custom.map((x) => (x.key === key ? o : x)); else S().custom.push(o);
        S().recent = [o.key].concat(S().recent.filter((x) => x !== o.key)).slice(0, 40);
        F.save(); F.toast('Сохранено'); F.back();
        if (prm.add && prm.add.meal) setTimeout(() => F.amountSheet(o, prm.add), 380);
      };
      const del = $('#ndel'); if (del) del.onclick = () => F.confirm('Удалить продукт?', () => { S().custom = S().custom.filter((x) => x.key !== key); F.save(); F.back(); }, 'Удалить', true);
    }
  };

  /* ---------- рецепты ---------- */
  F.screens.recipes = {
    html: () => F.top('Мои рецепты', 'Блюдо из нескольких продуктов: КБЖУ посчитаются сами') +
      `<button class="btn block" data-new>+ Новый рецепт</button>
      <div class="card" style="margin-top:12px;padding:4px 14px"><div class="list">${S().recipes.length ? S().recipes.map((r) => { const f = F.recipeFood(r); return `<div class="li" data-edit="${r.key}"><div class="tx"><b>${esc(r.n)}</b><span>${Math.round(f.k)} ккал · Б ${f.p} · Ж ${f.f} · У ${f.c} на 100 г</span></div><span class="chev"></span></div>`; }).join('') : '<div class="empty">Например: «Сырники как у мамы» или «Мой плов». Добавьте продукты и вес, а приложение посчитает КБЖУ.</div>'}</div></div>`,
    bind: (v) => { v.onclick = (e) => { const t = e.target.closest('[data-new],[data-edit]'); if (!t) return; F.go('recipe', { key: t.dataset.edit || null }); }; }
  };
  let rDraft = null;
  F.screens.recipe = {
    html: (p) => {
      if (!p._init) { p._init = 1; const r = p.key ? S().recipes.find((x) => x.key === p.key) : null; rDraft = r ? JSON.parse(JSON.stringify(r)) : { key: 'r' + F.uid(), n: '', items: [], total: 0, portions: 1 }; }
      const f = F.recipeFood(rDraft); const raw = rDraft.items.reduce((a, i) => a + i.g, 0);
      return F.top(p.key ? 'Рецепт' : 'Новый рецепт') +
        `<div class="field"><label>Название</label><input class="inp" id="rn" value="${esc(rDraft.n)}" placeholder="Например: Овсянка с бананом"></div>
        <div class="sec"><h2>Ингредиенты</h2><button class="link" data-addi>+ Добавить</button></div>
        <div class="card" style="padding:4px 14px"><div class="list">${rDraft.items.length ? rDraft.items.map((it, i) => `<div class="li"><div class="tx"><b>${esc(it.n)}</b><span>${it.g} г · ${Math.round((it.k * it.g) / 100)} ккал</span></div><button class="x" data-rmi="${i}"></button></div>`).join('') : '<div class="empty">Добавьте продукты</div>'}</div></div>
        <div class="grid2"><div class="field"><label>Вес готового блюда, г</label><input class="inp" id="rt" inputmode="decimal" value="${rDraft.total || ''}" placeholder="${raw || 'необяз.'}"></div><div class="field"><label>Порций</label><input class="inp" id="rp" inputmode="numeric" value="${rDraft.portions || 1}"></div></div>
        <p class="mu2 xs" style="margin-top:8px">При варке вес меняется. Если взвесили готовое блюдо, укажите вес: КБЖУ на 100 г будет точнее.</p>
        <div class="tip" style="margin-top:12px">На 100 г: <b>${Math.round(f.k)} ккал</b> · Б ${f.p} · Ж ${f.f} · У ${f.c}</div>
        <button class="btn block" id="rsave" style="margin-top:16px">Сохранить рецепт</button>${p.key ? '<button class="btn danger block" id="rdel" style="margin-top:10px">Удалить</button>' : ''}`;
    },
    bind: (v, p) => {
      const sync = () => { rDraft.n = $('#rn').value; rDraft.total = F.num($('#rt').value); rDraft.portions = Math.max(1, Math.round(F.num($('#rp').value)) || 1); };
      v.onclick = (e) => {
        const t = e.target.closest('[data-addi],[data-rmi],#rsave,#rdel'); if (!t) return; sync();
        if (t.hasAttribute('data-addi')) { pickIngredient(); return; }
        if (t.dataset.rmi) { const i = +t.dataset.rmi; F.confirm('Убрать ингредиент?', () => { rDraft.items.splice(i, 1); F.rerender(); }, 'Убрать', true, esc(rDraft.items[i].n) + ', ' + rDraft.items[i].g + ' г'); return; }
        if (t.id === 'rsave') { if (!rDraft.n.trim()) return F.toast('Введите название'); if (!rDraft.items.length) return F.toast('Добавьте ингредиенты'); const i = S().recipes.findIndex((x) => x.key === rDraft.key); if (i >= 0) S().recipes[i] = rDraft; else S().recipes.push(rDraft); F.save(); F.toast('Рецепт сохранён'); F.back(); }
        if (t.id === 'rdel') F.confirm('Удалить рецепт?', () => { S().recipes = S().recipes.filter((x) => x.key !== rDraft.key); F.save(); F.back(); }, 'Удалить', true);
      };
      const pickIngredient = () => {
        F.sheet(`<h2>Ингредиент</h2><div class="search" style="margin-top:12px"><input class="inp" id="iq" placeholder="Поиск продукта"></div><div class="list" id="il" style="margin-top:6px"></div>`, (pn) => {
          const draw = (q) => { q = q.toLowerCase(); const l = F.allFoods().filter((f) => !f.recipe && (!q || f.n.toLowerCase().includes(q))).slice(0, 30); $('#il', pn).innerHTML = l.map((f) => `<div class="li" data-k="${esc(f.key)}"><div class="tx"><b>${esc(f.n)}</b><span>${Math.round(f.k)} ккал на 100 г</span></div></div>`).join(''); };
          draw(''); $('#iq', pn).oninput = (e) => draw(e.target.value); setTimeout(() => $('#iq', pn).focus(), 350);
          $('#il', pn).onclick = (e) => { const li = e.target.closest('[data-k]'); if (!li) return; const f = F.findFood(li.dataset.k); F.closeSheet(); setTimeout(() => F.ask('Сколько грамм: ' + f.n + '?', (f.pg && f.pg >= 50 ? f.pg : 100), 'г', (g) => { rDraft.items.push({ key: f.key, n: f.n, g, k: f.k, p: f.p, f: f.f, c: f.c }); F.rerender(); }), 340); };
        });
      };
    }
  };

  /* ---------- пример меню на день ---------- */
  const TPL = {
    b: [[['Овсяные хлопья сухие', 60], ['Молоко 2.5%', 150], ['Банан', 120], ['Яйцо куриное', 110]], [['Творог 5%', 180], ['Мёд', 15], ['Черника', 100], ['Хлеб цельнозерновой', 30]], [['Омлет', 180], ['Хлеб цельнозерновой', 60], ['Помидор', 150], ['Сыр Российский', 20]], [['Сырники', 180], ['Сметана 15%', 30], ['Яблоко', 180]]],
    l: [[['Гречка варёная', 200], ['Куриная грудка варёная', 150], ['Салат из свежих овощей с маслом', 150]], [['Рис белый варёный', 200], ['Говядина постная сырая', 150], ['Брокколи', 150]], [['Борщ', 300], ['Хлеб ржаной', 60], ['Куриная грудка жареная', 100]], [['Макароны твёрдых сортов сухие', 80], ['Индейка филе', 150], ['Огурец', 120]]],
    d: [[['Горбуша', 150], ['Картофель запечённый', 200], ['Капуста белокочанная', 150]], [['Индейка филе', 150], ['Булгур варёный', 150], ['Овощи гриль', 150]], [['Яйцо куриное', 110], ['Картофель варёный', 250], ['Огурец', 120]], [['Минтай', 200], ['Рис бурый варёный', 150], ['Стручковая фасоль', 150]]],
    s: [[['Йогурт греческий 2%', 140], ['Грецкий орех', 20]], [['Кефир 1%', 250], ['Яблоко', 180]], [['Протеиновый коктейль на воде', 330], ['Банан', 120]], [['Творог 5%', 120], ['Клубника', 100], ['Банан', 100]]]
  };
  const SHARE = { b: 0.27, l: 0.33, d: 0.27, s: 0.13 };
  let menuSeed = 0;
  const buildMenu = () => {
    const T = S().targets; const foods = F.foodList(); const by = (n) => foods.find((f) => f.n === n);
    const out = {};
    F.MEALS.forEach(([m], i) => {
      const tpl = TPL[m][(menuSeed + i) % TPL[m].length];
      const items = tpl.map(([n, g]) => ({ f: by(n), g })).filter((x) => x.f);
      let Kt = T.kcal * SHARE[m], Pt = T.p * SHARE[m];
      const isP = (f) => f.k > 0 && (f.p * 4) / f.k >= 0.3 && (f.k >= 60 || items.every((x) => x.f.k < 60));
      const allLight = items.every((x) => x.f.k < 60); // кефир + яблоко: тогда масштабируем всё
      const isFix = (f) => !allLight && f.k < 60;
      let Kp = 0, Pp = 0, Ko = 0, Po = 0;
      items.forEach((x) => { const kk = (x.f.k * x.g) / 100, pp = (x.f.p * x.g) / 100; if (isFix(x.f)) { Kt -= kk; Pt -= pp; } else if (isP(x.f)) { Kp += kk; Pp += pp; } else { Ko += kk; Po += pp; } });
      let a, b; const det = Kp * Po - Ko * Pp;
      if (Kp && Ko && Math.abs(det) > 1e-6) { a = (Kt * Po - Ko * Pt) / det; b = (Kp * Pt - Kt * Pp) / det; }
      if (!isFinite(a) || !isFinite(b) || a == null) { a = b = Kt / (Kp + Ko || 1); }
      // белковые продукты держим ближе к шаблону, гарниры и каши масштабируем шире
      const clP = (v) => Math.min(3, Math.max(0.3, v)), clO = (v) => Math.min(5, Math.max(0.45, v));
      a = clP(a); b = Ko ? clO((Kt - a * Kp) / Ko) : b;
      // остаток калорий отдаём той группе, где ещё есть запас
      if (Kp && a * Kp + b * Ko < Kt) a = clP((Kt - b * Ko) / Kp);
      if (Ko && a * Kp + b * Ko > Kt * 1.05) b = clO((Kt - a * Kp) / Ko);
      { const tot = a * Kp + b * Ko; if (tot > Kt * 1.05 && tot > 0) { const f = Kt / tot; a *= f; b *= f; } }
      out[m] = items.map((x) => ({ f: x.f, g: isFix(x.f) ? x.g : Math.max(10, Math.round((x.g * (isP(x.f) ? a : b)) / 5) * 5) }));
    });
    return out;
  };
  F.screens.menu = {
    html: () => {
      const menu = buildMenu(); let tot = { k: 0, p: 0, f: 0, c: 0 };
      const meals = F.MEALS.map(([m, n]) => { let mk = 0; const rows = menu[m].map((x) => { const mm = x.g / 100; mk += x.f.k * mm; tot.k += x.f.k * mm; tot.p += x.f.p * mm; tot.f += x.f.f * mm; tot.c += x.f.c * mm; return `<div class="kv"><span>${esc(x.f.n)}</span><b>${x.g} г</b></div>`; }).join(''); return `<div class="card"><div class="row"><h3 class="sp">${n}</h3><span class="kc mu">${Math.round(mk)} ккал</span></div><div style="margin-top:8px">${rows}</div></div>`; }).join('');
      return F.top('Пример меню', 'Примерно под вашу норму ' + F.fmt(S().targets.kcal) + ' ккал') +
        `<div class="stats stats4" style="margin-bottom:12px"><div class="stat"><b class="gt">${F.fmt(tot.k)}</b><span>ккал</span></div><div class="stat"><b style="color:#7dd3fc">${Math.round(tot.p)}</b><span>белки, г</span></div><div class="stat"><b style="color:var(--gd)">${Math.round(tot.f)}</b><span>жиры, г</span></div><div class="stat"><b style="color:#c4b5fd">${Math.round(tot.c)}</b><span>углев., г</span></div></div>${meals}
        <div class="grid2" style="margin-top:14px"><button class="btn ghost" data-other>Другой вариант</button><button class="btn" data-apply>В дневник</button></div>
        <p class="mu2 xs center" style="margin-top:12px">Меню примерное: замените продукты на свои любимые с похожим КБЖУ.</p>`;
    },
    bind: (v) => {
      v.onclick = (e) => {
        const t = e.target.closest('[data-other],[data-apply]'); if (!t) return;
        if (t.hasAttribute('data-other')) { menuSeed++; F.rerender(); return; }
        const menu = buildMenu(); const d = F.day(curDay, true);
        F.confirm('Добавить это меню в дневник на ' + F.dateHuman(F.fromDk(curDay)).toLowerCase() + '?', () => { F.MEALS.forEach(([m]) => menu[m].forEach((x) => d.meals[m].push({ key: x.f.key, n: x.f.n, g: x.g, k: x.f.k, p: x.f.p, f: x.f.f, c: x.f.c }))); F.save(); F.toast('Меню добавлено'); F.back(); }, 'Добавить');
      };
    }
  };
})();
