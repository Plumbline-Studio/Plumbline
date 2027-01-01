---
title: Approvals Portal: the lead-time clock waits for the customer's yes
summary: Jobs sat waiting on the customer, and due dates slipped. Now each customer gets a private link. They check their order and say yes. The lead time starts that day.
search_title: Customer approval portal for a commercial fabricator
search_description: J2 Systems starts each job’s lead time when the customer confirms the order on a private page. How it was built, by Plumbline Studio in Roanoke, Virginia.
client: A commercial fabricator
client_name: J2 Systems
signoff_by: Mark Hollingshead, Owner and Head of Sales and Marketing
signoff_date: 2026-12-10
quote: In the past our customers were often in the dark about their project status, timeline and next steps after placing an order. We reached out to Plumbline to help us provide our customers a new level of transparency. Kyle helped us map out our process and built an interface where customers can confirm details, track progress, and avoid costly delays and errors. Through the process, Kyle was thorough, detail-oriented, responsive, and brought new perspectives to the table that helped us shape the final product.
quote_short: Kyle helped us map out our process and built an interface where customers can confirm details, track progress, and avoid costly delays and errors.
quote_by: Mark Hollingshead, Owner and Head of Sales and Marketing, J2 Systems
visibility: public
date: 2026-09-09
updated: 2027-01-01
role: Builder (sole developer)
stack: Static site · Vercel functions · Google Sheets + Drive · SendGrid
reaches: The fabricator's customers and production team
order: 0
og: /case-studies/fabricator-order-portal/img/og.jpg
thumb: /case-studies/fabricator-order-portal/img/waiting.jpg
thumb_alt: The customer order page, with steps to confirm before the lead-time clock starts. Sample data.
tags: [Customer portal, Google Sheets, AppSheet]
card: 1
solutions_line: This is the [Approvals Portal](/products/#approvals) on the Products page.
also: 6
also_title: One Truth: 39 jobs kept their date to the day
also_summary: Due dates follow one rule now. I rewired 171 cells on the live tracker. 39 jobs kept their due dates to the day. Jobs nobody had confirmed now show no date until the customer confirms.
also_thumb: /case-studies/fabricator-order-portal/img/design-tracker.jpg
also_thumb_alt: The tracker gains new columns and keeps every old one. Sample data.
source: Facts from the project repo, its pull requests, the Linear project and the blueprint, checked November 16, 2026. "Unknown" means none of them shows it. Screenshots show the real portal page with a fake order. J2 Systems agreed to be named on December 10, 2026; their phone and email stay blurred.
---

::: plain

## What changed

::: ba

### Before

The fabricator's tracker gave every job a due date the moment the deposit cleared: deposit date plus the quoted lead time. At that point nobody yet knew where the order shipped, who would sign for it, or whether drawings needed approval. The shop planned against a date that was going to slip, and no one could point at why. Customers confirmed their details on a PDF form.

### After

Each customer gets a private link to their own order. They see where it stands, open their estimate, and confirm the details the PDF used to collect. The lead time starts the day they confirm. Until then the due date reads "Set on confirmation", on the customer's screen and in the shop's tracker alike, so a blank date means one thing everyone understands: waiting on the customer.

:::

## Also on this job: One Truth

Due dates follow one rule now. I rewired 171 cells on the live tracker. 39 jobs kept their due dates to the day. Jobs nobody had confirmed now show no date until the customer confirms. This is [One Truth](/products/#one-truth) on the Products page.

## What the client got

- A due date that means something, because it starts when the order is actually ready to build.
- No new system for the team. They keep working in the tracker they already use; the portal reads from it and writes back to it.
- One link per order, no passwords, and no customer ever sees another customer's order.
- Reminders that go out on their own, and every customer change logged where the team can see it.
- The switch made safely: 39 jobs kept their due dates to the day. Jobs nobody had confirmed now show no date until the customer confirms.

:::

::: technical

## What I built

- **One rule for due dates (the re-anchor).** The tracker's `Due` formula moved from the deposit date to a new `Confirmation Complete` anchor. 171 cells were rewritten on the live tracker by script, after a backup, and checked against it: 39 jobs kept their due dates to the day, and jobs nobody had confirmed now show no date until the customer confirms. A dry-run tool now catches any new row that arrives on the old formula.
- **A portal with no database of its own.** A static page plus Vercel serverless functions in Node. The client's Google Sheet, behind their AppSheet app, stays the system of record. The portal reads it and writes single cells back through the Sheets API.
- **Private links without accounts.** Each order link carries an HMAC token. A wrong token gets a bare 404, so a probe can't tell "no such order" from "wrong link".
- **An allow-list, not a copy.** The order response is built field by field from an allow-list, so a new internal column on the tracker can never reach a customer by default.
- **Documents without exposing Drive.** Estimates and drawings stream through the server after the token and ownership checks, so the Drive link never reaches the browser.
- **Mail and reminders.** SendGrid from the client's own domain, a daily cron for invites, confirmation nudges and shipping reminders, and a review mode that sends every message to the client's reviewers instead of customers, with a pass-through so named customers can receive their own order's mail.
- **Estimate auto-fill.** A tool that reads the estimate and fills only empty tracker cells, never overwriting what a person typed, and flags disagreements instead of picking a winner.
- **Safety rails.** A health endpoint that turns red on missing settings, tabs or columns, an audit log of every portal change, and tests that keep customer documents out of the public site.

## Connects to

- Google Sheets and Google Drive (the client's own)
- AppSheet (the client's app, via its webhook)
- SendGrid
- Vercel hosting and cron

## By the numbers

::: facts
- 171 | tracker cells re-anchored on the live sheet
- 39 | jobs kept their due dates to the day; unconfirmed jobs show no date yet
- ~326 | automated tests
- 99 | pull requests merged
- ~50 | open orders on the tracker when measured (Sept 21, 2026)
- Unknown | date the portal opened to every customer
:::

::: note
The tracker is an AppSheet app the client's team built and still runs. I added the portal's fields and the invite button to it, and the client granted read-only access to their Drive. Rollout is careful by design: the portal went live against the real tracker in a review period, with mail going to the client's own reviewers before customers. Since November 3, named customers have received their own order's mail directly. The owner has walked the whole flow and signed off. The shop is keeping the review period on a little longer by its own choice.
:::

:::

## The blueprint

Partway through the build, the client and I agreed in writing what "done" would mean: a short list of conditions, each one either true or not. This is that list as of November 16, 2026: every condition is met. Agreed October 14, 2026.

::: blueprint
- met | Nov 3, 2026 | The shop sends a portal invite from its live tracker, and the customer receives it from the shop's own email domain. | The first customer received their own order's email from the shop's domain on November 3, and a second on November 9.
- met | Oct 2, 2026 | A customer opens their link and sees their real job: status, dates and documents, with no dead buttons. |
- met | Oct 2, 2026 | A customer confirms the order, the tracker updates, and the lead-time clock starts. |
- met | Nov 16, 2026 | Every customer email looks right the first time it sends. | The client's wording changes are in, and every email, including the ones those two customers received, is correct.
- met | Sept 11, 2026 | Estimates and job documents reach the portal through the agreed file-sharing route. | Read-only access to one folder; the portal only serves a file named on that order's own row.
- met | Oct 2, 2026 | The shop updates a job, and the portal shows the change. |
- met | Sept 8, 2026 | Emails come from the shop's own address, never from a test account. | The first one landed in the inbox, not spam.
- met | | The owner walks the whole flow, start to finish, and signs off. | He walked it himself and signed off. The exact date isn't recorded.
:::

Ruled out before the build:

- Any accounting-system integration.
- Customer uploads filing themselves into the job.
- Redesigning the tracker's existing columns.
- Merging the email suite into fewer emails (quoted separately).
- Redesigning the status steps.

## What it looks like

![The customer's portal before they confirm](/case-studies/fabricator-order-portal/img/waiting.jpg "Before confirming: the lead time hasn't started, and the ship date reads Set on confirmation. Fake order.")

![The same order after the customer confirms](/case-studies/fabricator-order-portal/img/confirmed.jpg "After confirming: the clock is running and the due date is set. Fake order.")

![The portal on a phone](/case-studies/fabricator-order-portal/img/phone.jpg "The same page on a phone.")

## How it was designed

Through the build, the whole plan lived on one shared Figma board the client could read: what the customer sees, what changes on their tracker, and what was left out on purpose. The working map underneath it is where the rules were worked out first. Customer details and contact details are blurred.

![The customer's path, start to finish](/case-studies/fabricator-order-portal/img/design-flow.jpg "The customer's path, colour-coded by who acts at each step, and how files come back to the shop.")

![What changes on the tracker](/case-studies/fabricator-order-portal/img/design-tracker.jpg "The tracker gains columns and loses none. The job screen and documents list use example values.")

![What the project is not](/case-studies/fabricator-order-portal/img/design-edges.jpg "The edges, agreed before the build started.")

![The working map](/case-studies/fabricator-order-portal/img/design-working-map.jpg "The working map: gates that hold the clock, reminders that stop themselves, and one update button. Superseded by the plan above, kept because it shows the thinking.")

## The paperwork

These are the documents J2 received, as sent, with people, places, contact details and prices taken out.

::: docs
- Scope Addendum II | 2026-09-scope-addendum-ii.pdf | What was in scope, how it was paid, and the date the work was judged against. | Sept 2026 · 3 pages
- Where we are | 2026-09-18-where-we-are.pdf | A progress report at the scope freeze: eight plain statements of done, and where each stood. | Sept 18, 2026 · 4 pages
:::
