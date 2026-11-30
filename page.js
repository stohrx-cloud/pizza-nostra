(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- crust: one state for the shape, the tabs and every price ---------- */
  const frame = document.querySelector('.shape-frame');
  const tabs = [...document.querySelectorAll('.tabs [data-crust-pick]')];
  const radios = [...document.querySelectorAll('.toggle [data-crust-pick]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const prices = [...document.querySelectorAll('.price[data-r]')];
  const panelBox = document.getElementById('crust-panel');
  let menuCrust = 'round';

  function setPrices(crust, animate) {
    if (crust === menuCrust && !animate) return;
    menuCrust = crust;
    root.dataset.crust = crust;
    radios.forEach(b => b.setAttribute('aria-checked', String(b.dataset.crustPick === crust)));
    prices.forEach(p => {
      p.textContent = '$' + (crust === 'square' ? p.dataset.s : p.dataset.r);
      if (animate && !reduce) { p.classList.remove('flip'); void p.offsetWidth; p.classList.add('flip'); }
    });
  }

  function pick(shape) {
    frame.dataset.shape = shape;
    tabs.forEach(t => {
      const on = t.dataset.crustPick === shape;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) panelBox.setAttribute('aria-labelledby', t.id);
    });
    panels.forEach(p => { p.hidden = p.dataset.panel !== shape; });
    if (shape !== 'slice') setPrices(shape, true);
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t.dataset.crustPick));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus(); pick(n.dataset.crustPick);
    });
  });
  radios.forEach(b => b.addEventListener('click', () => {
    setPrices(b.dataset.crustPick, true);
    if (frame.dataset.shape !== 'slice') pick(b.dataset.crustPick);
  }));

  // "See these prices" lands on the right list
  document.querySelector('[data-go-menu]').addEventListener('click', e => {
    if (frame.dataset.shape === 'slice') { e.preventDefault(); document.getElementById('m-slices').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  });

  setPrices('round', false);
  prices.forEach(p => { p.textContent = '$' + p.dataset.r; });

  /* ---------- open right now, in Mississauga time ---------- */
  const HOURS = {
    // index = day of week, 0 = Sunday; [open, close] in 24h
    west: [[12, 20], null, null, [12, 20], [12, 20], [12, 21], [12, 21]],
    east: [[12, 20], null, [12, 20], [12, 20], [12, 20], [12, 21], [12, 21]],
  };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fmt = h => (h === 12 ? 'noon' : (h > 12 ? h - 12 : h) + ' pm');

  function torontoNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    return { day: DAYS.indexOf(get('weekday')), mins: (+get('hour') % 24) * 60 + +get('minute') };
  }

  function statusFor(shop) {
    const { day, mins } = torontoNow();
    const today = HOURS[shop][day];
    if (today && mins >= today[0] * 60 && mins < today[1] * 60) return { open: true, text: 'Open now, until ' + fmt(today[1]) };
    if (today && mins < today[0] * 60) return { open: false, text: 'Opens today at ' + fmt(today[0]) };
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7, h = HOURS[shop][d];
      if (h) return { open: false, text: 'Closed · opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + fmt(h[0]) };
    }
    return { open: false, text: 'Closed' };
  }

  function paintStatus() {
    ['west', 'east'].forEach(shop => {
      const s = statusFor(shop);
      document.querySelectorAll('[data-status="' + shop + '"]').forEach(el => {
        el.textContent = s.text;
        el.classList.toggle('is-open', s.open);
      });
    });
    const { day } = torontoNow();
    document.querySelectorAll('.hours tr').forEach(tr => tr.classList.toggle('is-today', +tr.dataset.day === day));
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- the menu bar knows where you are ---------- */
  const catLinks = [...document.querySelectorAll('.cats a')];
  const frameImgs = [...document.querySelectorAll('.mf-shape img')];
  let frameCat = 'm-meat';
  function paintFrame(cat) {
    frameCat = cat;
    frameImgs.forEach(img => img.classList.toggle('on', img.dataset.cat === cat && (!img.dataset.only || img.dataset.only === root.dataset.crust)));
  }
  radios.forEach(b => b.addEventListener('click', () => paintFrame(frameCat)));
  tabs.forEach(b => b.addEventListener('click', () => paintFrame(frameCat)));
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      catLinks.forEach(a => a.classList.toggle('is-here', a.getAttribute('href') === '#' + en.target.id));
      paintFrame(en.target.id);
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.cat').forEach(c => spy.observe(c));

  /* ---------- entrances: heading, then text, then picture ---------- */
  const rise = [...document.querySelectorAll('[data-rise]')];
  if (reduce || !('IntersectionObserver' in window)) { rise.forEach(el => el.classList.add('in')); return; }
  const groups = new Map();
  rise.forEach(el => {
    const g = el.closest('section, footer') || document.body;
    if (!groups.has(g)) groups.set(g, []);
    const list = groups.get(g);
    el.style.setProperty('--d', Math.min(list.length, 5) * 80 + 'ms');
    list.push(el);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  rise.forEach(el => io.observe(el));
  // safety: nothing stays hidden if an observer never fires
  setTimeout(() => rise.forEach(el => el.classList.add('in')), 2500);

  /* items stagger in by row as the menu scrolls */
  const items = [...document.querySelectorAll('.item, .cat-head, .toppings, .mark span')];
  items.forEach(el => { el.style.opacity = '0'; el.style.transform = 'translateY(18px)'; });
  const io2 = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, sib = [...el.parentElement.children].indexOf(el);
      el.animate([{ opacity: 0, transform: el.closest('.mark') ? 'scaleY(.4)' : 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
        { duration: 600, delay: (sib % 6) * 60, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'forwards' })
        .finished.then(() => { el.style.opacity = ''; el.style.transform = ''; });
      io2.unobserve(el);
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach(el => io2.observe(el));
  setTimeout(() => items.forEach(el => { if (el.style.opacity === '0') { el.style.opacity = ''; el.style.transform = ''; } }), 4000);
})();
