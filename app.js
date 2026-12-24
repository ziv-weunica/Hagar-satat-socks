{
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const src = n => `img/${n}.jpg`;
  const tone = c => `--a:${c[2]};--b:${c[3] || c[2]}`;
  const alt = (p, c) => p.name + (c[1] ? `, ${c[1]}` : '');
  const all = CHAPTERS.flatMap(ch => ch.items.map(([id, name, price, colors]) => ({ id, name, price, colors, ch, pick: 0 })));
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
  const size = (n, i) => n === 8 ? (i ? (i > 4 ? 'w4' : '') : 'lead') : n === 5 ? (i ? '' : 'lead') : n === 4 ? 'w6' : 'w4';
  $('chapters').innerHTML = CHAPTERS.map((ch, k) => {
    const ps = all.filter(p => p.ch === ch), pr = ps.map(p => p.price), lo = Math.min(...pr), hi = Math.max(...pr);
    return `<section id="${ch.id}">
      <div class="open ${ch.from}" style="--bg:${ch.bg};--fg:${ch.ink}">
        <img src="cut/${ch.cut}.png" alt="" ${k ? 'loading="lazy"' : ''}>
        <div><h2>${ch.name}</h2><p>${ps.length} דגמים, ${lo === hi ? `${lo} ₪` : `${lo} עד ${hi} ₪`}</p></div>
      </div>
      <div class="grid ${k % 2 ? 'flip' : ''}">${ps.map((p, i) => `
        <article class="item ${size(ps.length, i)} ${ps.length === 8 && i === 7 || ps.length === 3 && !i ? 'wide' : ''}" data-id="${p.id}" style="--t:${p.colors[0][2]}">
          <a class="shot" href="#${p.id}" tabindex="-1"><img src="${src(p.colors[0][0])}" alt="${alt(p, p.colors[0])}" loading="lazy" width="750" height="750"></a>
          <div class="cap"><a href="#${p.id}">${p.name}</a><b>${p.price} ₪</b></div>
          ${p.colors.length > 1 ? `<div class="sw" role="group" aria-label="צבעים">${p.colors.map((c, j) => `<button aria-label="${c[1]}" aria-pressed="${!j}" data-c="${j}"><i style="${tone(c)}"></i></button>`).join('')}<span>${p.colors[0][1]}</span></div>` : ''}
        </article>`).join('')}</div>
    </section>`;
  }).join('');

  const paint = p => {
    const el = document.querySelector(`[data-id="${p.id}"]`), c = p.colors[p.pick];
    el.style.setProperty('--t', c[2]);
    swap(el.querySelector('.shot img'), c[0], alt(p, c));
    el.querySelectorAll('.sw button').forEach((b, j) => b.setAttribute('aria-pressed', j === p.pick));
    const s = el.querySelector('.sw span'); if (s) s.textContent = c[1];
  };
  $('chapters').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const p = byId[b.closest('article').dataset.id];
    if (p.pick !== +b.dataset.c) { p.pick = +b.dataset.c; paint(p); }
  });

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
  let cur = -1, auto = !calm, seen = true;
  const dots = document.querySelector('.dots');
  // כל שער הוא שתי שכבות של אותה תמונה, רגל בכל שכבה, כדי שיוכלו לצעוד
  const clip = (line, right) => `polygon(${[[right ? 750 : 0, 0], ...line, [right ? 750 : 0, 750]].map(([x, y]) => `${x / 7.5}% ${y / 7.5}%`).join()})`;
  $('legs').innerHTML = COVERS.map(([n, , , , ox = 0, w]) => `<div style="--ox:${ox}%">${[0, 1].map(k =>
    `<img src="cut/${n}.png" alt="" style="clip-path:${clip(k === (w.top ?? 1) ? w.cut : w.under || w.cut, k)};transform-origin:${w.hips[k] / 7.5}% -15%;z-index:${+(k === w.top)}">`).join('')}</div>`).join('');
  let walking = null;
  const walk = (i, done) => {
    const { dir, deg, side } = COVERS[i][5], pair = $('legs').children[i], box = pair.getBoundingClientRect(), size = box.width;
    const step = Math.sin(deg * Math.PI / 180) * size * 1.08; // אורך צעד לפי הזווית, כדי שהכפות לא יחליקו
    const dist = dir > 0 ? innerWidth - box.left : box.right, steps = dist / step, N = Math.ceil(steps * 10);
    const body = [], leg = [[], []], lead = dir > 0 ? 1 : 0;
    for (let f = 0; f <= N; f++) {
      const u = f / N, ph = Math.PI * steps * u, s = (1 - Math.cos(ph)) / 2, up = Math.abs(Math.sin(ph)), grow = .045 * Math.min(1, u * steps);
      body.push({ translate: `${dir * dist * u + size * grow / 2}px ${-size * .008 * up}px`, scale: 1 + grow });
      const odd = Math.floor(ph / Math.PI + 1e-6) % 2;
      [0, 1].forEach(k => {
        const fwd = (k === lead) === !!side ? 1 : -1; // בהליכה הרגל האחורית יוצאת ראשונה, בצעד צד המובילה
        const swings = fwd > 0 ? !odd : odd;
        leg[k].push({ transform: `translateY(${swings ? -4 * up : 0}%) rotate(${-dir * fwd * deg * s}deg)` });
      });
    }
    const o = { duration: Math.min(2300, Math.max(1500, steps * 380)), easing: 'cubic-bezier(.35,.1,.75,.85)', fill: 'forwards' };
    const runs = [pair.animate(body, o), ...[0, 1].map(k => pair.children[k].animate(leg[k], o))];
    walking = () => { walking = null; pair.style.transition = 'none'; pair.className = ''; runs.forEach(r => r.cancel()); void pair.offsetWidth; pair.style.transition = ''; done(); };
    runs[0].onfinish = () => walking && walking();
  };
  dots.innerHTML = COVERS.map((c, i) => `<button data-i="${i}" aria-label="שער ${i + 1}"><i style="--c:${c[3]}"></i></button>`).join('') + '<button class="play"></button>';
  const play = dots.lastChild, label = () => play.textContent = auto ? 'עצירה' : 'ניגון';
  const enter = () => {
    [...$('legs').children].forEach((el, j) => el.classList.toggle('on', j === cur)); strobe();
    const [, id, bg, fg] = COVERS[cur], p = byId[id];
    $('cover').style.setProperty('--bg', bg); $('cover').style.setProperty('--fg', fg);
    $('coverline').textContent = `${p.name}, ${p.price} ₪`; $('coverline').href = '#' + id;
  };
  const cover = i => {
    if (i === cur) return;
    const old = cur; cur = i;
    [...dots.querySelectorAll('[data-i]')].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    if (walking) walking(); else if (old < 0 || calm) enter(); else walk(old, enter);
  };
  dots.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b === play) auto = !auto; else { auto = false; cover(+b.dataset.i); }
    label();
  });
  label(); cover(0);
  const coverEye = new IntersectionObserver(([e]) => seen = e.isIntersecting, { threshold: .3 });
  coverEye.observe($('cover'));
  setInterval(() => { if (auto && seen && !document.hidden && !$('spread').open) cover((cur + 1) % COVERS.length); }, 6500);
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
    [...$('s-colors').children].forEach((b, j) => b.setAttribute('aria-pressed', j === now.pick));
  };
  const show = p => {
    now = p;
    $('s-chap').textContent = `פרק ${p.ch.name}`; $('s-chap').href = '#' + p.ch.id;
    $('s-name').textContent = p.name;
    $('s-price').innerHTML = `<b>${p.price} ₪</b>מחיר לצרכן`;
    $('s-colors').innerHTML = p.colors.length > 1 ? p.colors.map((c, j) => `<button data-c="${j}"><i style="${tone(c)}"></i>${c[1]}</button>`).join('') : '';
    $('s-img').removeAttribute('src');
    color();
    peek.classList.remove('on');
    if (!dlg.open) dlg.showModal();
  };
  const route = () => {
    const p = byId[location.hash.slice(1)];
    if (p) show(p); else if (dlg.open) dlg.close();
  };
  const turn = d => location.replace('#' + all[(all.indexOf(now) + d + all.length) % all.length].id);
  addEventListener('hashchange', route);
  const leave = () => { if (byId[location.hash.slice(1)]) history.replaceState(null, '', '#' + now.ch.id); dlg.close(); };
  dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  $('s-close').onclick = leave;
  $('s-prev').onclick = () => turn(-1);
  $('s-next').onclick = () => turn(1);
  $('s-colors').onclick = e => { const b = e.target.closest('[data-c]'); if (b && now.pick !== +b.dataset.c) { now.pick = +b.dataset.c; color(); paint(now); } };
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') turn(1); if (e.key === 'ArrowRight') turn(-1); });
  const aim = e => { const r = pic.getBoundingClientRect(); $('s-img').style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; };
  pic.addEventListener('click', e => { aim(e); $('s-img').classList.remove('step'); pic.classList.toggle('z'); });
  pic.addEventListener('pointermove', e => { if (pic.classList.contains('z')) aim(e); });
  route();
}
