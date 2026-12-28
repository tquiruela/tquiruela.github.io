# Tom Louise Quiruela - Portfolio

Personal portfolio site: IT operations, Shopify development and reporting.

Live: https://tquiruela.github.io

## How it is built

A hand-built static site served by GitHub Pages from the `docs/` folder on `main`. No build step.

- `docs/index.html` - page markup and inline styles
- `docs/work-cards.css`, `docs/work-cards.js` - Selected work tiles, project sheet, home preview strip and mobile layout
- `docs/credentials.js`, `docs/counters.js`, `docs/motion.js`, `docs/pointer-fx.js` - certifications view, counters and effects
- `docs/case/` - case study pages
- `docs/coffee/` - tip page
- `docs/404.html`, `docs/sitemap.xml`, `docs/robots.txt` - not-found page and search engine files

## Store screenshots

`.github/workflows/screenshots.yml` runs every Monday, or by hand from the Actions tab.

- `shots.py` takes the MUA Supply and Nail Supply Online previews
- `small.py` makes the light copies in `docs/img/s/` used by the tiles and the home strip

Layouts are tested on phones and desktop, portrait and landscape.

## License

MIT
