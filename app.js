{
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const src = n => `img/${n}.jpg`;
  const tone = c => `--a:${c[2]};--b:${c[3] || c[2]}`;
  const alt = (p, c) => p.name + (c[1] ? `, ${c[1]}` : '');
  // סכומים מחושבים באגורות שלמות
  const whole = p => Math.round(p.price * 100 / ORDER.ratio), nis = a => (a / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₪';
  const all = CHAPTERS.flatMap(ch => ch.items.map(([id, name, price, colors, fabric]) => ({ id, name, price, colors, fabric, ch, pick: 0 })));
  const byId = Object.fromEntries(all.map(p => [p.id, p]));

  // החלפת תמונה: טוענים קודם, ואז הרגל "יורדת" מלמעלה
  const swap = (img, n, text) => {
    const pre = new Image();
    img.dataset.n = n;
    pre.onload = () => {
      if (img.dataset.n !== String(n)) return;
      img.src = pre.src; img.alt = text;
      img.classList.remove('step'); void img.offsetWidth; img.classList.add('step');
    };
    pre.src = src(n);
  };

  // פרקים
  const size = (n, i) => n === 10 ? (i ? (i > 7 ? 'w6' : i > 4 ? 'w4' : '') : 'lead') : n === 8 ? (i ? (i > 4 ? 'w4' : '') : 'lead') : n === 5 ? (i ? '' : 'lead') : n === 4 ? 'w6' : 'w4';
  $('chapters').innerHTML = CHAPTERS.map((ch, k) => {
    const ps = all.filter(p => p.ch === ch), pr = ps.map(p => p.price), lo = Math.min(...pr), hi = Math.max(...pr);
    return `<section id="${ch.id}">
      <div class="open ${ch.from}" style="--bg:${ch.bg};--fg:${ch.ink}">
        <img src="cut/${ch.cut}.png" alt="" ${k ? 'loading="lazy"' : ''}>
        <div><h2>${ch.name}</h2><p>${ps.length} דגמים, ${lo === hi ? `${lo} ₪` : `${lo} עד ${hi} ₪`}</p></div>
      </div>
      <div class="grid ${k % 2 ? 'flip' : ''}">${ps.map((p, i) => `
        <article class="item ${size(ps.length, i)} ${(ps.length === 8 || ps.length === 10) && i === ps.length - 1 || ps.length === 3 && !i ? 'wide' : ''}" data-id="${p.id}" style="--t:${p.colors[0][2]}">
          <a class="shot" href="#${p.id}" tabindex="-1"><img src="${src(p.colors[0][0])}" alt="${alt(p, p.colors[0])}" loading="lazy" width="750" height="750"></a>
          <div class="cap"><a href="#${p.id}">${p.name}</a><b>${p.price} ₪</b></div>
          ${p.colors.length > 1 ? `<div class="sw" role="group" aria-label="צבעים">${p.colors.map((c, j) => `<button aria-label="${c[1]}" aria-pressed="${!j}" data-c="${j}"><i style="${tone(c)}"></i></button>`).join('')}<span>${p.colors[0][1]}</span></div>` : ''}
          <div class="q" data-n="${p.colors[0][0]}"></div>
        </article>`).join('')}</div>
    </section>`;
  }).join('');

  const paint = p => {
    const el = document.querySelector(`[data-id="${p.id}"]`), c = p.colors[p.pick];
    el.style.setProperty('--t', c[2]);
    swap(el.querySelector('.shot img'), c[0], alt(p, c));
    el.querySelectorAll('.sw button').forEach((b, j) => b.setAttribute('aria-pressed', j === p.pick));
    const s = el.querySelector('.sw span'); if (s) s.textContent = c[1];
    el.querySelector('.q').dataset.n = c[0]; sync();
  };
  $('chapters').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const p = byId[b.closest('article').dataset.id];
    if (p.pick !== +b.dataset.c) { p.pick = +b.dataset.c; paint(p); }
  });

  // הזמנה: כמות לכל גרסת צבע, לפי מספר התמונה. נשמרת בדפדפן של הלקוח
  const byN = Object.fromEntries(all.flatMap(p => p.colors.map(c => [c[0], { p, c }])));
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || {}; localStorage.setItem(k, JSON.stringify(v)); } catch { return {}; } };
  const cart = Object.fromEntries(Object.entries(store('hs-order')).filter(([n, q]) => byN[n] && q > 0));
  const total = () => Object.values(cart).reduce((s, q) => s + q, 0);
  const goods = () => Object.entries(cart).reduce((s, [n, q]) => s + q * whole(byN[n].p), 0);
  const ship = () => goods() ? ORDER.ship * 100 : 0;
  // כמה חסר למינימום, באגורות
  const missing = () => Math.max(0, ORDER.min * 100 - goods());
  const sync = () => {
    document.querySelectorAll('.q[data-n]').forEach(q => {
      const n = q.dataset.n, v = cart[n] || 0, name = alt(byN[n].p, byN[n].c);
      if (!q.firstChild) q.innerHTML = '<button type="button" class="new" data-d="1">הוספה להזמנה</button><button type="button" data-d="-1">−</button><input inputmode="numeric" maxlength="4"><button type="button" data-d="1">+</button><span>זוגות</span>';
      const [add, less, field, more] = q.children;
      add.setAttribute('aria-label', `הוספה להזמנה: ${name}`); less.setAttribute('aria-label', `פחות: ${name}`);
      more.setAttribute('aria-label', `עוד: ${name}`); field.setAttribute('aria-label', `זוגות: ${name}`);
      field.value = v; q.classList.toggle('has', v > 0);
    });
    document.querySelectorAll('.sw').forEach(w => { const p = byId[w.closest('article').dataset.id]; [...w.querySelectorAll('button')].forEach((b, j) => b.classList.toggle('in', !!cart[p.colors[j][0]])); });
    const t = total(), g = goods(), left = missing();
    document.querySelectorAll('[data-total]').forEach(e => e.textContent = t);
    document.querySelectorAll('[data-line]').forEach(e => { const n = e.dataset.line; e.textContent = cart[n] ? nis(cart[n] * whole(byN[n].p)) : ''; });
    $('o-goods').textContent = nis(g); $('o-ship').textContent = g ? nis(ship()) : '–'; $('o-pay').textContent = nis(g + ship());
    $('o-sum').innerHTML = `${Math.floor(g / 100).toLocaleString('en-US')} <small>₪</small>`; // עיגול למטה, כדי שלא יוצג 700 לפני שהגיעו למינימום
    document.querySelectorAll('[data-goods]').forEach(e => e.textContent = nis(g));
    $('o-bar').style.transform = `scaleX(${Math.min(1, g / (ORDER.min * 100))})`;
    $('o-left').textContent = left ? `חסרים עוד ${nis(left)} למינימום` : 'הגעתם למינימום ההזמנה';
  };
  // מדידה אנונימית: מספר אקראי של הדפדפן, בלי פרטים אישיים. תקלה כאן לא משפיעה על האתר או על ההזמנה
  // קישור עם ?stats=test מסמן את המכשיר כבודק, ?stats=off מכבה את המדידה בו, ו־?stats=on מחזיר למצב רגיל
  const track = (() => {
    const off = () => {};
    try {
      const ask = new URLSearchParams(location.search), sw = ask.get('stats'), me = store('hs-visit');
      if (['on', 'off', 'test'].includes(sw)) {
        me.off = sw === 'off'; me.test = sw === 'test';
        // מסירים מהכתובת, כדי שלא יעתיקו ללקוח קישור במצב בדיקה
        ask.delete('stats'); history.replaceState(null, '', location.pathname + (ask.size ? '?' + ask : '') + location.hash);
      }
      const from = (ask.get('utm_source') || '').trim().toLowerCase();
      if (AGENTS.some(a => a.id === from)) me.src = from;
      me.u ||= [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
      store('hs-visit', me);
      if (me.test) document.body.insertAdjacentHTML('beforeend', '<p id="testing">מצב בדיקה <a href="?stats=on">יציאה</a></p>');
      if (me.off || !ORDER.stats || location.origin !== 'https://ziv-weunica.github.io') return off;
      const seen = new Set(); let queue = [], timer = 0;
      const flush = order => {
        clearTimeout(timer); timer = 0; if (!queue.length && !order) return;
        const body = JSON.stringify({ u: me.u, src: me.src || '', test: me.test || undefined, events: queue.splice(0, 60), order });
        fetch(ORDER.stats, { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: body.length < 60000, body }).catch(off);
      };
      addEventListener('pagehide', () => flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      return (kind, p = '', order) => { try {
        if (!seen.has(kind + p)) { if (kind !== 'low') seen.add(kind + p); queue.push([kind, p]); }
        if (order) flush(order); else timer ||= setTimeout(flush, 2500);
      } catch {} };
    } catch { return off; }
  })();
  track('in');
  const setQty = (n, v) => { v = Math.max(0, Math.min(9999, Math.floor(v) || 0)); if (v) cart[n] = v; else delete cart[n]; if (v) track('start'); store('hs-order', cart); $('o-msg').textContent = ''; sync(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('.q [data-d]'); if (!b) return;
    const q = b.parentNode, n = q.dataset.n;
    setQty(n, (cart[n] || 0) + +b.dataset.d);
    if (!b.offsetParent) (q.classList.contains('has') ? q.lastElementChild.previousElementSibling : q.firstChild).focus();
  });
  document.addEventListener('change', e => { const q = e.target.closest('.q'); if (q) setQty(q.dataset.n, e.target.value.replace(/\D/g, '')); });
  document.addEventListener('focusin', e => { if (e.target.matches('.q input')) e.target.select(); });

  // ניווט
  $('nav').innerHTML = [...CHAPTERS, { id: 'index', name: 'כל הקולקציה' }, { id: 'terms', name: 'תנאי הזמנה' }].map(c => `<a href="#${c.id}">${c.name}</a>`).join('');
  const links = [...$('nav').children];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => {
      const on = a.hash === '#' + e.target.id; a.classList.toggle('on', on);
      if (on) { const r = a.getBoundingClientRect(), n = $('nav').getBoundingClientRect(); $('nav').scrollBy({ left: r.left + r.width / 2 - n.left - n.width / 2 }); }
    });
  }), { rootMargin: '-45% 0px -50%' });
  document.querySelectorAll('main>section,#index,#terms').forEach(s => spy.observe(s));

  // שער
  // כניסת הלוגו: כל אות מהבהבת בנפרד, עם הבזקי מצלמות סביבה
  const brand = document.querySelector('#cover h1'), flashes = $('flashes');
  brand.innerHTML = ['HAGAR', 'SATAT'].map(w => `<span aria-hidden="true">${[...w].map(l => `<i>${l}</i>`).join('')}</span>`).join('');
  flashes.innerHTML = '<b></b>'.repeat(5);
  const strobe = () => {
    if (calm) return;
    [brand, flashes].forEach(e => e.classList.remove('go')); void brand.offsetWidth;
    [...brand.querySelectorAll('i')].sort(() => Math.random() - .5).forEach((l, i) => l.style.setProperty('--d', i * 80 + 'ms'));
    [...flashes.children].forEach((b, i) => b.style.cssText = `--d:${i * 420}ms;left:${(i % 2 ? 6 : 64) + Math.random() * 30}%;top:${12 + Math.random() * 60}%`);
    [brand, flashes].forEach(e => e.classList.add('go'));
  };
  let cur = -1, shown = 0, auto = !calm, seen = true;
  const dots = document.querySelector('.dots');
  // כל שער הוא שתי שכבות של אותה תמונה, רגל בכל שכבה, כדי שכל אחת תתרומם על האצבעות שלה
  const clip = (line, right) => `polygon(${[[right ? 750 : 0, 0], ...line, [right ? 750 : 0, 750]].map(([x, y]) => `${x / 7.5}% ${y / 7.5}%`).join()})`;
  $('legs').innerHTML = COVERS.map(([n, , , , ox = 0, { deg, toes, top = 1, cut, under = cut }]) => `<div style="--ox:${ox}%;--rise:${deg ? `rotate(${deg}deg) scale(1.026)` : 'scaleY(1.018)'}">${[0, 1].map(k =>
    `<img src="cut/${n}.png" alt="" style="clip-path:${clip(k === top ? cut : under, k)};transform-origin:${toes[k].map(v => v / 7.5 + '%').join(' ')};z-index:${+(k === top)}">`).join('')}</div>`).join('');
  dots.innerHTML = COVERS.map((c, i) => `<button data-i="${i}" aria-label="שער ${i + 1}"><i style="--c:${c[3]}"></i></button>`).join('') + '<button class="play"></button>';
  const play = dots.lastChild, label = () => play.textContent = auto ? 'עצירה' : 'ניגון';
  const cover = i => {
    if (i === cur) return;
    [...$('legs').children].forEach((im, j) => { im.classList.toggle('out', j === cur); im.classList.toggle('on', j === i); });
    cur = i;
    // הלוגו מהבהב לסירוגין: בשער הראשון כן, בשני לא, בשלישי כן
    if (++shown % 2) strobe(); else [brand, flashes].forEach(e => e.classList.remove('go'));
    const [, id, bg, fg] = COVERS[i], p = byId[id];
    $('cover').style.setProperty('--bg', bg); $('cover').style.setProperty('--fg', fg);
    $('coverline').textContent = `${p.name}, ${p.price} ₪`; $('coverline').href = '#' + id;
    [...dots.querySelectorAll('[data-i]')].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  };
  dots.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b === play) auto = !auto; else { auto = false; cover(+b.dataset.i); }
    label();
  });
  label(); cover(0);
  const coverEye = new IntersectionObserver(([e]) => seen = e.isIntersecting, { threshold: .3 });
  coverEye.observe($('cover'));
  setInterval(() => { if (auto && seen && !document.hidden && !document.querySelector('dialog[open]')) cover((cur + 1) % COVERS.length); }, 4500);
  if (!calm) $('cover').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') $('legs').style.setProperty('--mx', (e.clientX / innerWidth - .5) * -36 + 'px'); });

  // אינדקס
  let price = 0;
  const chips = document.querySelector('.chips');
  chips.innerHTML = [0, ...new Set(all.map(p => p.price).sort((a, b) => a - b))].map(n => `<button data-p="${n}">${n ? n + ' ₪' : 'הכול'}</button>`).join('');
  const list = () => {
    const ps = all.filter(p => !price || p.price === price);
    $('list').innerHTML = ps.map(p => `<li><a href="#${p.id}"><span>${p.name}</span><span>${p.price} ₪</span></a></li>`).join('');
    $('count').textContent = `${ps.length} דגמים, ${ps.reduce((s, p) => s + p.colors.length, 0)} גרסאות צבע`;
    [...chips.children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === price));
  };
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { price = +b.dataset.p; list(); } });
  list();
  const peek = $('peek');
  $('list').addEventListener('pointermove', e => {
    const a = e.target.closest('a'); if (!a || e.pointerType !== 'mouse') return peek.classList.remove('on');
    const p = byId[a.hash.slice(1)], u = src(p.colors[p.pick][0]);
    if (peek.getAttribute('src') !== u) peek.src = u;
    peek.style.transform = `translate(${Math.min(e.clientX + 24, innerWidth - 276)}px,${Math.min(e.clientY - 130, innerHeight - 270)}px)`;
    peek.classList.add('on');
  });
  $('list').addEventListener('pointerleave', () => peek.classList.remove('on'));

  // כפולה
  const dlg = $('spread'), pic = $('s-pic');
  let now = null;
  const color = () => {
    const c = now.colors[now.pick];
    dlg.style.setProperty('--t', c[2]); pic.classList.remove('z');
    swap($('s-img'), c[0], alt(now, c));
    $('s-q').dataset.n = c[0]; sync();
    [...$('s-colors').children].forEach((b, j) => b.setAttribute('aria-pressed', j === now.pick));
  };
  const show = p => {
    now = p; track('view', p.id);
    $('s-chap').textContent = `פרק ${p.ch.name}`; $('s-chap').href = '#' + p.ch.id;
    $('s-name').textContent = p.name;
    $('s-price').innerHTML = `<b>${p.price} ₪</b>מחיר לצרכן`;
    $('s-fabric').hidden = !p.fabric; $('s-fabric').textContent = `הרכב בד: ${p.fabric}`;
    $('s-colors').innerHTML = p.colors.length > 1 ? p.colors.map((c, j) => `<button data-c="${j}"><i style="${tone(c)}"></i>${c[1]}</button>`).join('') : '';
    $('s-img').removeAttribute('src');
    color();
    peek.classList.remove('on');
    if (!dlg.open) { dlg.showModal(); dlg.focus(); }
  };
  // טופס הזמנה
  const order = $('order'), form = $('o-form');
  let view = 'all', cameFrom = false;
  const rows = () => {
    const ps = view === 'all' ? all : all.filter(p => p.colors.some(c => cart[c[0]]));
    $('o-list').innerHTML = ps.map(p => `<li><h3>${p.name}<small><b>${nis(whole(p))}</b> סיטונאי<br>${p.price} ₪ לצרכן</small></h3>${p.colors.filter(c => view === 'all' || cart[c[0]]).map(c =>
      `<div class="row"><img src="${src(c[0])}" alt="" loading="lazy" width="64" height="64"><span>${c[1]}<em data-line="${c[0]}"></em></span><div class="q" data-n="${c[0]}"></div></div>`).join('')}</li>`).join('') || '<li class="none">עוד לא נבחרו דגמים. עברו ל״כל הדגמים״ והוסיפו כמויות.</li>';
    [...$('o-view').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
    sync();
  };
  const openOrder = () => { if (order.open) return; if (!busy) wait.hidden = true; view = total() ? 'mine' : 'all'; rows(); peek.classList.remove('on'); order.showModal(); order.focus(); order.querySelector('.pick').scrollTop = 0; };
  const closeOrder = () => { if (cameFrom) { cameFrom = false; history.back(); } else { history.replaceState(null, '', '#index'); order.close(); } };
  document.addEventListener('click', e => { if (e.target.closest('a[href="#order"]')) cameFrom = true; });
  $('o-close').onclick = closeOrder;
  order.addEventListener('cancel', e => { e.preventDefault(); if (busy) return; if (!wait.hidden) $('o-done').click(); else closeOrder(); });
  $('o-view').onclick = e => { const b = e.target.closest('button'); if (b) { view = b.dataset.v; rows(); } };
  $('o-next').onclick = () => form.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  $('o-min').textContent = ORDER.min;
  form.elements.agent.innerHTML = '<option value="">בחירה מהרשימה</option>' + AGENTS.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
  Object.entries(store('hs-buyer')).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
  const saveBuyer = () => store('hs-buyer', Object.fromEntries(new FormData(form)));
  form.addEventListener('input', saveBuyer);
  // הסוכנת מגיעה מהקישור (utm_source) ונשמרת גם לביקור הבא. הלקוח יכול לשנות אותה בטופס
  const utm = (new URLSearchParams(location.search).get('utm_source') || '').trim().toLowerCase();
  if (AGENTS.some(a => a.id === utm)) { form.elements.agent.value = utm; saveBuyer(); }
  const msg = $('o-msg');
  const say = text => {
    msg.textContent = text;
    msg.focus({ preventScroll: true }); msg.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  // המינימום נבדק עוד לפני שדות החובה, כדי שהלקוח ידע מיד למה ההזמנה לא יוצאת
  form.querySelector('.send').addEventListener('click', e => {
    const t = total(), left = missing();
    if (!e.target.closest('button')) return;
    if (!left) {
      const gaps = [...form.elements].filter(x => x.name && (!x.checkValidity() || (x.required && !x.value.trim()))).map(x => x.name === 'tel' && x.value ? 'טלפון תקין' : x.closest('label').firstChild.textContent.trim());
      if (gaps.length) { e.preventDefault(); say(`ההזמנה לא נשלחה. חסרים פרטים: ${gaps.join(', ')}.`); }
      return;
    }
    e.preventDefault(); if (t) track('low');
    say(`ההזמנה לא נשלחה. המינימום הוא ${ORDER.min} ₪ במחיר סיטונאי, ${t ? `וכרגע נבחרו פריטים ב־${nis(goods())}. חסרים עוד ${nis(left)}` : 'ועדיין לא נבחרו פריטים'}.`);
  });
  // מסך השליחה: גרב שנסרגת שורה אחר שורה עד שמגיעה תשובה. בהצלחה מצטרפת אליה הגרב השנייה
  const wait = $('o-send'), yarn = ['#f0d3b0', '#f0d3b0', '#cf1020', '#f7c1cb', '#f7c1cb', '#f2b632', '#cf1020', '#7fb0bd', '#7fb0bd', '#f7c1cb', '#cf1020', '#f0d3b0', '#f0d3b0', '#cf1020', '#cf1020'];
  const foot = 'M72 8H138V128C138 143 147 150 147 166C147 187 130 194 110 199L54 215C30 221 12 208 14 190C16 175 28 169 42 162L58 153C69 147 72 139 72 126Z';
  const sock = k => `<g class="sock s${k}"><g clip-path="url(#sock)">${yarn.map((c, i) => `<rect class="k" style="--i:${i}" x="0" y="${8 + i * 14}" width="160" height="14.5" fill="${c}"/>`).join('')}<rect width="160" height="236" fill="url(#knit)"/></g><path d="${foot}" fill="none" stroke="currentColor" stroke-width="1.6"/></g>`;
  wait.querySelector('svg').innerHTML = `<defs><clipPath id="sock"><path d="${foot}"/></clipPath><pattern id="knit" width="9" height="14" y="8" patternUnits="userSpaceOnUse"><path d="M0 1L4.5 11L9 1" fill="none" stroke="#5c1022" stroke-opacity=".38" stroke-width="1.5"/></pattern></defs>${sock(1)}${sock(2)}<g class="needles"><path d="M112 34L226 -6M208 34L94 -6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="226" cy="-6" r="4.5" fill="currentColor"/><circle cx="94" cy="-6" r="4.5" fill="currentColor"/></g>`;
  const stage = (state, title, more) => {
    wait.hidden = false; wait.className = state; $('o-sent').textContent = title; $('o-more').textContent = more;
    $('o-done').textContent = state === 'ok' ? 'חזרה לקטלוג' : 'חזרה לטופס'; $('o-sent').focus();
  };
  // ניסיון חוזר של אותה הזמנה שומר על אותו מספר, כדי שלא יישלחו שני מיילים
  let last = {}, busy = false;
  const send = async () => {
    if (busy) return;
    const data = { ...Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])),
      items: all.flatMap(p => p.colors.filter(c => cart[c[0]]).map(c => ({ name: `${p.name}, מחיר סיטונאי ${nis(whole(p))} לזוג, סה״כ ${nis(cart[c[0]] * whole(p))}`, color: c[1], qty: cart[c[0]] }))) };
    // הסכומים נכנסים לשם הדגם ולהערות, כדי שיופיעו במייל בלי שינוי בקוד ב־Google
    const g = goods(), s = ship();
    data.note = `סכום לפי מחיר סיטונאי: ${nis(g)}\nמשלוח: ${nis(s)}\nסה״כ להזמנה: ${nis(g + s)}${data.note ? `\n\nהערת הלקוח: ${data.note}` : ''}`;
    const key = JSON.stringify(data);
    if (last.key !== key) last = { key, id: new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 1e5)).padStart(5, '0') };
    const { id } = last, stop = new AbortController(), timer = setTimeout(() => stop.abort(), 40000);
    busy = true; msg.textContent = ''; stage('knit', 'שולחים את ההזמנה', 'רק רגע, לא לסגור את הדף.');
    const row = new Promise(r => setTimeout(r, calm ? 0 : 2300)); // לפחות גרב אחת שלמה, כדי שהאנימציה לא תיקטע
    try {
      // בלי כותרת Content-Type, כי Apps Script לא עונה לבקשת preflight
      const r = await fetch(ORDER.send, { method: 'POST', body: JSON.stringify({ ...data, id }), signal: stop.signal });
      if (!(await r.json()).ok) throw new Error();
      const lines = all.flatMap(p => p.colors.filter(c => cart[c[0]]).map(c => ({ id: p.id, color: c[1], qty: cart[c[0]] })));
      new Set(lines.map(x => x.id)).forEach(p => track('buy', p));
      track('buy-done', '', { id, agent: data.agent, biz: data.biz, vat: data.vat, items: lines });
      last = {}; Object.keys(cart).forEach(n => delete cart[n]); store('hs-order', cart);
      await row; view = 'all'; rows();
      stage('ok', 'ההזמנה נשלחה', `מספר ההזמנה: ${id}. סה״כ ${nis(g + s)}, כולל משלוח. נחזור אליכם לאישור.`);
    } catch {
      await row; stage('fail', 'ההזמנה לא אושרה', 'לא התקבל אישור שההזמנה נשלחה. הפרטים והכמויות נשמרו, ואפשר לנסות שוב.');
    } finally { clearTimeout(timer); busy = false; }
  };
  $('o-again').onclick = send;
  $('o-done').onclick = () => { const ok = wait.className === 'ok'; wait.hidden = true; if (ok) closeOrder(); else form.querySelector('.send button').focus(); };
  form.addEventListener('submit', e => { e.preventDefault(); if (!missing()) send(); });
  let sure = 0;
  $('o-clear').onclick = e => {
    if (!sure) { e.target.textContent = 'לנקות את כל הכמויות? לחצו שוב'; sure = setTimeout(() => { sure = 0; e.target.textContent = 'ניקוי ההזמנה'; }, 4000); return; }
    clearTimeout(sure); sure = 0; e.target.textContent = 'ניקוי ההזמנה';
    Object.keys(cart).forEach(n => delete cart[n]); store('hs-order', cart); view = 'all'; $('o-msg').textContent = ''; rows();
  };
  const route = () => {
    if (location.hash === '#order') return openOrder();
    if (order.open) order.close();
    const p = byId[location.hash.slice(1)];
    if (p) show(p); else if (dlg.open) dlg.close();
  };
  const turn = d => location.replace('#' + all[(all.indexOf(now) + d + all.length) % all.length].id);
  addEventListener('hashchange', route);
  addEventListener('touchstart', () => {}, { passive: true }); // iOS shows :active only with a touch listener
  const leave = () => { if (byId[location.hash.slice(1)]) history.replaceState(null, '', '#' + now.ch.id); dlg.close(); };
  dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  $('s-close').onclick = leave;
  $('s-prev').onclick = () => turn(-1);
  $('s-next').onclick = () => turn(1);
  $('s-colors').onclick = e => { const b = e.target.closest('[data-c]'); if (b && now.pick !== +b.dataset.c) { now.pick = +b.dataset.c; color(); paint(now); } };
  dlg.addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') turn(1); if (e.key === 'ArrowRight') turn(-1); });
  const aim = e => { const r = pic.getBoundingClientRect(); $('s-img').style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; };
  pic.addEventListener('click', e => { aim(e); $('s-img').classList.remove('step'); pic.classList.toggle('z'); });
  pic.addEventListener('pointermove', e => { if (pic.classList.contains('z')) aim(e); });
  sync();
  route();

  // סרטון הקולקציה: נטען ומתנגן, עם קול, רק אחרי לחיצה על האייקון בשער
  const film = $('film'), sound = $('f-sound'), start = $('f-play');
  let v = null;
  const run = () => { const me = v; me.play().catch(() => { if (v === me) start.hidden = false; }); };
  const hush = m => { v.muted = m; sound.classList.toggle('loud', !m); sound.setAttribute('aria-label', m ? 'הפעלת קול' : 'השתקה'); };
  $('f-open').hidden = !FILM.film;
  $('f-open').onclick = () => {
    v = document.createElement('video');
    v.playsInline = true; v.setAttribute('playsinline', ''); v.poster = FILM.poster; v.src = FILM.film;
    v.addEventListener('playing', () => { start.hidden = true; }); v.addEventListener('ended', () => film.close());
    start.hidden = true; film.prepend(v); hush(false);
    film.showModal(); film.focus(); // הפוקוס על החלון ולא על האיקס, כדי שלא תופיע סביבו מסגרת
    run();
  };
  film.addEventListener('close', () => { const old = v; v = null; if (old) { old.pause(); old.removeAttribute('src'); old.load(); old.remove(); } });
  film.addEventListener('click', e => { if (e.target === film) film.close(); });
  $('f-close').onclick = () => film.close(); start.onclick = run;
  sound.onclick = () => hush(!v.muted);
}
