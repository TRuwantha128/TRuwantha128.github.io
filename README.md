# tharinduruwantha.me

Personal site of **P.V.D. Tharindu Ruwantha** — B.Sc. (Hons) Computer Science.
Live at **[tharinduruwantha.me](https://tharinduruwantha.me)**, served by GitHub Pages
from the `main` branch of this repository.

No build step, no framework, no dependencies. Plain HTML, CSS and JavaScript,
written to load fast on a mobile connection.

## Structure

```
.
├── index.html        main site — hero, sites, about, journey, contact
├── 404.html          custom not-found page
├── og-image.png      1200×630 social preview card
├── robots.txt        crawler rules + sitemap pointer
├── sitemap.xml       all public pages
├── site.webmanifest  install metadata (name, icons, colours)
├── favicon*.png/ico  icon set, 16–192 px, linked from every own-brand page
├── CNAME             custom domain (tharinduruwantha.me)
├── CV.pdf            curriculum vitae
│
├── assets/img/       shared images (site thumbnails used on the home page)
│
├── portfolio/        detailed project portfolio
├── primeval/         Primeval Deep Time — interactive timeline
├── salon/            LUXE Studio Colombo — salon site
└── spider/           The Spider Archive — media showcase
```

## Running it locally

Any static file server works. With Python:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Node alternative:

```bash
npx serve .
```

Opening `index.html` directly with `file://` mostly works, but root-relative
paths such as `/favicon.ico` and the 404 links will not resolve — use a server.

## Theming

The site supports light and dark modes plus a swappable accent colour.
Both are stored in `localStorage`:

| Key | Values |
| --- | --- |
| `tr-theme` | `light`, `dark`, or unset to follow the OS setting |
| `tr-accent` | accent id, e.g. `amber` |

Colours are driven by CSS custom properties on `:root` (`--bg`, `--surf`,
`--ink`, `--a`, …), redefined under `prefers-color-scheme: dark` and under
`:root[data-theme="dark"]`. `404.html` reads the same keys before first paint
so it never flashes the wrong background.

## Deploying

Push to `main`. GitHub Pages rebuilds automatically, usually within a minute.

## Licence

Code is free to learn from. Content, images, CV and the personal branding
are not licensed for reuse.
