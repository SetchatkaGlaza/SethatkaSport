/* SetchatkaSport 2.0: карта мышц, уровни и опыт, калькулятор блинов, карточка «поделиться», напоминания */
(() => {
  const S = () => F.S;
  const { $, $$ } = F;
  const A = window.Android;

  /* ================= Карта мышц ================= */
  // Фигура 120×250. Каждая мышца: [ключ, путь]. Правая половина получается зеркалом (x -> 120 - x).
  const mir = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${F.r1(120 - +x)},${y}`);
  const FRONT = [
    ['neck', 'M54,33 L66,33 L67,43 L53,43 Z', 1],
    ['traps', 'M53,40 L44,47 L53,46 Z'],
    ['shoulders', 'M43,47 C35,47 30,53 30,62 C30,66 31,68 33,69 C35,61 40,55 47,52 Z'],
    ['chest', 'M58.5,48 L48,49 C42,54 38,62 40,70 C44,75 52,76 58.5,73 Z'],
    ['biceps', 'M33,71 C30,76 28,84 29,92 L35,93 C38,86 39,78 38,70 Z'],
    ['forearms', 'M28.5,95 C26,104 24,113 24,121 L29,122 C32,114 35,104 35,96 Z'],
    ['abdominals', 'M50.5,77 L58.5,76 L58.5,121 C55,121 52,118 51,114 Z'],
    ['abdominals', 'M49,78 C45,82 43,92 44,104 C45,110 47,114 50,117 L49.5,79 Z'],
    ['abductors', 'M44,108 C41,115 40,121 41,128 L46,124 Z'],
    ['quadriceps', 'M46,126 C41,138 40,154 42,170 C44,177 50,180 55,177 C58,164 58,146 57,131 C54,128 50,127 46,126 Z'],
    ['adductors', 'M57.5,131 L59.5,128 L59.5,160 L57,163 C58,152 58,140 57.5,131 Z'],
    ['calves', 'M44,186 C41,197 42,211 45,224 L50,224 C51,212 52,198 50,186 Z'],
    ['calves', 'M51,187 C54,196 55,210 52,224 L55,224 C57,212 57,197 55,187 Z']
  ];
  const BACK = [
    ['neck', 'M54,32 L66,32 L66,40 L54,40 Z', 1],
    ['traps', 'M60,36 L46,46 L53,50 L60,62 Z'],
    ['shoulders', 'M45,47 C37,47 31,53 30,62 C30,66 31,68 33,69 C36,61 41,56 49,53 Z'],
    ['middle back', 'M59,64 L52.5,52 L49,55 L50,76 L59,82 Z'],
    ['lats', 'M48.5,56 C42,62 41,74 43,86 C45,96 50,103 55,106 L58.5,96 L58.5,84 L49.5,78 Z'],
    ['lower back', 'M58.5,86 L58.5,112 L51,112 C51,106 52,100 54,97 Z'],
    ['triceps', 'M33,71 C30,77 28,85 29,93 L35,94 C38,86 39,78 38,70 Z'],
    ['forearms', 'M28.5,96 C26,105 24,113 24,121 L29,122 C32,114 35,104 35,97 Z'],
    ['glutes', 'M59,114 L49,113 C44,116 42,124 43,131 C46,138 53,139 59,136 Z'],
    ['abductors', 'M47,112 C44,113 42,116 41.5,121 C42,117 44,114 47,112 Z'],
    ['hamstrings', 'M44,136 C41,148 41,162 43,176 L49,178 L50,148 Z'],
    ['hamstrings', 'M51,148 L51,178 L56,176 C58,164 58,150 57.5,139 C55,141 53,143 51,148 Z'],
    ['calves', 'M44.5,185 C40,193 40,206 44,216 C46,220 49,220 50,214 L50,186 Z'],
    ['calves', 'M51,186 L51,214 C52,220 55,219 56,214 C58,204 57,193 54,186 Z']
  ];
  const BASE = (back) => `<ellipse cx="60" cy="18" rx="10.5" ry="13"/>
    <path d="M24,122 C22,127 23,133 27,134 C30,133 31,128 29.5,123 Z"/><path d="${mir('M24,122 C22,127 23,133 27,134 C30,133 31,128 29.5,123 Z')}"/>
    <path d="M42,175 C41,180 42,185 44,187 L55,187 C57,184 57,180 55.5,177 Z"/><path d="${mir('M42,175 C41,180 42,185 44,187 L55,187 C57,184 57,180 55.5,177 Z')}"/>
    <path d="M44,225 L56,225 C57,231 56,236 54,237 L42,237 C40,236 41,231 44,225 Z"/><path d="${mir('M44,225 L56,225 C57,231 56,236 54,237 L42,237 C40,236 41,231 44,225 Z')}"/>
    ${back ? '' : '<path d="M51,117 C54,121 57,123 60,123 C63,123 66,121 69,117 L69,126 C66,129 63,130 60,130 C57,130 54,129 51,126 Z"/>'}`;
  const C0 = [42, 38, 58], C1 = [139, 92, 246], C2 = [236, 72, 153];
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const col = (v) => { if (!v) return `rgb(${C0})`; const t = Math.min(1, v); return `rgb(${t < 0.5 ? mix(C0, C1, 0.35 + t * 1.3) : mix(C1, C2, (t - 0.5) * 2)})`; };
  const fig = (parts, lv, back, label) => {
    const one = (k, d, base) => { const v = lv[k] || 0; return `<path d="${d}" fill="${base ? '#1d1a2a' : col(v)}"${v > 0.66 && !base ? ' filter="url(#mg)"' : ''}><title>${F.MUS[k] || ''}</title></path>`; };
    return `<g>${`<g fill="#1d1a2a">${BASE(back)}</g>`}${parts.map(([k, d, base]) => one(k, d, base) + one(k, mir(d), base)).join('')}
      ${back ? '' : '<path d="M51,84 L58.5,84 M51,95 L58.5,95 M51,106 L58.5,106 M61.5,84 L69,84 M61.5,95 L69,95 M61.5,106 L69,106" stroke="#07060d" stroke-width="1.2"/>'}
      <text x="60" y="249" text-anchor="middle" fill="#8f8aa6" font-size="8.5" font-family="Manrope,sans-serif" font-weight="700">${label}</text></g>`;
  };
  /** levels: {мышца: 0..1}. Возвращает SVG с видом спереди и сзади */
  F.bodyMap = (lv, h = 250) => `<svg class="bodymap" viewBox="0 0 250 252" style="height:${h}px" xmlns="http://www.w3.org/2000/svg"><defs><filter id="mg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    ${fig(FRONT, lv, 0, 'Спереди')}<g transform="translate(130,0)">${fig(BACK, lv, 1, 'Сзади')}</g></svg>`;
  /** нагрузка по мышцам: основные мышцы = 1 за подход, вспомогательные = 0,5 */
  F.muscleLoad = (workouts) => {
    const m = {};
    workouts.forEach((w) => w.ex.forEach((e) => { const x = F.ex(e.id); const n = e.sets.filter((s) => s.done !== false).length; x.m.forEach((k) => (m[k] = (m[k] || 0) + n)); (x.s || []).forEach((k) => (m[k] = (m[k] || 0) + n / 2)); }));
    return m;
  };
  F.loadLevels = (m, full = 12) => { const o = {}; Object.keys(m).forEach((k) => (o[k] = Math.min(1, m[k] / full))); return o; };
  F.mapLegend = () => `<div class="row" style="justify-content:center;gap:8px;margin-top:6px;font-size:11px;color:var(--mu2)"><span>мало</span><i style="display:block;width:120px;height:6px;border-radius:6px;background:linear-gradient(90deg,${col(0)},${col(0.25)},${col(0.5)},${col(1)})"></i><span>много</span></div>`;
  F.weekMapCard = () => {
    const since = Date.now() - 7 * 864e5; const m = F.muscleLoad(S().workouts.filter((w) => w.start > since));
    const keys = Object.keys(m).sort((a, b) => m[b] - m[a]);
    const rest = ['chest', 'lats', 'shoulders', 'quadriceps', 'hamstrings', 'glutes', 'biceps', 'triceps', 'abdominals'].filter((k) => !m[k]);
    return `<div class="card"><div class="row"><h3 class="sp">Мышцы за 7 дней</h3><span class="mu xs">подходов</span></div>
      <div class="center" style="margin-top:8px">${F.bodyMap(F.loadLevels(m), 260)}</div>${F.mapLegend()}
      ${keys.length ? `<div class="row wrap" style="gap:6px;margin-top:12px">${keys.slice(0, 8).map((k) => `<span class="tag">${F.MUS[k]} · ${String(F.r1(m[k])).replace('.', ',')}</span>`).join('')}</div>` : '<p class="mu sm center" style="margin-top:10px">Сделайте тренировку, и карта загорится.</p>'}
      ${keys.length && rest.length ? `<p class="mu sm" style="margin-top:10px">Давно не работали: <b style="color:var(--tx)">${rest.slice(0, 4).map((k) => F.MUS[k].toLowerCase()).join(', ')}</b></p>` : ''}</div>`;
  };

  /* ================= Уровни и опыт ================= */
  const TITLES = [[1, 'Новичок'], [3, 'Начинающий'], [5, 'Любитель'], [8, 'Атлет'], [12, 'Боец'], [16, 'Профи'], [20, 'Машина'], [25, 'Титан'], [30, 'Чемпион'], [40, 'Легенда']];
  F.xpFor = (L) => Math.round(150 * Math.pow(L - 1, 1.75));
  F.xpOfWorkout = (w) => 50 + 4 * w.ex.reduce((a, e) => a + e.sets.length, 0) + 25 * (w.prs || 0);
  F.xp = (skipId) => {
    const s = S(); let x = 0;
    s.workouts.forEach((w) => { if (w.id !== skipId) x += F.xpOfWorkout(w); });
    Object.keys(s.food || {}).forEach((k) => { if (F.dayTotals(k).n) x += 15; });
    x += 5 * s.weights.length + 10 * s.measures.length + 40 * Object.keys(s.ach || {}).length;
    return x;
  };
  F.level = (xp = F.xp()) => {
    let L = 1; while (F.xpFor(L + 1) <= xp) L++;
    const t = TITLES.filter(([l]) => l <= L).pop()[1]; const a = F.xpFor(L), b = F.xpFor(L + 1);
    return { L, title: t, xp, cur: xp - a, need: b - a, left: b - xp, pct: Math.round(((xp - a) / (b - a)) * 100), next: (TITLES.find(([l]) => l > L) || [])[1] };
  };
  F.levelCard = (compact) => {
    const v = F.level();
    return `<div class="card lvl${compact ? ' sm' : ''}" data-go="achievements"><div class="lvl-badge"><b>${v.L}</b><span>ур.</span></div><div class="sp" style="min-width:0"><div class="row" style="justify-content:space-between"><h3>${v.title}</h3><span class="mu xs">${F.fmt(v.xp)} XP</span></div>
      <div class="bar" style="margin-top:8px"><i style="width:${v.pct}%"></i></div><p class="mu2 xs" style="margin-top:6px">${F.fmt(v.left)} XP до уровня ${v.L + 1}${v.next ? ` · дальше: «${v.next}»` : ''}</p></div></div>`;
  };
  F.xpHelp = () => F.sheet(`<h2>Опыт и уровни</h2><p class="mu sm" style="margin-top:6px">Опыт копится за всё, что вы делаете для формы:</p>
    <div class="kv"><span>Тренировка</span><b>+50 XP</b></div><div class="kv"><span>Каждый подход</span><b>+4 XP</b></div><div class="kv"><span>Новый рекорд</span><b>+25 XP</b></div><div class="kv"><span>День с дневником питания</span><b>+15 XP</b></div><div class="kv"><span>Взвешивание / замер</span><b>+5 / +10 XP</b></div><div class="kv"><span>Достижение</span><b>+40 XP</b></div>
    <p class="mu sm" style="margin-top:12px">Звания: ${TITLES.map(([l, t]) => `${t} (${l})`).join(' → ')}.</p><button class="btn block" style="margin-top:16px" data-ok>Понятно</button>`, (p) => { $('[data-ok]', p).onclick = F.closeSheet; });

  /* ================= Калькулятор блинов ================= */
  const PLATES = [[25, '#e11d48', 1], [20, '#2563eb', 0.95], [15, '#eab308', 0.88], [10, '#16a34a', 0.8], [5, '#f1f5f9', 0.62], [2.5, '#1f2937', 0.52], [1.25, '#9ca3af', 0.44]];
  F.plateCalc = (start) => {
    let bar = S().settings.bar || 20, total = start > 0 ? start : 60;
    const calc = () => { let side = (total - bar) / 2; const out = []; if (side < 0) return null; PLATES.forEach(([p]) => { while (side >= p - 1e-9) { out.push(p); side = Math.round((side - p) * 100) / 100; } }); return { out, rest: side }; };
    const draw = () => {
      const r = calc(); const el = $('#plv'); if (!el) return;
      if (!r) { el.innerHTML = `<p class="mu center">Вес меньше грифа (${bar} кг)</p>`; return; }
      const pl = r.out.slice().reverse().map((p) => { const [, c, h] = PLATES.find((x) => x[0] === p); return `<i style="height:${Math.round(h * 120)}px;background:${c};width:${p >= 10 ? 15 : 10}px"></i>`; }).join('');
      el.innerHTML = `<div class="plates"><span class="bar-sleeve"></span>${pl}<span class="bar-end"></span><span class="bar-mid"></span></div>
        <p class="center" style="margin-top:12px"><b>${r.out.length ? 'На каждую сторону: ' + r.out.map((p) => String(p).replace('.', ',')).join(' + ') + ' кг' : 'Только гриф'}</b></p>${r.rest > 0.01 ? `<p class="mu sm center">Не хватает ${String(Math.round(r.rest * 200) / 100).replace('.', ',')} кг до точного веса</p>` : ''}`;
    };
    F.sheet(`<h2>Калькулятор блинов</h2><p class="mu sm" style="margin-top:4px">Какие блины повесить на штангу</p>
      <div class="field"><label>Общий вес, кг</label><div class="stp" style="max-width:none"><button data-pd>−</button><input id="plw" inputmode="decimal" value="${total}"><button data-pu>+</button></div></div>
      <div class="field"><label>Гриф</label><div class="chips" style="margin-top:6px">${[20, 15, 10, 7].map((b) => `<button class="chip ${b === bar ? 'on' : ''}" data-bar="${b}">${b} кг</button>`).join('')}</div></div>
      <div id="plv" style="margin-top:18px"></div><button class="btn ghost block" style="margin-top:16px" data-ok>Готово</button>`, (p) => {
      draw();
      $('#plw', p).oninput = (e) => { total = F.num(e.target.value) || 0; draw(); };
      p.onclick = (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.bar) { bar = +t.dataset.bar; S().settings.bar = bar; F.save(); $$('[data-bar]', p).forEach((x) => x.classList.toggle('on', x === t)); draw(); }
        if (t.hasAttribute('data-pd') || t.hasAttribute('data-pu')) { total = Math.max(0, total + (t.hasAttribute('data-pu') ? 2.5 : -2.5)); $('#plw', p).value = total; draw(); }
        if (t.hasAttribute('data-ok')) F.closeSheet();
      };
    });
  };
  F.isBar = (id) => ['barbell', 'e-z curl bar'].includes(F.ex(id).q);

  /* ================= Карточка «Поделиться» ================= */
  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  F.shareCard = async (w) => {
    try { await Promise.all(['800 40px Unbounded', '700 30px Manrope', '800 30px Manrope'].map((f) => document.fonts.load(f, 'АБВ abc'))); } catch (e) {}
    const W = 1080, H = 1350; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#07060d'; c.fillRect(0, 0, W, H);
    const pr = PROGRAMS.find((x) => x.id === w.prog) || F.program();
    const bg = await loadImg('img/' + (pr.img || 'hero') + '.webp');
    if (bg) { const k = Math.max(W / bg.width, 760 / bg.height); const iw = bg.width * k, ih = bg.height * k; c.drawImage(bg, (W - iw) / 2, 0, iw, ih); }
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(7,6,13,.35)'); g.addColorStop(0.42, 'rgba(7,6,13,.7)'); g.addColorStop(0.6, '#07060d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W, H, 0, W, H, 900); g.addColorStop(0, 'rgba(236,72,153,.22)'); g.addColorStop(1, 'rgba(236,72,153,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(0, 700, 0, 0, 700, 700); g.addColorStop(0, 'rgba(34,211,238,.14)'); g.addColorStop(1, 'rgba(34,211,238,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const ic = await loadImg('img/icon.webp'); if (ic) { c.save(); rr(c, 70, 70, 84, 84, 22); c.clip(); c.drawImage(ic, 70, 70, 84, 84); c.restore(); }
    c.fillStyle = '#fff'; c.font = '800 34px Unbounded'; c.textBaseline = 'middle'; c.fillText('Setchatka', 176, 112); const sw = c.measureText('Setchatka').width;
    const tg = c.createLinearGradient(176 + sw, 0, 176 + sw + 140, 0); tg.addColorStop(0, '#22d3ee'); tg.addColorStop(0.5, '#8b5cf6'); tg.addColorStop(1, '#ec4899'); c.fillStyle = tg; c.fillText('Sport', 176 + sw, 112);
    c.textBaseline = 'alphabetic';
    const d = new Date(w.start); c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '700 30px Manrope';
    c.fillText(d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) + (w.progName ? ' · ' + w.progName : ''), 70, 470);
    c.fillStyle = '#fff'; c.font = '800 64px Unbounded';
    const words = (w.name || 'Тренировка').split(' '); let line = '', y = 560; const lines = [];
    words.forEach((wd) => { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > 940) { lines.push(line); line = wd; } else line = t; }); lines.push(line);
    lines.slice(0, 2).forEach((l) => { c.fillText(l, 70, y); y += 78; });
    const sets = w.ex.reduce((a, e) => a + e.sets.length, 0);
    const st = [[F.dur(w.end - w.start), 'время'], [String(sets), 'подходов'], [w.vol >= 1e4 ? F.r1(w.vol / 1000) + ' т' : F.fmt(w.vol) + ' кг', 'тоннаж'], [String(w.prs || 0), 'рекордов']];
    const top = y + 10; st.forEach(([v, l], i) => {
      const x = 70 + (i % 2) * 300, yy = top + Math.floor(i / 2) * 170;
      c.fillStyle = 'rgba(255,255,255,.06)'; rr(c, x, yy, 280, 150, 28); c.fill(); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = i === 3 && w.prs ? '#fbbf24' : '#fff'; c.font = '800 46px Unbounded'; c.fillText(v, x + 26, yy + 74); c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '700 26px Manrope'; c.fillText(l, x + 26, yy + 118);
    });
    const svg = F.bodyMap(F.loadLevels(F.muscleLoad([w]), 6), 250).replace('<svg class="bodymap"', '<svg width="420" height="423"').replace(/ style="height:250px"/, '');
    const bm = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); if (bm) c.drawImage(bm, 640, top - 30, 400, 403);
    const exs = w.ex.slice(0, 5).map((e) => F.ex(e.id).n); c.font = '700 28px Manrope'; let ly = top + 380;
    exs.forEach((n) => { c.fillStyle = '#ec4899'; c.beginPath(); c.arc(84, ly - 9, 6, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; let t = n; while (c.measureText(t).width > 900 && t.length > 4) t = t.slice(0, -2); c.fillText(t === n ? n : t + '…', 104, ly); ly += 44; });
    if (w.ex.length > 5) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText('и ещё ' + (w.ex.length - 5), 104, ly); }
    c.fillStyle = 'rgba(255,255,255,.45)'; c.font = '700 24px Manrope'; c.fillText('Дневник тренировок и питания · без рекламы', 70, H - 60);
    return cv.toDataURL('image/png');
  };
  F.shareWorkout = async (w) => {
    F.toast('Готовим картинку…');
    const url = await F.shareCard(w);
    F.sheet(`<h2>Поделиться тренировкой</h2><img src="${url}" style="width:100%;border-radius:18px;margin-top:12px;border:1px solid var(--line2)" alt=""><div class="grid2" style="margin-top:14px"><button class="btn" data-sh>Отправить</button><button class="btn ghost" data-sv>Сохранить</button></div>`, (p) => {
      const b64 = url.split(',')[1]; const name = 'SetchatkaSport_' + F.dk(w.start) + '.png';
      $('[data-sh]', p).onclick = () => { if (A && A.shareImage) A.shareImage(b64, name, 'Моя тренировка в SetchatkaSport'); else dl(url, name); };
      $('[data-sv]', p).onclick = () => { if (A && A.saveImage) { const ok = A.saveImage(b64, name); F.toast(ok ? 'Сохранено в галерею: Pictures/SetchatkaSport' : 'Не удалось сохранить'); } else dl(url, name); };
    });
  };
  const dl = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };

  /* ================= Напоминания ================= */
  const MSG = ['Пора на тренировку! Программа уже ждёт 💪', 'Сегодня день тренировки. 40 минут, и вы молодец', 'Не теряйте серию: тренировка сегодня по плану', 'Форма сама себя не сделает. Погнали?', 'Разминка, пара подходов, и настроение лучше'];
  F.remindSync = () => { const r = S().settings.remind; if (A && A.setReminder) try { A.setReminder(JSON.stringify({ on: !!(r && r.on), days: (r && r.days) || [], t: (r && r.t) || '19:00', msgs: MSG })); } catch (e) {} };
  F.remindText = () => { const r = S().settings.remind; if (!r || !r.on || !r.days.length) return 'Выключены'; return r.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => F.WD[(d + 6) % 7]).join(', ') + ' в ' + r.t; };
  F.remindSheet = () => {
    const r = S().settings.remind || { on: false, days: [], t: '19:00' };
    if (!r.days.length) { const n = (S().profile && S().profile.days) || 3; r.days = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] }[n] || [1, 3, 5]; }
    F.sheet(`<h2>Напоминания о тренировках</h2><p class="mu sm" style="margin-top:4px">Телефон пришлёт уведомление в выбранные дни</p>
      <div class="field"><label>Дни</label><div class="chips" style="margin-top:6px;flex-wrap:wrap">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="chip ${r.days.includes(d) ? 'on' : ''}" data-d="${d}" style="min-width:44px;justify-content:center">${F.WD[(d + 6) % 7]}</button>`).join('')}</div></div>
      <div class="field"><label>Время</label><input class="inp" type="time" id="rt" value="${r.t}"></div>
      ${A && A.setReminder ? '' : '<p class="mu2 xs" style="margin-top:10px">В браузере уведомления не приходят: они работают в установленном приложении.</p>'}
      <button class="btn block" data-on style="margin-top:16px">${r.on ? 'Сохранить' : 'Включить напоминания'}</button>${r.on ? '<button class="btn ghost block" data-off style="margin-top:10px">Выключить</button>' : ''}`, (p) => {
      p.onclick = (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.d) { const d = +t.dataset.d; const i = r.days.indexOf(d); if (i >= 0) r.days.splice(i, 1); else r.days.push(d); t.classList.toggle('on', i < 0); return; }
        if (t.hasAttribute('data-on')) { if (!r.days.length) return F.toast('Выберите хотя бы один день'); r.t = $('#rt', p).value || '19:00'; r.on = true; S().settings.remind = r; F.save(); F.remindSync(); F.closeSheet(); F.toast('Напоминания: ' + F.remindText()); F.rerender(); }
        if (t.hasAttribute('data-off')) { r.on = false; S().settings.remind = r; F.save(); F.remindSync(); F.closeSheet(); F.toast('Напоминания выключены'); F.rerender(); }
      };
    });
  };
})();
