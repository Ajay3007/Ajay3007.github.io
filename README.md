# ajay3007.github.io — redirects

This repository no longer holds a website. It holds the redirects that keep old
links working.

Until December 2026 the site **ajdevhub** was served at `ajay3007.github.io`.
It now lives at **<https://axiobytes.github.io>**, and its source is
[axiobytes/axiobytes.github.io](https://github.com/axiobytes/axiobytes.github.io).

GitHub Pages does not redirect a site when its repository moves. So for every
page the site had on the day it moved there is a small page here, at the same
path, that sends the reader on to the same path at the new address.

## What is here

| File | What it does |
| --- | --- |
| 422 pages (`index.html`, `learning/…/index.html`, …) | One per page of the site. Redirects to the same path and keeps the query and the fragment. Carries the page's title, description and social-card tags, so a link to the old address still previews properly, and a canonical link to the new address for search engines. Works without JavaScript. |
| `404.html` | Catches what has no page here — PDFs, images, source files, mistyped addresses — and redirects that too, but only under the paths the site used. |
| `rss.xml` | The blog feed as it was on the day of the move, with one extra entry that says where it went. Written once, by hand. |
| `tools/generate.mjs` | Writes the pages and `404.html` from `tools/pages.json`. |
| `tools/pages.json` | The pages of the site's last deployment at this address, with the head tags that described each one. |

## Saved progress

The site remembers things in the reader's browser: pages marked complete, ticked
checklists, the theme. A browser files those under the address they were saved
at, so the new address cannot see them.

When a redirect page finds such state, it sends the reader to
`axiobytes.github.io/moved/` first and carries the state in the fragment of the
address (the part after `#`, which is never sent to a server). That page copies
it into the new address's storage and goes on to the page the reader asked for.
It only accepts state from a reader who arrives from this address, only once,
and never overwrites what is already saved there. Nothing is deleted here.

## Other sites under this address

Every repository of this account with Pages turned on is served under the same
address (`ajay3007.github.io/<repository>/`). Those sites did not move, and
nothing here touches them: GitHub serves them, missing pages included, from
their own repositories.

`404.html` redirects only the paths the site itself used, which are listed in
`SECTIONS` in `tools/generate.mjs`. Any other path gets a plain "no page here"
with a link to the new address.

## Changing something

Edit `tools/generate.mjs`, run it, commit the result:

```bash
node tools/generate.mjs
```

It needs Node 18 or newer and has no dependencies. There is no build: GitHub
Pages serves the files exactly as they are (`.nojekyll`).

## Removing it

Deleting this repository, or turning Pages off, turns every link to the old
address into GitHub's "not found" page. Keep it for as long as such links
matter.
