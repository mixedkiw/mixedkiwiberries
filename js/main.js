/* Переключатели-вкладки: направления (опыт/образование/навыки) и папки интересов.
   Каждая группа role="tablist" работает сама по себе.
   У направлений ссылка вида site/#art сразу открывает нужное (data-hash у кнопки). */
(() => {
  const groups = [...document.querySelectorAll('[role="tablist"]')];

  groups.forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    if (!tabs.length) return;

    const select = (tab, { focus = false, updateHash = false } = {}) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      if (updateHash && tab.dataset.hash) history.replaceState(null, '', location.pathname + location.search + '#' + tab.dataset.hash);
      window.dispatchEvent(new Event('tabchange'));
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, { updateHash: true }));
      tab.addEventListener('keydown', (e) => {
        const keys = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        select(tabs[(keys[e.key] + tabs.length) % tabs.length], { focus: true, updateHash: true });
      });
    });

    const byHash = () => tabs.find((t) => t.dataset.hash && '#' + t.dataset.hash === location.hash);
    const fromHash = byHash();
    select(fromHash || tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0]);
    if (fromHash) document.getElementById('work')?.scrollIntoView();
    window.addEventListener('hashchange', () => {
      const t = byHash();
      if (t) { select(t); document.getElementById('work')?.scrollIntoView(); }
    });
  });

  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();

/* Языки RU / EN / DE.
   Выбор запоминается в браузере; ссылка ?lang=en сразу открывает английскую версию. */
(() => {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-set-lang]')];

  const apply = (lang, save) => {
    root.dataset.lang = lang;
    root.lang = lang;
    const t = root.dataset['title' + lang[0].toUpperCase() + lang.slice(1)];
    if (t) document.title = t;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    const key = 'alt' + lang[0].toUpperCase() + lang.slice(1);
    document.querySelectorAll('img[data-alt-ru]').forEach((img) => { img.alt = img.dataset[key] || ''; });
    if (save) {
      try { localStorage.setItem('lang', lang); } catch (e) {}
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    }
    window.dispatchEvent(new Event('langchange'));
  };

  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.setLang, true)));
  apply(root.dataset.lang || 'en', false);
})();

/* Геометрия первого экрана:
   — блок «контакты + соцсети»: вырез слева снизу (--cn-w × --cn-h);
   — блок «о себе»: уступ справа сверху под контакты (--ab-nw × --ab-nh), низ вровень с соцсетями.
   Плюс центр радиального окна сетки за «направлениями» (смещён к опыту работы). */
(() => {
  const hero = document.querySelector('.hero');
  const contacts = document.querySelector('.contacts');
  const main = document.querySelector('.contacts__main');
  const soc = document.querySelector('.socials');
  const about = document.querySelector('.about');
  const grid = document.querySelector('.bg-grid');
  const work = document.getElementById('work');

  const fit = () => {
    if (hero && contacts && main && soc && about) {
      const gap = parseFloat(getComputedStyle(hero).columnGap) || 16;
      // контакты подтягиваются вплотную под имя (если фото выше блока с именем)
      const photo = document.querySelector('.photo'), name = document.querySelector('.name');
      const stacked = getComputedStyle(contacts).gridColumnStart === getComputedStyle(about).gridColumnStart;
      const lift = (!stacked && photo && name) ? Math.max(0, photo.getBoundingClientRect().bottom - name.getBoundingClientRect().bottom) : 0;
      hero.style.setProperty('--lift', lift + 'px');
      const c2 = contacts.getBoundingClientRect(), m2 = main.getBoundingClientRect();
      const s = soc.getBoundingClientRect(), a = about.getBoundingClientRect();
      hero.style.setProperty('--cn-w', Math.max(0, c2.width - s.width) + 'px');
      hero.style.setProperty('--cn-h', Math.max(0, c2.height - m2.height) + 'px');
      hero.style.setProperty('--ab-nw', Math.max(0, a.right - c2.left + gap) + 'px');
      // уступ «о себе»: от его верха до низа контактов + зазор
      const r = parseFloat(getComputedStyle(about, '::before').borderTopLeftRadius) || 20;
      const nh = m2.bottom - a.top + gap;
      hero.style.setProperty('--ab-nh', Math.max(nh, 2 * r + 2) + 'px');
      about.classList.toggle('about--flat', nh < 2 * r + 2);
    }
    if (grid && work) {
      const panel = work.querySelector('[role="tabpanel"]:not([hidden])') || work;
      const w = work.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const g = grid.getBoundingClientRect();
      grid.style.setProperty('--wx', (w.left - g.left + w.width * 0.4) + 'px');
      grid.style.setProperty('--wy', (p.top - g.top + p.height * 0.38) + 'px');
      const head = work.querySelector('.work-head') || work;
      const hr = head.getBoundingClientRect();
      const bg = grid.parentElement;
      // центр: у левого края контента, на четверть высоты страницы ниже «Направлений»;
      // радиус — ровно до середины нижней границы страницы
      const hx = w.left - g.left;
      const hy = hr.top - g.top + hr.height / 2 + g.height * 0.25;
      const hrad = Math.hypot(g.width / 2 - hx, g.height - hy);
      bg.style.setProperty('--hx', hx + 'px');
      bg.style.setProperty('--hy', hy + 'px');
      bg.style.setProperty('--hr', hrad + 'px');
    }
  };

  const ro = new ResizeObserver(fit);
  [contacts, main, soc, about, work, document.body].forEach((el) => el && ro.observe(el));
  window.addEventListener('langchange', fit);
  window.addEventListener('tabchange', () => requestAnimationFrame(fit));
  document.fonts?.ready.then(fit);
  fit();
})();

/* Фон: игра «Жизнь» Конвея по клеткам сетки.
   Каждые TICK мс клетки рождаются и умирают по правилам; когда жизнь затихает, подсаживаются новые фигуры.
   Под стеклянными блоками пиксели видны размыто. При «уменьшить движение» в системе — картинка стоит на месте. */
(() => {
  const canvas = document.querySelector('.life');
  const bg = document.querySelector('.bg');
  if (!canvas || !bg || !canvas.getContext) return;

  const TICK = matchMedia('(pointer: coarse)').matches ? 1400 : 850;   // скорость, мс (на телефонах реже — бережём батарею)
  const COLORS = {                       // все цвета не светлее основного голубого, приглушены
    born: 'rgba(12,200,232,.30)',         // только что родившаяся клетка
    young: 'rgba(12,200,232,.24)',        // живёт 1–3 такта
    old: 'rgba(12,200,232,.14)',          // долгожитель (устойчивые фигуры)
  };
  // фигуры: [x, y] клеток. Только «корабли» — они всё время летят, ничего не стоит на месте.
  // Статичных фигур (блок, улей) и мигалок на месте (блинкер, жаба, маяк) на старте нет.
  const SHAPES = {
    glider: [[1,0],[2,1],[0,2],[1,2],[2,2]],                                            // глайдер: по диагонали
    lwss:   [[1,0],[4,0],[0,1],[0,2],[4,2],[0,3],[1,3],[2,3],[3,3]],                    // лёгкий корабль
    mwss:   [[3,0],[1,1],[5,1],[0,2],[0,3],[5,3],[0,4],[1,4],[2,4],[3,4],[4,4]],        // средний корабль
    hwss:   [[3,0],[4,0],[1,1],[6,1],[0,2],[0,3],[6,3],[0,4],[1,4],[2,4],[3,4],[4,4],[5,4]], // тяжёлый корабль
  };
  const MIX = ['glider','glider','glider','glider','lwss','lwss','mwss','hwss'];   // чаще всего — глайдеры
  const GAP = 7;   // свободных клеток вокруг новой фигуры, чтобы на старте фигуры не сталкивались

  const ctx = canvas.getContext('2d');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--cell)';
  bg.appendChild(probe);

  let cell = 30, cols = 0, rows = 0, cur, nxt, age, timer = null, quiet = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const idx = (x, y) => ((y + rows) % rows) * cols + ((x + cols) % cols);

  // ставит фигуру в случайном развороте (зеркала + поворот на 90°), только на пустое место
  const place = (name, x, y) => {
    const flipX = Math.random() < .5, flipY = Math.random() < .5, turn = Math.random() < .5;
    const pts = SHAPES[name].map(([dx, dy]) => {
      if (turn) [dx, dy] = [dy, dx];
      return [x + (flipX ? -dx : dx), y + (flipY ? -dy : dy)];
    });
    for (const [px, py] of pts)                    // рядом кто-то есть — не ставим
      for (let oy = -GAP; oy <= GAP; oy++) for (let ox = -GAP; ox <= GAP; ox++) if (cur[idx(px + ox, py + oy)]) return false;
    pts.forEach(([px, py]) => { const i = idx(px, py); cur[i] = 1; age[i] = 0; });
    return true;
  };
  const seed = (n) => {
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++)
      if (place(MIX[(Math.random() * MIX.length) | 0], (Math.random() * cols) | 0, (Math.random() * rows) | 0)) k++;
  };

  const draw = () => {
    const dpr = canvas.width / cols / cell;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cols * cell, rows * cell);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!cur[i]) continue;
      ctx.fillStyle = age[i] === 0 ? COLORS.born : age[i] < 4 ? COLORS.young : COLORS.old;
      ctx.fillRect(Math.round(x * cell) + 1, Math.round(y * cell) + 1, Math.round(cell) - 1, Math.round(cell) - 1);
    }
  };

  const step = () => {
    let pop = 0, changed = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += cur[idx(x + dx, y + dy)];
      const i = y * cols + x, alive = cur[i];
      const live = alive ? (n === 2 || n === 3) : n === 3;
      nxt[i] = live ? 1 : 0;
      if (live !== !!alive) changed++;
      age[i] = live ? (alive ? Math.min(age[i] + 1, 99) : 0) : 0;
      pop += live;
    }
    [cur, nxt] = [nxt, cur];
    // если поле затихло или опустело — подсаживаем новые фигуры
    quiet = changed < 4 ? quiet + 1 : 0;
    if (pop < cols * rows * 0.012 || quiet > 6) { seed(3); quiet = 0; }
    draw();
  };

  const build = () => {
    probe.style.width = 'var(--cell)';
    const c = probe.getBoundingClientRect().width || 30;
    const w = bg.clientWidth, h = bg.clientHeight;
    const nc = Math.ceil(w / c), nr = Math.ceil(h / c);
    if (nc === cols && nr === rows && c === cell) return;
    const old = cur, oc = cols, or = rows;
    cell = c; cols = nc; rows = nr;
    cur = new Uint8Array(cols * rows); nxt = new Uint8Array(cols * rows); age = new Uint8Array(cols * rows);
    if (old) {                                    // сохраняем то, что уже живёт
      for (let y = 0; y < Math.min(or, rows); y++) for (let x = 0; x < Math.min(oc, cols); x++) cur[y * cols + x] = old[y * oc + x];
    } else {
      seed(Math.max(8, Math.round(cols * rows / 180)));
      for (let k = 0; k < 6; k++) step();          // чтобы сразу выглядело «живым», без ровных фигур
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(cols * cell * dpr); canvas.height = Math.ceil(rows * cell * dpr);
    canvas.style.width = cols * cell + 'px'; canvas.style.height = rows * cell + 'px';
    draw();
  };

  const run = () => {
    clearInterval(timer); timer = null;
    if (!calm.matches && !document.hidden) timer = setInterval(step, TICK);
  };

  new ResizeObserver(build).observe(bg);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener?.('change', run);
  build(); run();
})();

/* Форма и освещение блоков.
   — У блоков с вырезом (имя, контакты, «о себе») рисуем одну цельную векторную фигуру по точным размерам: края без швов.
   — Всем блокам (и обычным, и с вырезом) рисуем одинаковую подсветку края: голубое свечение изнутри
     снизу слева + тонкая грань. Так освещение у всех блоков одно и то же.
   Фигура с вырезом рисуется для правого верхнего угла; CSS разворачивает слой (notch--bl и т. п.),
   поэтому направление света для таких блоков разворачиваем обратно. */
(() => {
  const blocks = [...document.querySelectorAll('.glass, .notch')];
  if (!blocks.length) return;
  const f = (n) => Math.round(n * 100) / 100;

  const measure = (el) => {
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:var(--nw);height:var(--nh);border-top-left-radius:var(--r);border-top-right-radius:var(--rc)';
    el.appendChild(probe);
    const cs = getComputedStyle(probe);
    const out = { W: probe.offsetWidth, H: probe.offsetHeight, r: parseFloat(cs.borderTopLeftRadius), rc: parseFloat(cs.borderTopRightRadius) };
    probe.remove();
    return out;
  };

  const rectPath = (w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    return `M${f(r)},0 H${f(w - r)} A${f(r)},${f(r)} 0 0 1 ${f(w)},${f(r)} V${f(h - r)} A${f(r)},${f(r)} 0 0 1 ${f(w - r)},${f(h)} H${f(r)} A${f(r)},${f(r)} 0 0 1 0,${f(h - r)} V${f(r)} A${f(r)},${f(r)} 0 0 1 ${f(r)},0 Z`;
  };

  const notchPath = (w, h, W, H, r, rc) => {
    const ro = Math.min(r, w / 2, h / 2);
    const r1 = Math.min(r, H / 2, (w - W) / 2);
    const rcc = Math.max(0, Math.min(rc, H - r1, W - r1));
    const r2 = Math.min(r, (h - H) / 2);
    return [
      `M${f(ro)},0`, `H${f(w - W - r1)}`, `A${f(r1)},${f(r1)} 0 0 1 ${f(w - W)},${f(r1)}`,
      `V${f(H - rcc)}`, `A${f(rcc)},${f(rcc)} 0 0 0 ${f(w - W + rcc)},${f(H)}`,
      `H${f(w - r2)}`, `A${f(r2)},${f(r2)} 0 0 1 ${f(w)},${f(H + r2)}`,
      `V${f(h - ro)}`, `A${f(ro)},${f(ro)} 0 0 1 ${f(w - ro)},${f(h)}`,
      `H${f(ro)}`, `A${f(ro)},${f(ro)} 0 0 1 0,${f(h - ro)}`,
      `V${f(ro)}`, `A${f(ro)},${f(ro)} 0 0 1 ${f(ro)},0`, 'Z',
    ].join(' ');
  };

  const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  // ПИКСЕЛЬНЫЙ УЗОР в левом нижнем углу блока: белые квадратики, у угла плотно, дальше — реже и реже.
  // Узор у каждого блока свой, но не меняется при перерисовке (случайность зависит от номера блока и клетки).
  // size — квадратик, gap — зазор, area — какую долю блока занимает узор (от угла по эллипсу), opacity — непрозрачность.
  // В шапке узор мельче и прозрачнее (PX_BAR), во всех остальных блоках — PX.
  const PX     = { size: 18, gap: 4, area: .3, opacity: .05 };
  const PX_BAR = { size: 9,  gap: 2, reach: 240, opacity: .12 };
  const rnd = (a, b, c) => {                                 // псевдослучайное число 0…1 от трёх целых
    let t = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  const pixels = (w, h, cx, cy, sx, sy, seed, o) => {
    const step = o.size + o.gap;
    // полуоси эллипса: у PX узор занимает долю area от площади блока (четверть эллипса = π·rx·ry/4),
    // у шапки — просто круг радиусом reach
    let rx, ry;
    if (o.area) { const k = Math.sqrt(4 * o.area / Math.PI); rx = w * k; ry = h * k; }
    else { rx = ry = Math.min(o.reach, Math.max(w, h) * .6); }
    const nx = Math.ceil(rx / step), ny = Math.ceil(ry / step);
    let p = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const dist = Math.hypot((i + .5) * step / rx, (j + .5) * step / ry);   // 0 у угла … 1 на краю узора
      if (dist >= 1) continue;
      if (rnd(seed + 1, i, j) > Math.pow(1 - dist, 1.1) * .95) continue;
      const x = cx + sx * (o.gap + i * step) - (sx < 0 ? o.size : 0);
      const y = cy + sy * (o.gap + j * step) - (sy < 0 ? o.size : 0);
      if (x < 0 || y < 0 || x + o.size > w || y + o.size > h) continue;
      p += `M${f(x)},${f(y)}h${o.size}v${o.size}h-${o.size}z`;
    }
    return p ? `<path d="${p}" fill="#fff" fill-opacity="${o.opacity}" shape-rendering="crispEdges"/>` : '';
  };

  const light = (w, h, d, flipX, flipY, seed = 0, o = PX) => {
    // направление света: снизу слева → вверх вправо (с поправкой на развёрнутый слой)
    const x1 = flipX ? 1 : 0, x2 = 1 - x1, y1 = flipY ? 0 : 1, y2 = 1 - y1;
    const dots = pixels(w, h, x1 * w, y1 * h, x1 ? -1 : 1, y1 ? -1 : 1, seed, o);   // узор — в углу со светом (снизу слева)
    // БЛИК СТЕКЛА — в противоположном свету углу (сверху справа): белая грань по краю
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" preserveAspectRatio="none">` +
      `<defs><clipPath id="c"><path d="${d}"/></clipPath>` +
      `<linearGradient id="g" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#0cc8e8" stop-opacity=".64"/><stop offset=".4" stop-color="#0cc8e8" stop-opacity=".15"/><stop offset=".7" stop-color="#0cc8e8" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="s" x1="${x2}" y1="${y2}" x2="${x1}" y2="${y1}"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".18" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>` +
      `<filter id="b2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>` +
      `<g clip-path="url(#c)">${dots}<path d="${d}" fill="none" stroke="url(#g)" stroke-width="14" filter="url(#b)"/>` +
      `<path d="${d}" fill="none" stroke="url(#s)" stroke-width="9" stroke-opacity=".4" filter="url(#b2)"/>` +
      `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2"/>` +
      `<path d="${d}" fill="none" stroke="url(#s)" stroke-width="4"/></g></svg>`;
  };

  const paint = (el) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;                                // скрытая панель — дорисуем при показе
    const isNotch = el.classList.contains('notch');
    const notchOn = isNotch && getComputedStyle(el).getPropertyValue('--notch-on').trim() !== '0';
    let d;
    if (notchOn) {
      const { W, H, r, rc } = measure(el);
      if (W && H) {
        d = notchPath(w, h, W, H, r, rc);
        el.style.setProperty('--shape', url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" preserveAspectRatio="none"><path d="${d}" fill="#000"/></svg>`));
        el.classList.add('has-shape');
      }
    }
    if (!d) {
      el.classList.remove('has-shape');
      const cs = getComputedStyle(el, isNotch ? '::before' : null);
      d = rectPath(w, h, parseFloat(cs.borderTopLeftRadius) || 0);
    }
    // слой блока с вырезом развёрнут в CSS всегда (даже когда вырез выключен на узких экранах),
    // поэтому разворачиваем и свет, блик и узор — иначе они уезжают в противоположные углы
    const flipX = el.matches('.notch--tl, .notch--bl');
    const flipY = el.matches('.notch--br, .notch--bl');
    el.style.setProperty('--light', url(light(w, h, d, flipX, flipY, blocks.indexOf(el) * 7919, el.classList.contains('topbar') ? PX_BAR : PX)));
    el.classList.add('has-light');
  };

  const all = () => blocks.forEach(paint);
  const ro = new ResizeObserver(() => requestAnimationFrame(all));
  blocks.forEach((b) => ro.observe(b));
  window.addEventListener('langchange', () => requestAnimationFrame(all));
  window.addEventListener('tabchange', () => requestAnimationFrame(all));
  document.fonts?.ready.then(all);
  all();
})();

/* Кнопки шапки:
   — белая: скачать резюме — два pdf на одну страницу a4 на текущем языке:
     files/resume-pm-<язык>.pdf (проджект-менеджмент) и files/resume-art-<язык>.pdf (арт).
     Имена, под которыми файлы сохраняются, — в data-file-* у кнопки.
     pdf собирает tools/make_pdf.py из этой же страницы — после правок текста запусти его заново;
   — серая: стрелка. В начале страницы смотрит вниз и листает до конца, ближе к концу — вверх и листает в начало;
   — голубая: скопировать ссылку на страницу (с текущим языком). */
(() => {
  const root = document.documentElement;
  const acts = [...document.querySelectorAll('.topbar [data-act]')];
  if (!acts.length) return;
  const text = document.querySelector('.topbar__text');
  const note = document.querySelector('.topbar__note');
  const arrow = acts.find((el) => el.dataset.act === 'top');
  const cap = (l) => l[0].toUpperCase() + l.slice(1);
  const lang = () => root.dataset.lang || 'en';
  let down = true;                        // куда сейчас смотрит стрелка

  const label = () => {
    const l = cap(lang());
    acts.forEach((el) => {
      const t = (el === arrow && down ? el.dataset['down' + l] : el.dataset['label' + l]) || '';
      el.setAttribute('aria-label', t);
      el.dataset.tip = t;
      if (el.dataset.act === 'pdf') el.href = `files/resume-pm-${lang()}.pdf`;
    });
  };

  // стрелка: вниз, пока мы в верхней половине страницы; вверх — в нижней
  const aim = () => {
    if (!arrow) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const next = max <= 0 ? true : scrollY < max / 2;
    if (next === down) return;
    down = next;
    arrow.classList.toggle('act--down', down);
    label();
  };

  // короткое сообщение вместо надписи в центре шапки
  let timer;
  const flash = (msg) => {
    if (!note || !text) return;
    note.textContent = msg; note.hidden = false; text.hidden = true;
    clearTimeout(timer);
    timer = setTimeout(() => { note.hidden = true; text.hidden = false; }, 1800);
  };

  const copy = async (str) => {
    try { await navigator.clipboard.writeText(str); return true; } catch (e) {}
    try {                                   // запасной способ для старых браузеров
      const ta = document.createElement('textarea');
      ta.value = str; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  };

  const save = (href, name) => {
    const a = document.createElement('a');
    a.href = href; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
  };

  acts.forEach((el) => el.addEventListener('click', async (e) => {
    const act = el.dataset.act, l = cap(lang()), lg = lang();
    const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (act === 'pdf') {
      e.preventDefault();
      save(`files/resume-pm-${lg}.pdf`, el.dataset['filePm' + l]);
      setTimeout(() => save(`files/resume-art-${lg}.pdf`, el.dataset['fileArt' + l]), 400);   // второй файл чуть позже — так браузеры его не теряют
    } else if (act === 'top') {
      window.scrollTo({ top: down ? document.documentElement.scrollHeight : 0, behavior: smooth });
    } else if (act === 'copy') {
      const url = new URL(location.href);
      url.hash = ''; url.searchParams.set('lang', lg);
      flash(await copy(url.href) ? el.dataset['done' + l] : el.dataset['fail' + l]);
    }
  }));

  window.addEventListener('langchange', label);
  window.addEventListener('scroll', aim, { passive: true });
  window.addEventListener('resize', aim);
  arrow?.classList.add('act--down');
  label(); aim();
})();

/* Соцсети: заполняем пустоту.
   Если под окном socials.js остаётся много места (широкий экран, блок «о себе» высокий),
   окно растягивается до низа блока, а в коде появляются новые строки: пустая, комментарий
   (текст — в <template id="socials-comment"> в index.html) и пустые строки до конца окна. */
(() => {
  const soc = document.querySelector('.socials');
  const term = soc && soc.querySelector('.term');
  const code = term && term.querySelector('.code');
  const tpl = document.getElementById('socials-comment');
  if (!code || !tpl) return;
  let queued = false, last = '';
  // «отпечаток» размеров: сам блок, его отступы (они зависят от ширины экрана) и язык
  const key = () => { const cs = getComputedStyle(soc); return [soc.clientWidth, soc.clientHeight, cs.paddingTop, cs.paddingBottom, document.documentElement.dataset.lang].join(); };

  const line = (cls, html = '') => {
    const li = document.createElement('li');
    li.className = 'code__line code__extra' + (cls ? ' ' + cls : '');
    li.innerHTML = html;
    return li;
  };

  const fill = () => {
    queued = false;
    code.querySelectorAll('.code__extra').forEach((li) => li.remove());
    soc.classList.remove('is-filled');
    term.style.height = '';
    // свободное место по высоте внутри своей части блока
    const cs = getComputedStyle(soc);
    const inner = soc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const free = inner - term.offsetHeight;
    const lh = parseFloat(getComputedStyle(code).lineHeight) || 28;
    if (free > lh * 3) {                     // пустоты хватает хотя бы на пустую строку и комментарий в две строки
      term.style.height = inner + 'px';      // окно — ровно на свободное место, чтобы новые строки не раздвигали блок
      soc.classList.add('is-filled');
      code.append(line(), line('code__com', tpl.innerHTML));
      // пустые пронумерованные строки до низа окна
      for (let i = 0; i < 60 && code.scrollHeight <= code.clientHeight; i++) code.append(line());
      while (code.scrollHeight > code.clientHeight && code.lastElementChild.classList.contains('code__extra')
             && !code.lastElementChild.classList.contains('code__com')) code.lastElementChild.remove();
      // если не влез даже комментарий — убираем всё
      if (code.scrollHeight > code.clientHeight + 1) {
        code.querySelectorAll('.code__extra').forEach((li) => li.remove());
        soc.classList.remove('is-filled');
        term.style.height = '';
      }
    }
    // запоминаем результат: если размеры не изменились, повторный вызов от ResizeObserver ничего не делает
    last = key();
  };

  // пересчёт не чаще раза за кадр; лишние вызовы (без изменения размеров) пропускаются
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      if (key() === last) { queued = false; return; }
      fill();
    });
  };
  new ResizeObserver(schedule).observe(soc);
  window.addEventListener('langchange', schedule);
  window.addEventListener('tabchange', schedule);
  document.fonts?.ready.then(schedule);
})();
