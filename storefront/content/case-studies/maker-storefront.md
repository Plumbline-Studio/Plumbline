---
title: Smart Intake: the wrong work is turned away before it costs an hour
summary: The right buyers had no clear way to find Christopher's work or ask for a job. Now his site has one door for each kind of work he wants. Each says what fits and what doesn't, and one short form starts a project.
search_title: Quote request form for a custom shop: Iron Roots Custom
search_description: Iron Roots Custom makes metal and wood pieces in Hardy, Virginia. Its site has a door for each kind of work and one short form to start a project. How it was built.
client: A metal and wood shop in Hardy, Virginia
client_name: Iron Roots Custom
signoff_by: Christopher Mullen's okay, passed on by Kyle Knight
signoff_date: 2027-01-01
visibility: public
date: 2026-10-02
updated: 2027-01-01
role: Builder and studio partner
stack: Next.js · Supabase · Google Drive
reaches: The owner, and buyers looking for custom work
order: 1
thumb: /case-studies/maker-storefront/img/home.jpg
thumb_alt: The Iron Roots Custom home page: "Wood and iron, made by hand," over a photo of Christopher Mullen at the anvil, with three pieces of selected work.
thumb_link: https://ironrootscustom.com/
tags: [Next.js, Storefront, Intake]
card: 3
solutions_line: This is [Smart Intake](/products/#intake) on the Products page.
source: Facts from the project repo, its pull requests, the blueprint and the live site, checked January 1, 2027. Screenshots are of the live site that day.
---

See it live: [ironrootscustom.com](https://ironrootscustom.com/)

::: plain

## What changed

::: ba

### Before

Christopher Mullen had a body of finished work in wood and iron, and no clear way for the right buyers to find it or to ask for a job.

### After

The Iron Roots site has four doors, one for each kind of work the shop wants: furniture, hearth and architectural metalwork, outdoor cooking, and trade fabrication. Each door says plainly what comes through it and what doesn't. One short form asks what a buyer wants made and how to reach them. Everything else on it is optional. The work is sorted into seven groups, each piece has its own page, and any piece can start a project.

:::

## What the client got

- A site that says up front which work fits the shop and which doesn't.
- A price and timeline quoted for each project, after Christopher has worked out the design, instead of a number on a page.
- A structured record of every inquiry, with photos and files filed for him.
- One referral ask after each inquiry, and nothing pushy.

:::

::: technical

## What I built

- A Next.js storefront with four offer doors over one qualifying intake. Every screen has to answer one of three questions: what work belongs here, what proof makes this buyer trust the maker, and what lets us decide quickly whether the job is a good fit. That is why there is no About page and no services grid.
- An intake that writes a structured project record to the shop's own database. Customer records are closed to the public, and only the server can read them.
- File uploads relayed through the app into the shop's Google Drive, so a buyer's photos never sit in a public bucket.
- Passwordless email sign-in, so a buyer and the maker can both see the same project.
- A page for every piece, each with a "start a project from this piece" path.
- Structured business data and an `llms.txt`, so search engines and AI assistants can read what the shop does and doesn't do.
- Guards that fail the build rather than ship a mistake, like a placeholder contact address on an indexable site.
- A pull-request gate that runs typecheck, lint, tests and build, plus weekly dependency updates.

## Connects to

- Supabase (the shop's own project)
- Google Drive (buyer uploads)
- Resend (email from the shop's own domain)
- Vercel (hosting)

## By the numbers

::: facts
- 4 | offer doors over one intake
- 7 | groups of work, one page per piece
- 388 | tests in the repo
- 74 | pull requests merged
:::

:::

## What isn't proven yet

The site is live on Christopher's own domain and working. It opened in October 2026, so it is too new to show how much work it brings in, and this page doesn't claim a result. What it shows is what was built and how it works.

## The blueprint

After the first version went up, I wrote down what "done" would mean: a short list of conditions, each one either true or not. Dated October 12, 2026, and checked again January 1, 2027. This is the part of the list about the site itself. Conditions about the shop's own business, and some upkeep items, are left out.

::: blueprint
- met | Oct 6, 2026 | A portfolio of Christopher's work is live, one page per piece. | 43 pieces that day. The catalog has grown since.
- met | Oct 6, 2026 | An architecture note lists every layer and connection, and who owns it. |
- met | Oct 8, 2026 | A README a newcomer can run from, and a handoff note kept current. |
- met | Nov 1, 2026 | The site carries one intake path and one referral ask. |
- met | Nov 1, 2026 | Every pull request runs typecheck, lint, tests and build, and posts the result. |
- met | Dec 28, 2026 | A test inquiry reaches Christopher the same day and lands in the shared record, with no one relaying it. | Tested December 19.
- open | | The site brings in new inquiries week after week. | Too new to say.
:::

Ruled out before the build:

- An online shop, inventory or a fixed pricing engine.
- A public lead-time calculator.
- Large CRM automation.

## What it looks like

![The Iron Roots Custom home page](/case-studies/maker-storefront/img/home.jpg "The home page: the work first, then the ways in.") -> https://ironrootscustom.com/

![The hearth and architectural metalwork door](/case-studies/maker-storefront/img/hearth.jpg "One of the four doors: who it's for, a way to start, and the work.")

![The catalog, sorted into groups](/case-studies/maker-storefront/img/what-we-make.jpg "The catalog: seven groups, each piece on its own page.")

![The page for the tree fire screen](/case-studies/maker-storefront/img/piece.jpg "Each piece has its own page and can start a project.")

![The project form](/case-studies/maker-storefront/img/start-a-project.jpg "The form: what you'd like made and how to reach you. The rest helps if you have it.")

![The home page on a phone](/case-studies/maker-storefront/img/phone-home.jpg "The same home page on a phone.")

## The paperwork

This case study as a branded summary, to keep or pass along.

::: docs
- Case study summary | maker-storefront-summary.pdf | Both versions of this page, the blueprint and the screenshots, as one document to share. | Jan 2027 · 7 pages
:::
