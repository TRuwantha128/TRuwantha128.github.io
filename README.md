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
├── .nojekyll         serve the tree as it is, dot-directories included
│
├── .well-known/      security.txt — where to report a security problem
│
├── assets/css/       page stylesheets — site.css (home), portfolio.css,
│                     spider.css, primeval.css, salon.css
├── assets/js/        page scripts — site.js (home), portfolio.js, spider.js,
│                     primeval.js and primeval-skeleton.js
│   └── vendor/       three.r128.min.js — the one third-party script, pinned
├── assets/img/       shared images (site thumbnails used on the home page)
│
├── tools/            check-site.py — static checks, standard library only
├── .github/          CI workflow that runs those checks on every push
│
├── changelog/        dated record of what has changed on the site
├── portfolio/        detailed project portfolio
├── primeval/         Primeval Deep Time — interactive timeline
│   └── img/          backgrounds and the nine carousel plates
├── salon/            LUXE Studio Colombo — salon site (app.js is a bundle)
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

Opening `index.html` directly with `file://` mostly works — the stylesheets and
scripts are linked relatively so they still load — but root-relative paths such
as `/favicon.ico` and the 404 links will not resolve, so prefer a server.

`changelog/index.html` has no stylesheet or script of its own: it loads
`assets/css/site.css` and `assets/js/site.js`, so it inherits the home page's
palette, accent swatches, theme toggle, reveal animations and print rules for
free. It deliberately does not load three.js — `site.js` checks for it and
returns early, which skips the hero scene the page has no canvas for. It needs
`#bar`, `#swatches` and `#themeBtn` in the markup for the same reason: that
script reads all three without guarding them.

Every page keeps its stylesheet in `assets/css/`, and every hand-written page
its script in `assets/js/`. Primeval splits its two independent scripts into
two files rather than one: the three.js skeleton scene and the rest of the page
behaviour were written as separate `<script>` blocks, and merging them would
let a throw in the scene abort the page behaviour too. `salon/app.js` is a
pre-built bundle rather than hand-written source, so it stays beside the page
it belongs to.

`assets/js/vendor/three.r128.min.js` is the only third-party script here, and
it is served from this repository rather than from a CDN. A `<script src>`
pointing at cdnjs with no `integrity` attribute means nothing verifies that the
file arriving is the file expected, and three pages — the home page, Primeval
and the Spider Archive — would have run whatever came back with full access to
the document. Subresource Integrity would have fixed that too, but only while
the CDN kept serving byte-identical bytes; a committed copy removes the third
party instead of trusting it, pins the version, and saves the browser a DNS
lookup and a TLS handshake with another origin on every one of those loads.
It is the stock r128 build, MIT-licensed, unmodified — if it is ever replaced,
the three pages expect the classic `window.THREE` global, not an ES module.

Small scripts stay inline on purpose. Every page with a saved theme —
`index.html`, `404.html`, `primeval/index.html` and `spider/index.html` — keeps
its theme bootstrap in the `<head>`, because it has to run before first paint.
The portfolio page keeps its `.js` class hook for the same reason, and its
`<script>` carries an `onerror` that drops that class again, so a script that
fails to load leaves the page readable rather than blank.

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

## Checks

`tools/check-site.py` walks every `.html` file and fails on anything that would
quietly break a page:

* unclosed, stray or mis-nested tags
* duplicate `id` attributes
* `<img>` missing `alt`, `width` or `height`
* `href="#…"` anchors that point at no element
* `href`/`src` targets inside the repository that do not exist on disk
* absolute links to a near-miss of the domain in `CNAME` — a link to
  `tharinduruwantha.dev` instead of `.me` looks fine and goes nowhere

It then follows each page into the stylesheets and scripts it loads and
resolves the asset paths written there too. An HTML-only pass cannot see
those: `salon/app.js` builds its image paths with ``$t = l => `img/${l}.webp` ``,
so a missing file shows up only as a broken image in the browser. The two
file types resolve differently and the checker keeps them apart — a `url()`
in a stylesheet is relative to the stylesheet, while a path in a script is
relative to whichever page ran it, so a script shared by several pages is
satisfied by any one of them. Paths assembled through a variable rather than
a string literal are still out of reach.

```bash
python3 tools/check-site.py             # structure and internal links
python3 tools/check-site.py --external  # also request every off-site URL
```

It imports nothing outside the standard library, so there is still nothing to
install. `.github/workflows/check.yml` runs the first command on every push and
pull request, and the `--external` pass weekly as a non-blocking step — off-site
links break for reasons that are not this repository's fault, so link rot is
reported rather than treated as a build failure.

## Deploying

Push to `main`. GitHub Pages rebuilds automatically, usually within a minute.

The empty `.nojekyll` file at the root turns off the Jekyll build step. Nothing
here needs it — there are no layouts, includes or front matter — and Jekyll
drops every path beginning with a dot or an underscore, which would have left
`/.well-known/security.txt` returning a 404.

`Expires` in `.well-known/security.txt` is a hard date, and RFC 9116 says a
reader should ignore the file once it passes. Renew it each year.

## Licence

The source code — HTML, CSS, JavaScript, `tools/` and the workflow — is MIT.
Everything else is not licensed for reuse: the written content, the images
and video, the CV, and the personal branding. A few files are third-party and
are nobody here's to license — `salon/app.js` bundles React, the images under
`spider/img/` belong to their rights holders, and
`assets/js/vendor/three.r128.min.js` is the stock three.js build, MIT under its
own header. See [LICENSE](LICENSE) for the exact wording.
