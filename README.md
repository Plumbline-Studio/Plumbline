# Plumbline

**Live storefront: [plumblinestudio.dev](https://plumblinestudio.dev)** · Plumbline Studio is a build partner for leadership teams and the coaches and consultants who advise them. You set the plan. I build what it's missing. Start with the free [Orchestrator](https://orchestrator.plumblinestudio.dev/). Each build has a one page scope with its price. Standard fixed-price builds are paid half to start and half at handover. *Build it true.*


Source for the storefront lives in [`storefront/`](storefront/) (static files, no build step; deployed via a Git-connected Cloudflare Worker — every push to `main` redeploys). Agent-readable surface: [`storefront/llms.txt`](storefront/llms.txt), JSON-LD in `storefront/index.html`, `robots.txt` + `sitemap.xml`.

### Working on the storefront

**Preview it locally.** No install and no build. From the repo root:

```
python3 -m http.server 8000 --directory storefront
```

Then open http://localhost:8000. Any static file server pointed at `storefront/` works the same way.

**The look.** One stylesheet, `storefront/css/look.css`, dresses every page. The bar at the top and the foot are written once, in `scripts/frame.mjs`; after a change there run `node scripts/frame.mjs` and both builds below. The sphere on the home page is `storefront/js/sphere.js`, the same drawing the Studio uses; where a computer has no graphics chip, the still picture stays. The type is served from `storefront/fonts/`. After adding a picture to a case study, article or guide, run `python3 scripts/web-pictures.py` for its lighter copies.

**Answers.** One question per page, by hand, in `storefront/answers/<slug>/index.html`, all listed on `/answers/`. A new one goes on that list, in `sitemap.xml`, in `llms.txt`, and, if owners ask it, in `ANSWERS` in `scripts/build-resources.mjs`, which puts it on `/resources/#answers`.

**Checks.** `.github/workflows/ci.yml` (workflow `CI`, job `check`) runs on every pull request and on every push to `main`:
- every `.js` file parses (`node --check`);
- every `.json` and `.webmanifest` file parses;
- every page has one headline, its own title and description, structured data that agrees with the page, sized pictures with alt text, a place in the site map and a link in (`node scripts/check-search.mjs`);
- `storefront/sitemap.xml` is well-formed XML;
- every local `src`/`href` in an HTML page points at a file that exists;
- no obvious secrets are committed.

`ci-report.yml` then posts the result on the pull request as a `CI-RESULT: CI <result> on <sha>` comment. To run the same steps by hand, copy the `run:` blocks from `ci.yml` into a shell at the repo root (Node and Python 3 are all they need).

**Case studies.** Write or edit `storefront/content/case-studies/<slug>.md`, then run `node scripts/build-case-studies.mjs` and commit what it writes. The contract (front matter, the `public` / `unlisted` states, sign-off before a client is named) is in [`docs/case-studies.md`](docs/case-studies.md). CI fails if the pages are out of date. Documents shown on a case study ("The paperwork": redacted client PDFs or a branded summary) follow the same contract.

**Resources.** Articles on how we build, each with a runnable example in the public [`clean-code-examples`](https://github.com/Plumbline-Studio/clean-code-examples) repo. Write `storefront/content/resources/<slug>.md`, run `node scripts/build-resources.mjs`, and commit what it writes (the article, the list, `resources/feed.xml`, and the sitemap and `llms.txt` blocks). Share pictures come from `python3 scripts/share-pictures.py`. The contract is in [`docs/resources.md`](docs/resources.md). CI fails if the pages are out of date.

**Deploy.** Merge to `main`. The Git-connected Cloudflare Worker (config in `wrangler.toml`) redeploys on every push to `main`, serving `storefront/` as the site root for plumblinestudio.dev and www. Files outside `storefront/` (this README, `signature/`, `docs/`) are not served by it. Each pull request also gets a Cloudflare preview build; the Cloudflare bot comments its status and preview URLs on the PR.

**Roll back.** Revert the bad commit on `main` (`git revert <sha>` in a pull request, or the Revert button on the merged PR) and merge it; Cloudflare redeploys the previous files. *Not yet tried on this repo.*

---

## Retired: the old portfolio page

The repo root used to hold the original single-page portfolio ("Plumbline — Tools built true"), published by GitHub Pages at plumbline.toolwright.dev, with a digital business card at `/card/`. It was retired on Kyle's word (2026-10-06, PLU-386). What it held, the last commit that had it, and what is worth carrying over are in [`docs/archive/old-github-pages-page.md`](docs/archive/old-github-pages-page.md).

`signature/` stays: it is the source of Kyle's email signature, and it already points at plumblinestudio.dev.

`sw.js`, `CNAME` and `.nojekyll` stay at the root for about two weeks: `sw.js` is now a clean-up worker that clears the old page from browsers that cached it. They go when GitHub Pages is switched off (see the archive note).

---

Plumbline · Build it true.
