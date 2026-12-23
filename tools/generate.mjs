#!/usr/bin/env node
/**
 * Writes the redirect pages of this repository.
 *
 * Until December 2026 ajay3007.github.io served the site that now lives at
 * axiobytes.github.io. GitHub Pages does not redirect a site when its
 * repository moves, so every page that existed at the old address gets a small
 * page here that sends the reader to the same path at the new one.
 *
 *   node tools/generate.mjs                 rewrite the pages in place
 *   node tools/generate.mjs --out <dir>     write them somewhere else
 *   node tools/generate.mjs --site <origin> point them at another address
 *                                           (for testing against a local build)
 *
 * tools/pages.json lists the HTML pages the site consisted of on the day it
 * moved, exactly as deployed, each with the head tags that described it (title,
 * description, social-card tags), so a link to the old address still shows the
 * right preview. Pages added to the site since need nothing here: nobody holds
 * a link to them at the old address.
 *
 * No dependencies.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const SITE = option('--site', 'https://axiobytes.github.io').replace(/\/$/, '');
const OUT = resolve(option('--out', ROOT));

/**
 * The first path segments the site used at this address. 404.html redirects a
 * path only when it starts with one of them: files that have no page of their
 * own here (PDFs, images, source files) and addresses that were mistyped.
 *
 * Any other path never belonged to the site, so there is nowhere to send it:
 * the reader gets a plain "no page here" with a link to the new address.
 *
 * (Other repositories of the account with Pages turned on are served under this
 * address too, at ajay3007.github.io/<name>/. GitHub answers for those, missing
 * pages included, from their own repositories; this file is not involved.)
 */
const SECTIONS = [
  '_astro', 'about', 'about.html', 'apple-touch-icon.png', 'assets', 'axiobyte', 'blog', 'blogs',
  'editorials', 'editorials-guide', 'favicon.svg', 'images', 'index.html', 'learning', 'pagefind',
  'problems', 'progress-index.json', 'projects', 'roadmap', 'search-index.json', 'sitemap-0.xml',
  'sitemap-index.xml',
];

/**
 * The names the site's pages save under in the browser: the reading-progress
 * store, the theme, and the checklists of the hand-built roadmap and module
 * pages. The same expression is in src/pages/moved.astro of the site, which
 * receives them. Anything else in this address's storage belongs to another
 * site and is left where it is.
 */
const SAVED_NAMES = String.raw`/^(?:ajdevhub[:_]|ajdev_|theme$|dsa_my_solved$|sd-module-|be-|aiml-|dsa-|p\d[a-z0-9]*[-_](?:ck|launch)[-_])/`;

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The script every page carries. Written for old browsers on purpose: this is
 * the one page of the site that must work wherever a link might be followed.
 *
 * It goes to the same path, query and fragment at the new address. If this
 * browser saved anything for the site here, it goes by way of /moved/ there
 * and carries that state in the fragment — the part of an address that is
 * never sent to a server:
 *
 *     /moved/#to=<path>&s.<name>=<value>&s.<name>=<value>…
 */
function redirectScript({ onlyKnownSections }) {
  return `(function () {
  var site = ${JSON.stringify(SITE)};
  var here = location.pathname + location.search + location.hash;
${
  onlyKnownSections
    ? `  var first = (location.pathname.split('/')[1] || '').toLowerCase();
  if (${JSON.stringify(SECTIONS)}.indexOf(first) === -1) return;
`
    : ''
}  try {
    var names = ${SAVED_NAMES};
    var found = [], parts = [], size = 0, i, name, value, part;
    for (i = 0; i < localStorage.length; i++) {
      name = localStorage.key(i);
      if (!names.test(name)) continue;
      // Reading progress first, so it is the last thing the size limit would drop.
      if (name === 'ajdevhub:progress:v1') found.unshift(name); else found.push(name);
    }
    for (i = 0; i < found.length; i++) {
      value = localStorage.getItem(found[i]);
      if (typeof value !== 'string') continue;
      part = '&s.' + encodeURIComponent(found[i]) + '=' + encodeURIComponent(value);
      // Far more than the site can save, and far less than a browser accepts.
      if (size + part.length > 60000) continue;
      parts.push(part);
      size += part.length;
    }
    if (parts.length) {
      location.replace(site + '/moved/#to=' + encodeURIComponent(here) + parts.join(''));
      return;
    }
  } catch (e) {}
  location.replace(site + here);
})();`;
}

const STYLE =
  'html{background:#06080d;color:#aab4c2;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}' +
  'body{margin:0;min-height:100vh;display:grid;place-content:center;padding:2rem;text-align:center}' +
  'a{color:#22d3ee}';

const shown = (url) => escapeHtml(url.replace(/^https?:\/\//, ''));

function stubPage(page) {
  const target = SITE + urlPathOf(page.file);
  const head = page.head.map((tag) => tag.replaceAll('{{site}}', SITE));
  if (!head.some((tag) => tag.startsWith('<title'))) head.unshift('<title>This page has moved</title>');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${head.join('\n')}
<link rel="canonical" href="${escapeHtml(SITE + page.canonical)}">
<meta name="referrer" content="origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
${redirectScript({ onlyKnownSections: false })}
</script>
<noscript><meta http-equiv="refresh" content="0; url=${escapeHtml(target)}"></noscript>
<style>${STYLE}</style>
</head>
<body>
<p>This page has moved to <a href="${escapeHtml(target)}">${shown(target)}</a>.</p>
</body>
</html>
`;
}

function notFoundPage() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Page not found</title>
<meta name="robots" content="noindex">
<meta name="referrer" content="origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
${redirectScript({ onlyKnownSections: true })}
</script>
<style>${STYLE}</style>
</head>
<body>
<p>There is no page at this address.</p>
<p>The site that used to be here has moved to <a href="${escapeHtml(SITE)}/">${shown(SITE)}</a>.</p>
</body>
</html>
`;
}

/** `learning/index.html` → `/learning/`; `a/b.html` → `/a/b.html`. */
function urlPathOf(file) {
  if (file === 'index.html') return '/';
  if (file.endsWith('/index.html')) return '/' + file.slice(0, -'index.html'.length);
  return '/' + file;
}

const pages = JSON.parse(readFileSync(join(ROOT, 'tools', 'pages.json'), 'utf8'));

for (const page of pages) {
  const { file } = page;
  if (!file.endsWith('.html') || file.includes('..') || file.startsWith('/') || file === '404.html') {
    throw new Error(`not a page path: ${file}`);
  }
  const dest = join(OUT, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, stubPage(page));
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, '404.html'), notFoundPage());
// Serve the files as they are: no Jekyll build, nothing skipped for its name.
writeFileSync(join(OUT, '.nojekyll'), '');
writeFileSync(join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n');

console.log(`${pages.length} redirect pages and 404.html → ${SITE} (written to ${OUT})`);
