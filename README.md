# LD Art Company

Website for LD Art Company: original art by young West London artists.

It is a plain static site (HTML, CSS and a little JavaScript) with no build step, so it can be hosted for free on GitHub Pages, Cloudflare Pages or Netlify.

## Updating the content

Everything shown in the gallery comes from `data/site.json`.

- **Add an artist**: add an entry to `artists` with a unique `id`, `name`, `area` and `bio`.
- **Add an artwork**: put the photo in `assets/art/`, then add an entry to `artworks` with the `title`, the artist's `id`, `medium`, `size`, `year`, `price` (in pounds) and `image` path.
- **Take payment**: create a Stripe Payment Link for the piece (limit it to one sale) and paste it into that artwork's `buyUrl`.
- **Mark as sold**: set `"sold": true`.
- **Contact details**: set `contactEmail` and `instagram` at the top of the file.
- **Go live**: set `"sampleContent": false` to remove the preview banner once real artworks are in.

## Before taking orders

`legal.html` holds draft terms of sale, delivery and returns, and privacy wording. The items in square brackets need filling in and the whole page needs reviewing.

## Previewing locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
