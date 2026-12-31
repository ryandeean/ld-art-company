// LD Art Company: the "Our artists" page, rendered from data/site.json.
// Each artist can list achievements, for example:
//   { "type": "prize", "level": "National", "text": "Winner, Example Prize 2026" }
//   { "type": "scholarship", "text": "Art scholar, Example School" }
// Only add prizes and scholarships the artist really holds.
(async function () {
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  let site;
  try {
    site = await (await fetch('data/site.json', { cache: 'no-cache' })).json();
  } catch (e) {
    $('artist-list').textContent = 'The artists could not be loaded. Please refresh the page.';
    return;
  }
  if (site.sampleContent) $('sample-banner').hidden = false;
  const link = $('submit-link');
  if (site.contactEmail) {
    link.href = 'mailto:' + site.contactEmail + '?subject=' + encodeURIComponent('A young artist for LD Art Company');
  } else {
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    link.textContent = 'Contact details coming soon';
  }

  const categories = site.categories || {};
  const list = $('artist-list');
  for (const a of site.artists) {
    const works = site.artworks.filter((w) => w.artist === a.id);
    const box = el('article', 'artist');
    box.append(el('h3', null, a.name), el('p', 'eyebrow', a.area || 'West London'));

    const badges = el('ul', 'badges');
    for (const x of a.achievements || []) {
      const label = x.type === 'scholarship' ? 'Scholarship' : (x.level ? x.level + ' prize' : 'Prize');
      badges.append(el('li', x.type === 'scholarship' ? 'scholarship' : 'prize', label + ': ' + x.text));
    }
    if (!badges.children.length && site.sampleContent) {
      badges.append(el('li', 'placeholder', 'Prizes and scholarships will be listed here'));
    }
    if (badges.children.length) box.append(badges);

    box.append(el('p', null, a.bio));
    const forms = [...new Set(works.map((w) => categories[w.category]).filter(Boolean))];
    if (forms.length) box.append(el('p', 'meta', 'Works in: ' + forms.join(', ')));
    if (works.length) {
      const go = el('a', 'link', 'View ' + works.length + (works.length === 1 ? ' work' : ' works'));
      go.href = 'index.html?artist=' + encodeURIComponent(a.id) + '#gallery';
      box.append(go);
    }
    list.append(box);
  }
  if (!site.artists.length) list.append(el('p', 'meta', 'Our first artists will be announced soon.'));
})();
