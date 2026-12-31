// LD Art Company: the request form.
// Sends the request and any photos to Supabase using the public key set in
// data/site.json. Visitors can only add requests; they cannot read any back.
(async function () {
  const $ = (id) => document.getElementById(id);
  const MAX_PHOTOS = 4;
  const MAX_BYTES = 5 * 1024 * 1024;
  const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

  const form = $('request-form');
  const submit = $('f-submit');
  const error = $('form-error');
  const photos = $('f-photos');

  let site = {};
  try {
    site = await (await fetch('data/site.json', { cache: 'no-cache' })).json();
  } catch (e) {
    /* handled below: the form stays switched off */
  }

  for (const a of site.artists || []) {
    const o = document.createElement('option');
    o.value = a.name;
    o.textContent = a.name;
    $('f-artist').append(o);
  }

  const sb = site.supabase || {};
  const base = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(sb.url || '') ? sb.url : '';
  const key = sb.anonKey || '';
  if (!base || !key) {
    $('form-off').hidden = false;
    submit.disabled = true;
    submit.setAttribute('aria-disabled', 'true');
    return;
  }
  // Older keys are JWTs and also go in the Authorization header; newer
  // "sb_publishable_" keys are sent as the apikey header only.
  const headers = (extra) =>
    Object.assign({ apikey: key }, key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + key }, extra);

  function fail(message, field) {
    error.textContent = message;
    error.hidden = false;
    if (field) field.focus();
  }

  function checkPhotos() {
    const files = Array.from(photos.files);
    const list = $('photo-list');
    list.replaceChildren();
    for (const f of files) {
      const li = document.createElement('li');
      li.textContent = f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)';
      list.append(li);
    }
    if (files.length > MAX_PHOTOS) return 'Please choose up to ' + MAX_PHOTOS + ' photos.';
    for (const f of files) {
      if (!TYPES[f.type]) return f.name + ' is not a JPG, PNG or WebP image.';
      if (f.size > MAX_BYTES) return f.name + ' is larger than 5 MB.';
    }
    return '';
  }
  photos.addEventListener('change', () => {
    const problem = checkPhotos();
    error.hidden = !problem;
    error.textContent = problem;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    const data = new FormData(form);
    if (data.get('website')) return; // filled in by bots only

    const name = String(data.get('name')).trim();
    const email = String(data.get('email')).trim();
    const description = String(data.get('description')).trim();
    if (!name) return fail('Please enter your name.', $('f-name'));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please enter a valid email address.', $('f-email'));
    if (!description) return fail('Please describe what you would like made.', $('f-desc'));
    const problem = checkPhotos();
    if (problem) return fail(problem, photos);
    if (!$('f-consent').checked) return fail('Please tick the box to confirm before sending.', $('f-consent'));

    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      const id = crypto.randomUUID();
      const paths = [];
      const files = Array.from(photos.files);
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const path = id + '/' + (i + 1) + '.' + TYPES[f.type];
        const up = await fetch(base + '/storage/v1/object/request-photos/' + path, {
          method: 'POST',
          headers: headers({ 'Content-Type': f.type }),
          body: f,
        });
        if (!up.ok) throw new Error('upload ' + up.status);
        paths.push(path);
      }
      const res = await fetch(base + '/rest/v1/requests', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({
          id,
          name,
          email,
          description: description + '\n\nAI preview: ' + ($('f-ai').checked ? 'yes' : 'no, do not use AI'),
          style: data.get('style') || null,
          size: String(data.get('size')).trim() || null,
          budget: data.get('budget') || null,
          preferred_artist: data.get('preferred_artist') || null,
          photo_paths: paths,
        }),
      });
      if (!res.ok) throw new Error('save ' + res.status);
      form.hidden = true;
      $('form-done').hidden = false;
      $('form-done').focus();
    } catch (err) {
      console.error(err);
      submit.disabled = false;
      submit.textContent = 'Send request';
      fail('Sorry, your request could not be sent. Please check your connection and try again.');
    }
  });
})();
