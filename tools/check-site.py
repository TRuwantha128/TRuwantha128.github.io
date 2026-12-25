#!/usr/bin/env python3
"""Static checks for the site. Standard library only, no build step.

Run from the repository root:

    python3 tools/check-site.py             # structure and internal links
    python3 tools/check-site.py --external  # also request every off-site URL

Checks every .html file for:
  * unclosed, stray or mis-nested tags
  * duplicate id attributes
  * <img> without alt, width or height
  * in-page #anchors that point at no element
  * href/src targets inside the repository that do not exist on disk
  * absolute links to a near-miss of the site's own domain (CNAME)

It then checks the stylesheets and scripts those pages load, because an asset
path written in CSS or JavaScript is invisible to an HTML-only pass. Relative
paths in a .css or .js file resolve against the *page* that loads it, not
against the file itself, so each one is tried from every page that pulls it in.

With --external it additionally requests every off-site URL once and reports
any that do not answer. That part depends on the network and on third parties,
so CI runs it as a separate, non-blocking step.

Exits non-zero if anything fails, so CI can gate a push.
"""

import os
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from urllib.parse import unquote, urlparse

# Elements with no closing tag.
VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}

# Elements the parser may legitimately see closed implicitly.
OPTIONAL_END = {"li", "dt", "dd", "p", "option", "thead", "tbody", "tr", "td", "th"}

# Attributes that can hold a URL we are able to resolve on disk.
URL_ATTRS = ("href", "src", "poster")

SKIP_SCHEMES = ("http:", "https:", "//", "data:", "mailto:", "tel:", "javascript:")

ABSOLUTE = ("http://", "https://", "//")

# Extensions worth resolving when they turn up inside CSS or JavaScript.
ASSET_EXT = (
    "webp", "avif", "png", "jpg", "jpeg", "gif", "svg", "ico",
    "mp4", "webm", "ogg", "pdf", "json", "webmanifest", "txt", "css", "js",
)

# "img/x.webp" written as a quoted string.
ASSET_STRING = re.compile(
    r"""['"]([^'"\s{}<>()]+\.(?:%s))['"]""" % "|".join(ASSET_EXT), re.I)

# url(...) in a stylesheet.
CSS_URL = re.compile(r"""url\(\s*['"]?([^)'"]+?)['"]?\s*\)""", re.I)

# A one-line arrow helper that builds an asset path, e.g.  $t = l => `img/${l}.webp`
PATH_HELPER = re.compile(
    r"""([A-Za-z_$][\w$]*)\s*=\s*[A-Za-z_$][\w$]*\s*=>\s*`([^`]*\$\{[^}]*\}[^`]*)`""")


class PageParser(HTMLParser):
    """Collects structure, ids, anchors and link targets for one page."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []          # [(tag, line)] of still-open elements
        self.problems = []       # (line, message)
        self.ids = {}            # id -> first line seen
        self.anchors = []        # (line, fragment)
        self.links = []          # (line, attr, url) — resolvable on disk
        self.absolute = []       # (line, attr, url) — off-site
        self.imgs = []           # (line, attrs dict)
        self._raw_depth = 0      # inside <script>/<style>

    def note(self, msg):
        self.problems.append((self.getpos()[0], msg))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)

        if tag in ("script", "style"):
            self._raw_depth += 1

        if "id" in a and a["id"]:
            first = self.ids.get(a["id"])
            if first is None:
                self.ids[a["id"]] = self.getpos()[0]
            else:
                self.note('duplicate id "%s" (first used on line %d)' % (a["id"], first))

        if tag == "img":
            self.imgs.append((self.getpos()[0], a))

        # Inside <script> the "attributes" are really JavaScript, so skip them.
        if self._raw_depth == 0 or tag in ("script", "style"):
            for attr in URL_ATTRS:
                v = (a.get(attr) or "").strip()
                if not v:
                    continue
                if v.startswith("#"):
                    if len(v) > 1:
                        self.anchors.append((self.getpos()[0], v[1:]))
                elif v.startswith(ABSOLUTE):
                    self.absolute.append((self.getpos()[0], attr, v))
                elif not v.startswith(SKIP_SCHEMES):
                    self.links.append((self.getpos()[0], attr, v))

        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        # <foo /> — self-closing, so do not push onto the stack.
        depth = self._raw_depth
        self.handle_starttag(tag, attrs)
        if tag not in VOID and self.stack and self.stack[-1][0] == tag:
            self.stack.pop()
        self._raw_depth = depth

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._raw_depth = max(0, self._raw_depth - 1)

        if tag in VOID:
            self.note("stray closing tag </%s> (%s never opens)" % (tag, tag))
            return

        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for unclosed, line in self.stack[i + 1:]:
                    if unclosed not in OPTIONAL_END:
                        self.note("<%s> opened on line %d is not closed before </%s>"
                                  % (unclosed, line, tag))
                del self.stack[i:]
                return

        self.note("stray closing tag </%s> with no matching open tag" % tag)

    def finish(self):
        for tag, line in self.stack:
            if tag not in OPTIONAL_END:
                self.problems.append((line, "<%s> is never closed" % tag))
        return self.problems


def ids_defined_at_runtime(text):
    """ids that scripts build into the DOM, e.g. id="gal-'+i+'" or id=`row-${n}`."""
    found = set()
    for m in re.finditer(r"""id\s*=\s*\\?['"`]([A-Za-z0-9_-]+)""", text):
        found.add(m.group(1))
    return found


def canonical_host(root):
    """The domain the site is actually served from, per CNAME."""
    try:
        with open(os.path.join(root, "CNAME"), encoding="utf-8") as fh:
            return fh.read().strip().lower().lstrip(".")
    except OSError:
        return ""


def check_page(path, root, host="", collect=None):
    failures = []
    text = open(path, encoding="utf-8", errors="replace").read()

    parser = PageParser()
    try:
        parser.feed(text)
        parser.close()
    except Exception as exc:                      # pragma: no cover - parser is lenient
        failures.append((0, "could not parse: %s" % exc))
        return failures

    failures.extend(parser.finish())

    # Anchors must land on something. Scripts can add ids, so allow any id
    # that appears as a literal anywhere in the file.
    known = set(parser.ids) | ids_defined_at_runtime(text) | {"top"}
    for line, frag in parser.anchors:
        if unquote(frag) not in known and frag not in known:
            failures.append((line, 'href="#%s" points at no element on this page' % frag))

    for line, attrs in parser.imgs:
        src = attrs.get("src", "")
        if "'" in src or "${" in src:             # built by a script at runtime
            continue
        if "alt" not in attrs:
            failures.append((line, "<img> has no alt attribute"))
        if "width" not in attrs or "height" not in attrs:
            failures.append((line, "<img> has no intrinsic width/height (causes layout shift)"))

    base = os.path.dirname(path)
    for line, attr, url in parser.links:
        p = unquote(urlparse(url).path)
        if not p:
            continue
        target = p.lstrip("/") if p.startswith("/") else os.path.normpath(os.path.join(base, p))
        target = os.path.join(root, target) if p.startswith("/") else target
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        if not os.path.exists(target):
            failures.append((line, '%s="%s" does not resolve to a file' % (attr, url)))

    # A link to our own brand name under the wrong TLD is almost always a typo
    # left over from an earlier domain, and it silently goes nowhere.
    if collect is not None:
        for line, attr, url in parser.absolute:
            collect.setdefault(url, []).append("%s:%d" % (path, line))

    if host:
        label = host.split(".")[0]
        for line, attr, url in parser.absolute:
            netloc = urlparse(url if "//" in url else "https:" + url).netloc.lower()
            netloc = netloc.split("@")[-1].split(":")[0]
            bare = netloc[4:] if netloc.startswith("www.") else netloc
            if bare != host and bare.split(".")[0] == label:
                failures.append((line, '%s="%s" uses %s, but the site is served from %s'
                                 % (attr, url, bare, host)))

    return failures


def asset_refs(text, is_css):
    """Relative asset paths mentioned in one stylesheet or script."""
    refs = set()
    if is_css:
        refs.update(m.group(1) for m in CSS_URL.finditer(text))
    refs.update(m.group(1) for m in ASSET_STRING.finditer(text))

    # Paths assembled by a helper are invisible to the patterns above:
    # $t = l => `img/${l}.webp` turns $t("desk") into img/desk.webp. Expand
    # the helper over the literals it is called with. Only direct calls with a
    # string literal are resolved; ids reached through a variable are not.
    for name, template in PATH_HELPER.findall(text):
        prefix, _, rest = template.partition("${")
        _, _, suffix = rest.partition("}")
        if not suffix.lower().endswith(tuple("." + e for e in ASSET_EXT)):
            continue
        call = re.compile(re.escape(name) + r"""\(\s*['"]([^'"]+)['"]\s*\)""")
        for value in call.findall(text):
            refs.add(prefix + value + suffix)
    return refs


def asset_bases(pages, root):
    """Map each local .css/.js file to the directories of the pages loading it.

    A relative path inside an asset resolves against the document, so an asset
    shared by several pages has several valid bases.
    """
    bases = {}
    for page in pages:
        parser = PageParser()
        try:
            parser.feed(open(page, encoding="utf-8", errors="replace").read())
            parser.close()
        except Exception:                         # pragma: no cover - lenient parser
            continue
        for _, attr, url in parser.links:
            path = unquote(urlparse(url).path)
            if not path.lower().endswith((".css", ".js")):
                continue
            if path.startswith("/"):
                target = os.path.normpath(os.path.join(root, path.lstrip("/")))
            else:
                target = os.path.normpath(os.path.join(os.path.dirname(page), path))
            if os.path.exists(target):
                bases.setdefault(target, set()).add(os.path.dirname(page))
    return bases


def check_assets(pages, root):
    """Resolve asset paths written inside the stylesheets and scripts.

    The two file types resolve differently and the distinction matters here,
    because the scripts live in assets/js/ while the images they name live
    beside the page. A url() in a stylesheet is relative to the stylesheet.
    A path in a script is relative to the document that ran it, so a script
    shared by several pages is satisfied by any one of them.
    """
    failures = []
    for asset, dirs in sorted(asset_bases(pages, root).items()):
        is_css = asset.lower().endswith(".css")
        bases = [os.path.dirname(asset)] if is_css else sorted(dirs)
        text = open(asset, encoding="utf-8", errors="replace").read()
        for ref in sorted(asset_refs(text, is_css)):
            path = unquote(urlparse(ref).path)
            if not path or ref.startswith(SKIP_SCHEMES) or path.startswith("#"):
                continue
            if path.startswith("/"):
                candidates = [os.path.normpath(os.path.join(root, path.lstrip("/")))]
            else:
                candidates = [os.path.normpath(os.path.join(b, path)) for b in bases]
            if not any(os.path.exists(c) for c in candidates):
                failures.append((asset, ref, bases))
    return failures


def check_external(urls):
    """Request each off-site URL once. Returns a list of (url, reason, where)."""
    bad = []
    for url, where in sorted(urls.items()):
        target = "https:" + url if url.startswith("//") else url
        if urlparse(target).scheme not in ("http", "https"):
            continue
        req = urllib.request.Request(target, method="GET", headers={
            "User-Agent": "tharinduruwantha.me link check (+https://github.com/TRuwantha128)",
            "Accept": "*/*",
        })
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                if resp.status >= 400:
                    bad.append((target, "HTTP %d" % resp.status, where))
        except urllib.error.HTTPError as exc:
            # Some hosts refuse bots but the page is fine for people.
            if exc.code not in (403, 405, 429, 999):
                bad.append((target, "HTTP %d" % exc.code, where))
        except Exception as exc:
            bad.append((target, type(exc).__name__ + ": " + str(exc), where))
    return bad


def main():
    external = "--external" in sys.argv[1:]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)

    pages = []
    for dirpath, dirnames, filenames in os.walk("."):
        dirnames[:] = [d for d in dirnames if d not in (".git", ".github", "node_modules")]
        for name in sorted(filenames):
            if name.endswith(".html"):
                pages.append(os.path.normpath(os.path.join(dirpath, name)))
    pages.sort()

    host = canonical_host(".")
    offsite = {} if external else None
    total = 0
    for page in pages:
        failures = check_page(page, ".", host, offsite)
        if failures:
            total += len(failures)
            print("%s" % page)
            for line, msg in sorted(failures):
                print("  line %d: %s" % (line, msg))
            print("")
        else:
            print("%s: ok" % page)

    asset_failures = check_assets(pages, ".")
    for asset, ref, dirs in asset_failures:
        total += 1
        print("%s" % asset)
        print("  \"%s\" does not resolve to a file (tried from %s)"
              % (ref, ", ".join(d or "." for d in dirs)))
        print("")

    if total:
        print("%d problem(s) found." % total)
        return 1
    print("\nAll %d page(s) pass, and every asset they load resolves." % len(pages))

    if external:
        print("\nChecking %d off-site URL(s)..." % len(offsite))
        bad = check_external(offsite)
        for url, reason, where in bad:
            print("  %s -> %s" % (url, reason))
            for place in where:
                print("      used in %s" % place)
        if bad:
            print("%d off-site link(s) did not answer." % len(bad))
            return 1
        print("All off-site links answered.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
