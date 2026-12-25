/* =====================================================================
   Streetlady shop script
   Products are managed in products.js, with photos in images/.
   ===================================================================== */
(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- External links: tell screen readers they open a new tab ---------- */
  $$('a[target="_blank"]').forEach(a => {
    const note = document.createElement('span');
    note.className = 'visually-hidden';
    note.textContent = ' (opens in a new tab)';
    if (a.hasAttribute('aria-label')) a.setAttribute('aria-label', a.getAttribute('aria-label') + ' (opens in a new tab)');
    else a.appendChild(note);
  });

  /* ---------- Broken image fallback (also used for shop items) ---------- */
  const watchImages = root => $$('.media img', root).forEach(img => {
    if (img.dataset.watched) return;
    img.dataset.watched = '1';
    const media = img.closest('.media');
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) media.classList.add('is-missing');
    img.addEventListener('error', () => media.classList.add('is-missing'));
    img.addEventListener('load', () => media.classList.remove('is-missing'));
  });
  watchImages(document);

  /* ---------- Header shadow on scroll ---------- */
  const header = $('#siteHeader');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile navigation ---------- */
  const menuBtn = $('#menuBtn');
  const nav = $('#siteNav');
  const menuLabel = $('.menu-btn__label', menuBtn);
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    menuLabel.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener('click', e => {
    if (nav.classList.contains('is-open') && !header.contains(e.target)) setMenu(false);
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* ---------- Highlight current section in nav ---------- */
  const navLinks = $$('.nav-link');
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(l => l.removeAttribute('aria-current'));
        const match = navLinks.find(l => l.getAttribute('href') === '#' + entry.target.id);
        if (match) match.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['home', 'collections', 'information', 'about', 'gallery'].forEach(id => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });
  }

  /* ---------- Homepage video ----------
     Starts silent, because browsers block videos that start with sound.
     It pauses, with its sound, whenever the hero is out of view or the tab is hidden. */
  const hero = $('.hero');
  const heroVideo = $('#heroVideo');
  if (heroVideo) {
    const videoToggle = $('#videoToggle'), soundToggle = $('#soundToggle');
    let wantsPlay = !reduceMotion.matches;      // changes only when the visitor presses Pause or Play
    let inView = true;

    const showState = () => {
      $('.video-toggle__label', videoToggle).textContent = wantsPlay ? 'Pause video' : 'Play video';
      $('[aria-hidden]', videoToggle).textContent = wantsPlay ? '❚❚' : '▶';
      $('.video-toggle__label', soundToggle).textContent = heroVideo.muted ? 'Sound on' : 'Sound off';
      soundToggle.setAttribute('aria-label', heroVideo.muted ? 'Turn sound on' : 'Turn sound off');
      soundToggle.classList.toggle('is-on', !heroVideo.muted);
    };
    const start = () => heroVideo.play().catch(err => {
      if (err.name !== 'NotAllowedError') return;               // for example, paused again before it began
      if (!heroVideo.muted) { heroVideo.muted = true; showState(); return start(); }   // sound refused: carry on silently
      wantsPlay = false;                                         // even silent play refused, such as in battery saving mode
      showState();
    });
    const update = () => {
      if (wantsPlay && inView && !document.hidden) { if (heroVideo.paused) start(); }
      else heroVideo.pause();
      showState();
    };

    videoToggle.addEventListener('click', () => { wantsPlay = !wantsPlay; update(); });
    soundToggle.addEventListener('click', () => {
      heroVideo.muted = !heroVideo.muted;
      if (!heroVideo.muted) wantsPlay = true;                    // turning the sound on also plays a paused video
      update();
    });
    heroVideo.addEventListener('error', () => { $('#heroControls').hidden = true; });
    document.addEventListener('visibilitychange', update);
    if ('IntersectionObserver' in window) {
      // The strip behind the fixed menu bar doesn't count as visible
      new IntersectionObserver(entries => { inView = entries[entries.length - 1].isIntersecting; update(); },
        { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` }).observe(hero);
    }
    heroVideo.muted = true;
    $('#heroControls').hidden = !!heroVideo.error;
    update();
  }

  /* ---------- Slider ---------- */
  const slider = $('#editSlider');
  const slides = $$('.slide', slider);
  const dotsWrap = $('#slideDots');
  const status = $('#slideStatus');
  const current = $('#slideCurrent');
  const pad = n => String(n).padStart(2, '0');
  $('#slideTotal').textContent = pad(slides.length);
  let index = 0;

  const dots = slides.map((slide, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot';
    b.setAttribute('aria-label', 'Show slide ' + (i + 1));
    b.addEventListener('click', () => showSlide(i));
    dotsWrap.appendChild(b);
    return b;
  });

  function showSlide(n, announce = true) {
    slider.style.setProperty('--dir', n < index ? -1 : 1);     // words slide in from this side
    slides[index].classList.remove('is-active');
    dots[index].removeAttribute('aria-current');
    index = (n + slides.length) % slides.length;
    slides[index].classList.add('is-active');
    dots[index].setAttribute('aria-current', 'true');
    current.textContent = pad(index + 1);
    slider.dispatchEvent(new CustomEvent('slidechange'));
    if (announce) {
      const title = $('h3', slides[index]).textContent;
      status.textContent = 'Slide ' + (index + 1) + ' of ' + slides.length + ': ' + title;
    }
  }
  showSlide(0, false);

  $('#prevSlide').addEventListener('click', () => showSlide(index - 1));
  $('#nextSlide').addEventListener('click', () => showSlide(index + 1));
  slider.addEventListener('keydown', e => {
    if (e.target !== slider) return;
    if (e.key === 'ArrowLeft')  { e.preventDefault(); showSlide(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); showSlide(index + 1); }
  });
  // Swipe on touch screens
  let startX = null;
  slider.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) showSlide(index + (dx < 0 ? 1 : -1));
    startX = null;
  });

  /* ---------- Shop: items, filters and item details ---------- */
  // Main categories and their subcategories, in menu order: [category in products.js, name shown]
  const SHOP_MENU = [
    { id: 'clothing', label: 'Clothing', subs: [['tops', 'Tops'], ['shirts', 'Shirts'], ['blouses', 'Blouses'], ['t-shirts', 'T-Shirts'], ['outerwear', 'Outerwear']] },
    { id: 'bottoms', label: 'Bottoms', subs: [['jeans', 'Jeans'], ['trousers', 'Trousers & Pants'], ['skirts', 'Skirts']] },
    { id: 'accessories', label: 'Accessories', subs: [['bags', 'Handbags'], ['hats', 'Hats']] },
    { id: 'kids', label: 'Kids', note: 'Girls only', subs: [['kids-tops', 'Tops & T-Shirts'], ['kids-dresses', 'Dresses'], ['kids-pants', 'Pants & Jeans'], ['kids-skirts', 'Skirts'], ['kids-outerwear', 'Outerwear']] }
  ];
  const CATEGORY_LABELS = { other: 'Other' }, MAIN_OF = {};
  SHOP_MENU.forEach(m => m.subs.forEach(([c, label]) => { CATEGORY_LABELS[c] = label; MAIN_OF[c] = m.id; }));
  const CATEGORIES = Object.keys(MAIN_OF);
  const mainLabel = id => (SHOP_MENU.find(m => m.id === id) || {}).label;
  const cardLabel = c => (MAIN_OF[c] === 'kids' ? 'Girls · ' : '') + CATEGORY_LABELS[c];
  const AVAILABILITY = [['all', 'All Products'], ['in', 'In Stock'], ['sold', 'Sold Out']];

  const LETTERS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const WAISTS = Array.from({ length: 13 }, (_, i) => String(24 + i));
  const KIDS_SIZES = ['2–3 Years', '4–5 Years', '6–7 Years', '8–9 Years', '10–12 Years'];
  const SIZE_ORDER = [...LETTERS, 'Free Size', 'One Size', ...WAISTS, ...KIDS_SIZES];
  const sizeRank = s => SIZE_ORDER.includes(s) ? SIZE_ORDER.indexOf(s) : 999;
  const inOrder = list => list.sort((a, b) => sizeRank(a) - sizeRank(b));
  // Waist sizes are also found under a letter size. This decides which one.
  const waistToLetter = n => n <= 25 ? 'XS' : n <= 27 ? 'S' : n <= 29 ? 'M' : n <= 31 ? 'L' : n <= 33 ? 'XL' : 'XXL';
  const isWaist = s => /^\d+$/.test(s);
  const tidySize = v => {
    const s = String(v || 'TBC').trim(), years = s.match(/^(\d+)\s*[-–]\s*(\d+)\s*(?:y.*)?$/i);
    if (years) return `${years[1]}–${years[2]} Years`;
    return /^free ?size$/i.test(s) ? 'Free Size' : /^one ?size$/i.test(s) ? 'One Size' : s.toUpperCase();
  };
  const sizeGroup = s => isWaist(s) ? waistToLetter(Number(s)) : s;
  const sizeName = s => s === 'TBC' ? 'Size to be confirmed' : isWaist(s) ? 'Waist ' + s : /size|years/i.test(s) ? s : 'Size ' + s;
  // Price bands: min is included, max is not. Edit to suit your pricing.
  const PRICE_RANGES = [
    { value: 'all',   label: 'All prices' },
    { value: 'u20',   label: 'Under RM20',   min: 0,  max: 20 },
    { value: '20-25', label: 'RM20 – RM24',  min: 20, max: 25 },
    { value: '25+',   label: 'RM25 & above', min: 25, max: Infinity }
  ];
  const WA = 'https://wa.me/60102577252?text=';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => 'RM' + (Number.isInteger(n) ? n : n.toFixed(2));
  const words = v => String(v || '').split('-').join(' ');
  // "light-blue" -> "Light blue", "black-white" -> "Black / White"
  const SHADE_WORDS = ['light', 'dark', 'dusty', 'pale', 'rust'];
  const colourLabel = v => {
    const parts = String(v || '').split('-');
    const out = [];
    parts.forEach((w, i) => {
      if (i > 0 && SHADE_WORDS.includes(parts[i - 1])) out[out.length - 1] += ' ' + w;
      else out.push(w.charAt(0).toUpperCase() + w.slice(1));
    });
    return out.join(' / ');
  };
  const sizeText = s => (!s || s === 'TBC') ? 'Size TBC' : isWaist(s) ? `Waist ${s} (${sizeGroup(s)})` : (/size|years/i.test(s) ? s : 'Size ' + s);
  const waLink = it => WA + encodeURIComponent(
    `Hi Streetlady, I'm interested in item ${it.code} (${it.name}, ${sizeText(it.size)}, ${money(it.price)}). Is it still available?`);

  const grid = $('#productGrid');
  const filterStatus = $('#filterStatus');
  const emptyState = $('#emptyState');
  const filtersWrap = $('#filters');
  const sizeSel = $('#sizeFilter');
  const colourSel = $('#colourFilter');
  const priceSel = $('#priceFilter');
  const sortSel = $('#sortBy');
  const availSel = $('#availFilter');
  const DEFAULTS = { main: 'all', category: 'all', sizes: [], avail: 'all', colour: 'all', price: 'all', sort: 'code' };
  const state = { ...DEFAULTS };
  let ITEMS = [];

  function normalise(p, i) {
    const notes = String(p.notes || '');
    return {
      id: p.id,
      code: String(p.id).toUpperCase(),
      name: p.name,
      type: p.type,
      colour: p.colour,
      size: tidySize(p.size),
      sizeKeys: [...new Set([tidySize(p.size), sizeGroup(tidySize(p.size))])],      // waist 28 is found under 28 and M
      material: p.material,
      materialText: p.material_description,
      condition: p.condition,
      price: Number(p.price_myr),
      image: 'images/' + p.filename,
      category: CATEGORY_LABELS[p.category] ? p.category : 'other',
      promo: p.category === 'display',               // shown in Promotions, not sold as a single item
      provisional: /unconfirmed/i.test(notes),
      demo: /demo/i.test(notes),
      stock: Number.isInteger(p.stock) ? p.stock : 1,   // one of a kind unless the list says otherwise
      sold: p.sold === true || (Number.isInteger(p.stock) && p.stock < 1),
      order: i
    };
  }

  async function loadProducts() {
    if (Array.isArray(window.STREETLADY_PRODUCTS)) return window.STREETLADY_PRODUCTS;
    throw new Error('products.js is missing or has a typing mistake');
  }

  // Checks the product list. Items without an id, or with an id already used, are left out of the shop.
  function checkProducts(data) {
    const seen = new Set(), problems = [];
    const good = data.filter((p, i) => {
      const id = String(p.id || '').trim().toLowerCase();
      const label = id ? id.toUpperCase() : `Product number ${i + 1}`;
      if (!id) { problems.push(`${label} has no id, so it is hidden.`); return false; }
      if (seen.has(id)) { problems.push(`${label} is used more than once. Only the first one is shown.`); return false; }
      seen.add(id);
      p.id = id;
      if (!p.name) problems.push(`${label} has no name.`);
      if (!(Number(p.price_myr) > 0)) { problems.push(`${label} has no valid price_myr, so it is hidden.`); return false; }
      if (!p.filename) problems.push(`${label} has no photo filename.`);
      if (p.category !== 'display' && !CATEGORIES.includes(p.category)) problems.push(`${label} has an unknown category: "${p.category || ''}".`);
      if (p.stock !== undefined && !(Number.isInteger(p.stock) && p.stock >= 0)) problems.push(`${label} has an invalid stock. Use 1 or 0.`);
      return true;
    });
    if (problems.length) {
      console.warn('Streetlady product list:\n' + problems.join('\n'));
      // Shown only to you: when the page is opened from your computer, never on the live website
      if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) {
        $('#ownerNote').hidden = false;
        $('#ownerNote').innerHTML = `<b>Please check products.js</b> (only you can see this note)<ul>${problems.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
      }
    }
    return good;
  }

  // Does an item fit these filters?
  function fits(it, f) {
    if (f.main !== 'all' && MAIN_OF[it.category] !== f.main) return false;
    if (f.category !== 'all' && it.category !== f.category) return false;
    if (f.sizes.length && !f.sizes.some(s => it.sizeKeys.includes(s))) return false;
    if (f.avail !== 'all' && isSold(it) !== (f.avail === 'sold')) return false;
    if (f.colour !== 'all' && it.colour !== f.colour) return false;
    if (f.price !== 'all') {
      const r = PRICE_RANGES.find(p => p.value === f.price);
      if (!(it.price >= r.min && it.price < r.max)) return false;
    }
    return true;
  }
  const matches = it => fits(it, state);

  // The sizes offered for a category. Sizes in products.js that aren't on the standard lists are added at the end.
  function sizeGroups(main, category) {
    if (category === 'bags') return [];                                   // size doesn't matter for handbags
    const groups = {
      clothing: [{ label: 'Women’s sizes', list: [...LETTERS, 'Free Size'] }],
      bottoms: [{ label: 'Waist (inches)', list: [...WAISTS] }, { label: 'Letter sizes (include the matching waist sizes)', list: [...LETTERS] }],
      accessories: [{ label: 'Size', list: ['One Size'] }],
      kids: [{ label: 'Girls’ ages', list: [...KIDS_SIZES] }]
    }[main] || [{ label: 'Size', list: [...SIZE_ORDER] }];
    const known = groups.flatMap(g => g.list);
    const extra = ITEMS.filter(it => fits(it, { ...DEFAULTS, main, category })).flatMap(it => it.sizeKeys).filter(k => !known.includes(k));
    groups[groups.length - 1].list.push(...inOrder([...new Set(extra)]));
    return groups;
  }

  // Breadcrumb: Collection / Clothing / Shirts / Size M / In Stock
  function trail(f) {
    const t = [['root', 'Collection']];
    if (f.main !== 'all') t.push(['main', mainLabel(f.main)]);
    if (f.category !== 'all') t.push(['category', CATEGORY_LABELS[f.category]]);
    if (f.sizes.length) t.push(['sizes', f.sizes.map((s, i) => i && isWaist(s) === isWaist(f.sizes[0]) ? s : sizeName(s)).join(', ')]);
    if (f.avail !== 'all') t.push(['avail', AVAILABILITY.find(a => a[0] === f.avail)[1]]);
    return t;
  }

  function cardHTML(it) {
    return `<li class="item-card${isSold(it) ? ' is-sold' : ''}" data-item="${esc(it.id)}">
      <article>
        <div class="media media--portrait">
          ${it.provisional ? '<span class="badge badge--tbc">Type TBC</span>' : ''}
          <img src="${esc(it.image)}" alt="${esc(it.name)}" width="1152" height="2048" loading="lazy" decoding="async">
          <span class="sold-stamp" aria-hidden="true">SOLD</span>
        </div>
        <p class="card-kicker">${esc(cardLabel(it.category))} · ${esc(sizeText(it.size))}</p>
        <h3 class="card-title"><button class="item-open" type="button" data-id="${esc(it.id)}" aria-haspopup="dialog">${esc(it.name)}</button></h3>
        <p class="item-colour">${esc(colourLabel(it.colour))} · ${esc(it.code)}</p>
        ${it.material ? `<p class="item-material">${esc(it.material)}</p>` : ''}
        <p class="item-meta">
          <span class="item-price">${money(it.price)}</span>
          ${it.condition ? `<span class="condition">${esc(it.condition)}</span>` : ''}
          <span class="avail"></span>
        </p>
        <div class="item-actions">
          ${addButton(it)}
          <a class="text-link card-link" href="${waLink(it)}" target="_blank" rel="noopener">Ask on WhatsApp<span class="visually-hidden"> about ${esc(it.name)} (opens in a new tab)</span> ↗</a>
        </div>
      </article>
    </li>`;
  }

  function render() {
    const list = ITEMS.filter(matches);
    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price || a.order - b.order);
    else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price || a.order - b.order);
    else list.sort((a, b) => a.order - b.order);

    grid.innerHTML = list.map(cardHTML).join('');
    watchImages(grid);
    revealCards();
    syncButtons();
    filterStatus.textContent = `Showing ${list.length} of ${ITEMS.length} item${ITEMS.length === 1 ? '' : 's'}`;
    emptyState.hidden = list.length > 0;
    if (!list.length) {
      const wanted = trail(state).slice(1).map(t => t[1]).join(' / ');
      $('#emptyText').textContent = (wanted ? `There are no pieces under “${wanted}” right now.` : 'No pieces match these filters right now.') + ' Try another size or category, or ask us what’s coming in.';
    }
  }

  // Category buttons, size and availability lists, breadcrumb and chips
  function updateFilters() {
    const count = f => ITEMS.filter(it => fits(it, { ...state, ...f })).length;
    const press = (b, on) => { b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); };
    $$('[data-main-filter]', filtersWrap).forEach(b => press(b, b.dataset.mainFilter === state.main));
    const subs = $('#subFilters'), menu = SHOP_MENU.find(m => m.id === state.main);
    if (subs.dataset.main !== state.main) {
      subs.dataset.main = state.main;
      subs.innerHTML = menu ? [['all', 'All ' + menu.label], ...menu.subs].map(([c, label]) => `<button class="pill" type="button" data-filter="${c}">${esc(label)}</button>`).join('') : '';
    }
    subs.hidden = !menu;
    $$('[data-filter]', subs).forEach(b => press(b, b.dataset.filter === state.category));

    // Sizes that nobody could choose are left out here; the menu shows them greyed out
    const groups = sizeGroups(state.main, state.category);
    $('#sizeField').hidden = !groups.length;
    const sizes = groups.flatMap(g => g.list).map(s => [s, count({ sizes: [s] })]).filter(([s, n]) => n || state.sizes.includes(s));
    sizeSel.innerHTML = '<option value="all">All sizes</option>'
      + (state.sizes.length > 1 ? `<option value="many">${state.sizes.length} sizes chosen</option>` : '')
      + sizes.map(([s, n]) => `<option value="${esc(s)}">${esc(s === 'TBC' ? 'To be confirmed' : isWaist(s) ? 'Waist ' + s : s)} (${n})</option>`).join('');
    sizeSel.value = state.sizes.length > 1 ? 'many' : state.sizes[0] || 'all';
    availSel.innerHTML = AVAILABILITY.map(([v, label]) => `<option value="${v}">${label} (${count({ avail: v })})</option>`).join('');
    availSel.value = state.avail;
    colourSel.value = state.colour;
    priceSel.value = state.price;
    sortSel.value = state.sort;

    $('#crumbs').innerHTML = '<ol>' + trail(state).map(([key, text], i, all) => `<li>${i === all.length - 1 ? `<span aria-current="page">${esc(text)}</span>` : `<button type="button" data-crumb="${key}">${esc(text)}</button>`}</li>`).join('') + '</ol>';
    const chips = [
      state.main !== 'all' && ['main', '', mainLabel(state.main)],
      state.category !== 'all' && ['category', '', CATEGORY_LABELS[state.category]],
      ...state.sizes.map(s => ['sizes', s, sizeName(s)]),
      state.avail !== 'all' && ['avail', '', AVAILABILITY.find(a => a[0] === state.avail)[1]],
      state.colour !== 'all' && ['colour', '', colourLabel(state.colour)],
      state.price !== 'all' && ['price', '', PRICE_RANGES.find(r => r.value === state.price).label]
    ].filter(Boolean);
    const html = chips.length ? chips.map(([key, v, text]) => `<button class="chip" type="button" data-chip="${key}" data-value="${esc(v)}" aria-label="Remove filter: ${esc(text)}">${esc(text)}<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8"/></svg></button>`).join('') + '<button class="reset-btn" type="button" id="clearFilters">Clear All Filters</button>' : '';
    if ($('#chips').dataset.html !== html) { $('#chips').innerHTML = html; $('#chips').dataset.html = html; }
    $('#chips').hidden = !chips.length;
  }

  // Leaves out chosen sizes that the new category doesn't have
  function setCategory(main, category) {
    const list = sizeGroups(main, category).flatMap(g => g.list);
    Object.assign(state, { main, category, sizes: state.sizes.filter(s => list.includes(s)) });
    if (main === 'all') mega.reset();
    renderSmooth();
  }
  function clearAll() {
    Object.assign(state, DEFAULTS);
    mega.reset();
    renderSmooth();
  }

  function buildFilters() {
    filtersWrap.innerHTML = [{ id: 'all', label: 'All' }, ...SHOP_MENU].map(m =>
      `<button class="pill" type="button" data-main-filter="${m.id}" aria-pressed="false">${esc(m.label)}</button>`).join('');
    colourSel.innerHTML = '<option value="all">All colours</option>';
    [...new Set(ITEMS.map(i => i.colour))].sort()
      .forEach(c => colourSel.add(new Option(colourLabel(c), c)));
    if (state.colour !== 'all' && !ITEMS.some(i => i.colour === state.colour)) state.colour = 'all';
    priceSel.innerHTML = '';
    PRICE_RANGES.forEach(r => priceSel.add(new Option(r.label, r.value)));
  }

  function showPromo(all) {
    const promo = all.find(i => i.promo);
    const fig = $('#promoDisplay');
    if (!fig) return;
    if (!promo) { fig.hidden = true; return; }
    const img = $('img', fig);
    img.src = promo.image;
    $('figcaption', fig).innerHTML =
      `<b>${esc(promo.name)}</b> (${esc(promo.code)}): a promotional outfit display, ${esc(sizeText(promo.size).toLowerCase().replace(/ (\w+)$/, m => m.toUpperCase()))}${promo.material ? `, in ${esc(promo.material.toLowerCase())}` : ''}. ` +
      `The display price of ${money(promo.price)} is illustrative only. Ask us about the individual pieces.`;
  }

  filtersWrap.addEventListener('click', e => { const b = e.target.closest('[data-main-filter]'); if (b) setCategory(b.dataset.mainFilter, 'all'); });
  $('#subFilters').addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (b) setCategory(state.main, b.dataset.filter); });
  sizeSel.addEventListener('change', () => { if (sizeSel.value !== 'many') state.sizes = sizeSel.value === 'all' ? [] : [sizeSel.value]; renderSmooth(); });
  availSel.addEventListener('change', () => { state.avail = availSel.value; renderSmooth(); });
  colourSel.addEventListener('change', () => { state.colour = colourSel.value; renderSmooth(); });
  priceSel.addEventListener('change', () => { state.price = priceSel.value; renderSmooth(); });
  sortSel.addEventListener('change', () => { state.sort = sortSel.value; renderSmooth(); });
  $('#emptyClear').addEventListener('click', clearAll);
  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { chip, value } = b.dataset;
    if (b.id === 'clearFilters') clearAll();
    else if (chip === 'main') setCategory('all', 'all');
    else if (chip === 'category') setCategory(state.main, 'all');
    else { state[chip] = chip === 'sizes' ? state.sizes.filter(s => s !== value) : 'all'; renderSmooth(); }
    ($('#chips button') || $('#filters button')).focus({ preventScroll: true });
  });
  $('#crumbs').addEventListener('click', e => {
    const b = e.target.closest('[data-crumb]');
    if (!b) return;
    const step = b.dataset.crumb;
    if (step === 'root') clearAll();
    else {
      if (step !== 'sizes') state.sizes = [];
      state.avail = 'all';
      setCategory(state.main, step === 'main' ? 'all' : state.category);
    }
    ($('#crumbs button') || $('#filters button')).focus({ preventScroll: true });
  });

  let stockSeen = '';
  function useProducts(data) {
    const all = checkProducts(data).map(normalise);
    ITEMS = all.filter(i => !i.promo);
    $('#sampleNotice').hidden = !all.some(i => i.demo);
    showPromo(all);
    buildFilters();
    render();
    renderCart();
  }
  // Looks at products.js again while the page stays open, so a piece you mark as sold also changes for visitors already here
  let lastLook = Date.now();
  function checkStock() {
    if (document.hidden || !stockSeen || Date.now() - lastLook < 30000) return;
    lastLook = Date.now();
    const file = document.createElement('script');
    file.src = 'products.js?t=' + lastLook;
    file.onerror = () => file.remove();
    file.onload = () => {
      file.remove();
      const now = JSON.stringify(window.STREETLADY_PRODUCTS);
      if (now === stockSeen) return;
      stockSeen = now;
      useProducts(window.STREETLADY_PRODUCTS);
      slider.dispatchEvent(new CustomEvent('slidechange'));      // the collection box shows prices and sold pieces too
    };
    document.head.append(file);
  }
  setInterval(checkStock, 120000);
  document.addEventListener('visibilitychange', checkStock);

  loadProducts().then(data => {
    stockSeen = JSON.stringify(data);
    useProducts(data);
    mega.build();
  }).catch(() => {
    grid.innerHTML = '';
    filterStatus.innerHTML = '<span class="data-error">The product list could not be loaded. Please check that products.js is in the same folder as index.html and has no typing mistakes, such as a missing comma.</span>';
  });

  // Item details dialog
  const dialog = $('#itemDialog');
  const dlgImg = $('#dlgImg');
  watchImages(dialog);
  let lastFocus = null;

  function openItem(id) {
    const it = ITEMS.find(i => i.id === id);
    if (!it) return;
    dlgImg.closest('.media').classList.remove('is-missing');
    dlgImg.src = it.image;
    dlgImg.alt = it.name;
    $('#dlgKicker').textContent = cardLabel(it.category);
    $('#dlgTitle').textContent = it.name;
    $('#dlgPrice').textContent = money(it.price) + (isSold(it) ? ' · Sold' : '');
    $('#dlgSpecs').innerHTML = [
      ['Size', it.size === 'TBC' ? 'To be confirmed' : sizeText(it.size).replace(/^Size /, '')],
      ['Material', it.material],
      ['Condition', it.condition],
      ['Colour', colourLabel(it.colour)],
      ['Type', words(it.type) + (it.provisional ? ' (to be confirmed)' : '')],
      ['Item code', it.code]
    ].filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '<dt>Availability</dt><dd class="avail"></dd>';
    const notes = $('#dlgNotes');
    const lines = [];
    if (it.materialText) lines.push(it.materialText);
    if (it.provisional) lines.push('The exact garment type is not yet confirmed because the photo is cropped.');
    if (it.demo) lines.push('Price, condition and material are demo values. Please confirm before buying.');
    notes.textContent = lines.join(' ');
    notes.hidden = !lines.length;
    $('#dlgEnquire').href = waLink(it);
    $('.item-dialog__inner', dialog).dataset.item = it.id;
    $('#dlgAdd').innerHTML = addButton(it);
    syncButtons();

    lastFocus = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else window.open(waLink(it), '_blank', 'noopener');
  }

  grid.addEventListener('click', e => {
    const btn = e.target.closest('.item-open');
    if (btn) openItem(btn.dataset.id);
  });
  $('.dialog-close', dialog).addEventListener('click', () => closeItem());
  dialog.addEventListener('click', e => { if (e.target === dialog) closeItem(); });   // click outside to close
  dialog.addEventListener('close', () => { if (lastFocus) lastFocus.focus(); });

  /* =====================================================================
     SHOPPING CART
     Edit the SAMPLE shipping rates (RM) here. "base" covers the first
     INCLUDED_ITEMS pieces; every piece after that adds "extra". "days" is the
     estimated delivery time. The Shipping Rate page, cart and checkout all
     update from this list.
     ===================================================================== */
  const INCLUDED_ITEMS = 3;
  const SHIPPING = {
    peninsular: { label: 'Peninsular Malaysia', base: 8,  extra: 2, days: '2 to 4 working days' },
    sabah:      { label: 'Sabah',               base: 15, extra: 4, days: '5 to 8 working days' },
    sarawak:    { label: 'Sarawak',             base: 14, extra: 4, days: '5 to 8 working days' }
  };

  const cartDialog = $('#cartDialog');
  const cartBtn = $('#cartBtn');
  const regionSel = $('#cartRegion');
  const toastEl = $('#toast');
  const requestedBox = $('#cartRequested');

  // Saved in this browser with localStorage. Falls back to memory if storage is blocked.
  const memory = {};
  function read(key) {
    try { const v = localStorage.getItem('streetlady.' + key); return v === null ? memory[key] : JSON.parse(v); }
    catch { return memory[key]; }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem('streetlady.' + key, JSON.stringify(value)); } catch { /* keep in memory */ }
  }
  const ids = key => { const v = read(key); return Array.isArray(v) ? [...new Set(v)] : []; };

  const findItem = id => ITEMS.find(i => i.id === id);
  const isRequested = it => ids('requested').includes(it.id);        // already ordered from this browser
  const isSold = it => it.sold || ids('sold').includes(it.id);        // stock 0 in products.js, or bought in this browser's demo
  const canBuy = it => !isSold(it) && !isRequested(it);
  const cartItems = () => ids('cart').map(findItem).filter(it => it && canBuy(it));
  const region = () => SHIPPING[read('region')] ? read('region') : 'peninsular';

  function totals(items) {
    const rate = SHIPPING[region()];
    const subtotal = items.reduce((sum, it) => sum + it.price, 0);
    const shipping = items.length ? rate.base + Math.max(0, items.length - INCLUDED_ITEMS) * rate.extra : 0;
    return { subtotal, shipping, total: subtotal + shipping };
  }

  const addButton = it => `<button class="btn btn--dark add-btn" type="button" data-add="${esc(it.id)}"></button>`;

  // Updates the counter and every Add to Cart button on the page
  function syncButtons() {
    const inCart = cartItems().map(it => it.id);
    $$('[data-add]').forEach(b => {
      const it = findItem(b.dataset.add);
      if (!it) return;
      const added = inCart.includes(it.id);
      b.disabled = !canBuy(it);
      b.classList.toggle('in-cart', added);
      b.innerHTML = (isSold(it) ? 'Sold' : isRequested(it) ? 'Order requested' : added ? 'In Cart ✓' : 'Add to Cart')
        + `<span class="visually-hidden">: ${esc(it.name)}</span>`;
    });
    $$('[data-item]').forEach(el => {
      const it = findItem(el.dataset.item);
      if (!it) return;
      el.classList.toggle('is-sold', isSold(it));
      const status = $('.avail', el);
      if (status) status.textContent = isSold(it) ? 'Sold' : isRequested(it) ? 'Order requested' : 'Available';
    });
    $('#cartCount').textContent = inCart.length;
    cartBtn.setAttribute('aria-label', `Shopping cart, ${inCart.length} item${inCart.length === 1 ? '' : 's'}`);
    updateFilters();                                                  // the counts follow every sale
    mega.refresh();
  }

  function totalsHTML(items, totalLabel) {
    const t = totals(items);
    return `
      <div><dt>Subtotal (${items.length} item${items.length === 1 ? '' : 's'})</dt><dd>${money(t.subtotal)}</dd></div>
      <div><dt>Shipping to ${esc(SHIPPING[region()].label)}</dt><dd>${money(t.shipping)}</dd></div>
      <div class="grand"><dt>${totalLabel}</dt><dd>${money(t.total)}</dd></div>`;
  }

  function renderCart() {
    const items = cartItems();
    $('#cartList').innerHTML = items.map((it, i) => `<li class="cart-row" data-row="${esc(it.id)}" style="--i:${i}">
      <div class="media"><img src="${esc(it.image)}" alt="" width="76" height="95"></div>
      <div><b>${esc(it.name)}</b><small>${esc(sizeText(it.size))} · ${esc(it.code)}</small><small>One of a kind, quantity 1</small></div>
      <div class="cart-row__price">${money(it.price)}<br><button class="link-btn" type="button" data-remove="${esc(it.id)}">Remove<span class="visually-hidden"> ${esc(it.name)}</span></button></div>
    </li>`).join('');
    watchImages($('#cartList'));
    $('#cartEmpty').hidden = items.length > 0;
    $('#cartFoot').hidden = !items.length;
    regionSel.value = region();
    $('#cartTotals').innerHTML = totalsHTML(items, 'Total');

    const requested = ids('requested').map(findItem).filter(it => it && !isSold(it));
    requestedBox.hidden = !requested.length;
    requestedBox.innerHTML = requested.length ? `<h3>Order requested</h3>
      <p>These were in your WhatsApp order, so they can’t be added again. Didn’t send the message? Put them back.</p>
      <ul>${requested.map(it => `<li><span>${esc(it.name)}<small>${esc(it.code)}</small></span><button class="link-btn" type="button" data-restore="${esc(it.id)}">Put back<span class="visually-hidden"> ${esc(it.name)}</span></button></li>`).join('')}</ul>` : '';
    syncButtons();
    if (checkoutDialog.open && !checkoutForm.hidden && !busy) items.length ? renderCheckout() : closeCheckout();
  }

  /* ---------- Opening and closing, with slide animation ---------- */
  let cartFocus = null;
  function openCart() {
    if (dialog.open) dialog.close();
    toastEl.classList.remove('is-on');
    renderCart();
    if (cartDialog.open) return;
    cartFocus = document.activeElement;
    cartDialog.classList.remove('is-closing');
    cartDialog.classList.add('is-opening');
    setTimeout(() => cartDialog.classList.remove('is-opening'), 1000);
    cartDialog.showModal();
  }
  function closeCart(then) {
    if (!cartDialog.open || cartDialog.classList.contains('is-closing')) return;
    cartDialog.classList.add('is-closing');
    setTimeout(() => {
      cartDialog.classList.remove('is-closing');
      cartDialog.close();
      if (cartFocus && cartFocus.isConnected) cartFocus.focus({ preventScroll: true });
      if (then) then();
    }, reduceMotion.matches ? 0 : 250);
  }

  let toastTimer;
  function toast(text) {
    (dialog.open ? dialog : document.body).appendChild(toastEl);     // stay visible above the item window
    toastEl.innerHTML = `<span>${esc(text)}</span><button type="button">View cart</button>`;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 3500);
  }

  function addToCart(id, btn) {
    const it = findItem(id);
    if (!it || !canBuy(it)) { syncButtons(); return; }
    const current = cartItems().map(x => x.id);
    if (current.includes(id)) { openCart(); return; }                // unique piece: never added twice
    save('cart', [...current, id]);
    flyToCart(btn);
    renderCart();
    btn.classList.add('just-added');
    setTimeout(() => btn.classList.remove('just-added'), 600);
    cartBtn.classList.remove('is-bump'); void cartBtn.offsetWidth; cartBtn.classList.add('is-bump');
    toast(`${it.name} added to your cart.`);
  }
  function removeFromCart(id) {
    save('cart', cartItems().map(x => x.id).filter(x => x !== id));
    const row = $$('.cart-row', cartDialog).find(r => r.dataset.row === id);
    if (row) row.classList.add('is-leaving');
    setTimeout(() => { renderCart(); $('#cartClose').focus(); }, reduceMotion.matches ? 0 : 240);
  }

  regionSel.innerHTML = Object.entries(SHIPPING).map(([id, r]) => `<option value="${id}">${esc(r.label)}</option>`).join('');
  regionSel.addEventListener('change', () => { save('region', regionSel.value); renderCart(); });
  cartBtn.addEventListener('click', openCart);
  toastEl.addEventListener('click', e => { if (e.target.closest('button')) openCart(); });
  cartDialog.addEventListener('cancel', e => { e.preventDefault(); closeCart(); });
  cartDialog.addEventListener('click', e => { if (e.target === cartDialog || e.target.closest('#cartClose')) closeCart(); });
  $('#cartShop').addEventListener('click', () => closeCart(() => $('#collections').scrollIntoView()));
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]'), remove = e.target.closest('[data-remove]'), restore = e.target.closest('[data-restore]');
    if (add) addToCart(add.dataset.add, add);
    if (remove) removeFromCart(remove.dataset.remove);
    if (restore) {
      const id = restore.dataset.restore;
      save('requested', ids('requested').filter(x => x !== id));
      save('cart', [...ids('cart'), id]);
      renderCart();
      $('#cartClose').focus();
    }
  });
  // Keep other open tabs in step
  window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('streetlady.')) { if (state.avail !== 'all') render(); renderCart(); if (ordersDialog.open) renderOrders(); } });

  /* =====================================================================
     CHECKOUT
     Collects the customer's details, then either simulates a payment (demo)
     or prepares a real order as a WhatsApp message. The details are not
     saved in the browser.
     ===================================================================== */
  const checkoutDialog = $('#checkoutDialog');
  const checkoutForm = $('#checkoutForm');
  const checkoutDone = $('#checkoutDone');
  const placeOrder = $('#placeOrder');
  const stateSel = $('#coState');
  let busy = false;                                    // true while a payment is being simulated
  const STATES = ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu'];
  const regionOfState = s => s === 'Sarawak' ? 'sarawak' : (s === 'Sabah' || s === 'Labuan') ? 'sabah' : 'peninsular';
  STATES.forEach(s => stateSel.add(new Option(s, s)));

  const field = name => checkoutForm.elements[name].value.trim();
  const RULES = {
    name:     [v => v.length >= 2, 'Please enter your full name.'],
    email:    [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Please enter an email address like name@example.com.'],
    phone:    [v => /^(\+?60|0)1\d{8,9}$/.test(v.replace(/[\s-]/g, '')), 'Please enter a Malaysian mobile number, such as 012-345 6789.'],
    address:  [v => v.length >= 5, 'Please enter your street address.'],
    postcode: [v => /^\d{5}$/.test(v), 'Please enter a 5-digit postcode.'],
    city:     [v => v.length >= 2, 'Please enter your city or town.'],
    state:    [v => v !== '', 'Please choose your state.']
  };
  function checkField(name) {
    const el = checkoutForm.elements[name];
    const ok = RULES[name][0](el.value.trim());
    $('#' + el.id + 'Err').textContent = ok ? '' : RULES[name][1];
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }

  function orderText(items) {
    const t = totals(items);
    return ["Hi Streetlady, I'd like to place this order:", '',
      ...items.map(it => `- ${it.code} ${it.name}, ${sizeText(it.size)}: ${money(it.price)}`), '',
      `Subtotal: ${money(t.subtotal)}`, `Shipping (${SHIPPING[region()].label}): ${money(t.shipping)}`, `Total payment: ${money(t.total)}`, '',
      `Name: ${field('name')}`, `Email: ${field('email')}`, `Phone: ${field('phone')}`,
      `Address: ${field('address')}, ${field('postcode')} ${field('city')}, ${field('state')}`, '',
      'Please confirm availability and how to pay.'].join('\n');
  }

  function renderCheckout() {
    const items = cartItems();
    $('#sumList').innerHTML = items.map(it => `<li><div class="media"><img src="${esc(it.image)}" alt="" width="52" height="64"></div><span>${esc(it.name)}<small>${esc(sizeText(it.size))} · ${esc(it.code)}</small></span><b>${money(it.price)}</b></li>`).join('');
    watchImages($('#sumList'));
    $('#sumTotals').innerHTML = totalsHTML(items, 'Total payment');
    payBtn.textContent = `Pay ${money(totals(items).total)} (simulation)`;
    placeOrder.href = WA + encodeURIComponent(orderText(items));
  }

  function openCheckout() {
    if (!cartItems().length) return;
    // Start from the delivery region chosen in the cart
    if (stateSel.value && regionOfState(stateSel.value) !== region()) stateSel.value = '';
    if (!stateSel.value && region() !== 'peninsular') stateSel.value = region() === 'sabah' ? 'Sabah' : 'Sarawak';
    checkoutForm.hidden = false;
    checkoutDone.hidden = true;
    payError.textContent = '';
    renderCheckout();
    checkoutDialog.showModal();
    checkoutDialog.scrollTop = 0;
  }
  function closeCheckout(then) {
    if (busy || !checkoutDialog.open || checkoutDialog.classList.contains('is-closing')) return;
    checkoutDialog.classList.add('is-closing');
    setTimeout(() => {
      checkoutDialog.classList.remove('is-closing');
      checkoutDialog.close();
      cartBtn.focus({ preventScroll: true });
      if (then) then();
    }, reduceMotion.matches ? 0 : 250);
  }

  $('#cartCheckout').addEventListener('click', () => closeCart(openCheckout));
  $('#checkoutBack').addEventListener('click', () => closeCheckout(openCart));
  checkoutDialog.addEventListener('cancel', e => { e.preventDefault(); closeCheckout(); });
  checkoutDialog.addEventListener('click', e => { if (e.target === checkoutDialog || e.target.closest('[data-close-checkout]')) closeCheckout(); });
  stateSel.addEventListener('change', () => { if (stateSel.value) save('region', regionOfState(stateSel.value)); renderCart(); });
  // Errors clear while typing (not on leaving the field), so buttons never move under a tap
  checkoutForm.addEventListener('input', e => { if (e.target.hasAttribute('aria-invalid') && RULES[e.target.name]) checkField(e.target.name); renderCheckout(); });
  checkoutForm.addEventListener('submit', e => e.preventDefault());
  checkoutForm.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); payBtn.click(); } });

  function checkDetails() {
    const bad = Object.keys(RULES).filter(name => !checkField(name));
    if (bad.length) checkoutForm.elements[bad[0]].focus();
    return !bad.length;
  }

  let lastOrder = [];
  placeOrder.addEventListener('click', e => {
    const items = cartItems();
    if (busy || !checkDetails() || !items.length) { e.preventDefault(); return; }
    renderCheckout();
    const t = totals(items);
    lastOrder = items.map(it => it.id);
    $('#doneText').textContent = `Your order of ${items.length} item${items.length === 1 ? '' : 's'}, ${money(t.total)} including shipping, is written out in WhatsApp. It reaches us only after you press send there.`;
    $('#doneAgain').href = placeOrder.href;
    // After WhatsApp opens, lock these pieces so they can't be ordered twice
    setTimeout(() => {
      save('requested', [...ids('requested'), ...lastOrder]);
      save('cart', ids('cart').filter(id => !lastOrder.includes(id)));
      checkoutForm.hidden = true;
      checkoutDone.hidden = false;
      renderCart();
      checkoutDialog.scrollTop = 0;
      $('#doneTitle').focus();
    }, 0);
  });
  $('#doneUndo').addEventListener('click', () => {
    save('requested', ids('requested').filter(id => !lastOrder.includes(id)));
    save('cart', [...ids('cart'), ...lastOrder]);
    closeCheckout(openCart);
  });

  /* =====================================================================
     SIMULATED PAYMENT
     No payment gateway is connected: no money is taken and nothing is sent
     to the store. For real payments, replace the wait inside payBtn's click
     handler with your payment gateway.
     ===================================================================== */
  const FIRST_ORDER_NUMBER = 125;                      // first demo order: SL-<year>-00125
  const PAYMENTS = [
    { id: 'fpx',     label: 'Online Banking (FPX)', info: 'approve the payment with your own bank.' },
    { id: 'duitnow', label: 'DuitNow QR', info: 'scan one QR code with your bank or e-wallet app.' },
    { id: 'bank',    label: 'Bank Transfer', info: 'transfer the exact total to the store’s account.' },
    { id: 'ewallet', label: 'E-wallet', info: 'pay with Touch ’n Go eWallet, GrabPay, Boost or ShopeePay.' },
    { id: 'card',    label: 'Debit/Credit Card', info: 'pay with a debit or credit card.' }
  ];
  const BANKS = ['Maybank2u', 'CIMB Clicks', 'Public Bank', 'RHB Now', 'Hong Leong Connect', 'AmBank', 'Bank Islam', 'BSN'];
  const WALLETS = ['Touch ’n Go eWallet', 'GrabPay', 'Boost', 'ShopeePay'];

  const payBtn = $('#payBtn');
  const payError = $('#payError');
  const payPanel = $('#payPanel');
  const receiptDialog = $('#receiptDialog');
  const receiptBody = $('#receiptBody');

  $('#payList').innerHTML = PAYMENTS.map((m, i) =>
    `<label class="pay-opt"><input type="radio" name="payment" value="${m.id}"${i ? '' : ' checked'}> ${esc(m.label)}</label>`).join('');

  // A decorative pattern that is deliberately NOT a scannable QR code
  function demoQR() {
    let seed = 7, cells = '';
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      if (seed / 2147483648 > .52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="0 0 21 21" role="img" aria-label="Demo pattern, not a real QR code"><g fill="#3f2468">${cells}</g><rect x="3" y="8" width="15" height="5" rx="1" fill="#fff"/><text x="10.5" y="11.7" text-anchor="middle" font-size="3.6" font-weight="700" font-family="Arial,sans-serif" fill="#7442b0">DEMO</text></svg>`;
  }
  const choice = (id, label, list) => `<div class="fld"><label for="${id}">${label}</label><select id="${id}" name="payDetail">${list.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>`;
  const locked = (id, label, value, cls = '') => `<div class="fld${cls}"><label for="${id}">${label}</label><input id="${id}" value="${value}" readonly></div>`;
  const PANELS = {
    fpx: () => choice('payBank', 'Choose your bank', BANKS) + '<p>In this demo you won’t be sent to your bank. Never enter your banking password here.</p>',
    duitnow: () => `<div class="qr">${demoQR()}<div><p><b>Demo QR, not scannable.</b></p><p>With a real payment gateway, a DuitNow QR for the exact total would appear here.</p></div></div>`,
    bank: () => '<p><b>Demo account:</b> Example Bank, 0000 0000 0000, STREETLADY DEMO</p><p>This account doesn’t exist. Please don’t transfer any money.</p>',
    ewallet: () => choice('payWallet', 'Choose your e-wallet', WALLETS) + '<p>In this demo, no request is sent to your e-wallet.</p>',
    card: () => `<div class="form-grid">${locked('cardNo', 'Test card number', '4242 4242 4242 4242', ' span-2')}${locked('cardExp', 'Expiry', '12/34')}${locked('cardCvc', 'CVC', '123')}</div><p>These test details are filled in and locked, so nobody types a real card number here.</p>`
  };
  const payMethod = () => PAYMENTS.find(m => m.id === checkoutForm.elements.payment.value);
  const renderPanel = () => { payPanel.innerHTML = `<div class="pay-panel">${PANELS[payMethod().id]()}</div>`; };
  $('#payList').addEventListener('change', renderPanel);
  renderPanel();

  // The next number is saved, so an order ID is never used twice in this browser
  function newOrderId() {
    const n = Math.max(FIRST_ORDER_NUMBER, Number(read('nextOrder')) || 0);
    save('nextOrder', n + 1);
    return `SL-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`;
  }

  payBtn.addEventListener('click', async () => {
    if (busy || !checkDetails()) return;
    const wanted = cartItems().map(it => it.id);
    if (!wanted.length) return;
    payError.textContent = '';
    busy = true;
    payBtn.disabled = true;
    const wait = document.createElement('div');
    wait.className = 'processing';
    wait.setAttribute('role', 'status');
    wait.innerHTML = '<span class="spinner"></span>Simulating your payment…';
    checkoutDialog.appendChild(wait);
    await new Promise(done => setTimeout(done, 1500));
    wait.remove();
    payBtn.disabled = false;
    busy = false;

    // Check again: a piece may have been sold or removed in another tab meanwhile
    const now = cartItems().map(it => it.id);
    if (wanted.some(id => !now.includes(id))) {
      renderCart();
      payError.textContent = 'Your cart changed in another tab. No payment was simulated. Please check your order and try again.';
      return;
    }
    if (checkoutForm.elements.outcome.value === 'fail') {
      payError.textContent = 'Simulated payment declined. Your cart is safe, so you can try again.';
      return;
    }

    const items = wanted.map(findItem);
    const detail = checkoutForm.elements.payDetail;
    const order = {
      id: newOrderId(), date: new Date(), items, ...totals(items), region: SHIPPING[region()].label,
      payment: payMethod().label + (detail ? ', ' + detail.value : ''),
      name: field('name'), contact: `${field('phone')}, ${field('email')}`,
      address: `${field('address')}, ${field('postcode')} ${field('city')}, ${field('state')}`
    };
    save('sold', [...ids('sold'), ...wanted]);
    // Order history keeps what was bought, but never the customer's name, contact or address
    save('orders', [{
      id: order.id, date: order.date.toISOString(), simulated: true, payment: order.payment, region: order.region,
      subtotal: order.subtotal, shipping: order.shipping, total: order.total,
      items: items.map(it => ({ id: it.id, code: it.code, name: it.name, size: it.size, price: it.price }))
    }, ...orderHistory()]);
    save('cart', ids('cart').filter(id => !wanted.includes(id)));
    checkoutForm.elements.outcome.value = 'ok';
    closeCheckout(() => showReceipt(order));
    renderCart();
    if (state.avail !== 'all') render();
  });

  /* ---------- Order confirmation and receipt ---------- */
  function showReceipt(o, isNew = true) {
    const when = o.date.toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' });
    receiptBody.innerHTML = `
      <div class="success">
        ${!isNew ? '<h2 id="receiptTitle">Order receipt</h2>' : `<svg viewBox="0 0 86 86" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="43" cy="43" r="38"/><path d="M27 44l11 11 22-24"/></svg>
        <h2 id="receiptTitle">Order confirmed</h2>
        <p>Thank you, ${esc(o.name)}. Your demo payment was successful and ${o.items.length === 1 ? 'your piece is' : 'your pieces are'} now marked as sold.</p>`}
      </div>
      <div class="receipt__paper">
        <div class="receipt__id"><span>Order ID<br><b>${esc(o.id)}</b></span><span>${esc(when)}</span></div>
        <table><caption class="visually-hidden">Purchased items</caption><tbody>${o.items.map(it => `<tr><td>${esc(it.name)}<small>${esc(it.code)} · ${esc(sizeText(it.size))} · Qty 1</small></td><td>${money(it.price)}</td></tr>`).join('')}</tbody></table>
        <dl class="totals">
          <div><dt>Subtotal</dt><dd>${money(o.subtotal)}</dd></div>
          <div><dt>Shipping to ${esc(o.region)}</dt><dd>${money(o.shipping)}</dd></div>
          <div class="grand"><dt>Total payment</dt><dd>${money(o.total)}</dd></div>
        </dl>
        <p class="receipt__to"><b>Payment:</b> ${esc(o.payment)} (simulated)<br>${o.address ? `<b>Deliver to:</b> ${esc(o.name)}, ${esc(o.address)}<br><b>Contact:</b> ${esc(o.contact)}` : 'Your name, contact and address aren’t kept in the order history.'}</p>
        <p class="receipt__sim"><b>Demo receipt.</b> No money was taken and the store hasn’t received this order.</p>
      </div>
      <div class="btn-row"><button class="btn btn--dark" type="button" id="receiptClose">Continue shopping</button><button class="btn btn--line" type="button" id="receiptPrint">Print receipt</button></div>`;
    $('#receiptClose').addEventListener('click', closeReceipt);
    $('#receiptPrint').addEventListener('click', () => window.print());
    receiptDialog.showModal();
    receiptBody.classList.toggle('is-past', !isNew);
    if (isNew) celebrate();
    receiptDialog.scrollTop = 0;
  }
  function closeReceipt() {
    if (!receiptDialog.open || receiptDialog.classList.contains('is-closing')) return;
    receiptDialog.classList.add('is-closing');
    setTimeout(() => {
      receiptDialog.classList.remove('is-closing');
      receiptDialog.close();
      receiptBody.innerHTML = '';                      // don't leave personal details on the page
      cartBtn.focus({ preventScroll: true });
    }, reduceMotion.matches ? 0 : 250);
  }
  receiptDialog.addEventListener('cancel', e => { e.preventDefault(); closeReceipt(); });
  receiptDialog.addEventListener('click', e => { if (e.target === receiptDialog) closeReceipt(); });

  /* ---------- Demo order history (saved in this browser) ---------- */
  const ordersDialog = $('#ordersDialog'), resetBtn = $('#demoReset');
  function orderHistory() { const v = read('orders'); return Array.isArray(v) ? v.filter(o => o && o.id && Array.isArray(o.items)) : []; }
  function renderOrders() {
    const orders = orderHistory();
    $('#ordersList').innerHTML = orders.map(o => `<li>
      <span><b>${esc(o.id)}</b><small>${esc(new Date(o.date).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' }))}</small>
      <small>${o.items.map(it => esc(it.name)).join(', ')}</small></span>
      <span class="orders__side"><b>${money(o.total)}</b><button class="link-btn" type="button" data-order="${esc(o.id)}">View receipt<span class="visually-hidden"> ${esc(o.id)}</span></button></span></li>`).join('');
    $('#ordersEmpty').hidden = orders.length > 0;
    resetBtn.hidden = !orders.length && !ids('sold').length;
    resetBtn.textContent = 'Reset demo';
    delete resetBtn.dataset.sure;
  }
  function openOrders() { renderOrders(); ordersDialog.showModal(); ordersDialog.scrollTop = 0; }
  function closeOrders(then) {
    if (!ordersDialog.open || ordersDialog.classList.contains('is-closing')) return;
    ordersDialog.classList.add('is-closing');
    setTimeout(() => {
      ordersDialog.classList.remove('is-closing');
      ordersDialog.close();
      if (then) then();
    }, reduceMotion.matches ? 0 : 250);
  }
  $$('[data-open-orders]').forEach(b => b.addEventListener('click', () => cartDialog.open ? closeCart(openOrders) : openOrders()));
  ordersDialog.addEventListener('cancel', e => { e.preventDefault(); closeOrders(); });
  ordersDialog.addEventListener('click', e => {
    if (e.target === ordersDialog || e.target.closest('.cart__close')) { closeOrders(); return; }
    const view = e.target.closest('[data-order]');
    const o = view && orderHistory().find(x => x.id === view.dataset.order);
    if (o) closeOrders(() => showReceipt({ ...o, date: new Date(o.date) }, false));
  });
  resetBtn.addEventListener('click', () => {
    if (!resetBtn.dataset.sure) { resetBtn.dataset.sure = '1'; resetBtn.textContent = 'Tap again to delete the demo orders'; return; }
    save('orders', []);
    save('sold', []);
    render();
    renderCart();
    renderOrders();
    $('.cart__close', ordersDialog).focus();
  });

  /* =====================================================================
     ANIMATIONS AND INTERACTIVE EFFECTS
     All of these switch off when a visitor's device asks for reduced motion.
     ===================================================================== */
  const canMove = () => !reduceMotion.matches;

  // Click ripple
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.btn:not(.add-btn), .pill, .icon-btn, .pay-opt');
    if (!el || el.disabled || !canMove()) return;
    const box = el.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 2;
    const dot = document.createElement('span');
    dot.className = 'ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - box.left - size / 2}px;top:${e.clientY - box.top - size / 2}px`;
    dot.addEventListener('animationend', () => dot.remove());
    el.appendChild(dot);
  });

  // Add to Cart: the photo flies to the cart icon
  function flyToCart(btn) {
    const scope = btn.closest('[data-item]');
    const photo = scope && $('.media:not(.is-missing) img', scope);
    if (!photo || !canMove() || !photo.animate) return;
    const from = photo.getBoundingClientRect(), to = cartBtn.getBoundingClientRect();
    const w = Math.min(from.width, 150), h = w * 1.25;
    const left = from.left + (from.width - w) / 2, top = from.top + (from.height - h) / 2;
    const ghost = document.createElement('img');
    ghost.src = photo.currentSrc || photo.src;
    ghost.alt = '';
    ghost.className = 'fly';
    ghost.style.cssText = `width:${w}px;height:${h}px;left:${left}px;top:${top}px`;
    (dialog.open ? dialog : document.body).appendChild(ghost);
    const dx = to.left + to.width / 2 - left - w / 2, dy = to.top + to.height / 2 - top - h / 2;
    ghost.animate([
      { transform: 'none', opacity: .95 },
      { transform: `translate(${dx * .5}px,${dy * .5 - 50}px) scale(.55)`, opacity: .9, offset: .55 },
      { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: .3 }
    ], { duration: 700, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => ghost.remove());
  }

  // Product cards rise in, one after another, as they scroll into view
  const cardObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.filter(en => en.isIntersecting).forEach((en, i) => {
      en.target.style.setProperty('--d', Math.min(i, 7) * 60 + 'ms');
      en.target.classList.replace('is-waiting', 'is-shown');
      cardObserver.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -4% 0px' }) : null;
  function revealCards() {
    if (!cardObserver) return;
    cardObserver.disconnect();
    if (canMove()) $$('.item-card', grid).forEach(card => { card.classList.add('is-waiting'); cardObserver.observe(card); });
  }

  // Filters: the old results fade out before the new ones come in
  let filterTimer;
  function renderSmooth() {
    clearTimeout(filterTimer);
    if (!canMove()) { render(); return; }
    updateFilters();
    grid.classList.add('is-switching');
    filterTimer = setTimeout(() => { render(); grid.classList.remove('is-switching'); }, 170);
  }

  // Item details: fade out on close, and zoom into the photo
  function closeItem() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    setTimeout(() => { dialog.classList.remove('is-closing'); if (dialog.open) dialog.close(); }, canMove() ? 230 : 0);
  }
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeItem(); });
  const zoomBox = dlgImg.closest('.media');
  const zoomTo = e => {
    const box = zoomBox.getBoundingClientRect();
    dlgImg.style.transformOrigin = `${(e.clientX - box.left) / box.width * 100}% ${(e.clientY - box.top) / box.height * 100}%`;
  };
  zoomBox.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !canMove()) return;
    zoomTo(e);
    zoomBox.classList.add('is-zoomed');
  });
  zoomBox.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') zoomBox.classList.remove('is-zoomed'); });
  zoomBox.addEventListener('click', e => {                                  // tap to zoom on touch screens
    if (e.pointerType === 'mouse') return;
    zoomTo(e);
    zoomBox.classList.toggle('is-zoomed');
  });
  dialog.addEventListener('close', () => zoomBox.classList.remove('is-zoomed'));

  // Dropdown menus (Collections and Information)
  const wide = window.matchMedia('(min-width: 900px)');
  const drops = $$('.has-drop', nav);
  const setDrop = (item, open) => {
    const was = item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    $('.drop-toggle', item).setAttribute('aria-expanded', String(open));
    if (item.id !== 'collectionsItem') return;
    if (open && !was) mega.opened();
    $('#megaVeil').classList.toggle('is-on', open);
  };
  const closeDrops = except => drops.forEach(d => { if (d !== except) setDrop(d, false); });
  drops.forEach(item => {
    let timer, lastPointer = '';
    const later = (open, wait) => { clearTimeout(timer); timer = setTimeout(() => { if (open) closeDrops(item); setDrop(item, open); }, wait); };
    const byMouse = e => wide.matches && e.pointerType === 'mouse';
    $('.drop-toggle', item).addEventListener('click', () => { clearTimeout(timer); closeDrops(item); setDrop(item, !item.classList.contains('is-open')); });
    // On touch screens and in the mobile menu, tapping the name opens the submenu
    item.addEventListener('pointerdown', e => { lastPointer = e.pointerType; }, true);
    $('.nav-link', item).addEventListener('click', e => {
      if (wide.matches && lastPointer !== 'touch') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      clearTimeout(timer);
      closeDrops(item);
      setDrop(item, !item.classList.contains('is-open'));
    }, true);
    item.addEventListener('pointerenter', e => { if (byMouse(e)) later(true, item.id === 'collectionsItem' ? 160 : 90); });
    item.addEventListener('pointerleave', e => { if (byMouse(e)) later(false, item.id === 'collectionsItem' ? 420 : 180); });
    item.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !item.contains(e.relatedTarget)) setDrop(item, false); });
    item.addEventListener('click', e => { if (e.target.closest('a')) { clearTimeout(timer); setDrop(item, false); setMenu(false); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.has-drop')) closeDrops(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !wide.matches) return;
    const open = drops.find(d => d.classList.contains('is-open'));
    if (!open) return;
    const inside = open.contains(document.activeElement);
    setDrop(open, false);
    if (inside) $('.drop-toggle', open).focus();
  });

  /* ---------- Collection mega menu ----------
     The choices here are only a preview until View Products is pressed. */
  const megaBox = $('#collectionsMenu');
  const mega = (() => {
    const CHEV = '<svg class="mega__chev" viewBox="0 0 7 11" aria-hidden="true"><path d="M1 1l5 4.500-5 4.500"/></svg>';
    const picks = {};                                        // what is chosen in each main category
    const blank = () => ({ category: 'all', sizes: [], avail: 'all' });
    let main = null, subOpen = false, scope = '', filter, home, ready = false;
    const pick = () => ({ main, ...(picks[main] = picks[main] || blank()) });
    const row = id => $(`.mega__main[data-main="${id}"]`, megaBox);

    function build() {
      megaBox.innerHTML = `<div class="mega__grid"><ul class="mega__mains">${SHOP_MENU.map((m, i) => `
        <li class="mega__main" data-main="${m.id}" style="--i:${i}">
          <button class="mega__main-btn" type="button" aria-expanded="false" aria-controls="mega-${m.id}"><span>${esc(m.label)}${m.note ? ` <span class="visually-hidden">(${esc(m.note)})</span>` : ''}<small></small></span>${CHEV}</button>
          <div class="mega__subs" id="mega-${m.id}"><div class="mega__subs-in"><p class="mega__head">${esc(m.label)}${m.note ? ' · ' + esc(m.note) : ''}</p><ul>
            ${[['all', 'All ' + m.label], ...m.subs].map(([c, label], k) => `<li style="--i:${k}"><button class="mega__sub" type="button" data-cat="${c}" aria-pressed="false"><span class="mega__sub-name">${esc(label)}</span><b></b>${CHEV}</button><div class="mega__slot"><div></div></div></li>`).join('')}
          </ul></div></div>
        </li>`).join('')}
        <li class="mega__last" style="--i:${SHOP_MENU.length}"><a class="mega__all" id="megaAll" href="#shopResults"><span>View everything</span></a></li>
      </ul><div class="mega__home"><div class="mega__filter" id="megaFilter">
        <p class="mega__trail" id="megaTrail"></p>
        <div class="mega__sec" id="megaSizeSec"><button class="mega__sec-btn" type="button" aria-expanded="true" aria-controls="megaSizes">Size ${CHEV}</button><div class="mega__sec-body" id="megaSizes"><div></div></div></div>
        <div class="mega__sec"><button class="mega__sec-btn" type="button" aria-expanded="true" aria-controls="megaStock">Availability ${CHEV}</button><div class="mega__sec-body" id="megaStock"><div><div class="mega__opts" role="group" aria-label="Availability">
          ${AVAILABILITY.map(([v, label]) => `<button class="stock-chip" type="button" data-avail="${v}" aria-pressed="false">${v === 'all' ? '' : `<i class="stock-dot${v === 'sold' ? ' stock-dot--sold' : ''}" aria-hidden="true"></i>`}${label} <small></small></button>`).join('')}
        </div></div></div></div>
        <div class="mega__foot"><a class="mega__view" id="megaView" href="#shopResults">View Products <b aria-live="polite"></b></a><button class="reset-btn" id="megaReset" type="button">Reset Filters</button></div>
      </div></div></div>`;
      filter = $('#megaFilter');
      home = $('.mega__home', megaBox);
      ready = true;

      let hoverTimer;
      $$('.mega__main', megaBox).forEach(li => {
        const btn = $('.mega__main-btn', li), id = li.dataset.main;
        btn.addEventListener('click', () => {
          clearTimeout(hoverTimer);
          if (!wide.matches && main === id) main = null;
          else { main = id; subOpen = false; }
          show();
          if (!wide.matches && main) setTimeout(() => btn.scrollIntoView({ block: 'nearest', behavior: canMove() ? 'smooth' : 'auto' }), 400);
        });
        // The short wait lets the mouse cross other categories on its way
        btn.addEventListener('pointerenter', e => {
          clearTimeout(hoverTimer);
          if (wide.matches && e.pointerType === 'mouse') hoverTimer = setTimeout(() => { if (main !== id) { main = id; show(); } }, 150);
        });
        btn.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      });
      megaBox.addEventListener('click', e => {
        const b = e.target.closest('button, a');
        if (!b) return;
        const p = main && (picks[main] = picks[main] || blank());
        if (b.matches('.mega__sub')) {
          const same = p.category === b.dataset.cat, before = b.getBoundingClientRect().top;
          subOpen = !(same && subOpen);
          p.category = b.dataset.cat;
          p.sizes = p.sizes.filter(s => sizeGroups(main, p.category).some(g => g.list.includes(s)));
          show();
          if (!wide.matches) nav.scrollTop += b.getBoundingClientRect().top - before;      // keeps the tapped row under the finger
        } else if (b.matches('.size-chip')) {
          const s = b.dataset.size;
          p.sizes = p.sizes.includes(s) ? p.sizes.filter(x => x !== s) : inOrder([...p.sizes, s]);
          refresh();
        } else if (b.matches('.stock-chip')) {
          p.avail = b.dataset.avail;
          refresh();
        } else if (b.matches('.mega__sec-btn')) {
          b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
        } else if (b.id === 'megaReset') {
          Object.assign(p, { sizes: [], avail: 'all' });
          refresh();
        } else if (b.id === 'megaView') {
          Object.assign(state, DEFAULTS, pick());
          renderSmooth();
        } else if (b.id === 'megaAll') {
          clearAll();
        }
      });
      show();
    }

    // Opens the right category, and puts the filters beside it (wide screens) or under it (phones)
    function show() {
      if (!ready) return;
      if (wide.matches && !main) main = SHOP_MENU[0].id;
      $$('.mega__main', megaBox).forEach(li => {
        const on = li.dataset.main === main;
        li.classList.toggle('is-open', on);
        $('.mega__main-btn', li).setAttribute('aria-expanded', String(on));
      });
      const cat = main && pick().category;
      const slot = main && $(`[data-cat="${cat}"] + .mega__slot`, row(main));
      $$('.mega__slot', megaBox).forEach(s => { if (s !== slot || !subOpen || wide.matches) s.classList.remove('is-open'); });
      const place = wide.matches ? home : subOpen && slot ? slot.firstElementChild : null;
      if (place && filter.parentNode !== place) place.append(filter);
      if (place && !wide.matches) { void slot.offsetHeight; slot.classList.add('is-open'); }
      refresh();
    }

    function refresh() {
      if (!ready) return;
      const n = f => ITEMS.filter(it => fits(it, f)).length;
      SHOP_MENU.forEach(m => {
        const all = n({ ...DEFAULTS, main: m.id }), li = row(m.id);
        $('small', li).textContent = `${all} item${all === 1 ? '' : 's'}`;
        const now = (picks[m.id] || blank()).category;
        $$('.mega__sub', li).forEach(b => {
          const c = n({ ...DEFAULTS, main: m.id, category: b.dataset.cat });
          $('b', b).innerHTML = `${c}<span class="visually-hidden"> item${c === 1 ? '' : 's'}</span>`;
          b.classList.toggle('is-empty', !c);
          b.setAttribute('aria-pressed', String(m.id === main && b.dataset.cat === now && (wide.matches || subOpen)));
        });
      });
      if (!main) return;
      const p = { ...DEFAULTS, ...pick() }, groups = sizeGroups(main, p.category);
      $('#megaSizeSec').hidden = !groups.length;
      const next = main + p.category + JSON.stringify(groups);
      if (next !== scope) {
        scope = next;
        let i = 0;
        $('#megaSizes > div').innerHTML = groups.map(g => `<p class="mega__opts-label" ${groups.length > 1 ? '' : 'hidden'}>${esc(g.label)}</p><div class="mega__opts" role="group" aria-label="${esc(g.label)}">${g.list.map(s => `<button class="size-chip" type="button" data-size="${esc(s)}" style="--i:${i++}">${esc(s === 'TBC' ? 'To be confirmed' : s)} <small></small></button>`).join('')}</div>`).join('');
        filter.classList.remove('is-fresh');
        void filter.offsetWidth;
        filter.classList.add('is-fresh');
      }
      $$('.size-chip', filter).forEach(b => {
        const c = n({ ...p, sizes: [b.dataset.size] }), on = p.sizes.includes(b.dataset.size);
        $('small', b).innerHTML = `${c}<span class="visually-hidden"> item${c === 1 ? '' : 's'}</span>`;
        b.disabled = !c && !on;
        b.setAttribute('aria-pressed', String(on));
      });
      $$('.stock-chip', filter).forEach(b => {
        $('small', b).textContent = n({ ...p, avail: b.dataset.avail });
        b.setAttribute('aria-pressed', String(p.avail === b.dataset.avail));
      });
      const total = n(p);
      $('#megaView b').innerHTML = `${total}<span class="visually-hidden"> matching</span>`;
      $('#megaTrail').innerHTML = trail(p).map(([, t], k, a) => k === a.length - 1 ? `<b>${esc(t)}</b>` : esc(t)).join(' / ');
    }

    return {
      build, refresh, show,
      // Opening the menu shows what the shop is filtered by now
      opened() {
        if (state.main !== 'all') {
          main = state.main;
          subOpen = true;
          picks[main] = { category: state.category, sizes: [...state.sizes], avail: state.avail };
        }
        show();
      },
      reset() { Object.keys(picks).forEach(k => delete picks[k]); subOpen = false; if (!wide.matches) main = null; show(); }
    };
  })();
  wide.addEventListener('change', () => { closeDrops(); mega.show(); });

  // Condition guide opens and closes smoothly
  const guide = $('.condition-guide');
  let guideAnim = null;
  $('summary', guide).addEventListener('click', e => {
    if (!canMove() || !guide.animate) return;
    e.preventDefault();
    const opening = !guide.open || guide.classList.contains('is-folding');
    const start = guide.offsetHeight;
    if (guideAnim) guideAnim.cancel();
    guide.open = true;
    guide.classList.toggle('is-folding', !opening);
    const end = opening ? guide.offsetHeight : $('summary', guide).offsetHeight + 2;
    guide.style.overflow = 'hidden';
    guideAnim = guide.animate({ height: [start + 'px', end + 'px'] }, { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' });
    guideAnim.onfinish = () => { if (!opening) guide.open = false; guide.classList.remove('is-folding'); guide.style.overflow = ''; guideAnim = null; };
  });

  // Checkout success: a small burst in the Streetlady colours
  function celebrate() {
    const mark = $('.success', receiptBody);
    if (!mark || !canMove()) return;
    const burst = document.createElement('div');
    burst.className = 'burst';
    burst.setAttribute('aria-hidden', 'true');
    burst.innerHTML = Array.from({ length: 14 }, (_, i) => {
      const angle = i / 14 * Math.PI * 2, far = i % 2 ? 78 : 104;
      return `<i style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far)}px;--r:${i * 47}deg"></i>`;
    }).join('');
    mark.appendChild(burst);
    setTimeout(() => burst.remove(), 1900);
  }

  /* =====================================================================
     INFORMATION: Payment Options, Shipping Rate, Work With Us
     ===================================================================== */
  $('#payMethods').innerHTML = PAYMENTS.map(m => `<li><b>${esc(m.label)}:</b> ${esc(m.info)}</li>`).join('');
  $('#rateGrid').innerHTML = Object.values(SHIPPING).map(r => `<article class="info-box"><h3>${esc(r.label)}</h3>
    <p class="rate">${money(r.base)}</p>
    <p>For up to ${INCLUDED_ITEMS} pieces, then ${money(r.extra)} for each extra piece.</p>
    <p><b>Estimated delivery:</b> ${esc(r.days)}</p></article>`).join('');

  const tabs = $$('.info-tabs [role="tab"]');
  const panelOf = tab => document.getElementById(tab.getAttribute('aria-controls'));
  function showTab(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panelOf(t).hidden = !on;
    });
  }
  const tabFor = hash => tabs.find(t => '#' + t.getAttribute('aria-controls') === hash);
  showTab(tabs[0]);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t));
    t.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      showTab(next);
      next.focus();
    });
  });
  // Any link to #payment-options, #shipping-rate or #work-with-us opens that tab first
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    const tab = a && tabFor(a.getAttribute('href'));
    if (!tab) return;
    e.preventDefault();
    showTab(tab);
    history.pushState(null, '', a.getAttribute('href'));
    panelOf(tab).scrollIntoView();
  });
  const openFromAddress = () => { const tab = tabFor(location.hash); if (tab) { showTab(tab); panelOf(tab).scrollIntoView(); } };
  window.addEventListener('popstate', openFromAddress);
  window.addEventListener('hashchange', openFromAddress);
  openFromAddress();

  // Enquiry form: prepares a WhatsApp message, nothing is sent from the website itself
  const enquiryForm = $('#enquiryForm'), enquiryDone = $('#enquiryDone');
  const ENQUIRY_RULES = {
    name: RULES.name,
    email: RULES.email,
    topic: [v => v !== '', 'Please choose a topic.'],
    message: [v => v.length >= 10, 'Please tell us a little more (at least 10 characters).']
  };
  function checkEnquiry(name) {
    const el = enquiryForm.elements[name];
    const ok = ENQUIRY_RULES[name][0](el.value.trim());
    $('#' + el.id + 'Err').textContent = ok ? '' : ENQUIRY_RULES[name][1];
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  enquiryForm.addEventListener('input', e => {
    enquiryDone.innerHTML = '';                        // the prepared message is out of date after an edit
    if (e.target.hasAttribute('aria-invalid')) checkEnquiry(e.target.name);
  });
  enquiryForm.addEventListener('submit', e => {
    e.preventDefault();
    const bad = Object.keys(ENQUIRY_RULES).filter(name => !checkEnquiry(name));
    if (bad.length) { enquiryForm.elements[bad[0]].focus(); return; }
    const v = name => enquiryForm.elements[name].value.trim();
    const text = ["Hi Streetlady, I'd like to work with you.", '', `Topic: ${v('topic')}`, `Name: ${v('name')}`, `Email: ${v('email')}`,
      ...(v('link') ? [`Instagram / website: ${v('link')}`] : []), '', v('message')].join('\n');
    enquiryDone.innerHTML = `<div class="enquiry-ready"><b>Your message is ready.</b> It hasn’t been sent yet. Open WhatsApp and press send there.<br>
      <a class="btn btn--dark" href="${WA + encodeURIComponent(text)}" target="_blank" rel="noopener">Open WhatsApp<span class="visually-hidden"> (opens in a new tab)</span></a></div>`;
    $('a', enquiryDone).focus();
  });

  /* ---------- Floating WhatsApp button (mobile) appears after the hero ---------- */
  const waFloat = $('#waFloat');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      waFloat.classList.toggle('is-visible', !entry.isIntersecting);
    }).observe(hero);
  } else {
    waFloat.classList.add('is-visible');
  }

  /* ---------- Scroll reveal ---------- */
  const reveals = $$('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach(el => el.classList.add('is-in'));
  } else {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); obs.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(el => revealObserver.observe(el));
  }

  /* ---------- Promotions banner: copies of the text keep the loop free of gaps on any screen ---------- */
  const band = $('#promoMarquee .marquee__band');
  if (band) {
    const first = $('.marquee__set', band);
    const fillBand = () => {
      const w = first.getBoundingClientRect().width;
      if (!w) return;
      const need = Math.ceil(band.clientWidth / w) + 1;
      while (band.children.length < need) {
        const copy = first.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        band.append(copy);
        // Keep every copy exactly in step with the first
        const [a] = first.getAnimations ? first.getAnimations() : [], [b] = copy.getAnimations ? copy.getAnimations() : [];
        if (a && b) {
          if (a.playState === 'running' && a.startTime !== null) b.startTime = a.startTime;
          else if (a.currentTime !== null) b.currentTime = a.currentTime;
        }
      }
    };
    band.style.setProperty('--loop', Math.round(first.getBoundingClientRect().width / 48) + 's');   // about 48 pixels a second
    fillBand();
    window.addEventListener('resize', fillBand);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fillBand);
    // Slides into view as soon as part of it reaches the screen
    const box = $('#promoMarquee');
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      new IntersectionObserver((entries, obs) => {
        if (entries.some(en => en.isIntersecting)) { box.classList.add('is-in'); obs.disconnect(); }
      }, { threshold: 0.35 }).observe(box);
    } else box.classList.add('is-in');
  }

  /* ---------- "A little style inspiration" ---------- */
  // Slide 1: the pieces that turn, in the same order as their pictures in index.html. Change their details here.
  const SPIN_ITEMS = [
    {
      name: 'Coral Ribbed Knit Sweater',
      price: 25,                                           // RM
      sizes: ['L'],                                        // for example ['M', 'L']
      colours: [{ name: 'Coral pink', hex: '#ee7576' }],
      widths: [658, 298, 668, 259],                        // how wide it is in its front, left, back and right photos
      note: 'Sample price and size. We’ll confirm both on WhatsApp before you pay.'   // use '' once the details above are real
    },
    {
      name: 'White Wide-Leg Drawstring Trousers',
      price: 28,
      sizes: ['L'],
      colours: [{ name: 'White', hex: '#f4f2f3' }],
      widths: [530, 317, 560, 490],
      note: 'Sample price and size. We’ll confirm both on WhatsApp before you pay.'
    }
  ];
  const spinSlide = $('.slide--spin'), spin = $('#spin');
  if (spin) {
    const card = $('#spinCard'), hint = $('#spinHint'), openers = [spin, $('#spinOpen')];
    const stages = $$('.spin__stage', spin), picks = $$('.spin-pick__btn', spinSlide);
    let item = SPIN_ITEMS[0], views = $$('.spin__view', stages[0]);      // the piece on show and its front, left, back and right photos
    const NAMES = ['Front', 'Left side', 'Back', 'Right side'];
    let turn = 0, frame = 0, used = false;                  // turn: 1 is a quarter of the way round
    const wrap = n => ((n % 4) + 4) % 4;
    const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    // Between two photos both are drawn at the width the real piece would have at that angle, then one melts into the other
    function draw() {
      const i = Math.floor(turn), t = turn - i, a = wrap(i), b = wrap(i + 1), q = t * Math.PI / 2;
      const WIDTH = item.widths, w = Math.hypot(WIDTH[a] * Math.cos(q), WIDTH[b] * Math.sin(q));
      views.forEach((v, k) => {
        if (k === a) { v.style.opacity = 1 - ease(.42, .6, t); v.style.transform = `rotateY(${-t * 22}deg) scaleX(${w / WIDTH[a]})`; v.style.zIndex = 1; }
        else if (k === b && t) { v.style.opacity = ease(.36, .54, t); v.style.transform = `rotateY(${(1 - t) * 22}deg) scaleX(${w / WIDTH[b]})`; v.style.zIndex = 2; }
        else v.style.opacity = 0;
      });
    }
    function label() {
      const view = NAMES[wrap(Math.round(turn))];
      spin.setAttribute('aria-label', `${item.name}, ${view.toLowerCase()} view. Press Enter for price and sizes, or the left and right arrow keys to turn it.`);
      if (used) $('span', hint).textContent = view;
    }
    function turnTo(target, time) {
      cancelAnimationFrame(frame);
      const from = turn, began = performance.now();
      if (reduceMotion.matches) time = 0;
      const step = now => {
        const p = time ? Math.min(1, Math.max(0, now - began) / time) : 1;
        turn = from + (target - from) * (time > 2000 ? ease(0, 1, p) : 1 - Math.pow(1 - p, 3));
        if (p === 1) turn = wrap(target);
        draw();
        if (p < 1) frame = requestAnimationFrame(step); else label();
      };
      step(began);
    }

    let grab = null;
    spin.addEventListener('pointerdown', e => {
      if (e.button) return;
      cancelAnimationFrame(frame);
      grab = { id: e.pointerId, x: e.clientX, turn, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
    });
    spin.addEventListener('pointermove', e => {
      if (!grab || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.x;
      if (!grab.moved && Math.abs(dx) < 6) return;
      if (!grab.moved) { grab.moved = true; used = true; spin.setPointerCapture(e.pointerId); spin.classList.add('is-dragging'); }
      const dt = e.timeStamp - grab.lastT;
      if (dt > 0) grab.speed = .6 * grab.speed + .4 * (e.clientX - grab.lastX) / dt;
      grab.lastX = e.clientX; grab.lastT = e.timeStamp;
      turn = grab.turn - dx / 170;                          // 170 pixels is a quarter turn
      draw();
      label();
    });
    let dragged = false;
    const release = e => {
      if (!grab || e.pointerId !== grab.id) return;
      const speed = e.timeStamp - grab.lastT > 90 ? 0 : grab.speed;
      dragged = grab.moved;
      grab = null;
      spin.classList.remove('is-dragging');
      turnTo(Math.round(turn - Math.max(-1.2, Math.min(1.2, speed * .9))), 650);      // glides on to the nearest view
    };
    spin.addEventListener('pointerup', release);
    spin.addEventListener('pointercancel', release);
    ['touchstart', 'touchend'].forEach(type => spin.addEventListener(type, e => e.stopPropagation(), { passive: true }));   // a swipe here turns the piece, not the slide

    const pickSize = b => $$('.spin-size', card).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const waLink = () => {
      const size = ($('.spin-size[aria-pressed="true"]', card) || {}).textContent;
      return 'https://wa.me/60102577252?text=' + encodeURIComponent(`Hi Streetlady, I'd like to buy the ${item.name} (${item.colours.map(c => c.name.toLowerCase()).join(' / ')}${size ? ', size ' + size : ''}) shown at ${money(item.price)}. Is it still available?`);
    };
    const fillCard = () => {
      card.innerHTML = `<button class="spin-card__close" type="button" aria-label="Close details">×</button>
      <p class="eyebrow">Featured piece</p><h4 id="spinName">${esc(item.name)}</h4>
      <p class="spin-card__price">${money(item.price)}</p>
      <dl><dt>Size</dt><dd>${item.sizes.map((s, i) => `<button class="spin-size" type="button" aria-pressed="${!i}">${esc(s)}</button>`).join('')}</dd>
      <dt>Colour</dt><dd>${item.colours.map(c => `<span class="spin-colour"><i style="background:${esc(c.hex)}"></i>${esc(c.name)}</span>`).join('')}</dd></dl>
      <a class="btn btn--dark" id="spinBuy" target="_blank" rel="noopener">Purchase Now<span class="visually-hidden"> on WhatsApp</span></a>
      ${item.note ? `<p class="spin-card__note">${esc(item.note)}</p>` : ''}`;
      $('#spinBuy').href = waLink();
    };
    fillCard();
    // Small pictures: choose which piece is on show
    const showPiece = n => {
      if (item === SPIN_ITEMS[n]) return;
      cancelAnimationFrame(frame);
      used = true;
      item = SPIN_ITEMS[n];
      views = $$('.spin__view', stages[n]);
      turn = 0;
      stages.forEach((st, k) => st.classList.toggle('is-current', k === n));
      picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === n)));
      draw();
      label();
      fillCard();
    };
    picks.forEach((b, n) => {
      b.setAttribute('aria-label', 'Show ' + SPIN_ITEMS[n].name);
      b.addEventListener('click', () => showPiece(n));
    });
    let opener = null;
    function showCard(open, from) {
      if (card.hidden === !open) return;
      card.hidden = !open;
      spinSlide.classList.toggle('is-open', open);
      openers.forEach(o => o.setAttribute('aria-expanded', String(open)));
      if (open) { opener = from; card.scrollTop = 0; $('.spin-card__close', card).focus({ preventScroll: true }); }
      else if (opener && spinSlide.classList.contains('is-active')) opener.focus({ preventScroll: true });
    }
    card.addEventListener('click', e => {
      if (e.target.closest('.spin-card__close')) { showCard(false); return; }
      const size = e.target.closest('.spin-size');
      if (size) { pickSize(size); $('#spinBuy').href = waLink(); }
    });
    spinSlide.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) { e.stopPropagation(); showCard(false); } });
    spin.addEventListener('click', () => { if (dragged) { dragged = false; return; } used = true; label(); showCard(card.hidden, spin); });
    $('#spinOpen').addEventListener('click', e => showCard(true, e.currentTarget));
    spin.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showCard(card.hidden, spin); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); used = true; turnTo(Math.round(turn) + (e.key === 'ArrowLeft' ? 1 : -1), 650); }
    });
    slider.addEventListener('slidechange', () => { if (!spinSlide.classList.contains('is-active')) showCard(false); });
    draw();
    label();
    // One slow turn the first time it is seen, to show that it moves
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const seen = new IntersectionObserver(entries => {
        if (!entries.some(en => en.isIntersecting)) return;
        seen.disconnect();
        if (!used && !grab && card.hidden && spinSlide.classList.contains('is-active')) Promise.all(views.map(v => v.decode().catch(() => {}))).then(() => { if (!used && !grab) turnTo(4, 5200); });
      }, { threshold: .6 });
      seen.observe(spin);
    }
  }

  // Slide 1: the model video plays by itself while its slide is showing and on screen
  const look = $('#look');
  if (look) {
    const video = $('#lookVideo');
    let wants = !reduceMotion.matches, onScreen = false;
    const refresh = () => {
      if (wants && onScreen && !document.hidden && spinSlide.classList.contains('is-active')) {
        if (video.paused) video.play().catch(err => { if (err.name === 'NotAllowedError') { wants = false; refresh(); } });
      } else video.pause();
      look.setAttribute('aria-label', wants ? 'Pause the model video' : 'Play the model video');
    };
    video.muted = true;
    look.addEventListener('click', () => { wants = !wants; refresh(); });
    slider.addEventListener('slidechange', refresh);
    document.addEventListener('visibilitychange', refresh);
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; refresh(); }, { threshold: .15 }).observe(slider);
    else onScreen = true;
    refresh();
  }

  // Slide 2: the film plays, with its sound, only while its slide is showing and on screen.
  // Slides change by tap, swipe or key, and browsers allow sound after that. If one still refuses, the film plays silently.
  const film = $('#styleFilm');
  if (film) {
    const toggle = $('#filmToggle'), sound = $('#filmSound'), filmSlide = film.closest('.slide');
    let wants = !reduceMotion.matches, wantsSound = true, onScreen = false;      // wantsSound changes only when the visitor presses the sound button
    const start = () => film.play().catch(err => {
      if (err.name !== 'NotAllowedError') return;
      if (!film.muted) { film.muted = true; showSound(); return start(); }
      wants = false;
      refresh();
    });
    const showSound = () => {
      $('.slide__chip-label', sound).textContent = film.muted ? 'Sound on' : 'Sound off';
      sound.setAttribute('aria-label', film.muted ? 'Turn film sound on' : 'Turn film sound off');
    };
    const refresh = () => {
      if (wants && onScreen && !document.hidden && filmSlide.classList.contains('is-active')) {
        if (film.paused) {
          film.muted = !wantsSound;
          if (wantsSound && heroVideo && !heroVideo.paused && !heroVideo.muted) $('#soundToggle').click();      // never two sounds at once
          start();
        }
      } else {
        film.pause();
        film.muted = true;
      }
      showSound();
      $('.slide__chip-label', toggle).textContent = wants ? 'Pause film' : 'Play film';
      $('[aria-hidden]', toggle).textContent = wants ? '❚❚' : '▶';
    };
    film.muted = true;
    toggle.addEventListener('click', () => { wants = !wants; refresh(); });
    sound.addEventListener('click', () => {
      wantsSound = film.muted;
      film.muted = !wantsSound;
      if (wantsSound) wants = true;                              // turning the sound on also plays a paused film
      if (wantsSound && heroVideo && !heroVideo.paused && !heroVideo.muted) $('#soundToggle').click();
      refresh();
    });
    film.addEventListener('error', () => { toggle.hidden = sound.hidden = true; });
    slider.addEventListener('slidechange', refresh);
    document.addEventListener('visibilitychange', refresh);
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; refresh(); }, { threshold: .15 }).observe(slider);
    else onScreen = true;
    refresh();
  }

  // Slide 3: names, prices and sold status come from the product list
  const pieces = $$('.edit-piece');
  loadProducts().then(() => {
    const refresh = () => pieces.forEach(b => {
      const it = findItem(b.dataset.piece);
      b.hidden = !it;
      if (!it) return;
      $('.edit-piece__text', b).innerHTML = `<span>${esc(it.name)}</span><b>${isSold(it) ? 'Sold' : money(it.price)}</b>`;
      b.classList.toggle('is-sold', isSold(it));
      $('img', b).alt = '';
    });
    refresh();
    slider.addEventListener('slidechange', refresh);
    document.addEventListener('close', refresh, true);        // after a checkout or reset window closes
    pieces.forEach(b => b.addEventListener('click', () => { if (findItem(b.dataset.piece)) openItem(b.dataset.piece); }));
  }).catch(() => {});

  /* ---------- Gallery, frame 2: the reviews open larger ---------- */
  const reviews = $('#reviewsDialog');
  if (reviews) {
    $('#reviewsOpen').addEventListener('click', () => reviews.showModal());
    reviews.addEventListener('click', e => { if (e.target === reviews || e.target.closest('.dialog-close')) reviews.close(); });
  }

  /* ---------- Gallery, frame 1: the shop tour plays only while it is on screen ---------- */
  const tour = $('#shopTour');
  if (tour) {
    const toggle = $('#tourToggle');
    let wants = !reduceMotion.matches, onScreen = false;
    const refresh = () => {
      if (wants && onScreen && !document.hidden) {
        if (tour.paused) tour.play().catch(err => { if (err.name === 'NotAllowedError') { wants = false; refresh(); } });
      } else tour.pause();
      toggle.setAttribute('aria-label', wants ? 'Pause the shop video' : 'Play the shop video');
      $('span', toggle).textContent = wants ? '❚❚' : '▶';
    };
    tour.muted = true;
    toggle.addEventListener('click', () => { wants = !wants; refresh(); });
    tour.addEventListener('error', () => { toggle.hidden = true; });
    document.addEventListener('visibilitychange', refresh);
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; refresh(); }, { threshold: .15 }).observe(tour);
    else onScreen = true;
    refresh();
  }

  /* ---------- Contact form ----------
     The site has no mail server, so the message is written out in WhatsApp and the visitor presses send there.
     Nothing typed here is stored. */
  const touchForm = $('#touchForm');
  if (touchForm) {
    const done = $('#touchDone');
    const value = name => touchForm.elements[name].value.trim();
    const CHECKS = {
      name:    [v => v.length >= 2, 'Please enter your full name.'],
      email:   [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Please enter an email address like name@example.com.'],
      phone:   [v => v === '' || (/^[+\d\s()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, ''))), 'Please check this number, or leave it empty.'],
      subject: [v => v !== '', 'Please choose a subject.'],
      message: [v => v.length >= 5, 'Please write your message.']
    };
    const check = name => {
      const el = touchForm.elements[name], ok = CHECKS[name][0](value(name));
      $('#' + el.id + 'Err').textContent = ok ? '' : CHECKS[name][1];
      el.setAttribute('aria-invalid', String(!ok));
      return ok;
    };
    touchForm.addEventListener('input', e => {
      done.textContent = '';
      if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name);
    });
    touchForm.addEventListener('submit', e => {
      e.preventDefault();
      done.textContent = '';
      const bad = Object.keys(CHECKS).filter(name => !check(name));
      if (bad.length) { touchForm.elements[bad[0]].focus(); return; }
      const lines = ['Hi Streetlady, I have a message from your website.', '', `Subject: ${value('subject')}`, `Name: ${value('name')}`, `Email: ${value('email')}`];
      if (value('phone')) lines.push(`Phone: ${value('phone')}`);
      const link = WA + encodeURIComponent([...lines, '', value('message')].join('\n'));
      window.open(link, '_blank', 'noopener');
      done.innerHTML = `<b>One last step: press send in WhatsApp.</b> Your message reaches us only after you send it there. <a href="${esc(link)}" target="_blank" rel="noopener">Open WhatsApp again</a>`;
      done.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
    // The floating WhatsApp button steps aside so it never covers the form
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => $('#waFloat').classList.toggle('is-away', entries[entries.length - 1].isIntersecting), { rootMargin: '0px 0px -10% 0px' }).observe(touchForm);
  }

  /* ---------- Footer year ---------- */
  $('#year').textContent = new Date().getFullYear();
})();
