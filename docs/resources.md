# Resources: the contract

`/resources/` holds short, plain articles of two kinds:

- **How we build.** Each tells one real change to how Plumbline builds software you can trust:
  what went wrong, what we changed, and what the numbers said after. Each links to a small example
  anyone can run, in the public repo
  [Plumbline-Studio/clean-code-examples](https://github.com/Plumbline-Studio/clean-code-examples).
- **Plain guides** for partners and clients, like the software leadership teams use and where a build fits
  beside it. These have no code, so they leave out `code` and `run`, and the page shows no
  "Try it yourself" box. Prices in a guide are checked that day on each company's own site, and
  the article says the date.

Kyle picked the Resources page as their home on 2026-11-24.

## Writing one

1. Write `storefront/content/resources/<slug>.md`. The file name is the slug (lowercase, dashes).
2. Optional: `python3 scripts/share-pictures.py` makes its share picture at
   `storefront/og/resources/<slug>.jpg`. Add `og:` to the front matter.
   Optional: `art: <name>` puts a calm decorative photo under the title, from
   `storefront/img/context/<name>-1200.webp` and `-700.webp` (empty alt; never shown as proof).
   For an illustration that carries meaning of its own, `art_alt:` gives it a description.
   Optional: `companion: <slug>` puts a card for another article at the foot of the page. Set it on
   both to link a pair.
3. Run `node scripts/build-resources.mjs` and commit everything it writes.
4. Open a pull request. Cloudflare posts a preview link. Nothing goes live until it merges.

```
---
title: Every fix becomes a check
summary: One or two plain sentences. Shown on the list, in share cards and in the feed.
date: 2026-12-01
visibility: public
tags: [Testing, Process]
code: https://github.com/Plumbline-Studio/clean-code-examples/tree/main/01-every-fix-becomes-a-check
run: cd 01-every-fix-becomes-a-check && python3 -m unittest
og: /og/resources/every-fix-becomes-a-check.jpg
---
```

- `visibility`: `public` (listed, in the feed and sitemap) or `unlisted` (a page with
  `noindex`, reachable by its link, for a preview). There is no hidden state: an unfinished
  article waits in Drive (18 Plumbline / 12 Clean Code / 03 Articles).
- `code`: optional. When set, it must point into the public examples repo. Nothing from a private
  repo, no client data. Leave it out for a plain guide.
- `run`: optional; the command shown in the "Try it yourself" box (only with `code`).
- `search_title`, `meta`, `updated`: optional. The name and description that search results show when
  plainer words would be searched for (shared links keep `title`), and the day the page last changed.
- A how-we-build article ships only after the change it describes is finished and measured. No made-up
  numbers. While there are none, the list shows a "coming soon" note with the next topics.

Body: `##` and `###` headings, paragraphs, `- ` and `1. ` lists, images on their own line
(`![alt](src "caption")`), `**bold**`, `*italics*`, `---` on its own line for a section break, and
fenced code blocks with a language.

## Sharing

Every article has a share bar at the top and bottom: LinkedIn, X, Facebook, Email and Copy link
(plus the phone's own Share sheet where the phone has one). They are plain links to each network's
share page, so they work with no script. Each link carries
`?utm_source=<network>&utm_medium=share&utm_campaign=<slug>`, so the studio can see which network
brings readers back. No tracking script, no cookie.

The studio's own posts about an article are made in the Factory: Marketing > Make and post,
"Share an article". It drafts a post per network, each with its own tagged link
(`utm_medium=social`), and they wait on Kyle's Approve before anything goes out.

## What the build writes

- `storefront/resources/index.html`, the list (or "coming soon").
- `storefront/resources/<slug>/index.html`, one per article.
- `storefront/resources/feed.xml`, RSS for public articles.
- The `resources` blocks in `storefront/sitemap.xml` and `storefront/llms.txt`.

`node scripts/build-resources.mjs --check` runs in CI and fails if any of these are out of date.
