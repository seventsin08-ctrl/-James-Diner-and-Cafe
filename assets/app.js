/* James Diner & Café — menu, order builder and live status.
   Checkout hands the order to the existing Shopify store via a cart permalink:
   https://jamesdinerandcafe.com/cart/<variantId>:<qty>,...  */
(() => {
  'use strict';

  const STORE = 'https://jamesdinerandcafe.com';
  const MENU = (window.JDC_MENU || []).filter((i) => i.v.some((v) => v.ok));
  const CATS = [
    ['burgers', 'Burgers'],
    ['rice', 'Big Rice Meals'],
    ['pizza', '12" Pizzas'],
    ['hotdogs', 'Hotdogs'],
    ['pasta', 'Pasta'],
    ['sides', 'Sides'],
    ['group', 'Group Meals'],
    ['desserts', 'Desserts'],
    ['drinks', 'Coffee & Drinks'],
  ];
  const CAT_LABEL = Object.fromEntries(CATS);
  const SIGNATURES = [
    ['signature-krusty-bun-burger', 'The original'],
    ['hickory-glazed-bbq-pork-ribs-with-pesto-rice', 'Finest in Marikina'],
    ['james-diner-s-special', 'House pizza'],
  ];
  const COMBO_SERVES = { 'comba-a-chili-cheese-trio': 'Good for 3', 'combo-b-pizza-pasta-bundle': 'Good for 3–4', 'combo-c-burger-feast': 'Good for 3' };

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const peso = (n, dec = true) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (src, w) => `${src}?width=${w}`;
  const byHandle = Object.fromEntries(MENU.map((i) => [i.h, i]));
  const variantIndex = {};
  MENU.forEach((i) => i.v.forEach((v) => { variantIndex[v.id] = { item: i, v }; }));

  const priceLabel = (item) => {
    const ps = item.v.filter((v) => v.ok).map((v) => v.price);
    const lo = Math.min(...ps), hi = Math.max(...ps);
    return lo === hi ? peso(lo, false) : `${peso(lo, false)}–${peso(hi, false).slice(1)}`;
  };

  /* ---------------- Storage-safe cart ---------------- */
  const KEY = 'jdc-cart-v1';
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { cart = {}; }
  Object.keys(cart).forEach((id) => { if (!variantIndex[id] || !(cart[id] > 0)) delete cart[id]; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* private mode */ } };

  /* ---------------- Signatures & combos ---------------- */
  function featureCard(item, tag, cls) {
    const v = item.v.find((x) => x.ok);
    return `
      <article class="${cls} reveal">
        <div class="${cls}__img"><img src="${img(item.img, 700)}" srcset="${img(item.img, 450)} 450w, ${img(item.img, 700)} 700w, ${img(item.img, 900)} 900w" sizes="(max-width: 900px) 82vw, 380px" alt="${esc(item.t)}" loading="lazy" width="700" height="700"></div>
        ${tag ? `<span class="sig__tag">${esc(tag)}</span>` : ''}
        <div class="${cls}__body">
          <h3>${esc(item.t)}</h3>
          <p>${esc(item.d)}</p>
          ${cls === 'combo' && COMBO_SERVES[item.h] ? `<span class="combo__save">👥 ${COMBO_SERVES[item.h]}</span>` : ''}
          <div class="sig__row">
            <span class="price">${peso(v.price, false)}</span>
            <button class="add" type="button" data-add="${v.id}">+ Add</button>
          </div>
        </div>
      </article>`;
  }
  $('[data-signatures]').innerHTML = SIGNATURES.filter(([h]) => byHandle[h]).map(([h, tag]) => featureCard(byHandle[h], tag, 'sig')).join('');
  $('[data-combos]').innerHTML = MENU.filter((i) => i.c === 'group').map((i) => featureCard(i, '', 'combo')).join('');

  /* ---------------- Menu ---------------- */
  const grid = $('[data-menu-grid]');
  const tabsEl = $('[data-tabs]');
  const searchEl = $('[data-search]');
  let activeCat = 'all';
  let query = '';
  const chosen = {}; // handle -> variant id

  const counts = MENU.reduce((a, i) => ((a[i.c] = (a[i.c] || 0) + 1), a), {});
  tabsEl.innerHTML = [['all', 'All'], ['best', '★ Best sellers'], ...CATS.filter(([k]) => counts[k])]
    .map(([k, l]) => `<button class="tab" role="tab" type="button" data-cat="${k}" aria-selected="${k === 'all'}">${esc(l)}${k !== 'all' && k !== 'best' ? `<span class="tab__n">${counts[k]}</span>` : ''}</button>`)
    .join('');

  function card(item, n) {
    const avail = item.v.filter((v) => v.ok);
    const sel = chosen[item.h] || avail[0].id;
    const cur = avail.find((v) => v.id === sel) || avail[0];
    const opts = avail.length > 1
      ? `<div class="opts" role="group" aria-label="Options for ${esc(item.t)}">${avail.map((v) => `<button type="button" class="opt" data-opt="${item.h}" data-vid="${v.id}" aria-pressed="${v.id === cur.id}">${esc(v.name)}${new Set(avail.map((x) => x.price)).size > 1 ? ` · ${peso(v.price, false)}` : ''}</button>`).join('')}</div>`
      : '';
    return `
      <article class="card" style="animation-delay:${Math.min(n, 10) * 35}ms" data-card="${item.h}">
        <div class="card__img">
          <img src="${img(item.img, 500)}" srcset="${img(item.img, 360)} 360w, ${img(item.img, 500)} 500w, ${img(item.img, 720)} 720w" sizes="(max-width: 600px) 92vw, 300px" alt="${esc(item.t)}" loading="lazy" width="500" height="500">
          ${item.best ? '<span class="card__badge">Best seller</span>' : ''}
        </div>
        <div class="card__body">
          <h4 class="card__title">${esc(item.t)}</h4>
          <p class="card__desc">${esc(item.d)}</p>
          ${item.d.length > 120 ? '<button type="button" class="card__more" data-more>Read more</button>' : ''}
          ${opts}
          <div class="card__foot">
            <span class="price" data-price>${peso(cur.price, false)}</span>
            <button class="add" type="button" data-add="${cur.id}" aria-label="Add ${esc(item.t)} to order">+ Add</button>
          </div>
        </div>
      </article>`;
  }

  function renderMenu() {
    const q = query.trim().toLowerCase();
    const list = MENU.filter((i) =>
      (activeCat === 'all' || (activeCat === 'best' ? i.best : i.c === activeCat)) &&
      (!q || (i.t + ' ' + i.d + ' ' + CAT_LABEL[i.c] + ' ' + i.v.map((v) => v.name).join(' ')).toLowerCase().includes(q)));
    let html = '', n = 0;
    if (activeCat === 'all' && !q) {
      CATS.forEach(([k, label]) => {
        const items = list.filter((i) => i.c === k);
        if (!items.length) return;
        html += `<div class="menu__cat" id="cat-${k}"><h3>${esc(label)}</h3></div>` + items.map((i) => card(i, n++)).join('');
      });
    } else {
      html = list.map((i) => card(i, n++)).join('');
    }
    grid.innerHTML = html;
    $('[data-menu-empty]').hidden = list.length > 0;
  }

  function setCat(cat, scroll) {
    activeCat = cat;
    $$('.tab', tabsEl).forEach((t) => t.setAttribute('aria-selected', String(t.dataset.cat === cat)));
    const t = $(`.tab[data-cat="${cat}"]`, tabsEl);
    if (t) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    renderMenu();
    if (scroll) $('#menu').scrollIntoView({ behavior: 'smooth' });
  }

  tabsEl.addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    // If the user is deep in the list, jump back to the top of the results.
    const deep = grid.getBoundingClientRect().top < 0;
    setCat(t.dataset.cat, false);
    if (deep) grid.scrollIntoView({ behavior: 'smooth' });
  });
  let st;
  searchEl.addEventListener('input', () => {
    clearTimeout(st);
    st = setTimeout(() => { query = searchEl.value; if (query && activeCat !== 'all') setCat('all'); else renderMenu(); }, 120);
  });

  grid.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      const h = opt.dataset.opt, vid = Number(opt.dataset.vid);
      chosen[h] = vid;
      const c = opt.closest('.card');
      $$('.opt', c).forEach((o) => o.setAttribute('aria-pressed', String(o === opt)));
      $('[data-price]', c).textContent = peso(variantIndex[vid].v.price, false);
      $('[data-add]', c).dataset.add = vid;
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) {
      const d = $('.card__desc', more.closest('.card'));
      const open = d.classList.toggle('is-open');
      more.textContent = open ? 'Show less' : 'Read more';
    }
  });

  $$('[data-filter-link]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); setCat(a.dataset.filterLink, true); }));
  $('[data-footer-cats]').innerHTML = CATS.filter(([k]) => counts[k]).map(([k, l]) => `<li><a href="#menu" data-fcat="${k}">${esc(l)}</a></li>`).join('');
  $('[data-footer-cats]').addEventListener('click', (e) => { const a = e.target.closest('[data-fcat]'); if (a) { e.preventDefault(); setCat(a.dataset.fcat, true); } });

  /* ---------------- Cart ---------------- */
  const drawer = $('[data-drawer]');
  const panel = $('.drawer__panel', drawer);
  let lastFocus = null;

  function add(id, btn) {
    id = String(id);
    cart[id] = (cart[id] || 0) + 1;
    save(); renderCart(true);
    const { item, v } = variantIndex[id];
    toast(`Added ${item.t}${v.name ? ' (' + v.name + ')' : ''}`);
    if (btn) {
      const old = btn.textContent;
      btn.classList.add('is-added'); btn.textContent = '✓ Added';
      setTimeout(() => { btn.classList.remove('is-added'); btn.textContent = old; }, 1100);
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) add(b.dataset.add, b);
  });

  function totals() {
    let count = 0, sum = 0;
    for (const [id, q] of Object.entries(cart)) { count += q; sum += q * variantIndex[id].v.price; }
    return { count, sum };
  }

  function renderCart(bump) {
    const { count, sum } = totals();
    const badge = $('[data-cart-count]');
    badge.textContent = count; badge.hidden = count === 0;
    if (bump) { badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump'); }
    const mbar = $('[data-mbar]');
    mbar.hidden = count === 0;
    $('[data-mbar-count]').textContent = count;
    $('[data-mbar-total]').textContent = peso(sum, false);
    $('[data-cart-total]').textContent = peso(sum);

    const lines = $('[data-cart-lines]');
    $('[data-cart-foot]').hidden = count === 0;
    if (!count) {
      lines.innerHTML = `<div class="drawer__empty"><span class="big">🍔</span><p><b>Your tray is empty.</b><br>Start with a Krusty Bun Burger — you won't regret it.</p><a href="#menu" class="btn btn--butter" data-close-cart>Browse the menu</a></div>`;
    } else {
      lines.innerHTML = Object.entries(cart).map(([id, q]) => {
        const { item, v } = variantIndex[id];
        return `<div class="line">
          <img src="${img(item.img, 160)}" alt="" width="64" height="64" loading="lazy">
          <div><div class="line__t">${esc(item.t)}</div>${v.name ? `<div class="line__v">${esc(v.name)}</div>` : ''}<div class="line__p">${peso(v.price * q)}</div></div>
          <div class="qty"><button type="button" data-dec="${id}" aria-label="Remove one ${esc(item.t)}">−</button><span>${q}</span><button type="button" data-inc="${id}" aria-label="Add one ${esc(item.t)}">+</button></div>
        </div>`;
      }).join('');
    }
    const ids = Object.entries(cart).map(([id, q]) => `${id}:${q}`).join(',');
    $('[data-checkout]').href = ids ? `${STORE}/cart/${ids}` : '#';
  }

  $('[data-cart-lines]').addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]');
    if (inc) cart[inc.dataset.inc]++;
    else if (dec) { const id = dec.dataset.dec; cart[id]--; if (cart[id] <= 0) delete cart[id]; }
    else return;
    save(); renderCart();
  });

  function openCart() {
    lastFocus = document.activeElement;
    drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => panel.focus(), 50);
  }
  function closeCart() {
    drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocus) lastFocus.focus();
  }
  $$('[data-open-cart]').forEach((b) => b.addEventListener('click', openCart));
  drawer.addEventListener('click', (e) => { if (e.target.closest('[data-close-cart]')) closeCart(); });
  document.addEventListener('keydown', (e) => {
    if (!drawer.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeCart();
    if (e.key === 'Tab') {
      const f = $$('button, a[href], input', panel).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  let tt;
  function toast(msg) {
    const t = $('[data-toast]');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('is-on'), 1800);
  }

  /* ---------------- Open / closed (Manila time) ---------------- */
  function updateStatus() {
    let mins;
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const h = +parts.find((p) => p.type === 'hour').value % 24, m = +parts.find((p) => p.type === 'minute').value;
      mins = h * 60 + m;
    } catch { return; }
    const OPEN = 10 * 60 + 30, CLOSE = 22 * 60 + 30;
    const isOpen = mins >= OPEN && mins < CLOSE;
    let text;
    if (isOpen) text = CLOSE - mins <= 60 ? `Open · closes in ${CLOSE - mins} min` : 'Open now · till 10:30 PM';
    else text = mins < OPEN && OPEN - mins <= 90 ? `Opens in ${OPEN - mins} min` : 'Closed · opens 10:30 AM';
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', isOpen); el.classList.toggle('is-closed', !isOpen);
      $('[data-status-text]', el).textContent = text;
    });
  }

  /* ---------------- Reveal on scroll ---------------- */
  function reveal() {
    const els = $$('.reveal, .section__head, .layers li, .steps li, .story__stats li, .faq details, .visit__card');
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
  }

  $('[data-year]').textContent = new Date().getFullYear();
  renderMenu();
  renderCart();
  updateStatus();
  setInterval(updateStatus, 60_000);
  reveal();
})();
