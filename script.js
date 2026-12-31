// LD Art Company: renders the gallery from data/site.json.
// To add or change artworks, edit data/site.json. No build step is needed.
(async function () {
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const gbp = (n) => '£' + Number(n).toLocaleString('en-GB');
  const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '');

  $('year').textContent = new Date().getFullYear();

  let site;
  try {
    site = await (await fetch('data/site.json', { cache: 'no-cache' })).json();
  } catch (e) {
    $('grid').textContent = 'The gallery could not be loaded. Please refresh the page.';
    return;
  }

  const artists = Object.fromEntries(site.artists.map((a) => [a.id, a]));
  const mail = (subject) =>
    site.contactEmail ? 'mailto:' + site.contactEmail + '?subject=' + encodeURIComponent(subject) : '';

  if (site.sampleContent) $('sample-banner').hidden = false;
  if (site.contactEmail) {
    $('contact-link').hidden = false;
    $('contact-link').href = mail('Enquiry');
    $('submit-link').href = mail('I would like to be represented');
  } else {
    $('submit-link').setAttribute('aria-disabled', 'true');
    $('submit-link').textContent = 'Contact details coming soon';
  }
  const insta = safeUrl(site.instagram);
  if (insta) {
    $('instagram-link').hidden = false;
    $('instagram-link').href = insta;
  }

  // Gallery, filtered by art form and by artist
  const params = new URLSearchParams(location.search);
  const state = {
    category: 'all',
    artist: artists[params.get('artist')] ? params.get('artist') : 'all',
  };
  const categories = site.categories || {};
  const grid = $('grid');
  function renderGrid() {
    grid.replaceChildren();
    const works = site.artworks.filter(
      (w) =>
        (state.category === 'all' || w.category === state.category) &&
        (state.artist === 'all' || w.artist === state.artist)
    );
    for (const w of works) {
      const artist = artists[w.artist] || { name: 'Unknown artist' };
      const card = el('button', 'card' + (w.sold ? ' is-sold' : ''));
      card.type = 'button';
      const frame = el('div', 'frame');
      const img = el('img');
      img.src = w.image;
      img.alt = w.title + ' by ' + artist.name + ', ' + w.medium;
      img.loading = 'lazy';
      frame.append(img);
      if (w.sold) frame.append(el('span', 'tag', 'Sold'));
      const info = el('div', 'card-info');
      const left = el('div');
      left.append(el('div', 'card-title', w.title), el('div', 'card-artist', artist.name + ' · ' + w.medium));
      info.append(left, el('div', 'card-price', w.sold ? 'Sold' : gbp(w.price)));
      card.append(frame, info);
      card.addEventListener('click', () => openDetail(w));
      grid.append(card);
    }
    if (!works.length) grid.append(el('p', 'meta', 'No artworks match those filters yet.'));
  }

  function chipRow(label, key, opts) {
    const row = el('div', 'filter-row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Filter by ' + label.toLowerCase());
    row.append(el('span', 'filter-label', label));
    for (const o of opts) {
      const b = el('button', 'chip', o.name);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state[key] === o.id));
      b.addEventListener('click', () => {
        state[key] = o.id;
        renderFilters();
        renderGrid();
      });
      row.append(b);
    }
    return row;
  }
  const filters = $('filters');
  function renderFilters() {
    const all = [{ id: 'all', name: 'All' }];
    const cats = Object.keys(categories)
      .filter((c) => site.artworks.some((w) => w.category === c))
      .map((c) => ({ id: c, name: categories[c] }));
    const people = site.artists.filter((a) => site.artworks.some((w) => w.artist === a.id));
    filters.replaceChildren(
      chipRow('Art form', 'category', all.concat(cats)),
      chipRow('Artist', 'artist', all.concat(people))
    );
  }

  // Artists
  const list = $('artist-list');
  for (const a of site.artists) {
    const box = el('article', 'artist');
    box.append(el('h3', null, a.name), el('p', 'eyebrow', a.area || 'West London'), el('p', null, a.bio));
    const count = site.artworks.filter((w) => w.artist === a.id).length;
    if (count) {
      const b = el('button', 'link', 'View ' + count + (count === 1 ? ' work' : ' works'));
      b.type = 'button';
      b.addEventListener('click', () => {
        state.artist = a.id;
        state.category = 'all';
        renderFilters();
        renderGrid();
        $('gallery').scrollIntoView();
      });
      box.append(b);
    }
    list.append(box);
  }

  // Detail dialog
  const dialog = $('detail');
  function openDetail(w) {
    const artist = artists[w.artist] || { name: 'Unknown artist' };
    $('d-img').src = w.image;
    $('d-img').alt = w.title + ' by ' + artist.name;
    $('d-artist').textContent = artist.name;
    $('d-title').textContent = w.title;
    $('d-meta').textContent = [w.medium, w.size, w.year].filter(Boolean).join(' · ');
    $('d-desc').textContent = w.description || '';
    $('d-price').textContent = w.sold ? 'Sold' : gbp(w.price);
    const buy = $('d-buy');
    const note = $('d-note');
    const url = safeUrl(w.buyUrl);
    buy.removeAttribute('aria-disabled');
    buy.removeAttribute('target');
    if (w.sold) {
      buy.textContent = 'Sold';
      buy.removeAttribute('href');
      buy.setAttribute('aria-disabled', 'true');
      note.textContent = 'This piece has found a home.';
    } else if (url) {
      buy.textContent = 'Buy now';
      buy.href = url;
      buy.target = '_blank';
      note.textContent = 'Secure card payment through Stripe. Original, one of a kind.';
    } else if (site.contactEmail) {
      buy.textContent = 'Enquire to buy';
      buy.href = mail('Enquiry: ' + w.title);
      note.textContent = 'Email us and we will arrange payment and delivery.';
    } else {
      buy.textContent = 'Available soon';
      buy.removeAttribute('href');
      buy.setAttribute('aria-disabled', 'true');
      note.textContent = 'Online checkout is being set up.';
    }
    dialog.showModal();
  }
  $('d-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  renderFilters();
  renderGrid();
})();
