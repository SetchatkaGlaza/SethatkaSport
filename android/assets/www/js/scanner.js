/* Сканер штрихкодов EAN-13 / EAN-8 / UPC-A: камера через WebView, свой офлайн-декодер (+ BarcodeDetector, если есть).
   Поиск товара: свои продукты -> офлайн-база товаров -> Open Food Facts (если есть интернет). */
(function () {
  'use strict';
  const { $, esc } = F;
  const S = () => F.S;

  /* ---------- декодер ---------- */
  const LW = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => s.split('').map(Number));
  const GW = LW.map((w) => w.slice().reverse());
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const match = (r, i, set) => {
    const s = r[i] + r[i + 1] + r[i + 2] + r[i + 3]; let best = -1, be = 9, second = 9;
    for (let d = 0; d < 10; d++) {
      const p = set[d]; let e = 0;
      for (let j = 0; j < 4; j++) e += Math.abs((r[i + j] * 7) / s - p[j]);
      if (e < be) { second = be; be = e; best = d; } else if (e < second) second = e;
    }
    return be < 1.6 && second - be > 0.25 ? [best, be] : null;
  };
  const guardOk = (r, i, n, mod) => { for (let j = 0; j < n; j++) { const q = r[i + j] / mod; if (q < 0.45 || q > 1.9) return false; } return true; };
  const ean13ok = (d) => { let s = 0; for (let i = 0; i < 12; i++) s += d[i] * (i % 2 ? 3 : 1); return (10 - (s % 10)) % 10 === d[12]; };
  const ean8ok = (d) => { let s = 0; for (let i = 0; i < 7; i++) s += d[i] * (i % 2 ? 1 : 3); return (10 - (s % 10)) % 10 === d[7]; };
  /* runs: длины чередующихся участков, первый участок с индексом 0 = тёмный, если dark0 */
  const decodeRuns = (r, dark0) => {
    for (let s = 0; s + 43 <= r.length; s++) {
      if (((s % 2 === 0) === dark0) === false) continue; // старт с тёмной полосы
      if (s > 0 && r[s - 1] < r[s] * 2.5) continue; // нужна тихая зона
      // EAN-13
      if (s + 59 <= r.length) {
        let tot = 0; for (let j = 0; j < 59; j++) tot += r[s + j]; const mod = tot / 95;
        if (guardOk(r, s, 3, mod) && guardOk(r, s + 27, 5, mod) && guardOk(r, s + 56, 3, mod)) {
          const dg = []; let par = ''; let ok = true;
          for (let k = 0; k < 6 && ok; k++) { const a = match(r, s + 3 + 4 * k, LW), b = match(r, s + 3 + 4 * k, GW); const m = a && (!b || a[1] <= b[1]) ? (par += 'L', a) : b ? (par += 'G', b) : null; if (!m) ok = false; else dg.push(m[0]); }
          for (let k = 0; k < 6 && ok; k++) { const m = match(r, s + 32 + 4 * k, LW); if (!m) ok = false; else dg.push(m[0]); }
          if (ok) { const f = PAR.indexOf(par); if (f >= 0) { const d = [f].concat(dg); if (ean13ok(d)) return d.join(''); } }
        }
      }
      // EAN-8
      let tot = 0; for (let j = 0; j < 43; j++) tot += r[s + j]; const mod = tot / 67;
      if (guardOk(r, s, 3, mod) && guardOk(r, s + 19, 5, mod) && guardOk(r, s + 40, 3, mod)) {
        const d = []; let ok = true;
        for (let k = 0; k < 4 && ok; k++) { const m = match(r, s + 3 + 4 * k, LW); if (!m) ok = false; else d.push(m[0]); }
        for (let k = 0; k < 4 && ok; k++) { const m = match(r, s + 24 + 4 * k, LW); if (!m) ok = false; else d.push(m[0]); }
        if (ok && ean8ok(d) && (s + 43 >= r.length || r[s + 43] > mod * 2.5)) return d.join('');
      }
    }
    return null;
  };
  const decodeRow = (g, x0, x1) => {
    const n = x1 - x0; if (n < 100) return null;
    let mn = 255, mx = 0; for (let x = x0; x < x1; x++) { if (g[x] < mn) mn = g[x]; if (g[x] > mx) mx = g[x]; }
    if (mx - mn < 40) return null;
    const tries = [];
    tries.push((x) => (mn + mx) / 2);
    // локальный порог (скользящее среднее)
    const W = Math.max(8, Math.round(n / 24)); const pre = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + g[x0 + i];
    tries.push((x) => { const i = x - x0; const a = Math.max(0, i - W), b = Math.min(n, i + W + 1); return Math.min((pre[b] - pre[a]) / (b - a), (mn + mx) / 2 + (mx - mn) * 0.25); });
    for (const th of tries) {
      const runs = []; let cur = g[x0] < th(x0), len = 0; const dark0 = cur;
      for (let x = x0; x < x1; x++) { const d = g[x] < th(x); if (d === cur) len++; else { runs.push(len); cur = d; len = 1; } }
      runs.push(len);
      let c = decodeRuns(runs, dark0); if (c) return c;
      const rv = runs.slice().reverse(); c = decodeRuns(rv, runs.length % 2 ? dark0 : !dark0); if (c) return c;
    }
    return null;
  };
  /* распознать кадр: gray Uint8 массив w*h, проверяем строки в рамке */
  F.decodeGray = (gray, w, h) => {
    const votes = {};
    const y0 = Math.round(h * 0.3), y1 = Math.round(h * 0.7), x0 = Math.round(w * 0.04), x1 = Math.round(w * 0.96);
    const row = new Float32Array(w);
    for (let k = 0; k < 24; k++) {
      const y = Math.round(y0 + ((y1 - y0) * k) / 23);
      for (let x = 0; x < w; x++) { const i = y * w + x; row[x] = (gray[i] * 2 + gray[i - w] + gray[i + w] || gray[i] * 4) / 4; }
      const c = decodeRow(row, x0, x1);
      if (c) { votes[c] = (votes[c] || 0) + 1; if (votes[c] >= 2) return c; }
    }
    const k = Object.keys(votes); return k.length === 1 ? k[0] : null;
  };

  /* ---------- экран сканера ---------- */
  let stream = null, raf = 0, timer = 0;
  const stop = () => { cancelAnimationFrame(raf); clearTimeout(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; const el = $('#scan'); if (el) el.remove(); F._scanClose = null; };
  F.scanBarcode = (onCode) => {
    stop();
    const el = document.createElement('div'); el.id = 'scan';
    el.innerHTML = `<video playsinline muted autoplay></video><div class="frame"></div>
      <div class="bar-top"><button class="back" data-sx style="background:rgba(7,6,13,.6)"></button><div class="sp"><h3 style="color:#fff">Штрихкод продукта</h3><p class="xs" style="color:#ddd">Поместите штрихкод в рамку</p></div><button class="chip" data-torch style="display:none">Фонарик</button></div>
      <div class="hint" id="scanhint">Наведите камеру на штрихкод на упаковке</div>
      <div class="bottom"><button class="btn ghost block" data-manual style="background:rgba(20,18,36,.85)">Ввести цифры вручную</button></div>`;
    document.body.appendChild(el); F._scanClose = stop;
    const video = $('video', el); const hint = $('#scanhint', el);
    let done = false;
    const found = (code) => { if (done) return; done = true; F.vibrate([40, 40, 40]); F.beep && F.beep(1); stop(); onCode(code); };
    el.onclick = (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-sx')) stop();
      if (t.hasAttribute('data-manual')) { stop(); manual(onCode); }
      if (t.hasAttribute('data-torch') && stream) { const tr = stream.getVideoTracks()[0]; const on = !t.classList.contains('on'); tr.applyConstraints({ advanced: [{ torch: on }] }).then(() => t.classList.toggle('on', on)).catch(() => {}); }
    };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { hint.textContent = 'Камера недоступна на этом устройстве. Введите цифры под штрихкодом вручную.'; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then((st) => {
      stream = st; video.srcObject = st; video.play().catch(() => {});
      try { const caps = st.getVideoTracks()[0].getCapabilities(); if (caps.torch) $('[data-torch]', el).style.display = ''; if (caps.focusMode && caps.focusMode.includes('continuous')) st.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch (e) {}
      const cv = document.createElement('canvas'); const g = cv.getContext('2d', { willReadFrequently: true });
      let det = null; try { if ('BarcodeDetector' in window) det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch (e) { det = null; }
      let last = '', busy = false, n = 0;
      const loop = () => {
        if (done || !stream) return;
        if (video.readyState >= 2 && !busy) {
          busy = true; n++;
          const vw = video.videoWidth, vh = video.videoHeight;
          // область рамки: середина кадра по высоте (с учётом object-fit:cover)
          const W = 720, H = Math.round((W * vh) / vw); cv.width = W; cv.height = H; g.drawImage(video, 0, 0, W, H);
          const tryDet = det && n % 2 === 0 ? det.detect(cv).then((r) => (r && r[0] ? r[0].rawValue : null)).catch(() => null) : Promise.resolve(null);
          tryDet.then((c) => {
            if (!c) {
              const im = g.getImageData(0, 0, W, H).data; const gray = new Uint8Array(W * H);
              for (let i = 0, j = 0; j < gray.length; i += 4, j++) gray[j] = (im[i] * 77 + im[i + 1] * 150 + im[i + 2] * 29) >> 8;
              c = F.decodeGray(gray, W, H);
            }
            busy = false;
            if (c) { if (c === last || det) found(c.length === 12 ? '0' + c : c); last = c; }
          });
        }
        timer = setTimeout(() => { raf = requestAnimationFrame(loop); }, 60);
      };
      loop();
      setTimeout(() => { if (!done && hint) hint.textContent = 'Не получается? Поднесите ближе, уберите блики или введите цифры вручную'; }, 9000);
    }).catch(() => { hint.textContent = 'Нет доступа к камере. Разрешите камеру в настройках телефона или введите цифры вручную.'; });
  };
  const manual = (onCode) => F.sheet(`<h2>Цифры под штрихкодом</h2><p class="mu sm" style="margin-top:4px">8 или 13 цифр с упаковки</p><div class="field"><input class="inp" id="bcm" inputmode="numeric" maxlength="14" style="font-size:24px;text-align:center;font-weight:800;letter-spacing:.08em"></div><button class="btn block" id="bcok" style="margin-top:14px">Найти</button>`, (p) => {
    const i = $('#bcm', p); setTimeout(() => i.focus(), 350);
    const ok = () => { const c = i.value.replace(/\D/g, ''); if (![8, 12, 13].includes(c.length)) { F.toast('Нужно 8 или 13 цифр'); return; } F.closeSheet(); onCode(c.length === 12 ? '0' + c : c); };
    $('#bcok', p).onclick = ok; i.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  });

  /* ---------- поиск товара по коду ---------- */
  F.lookupBarcode = (code) => {
    const my = S().custom.find((c) => c.bc === code || c.key === 'off:' + code);
    if (my) return Promise.resolve(Object.assign({ cat: 'Мои продукты' }, my));
    const loc = F.foodList().find((f) => f.bc === code);
    if (loc) return Promise.resolve(loc);
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 10000);
    return fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=code,product_name,product_name_ru,brands,nutriments,serving_quantity', { signal: ctl.signal })
      .then((r) => r.json()).then((j) => {
        clearTimeout(to); const x = j && j.status === 1 && j.product; if (!x) return null;
        const n = x.nutriments || {}; const k = n['energy-kcal_100g'] || (n.energy_100g ? n.energy_100g / 4.184 : 0);
        const name = ((x.product_name_ru || x.product_name || '').trim() + (x.brands ? ' (' + x.brands.split(',')[0].trim() + ')' : '')).trim();
        if (!name || !k) return { partial: true, n: name };
        return { key: 'off:' + code, bc: code, n: name, k: F.r1(k), p: F.r1(n.proteins_100g || 0), f: F.r1(n.fat_100g || 0), c: F.r1(n.carbohydrates_100g || 0), pn: 'порция', pg: Math.round(x.serving_quantity || 0) || 100 };
      }).catch(() => { clearTimeout(to); return { offline: true }; });
  };
  /* полный сценарий: сканируем, находим, предлагаем добавить; если нет в базах — создаём свой продукт с этим кодом */
  F.scanFood = (ctx) => F.scanBarcode((code) => {
    F.toast('Код ' + code + ': ищем…');
    F.lookupBarcode(code).then((f) => {
      if (f && f.key) { if (ctx && ctx.meal) F.amountSheet(f, ctx); else F.toast('Найдено: ' + f.n); return; }
      const why = f && f.offline ? 'Нет интернета, а в офлайн-базе этого товара нет.' : 'Такого товара пока нет в базах.';
      F.confirm('Продукт не найден', () => F.go('newfood', { bc: code, name: f && f.n, add: ctx && ctx.meal ? ctx : null }), 'Добавить свой продукт', false, `${why} Внесите КБЖУ с этикетки один раз: код ${esc(code)} запомнится, и в следующий раз продукт найдётся сразу.`);
    });
  });
})();
