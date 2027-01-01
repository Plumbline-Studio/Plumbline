#!/usr/bin/env node
// Builds /resources from storefront/content/resources/*.md (contract in docs/resources.md).
// Same shape as build-case-studies.mjs: no dependencies, no build step on deploy. The generated
// pages are committed, and CI runs this with --check so content and pages never drift apart.
//
//   node scripts/build-resources.mjs          write the pages
//   node scripts/build-resources.mjs --check  fail if a committed page is out of date
//
// Writes: /resources/ (the list, or a friendly "coming soon" while there are no articles),
// /resources/<slug>/ (one article each, with share links, and a "run the example" box when it has code),
// /resources/feed.xml (RSS), and the resources blocks in sitemap.xml and llms.txt.
// Share links are plain links to each network's own share page. No tracking script, no cookie.

import fs from 'node:fs';
import path from 'node:path';
import { ACCOUNTS, FOOT, framePages, LOOK, top } from './frame.mjs';
import { picture } from './pictures.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'storefront');
const CONTENT = path.join(SITE, 'content', 'resources');
const OUT = path.join(SITE, 'resources');
const ORIGIN = 'https://plumblinestudio.dev';
const EXAMPLES = 'https://github.com/Plumbline-Studio/clean-code-examples';
const KYLE = 'https://www.linkedin.com/in/kyleknight-systems/';
const CHECK = process.argv.includes('--check');
const unframed = framePages(CHECK);

const VISIBILITY = ['public', 'unlisted'];
const REQUIRED = ['title', 'summary', 'date', 'visibility'];

// Coming next, shown on the empty list so a visitor knows what the page is for. Topics only:
// each becomes an article once its change is finished and measured, never before.
const COMING = [
  ['Every fix becomes a check', 'When a mistake is fixed once, a small test makes sure it never comes back.'],
  ['Green means green', 'One command says "ready" or "not ready," and it means the same thing on every machine.'],
  ['Approve from pictures, not code', 'Every screen change comes with before and after pictures, so you can say yes without reading code.'],
];

// ---------- front matter: flat `key: value` and `key: [a, b]` ----------
function parseFrontMatter(text, file) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) fail(file, 'no front matter');
  const data = {};
  for (const raw of m[1].split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const kv = /^([a-z_]+):\s*(.*)$/.exec(raw);
    if (!kv) fail(file, `front matter line not understood: "${raw}"`);
    const [, key, value] = kv;
    data[key] = /^\[.*\]$/.test(value)
      ? value.slice(1, -1).split(',').map((s) => unquote(s.trim())).filter(Boolean)
      : unquote(value);
  }
  return { data, body: text.slice(m[0].length) };
}
const unquote = (s) => s.replace(/^(["'])(.*)\1$/, '$2');

function fail(file, msg) {
  console.error(`resources: ${path.relative(ROOT, file)}: ${msg}`);
  process.exit(1);
}

function validate(a, file) {
  for (const k of REQUIRED) if (a[k] === undefined || a[k] === '') fail(file, `missing "${k}"`);
  if (!VISIBILITY.includes(a.visibility)) fail(file, `visibility must be ${VISIBILITY.join(' or ')}; an unfinished article waits in Drive (12 Clean Code / 03 Articles)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) fail(file, 'date must be YYYY-MM-DD');
  if (a.updated && !/^\d{4}-\d{2}-\d{2}$/.test(a.updated)) fail(file, 'updated must be YYYY-MM-DD');
  if (!/^[a-z0-9-]+$/.test(a.slug)) fail(file, 'file name must be a lowercase slug');
  if (a.code && !a.code.startsWith(EXAMPLES + '/')) fail(file, `code must link into ${EXAMPLES} (the public examples repo)`);
  if (a.og && !fs.existsSync(path.join(SITE, a.og))) fail(file, `og picture ${a.og} does not exist`);
  if (a.pdf && !fs.existsSync(path.join(SITE, a.pdf))) fail(file, `pdf ${a.pdf} does not exist (make it first)`);
  if (a.art && !fs.existsSync(path.join(SITE, 'img', 'context', `${a.art}-1200.webp`))) fail(file, `art ${a.art} has no /img/context/${a.art}-1200.webp`);
  if (a.featured !== undefined && !['true', 'false'].includes(a.featured)) fail(file, 'featured must be true or false');
}

// ---------- a small markdown renderer ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}">${t}</a>`);
}
// Context art: a calm decorative photo (a Datum study) under the title. Decorative only (empty alt), never proof.
// Front matter `art: <name>` uses /img/context/<name>-1200.webp and -700.webp. `art_alt:` describes a
// picture that carries meaning of its own (an essay's illustration).
const ctxArt = (name, alt = '') => name ? `  <figure class="ctx-art ${esc(name)}"><img src="/img/context/${esc(name)}-1200.webp" srcset="/img/context/${esc(name)}-700.webp 700w, /img/context/${esc(name)}-1200.webp 1200w" sizes="(min-width: 820px) 760px, 100vw" width="1200" height="800" alt="${esc(alt)}" loading="lazy" decoding="async"></figure>\n` : '';
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Blocks: ## / ### headings, paragraphs, "- " and "1. " lists, images on their own line
// (![alt](src "caption")), `---` on its own line for a section break, and ``` code fences
// (with an optional language).
function render(md, slug) {
  const lines = md.replace(/\r/g, '').split('\n');
  const out = [];
  let para = [], list = null, code = null;
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushList = () => {
    if (!list) return;
    const tag = list.ordered ? 'ol' : 'ul class="diamond"';
    out.push(`<${tag}>${list.items.map((li) => `<li>${inline(li)}</li>`).join('')}</${list.ordered ? 'ol' : 'ul'}>`);
    list = null;
  };
  const flush = () => { flushPara(); flushList(); };
  for (const line of lines) {
    if (code) {
      if (line.trim() === '```') { out.push(`<pre class="code"${code.lang ? ` data-lang="${esc(code.lang)}"` : ''}><code>${esc(code.lines.join('\n'))}</code></pre>`); code = null; }
      else code.lines.push(line);
      continue;
    }
    const t = line.trim();
    let m;
    if ((m = /^```\s*([a-z0-9+-]*)\s*$/i.exec(t))) { flush(); code = { lang: m[1], lines: [] }; continue; }
    if (!t) { flush(); continue; }
    if (t === '---') { flush(); out.push('<hr class="rule break">'); continue; }
    if ((m = /^(#{2,3})\s+(.*)$/.exec(t))) {
      flush();
      const level = m[1].length;
      out.push(`<h${level}${level === 2 ? ` id="${slugify(m[2])}"` : ''}>${inline(m[2])}</h${level}>`);
      if (level === 2) out.push('<hr class="rule">');
      continue;
    }
    if ((m = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/.exec(t))) {
      flush();
      out.push(`<figure><a class="shot" href="${m[2]}"><img ${picture(m[2])} alt="${esc(m[1])}" loading="lazy"></a>${m[3] ? `<figcaption>${inline(m[3])}</figcaption>` : ''}</figure>`);
      continue;
    }
    if ((m = /^(-|\d+\.)\s+(.*)$/.exec(t))) {
      flushPara();
      const ordered = m[1] !== '-';
      if (list && list.ordered !== ordered) flushList();
      (list ||= { ordered, items: [] }).items.push(m[2]);
      continue;
    }
    flushList();
    para.push(t);
  }
  if (code) throw new Error(`${slug}: unclosed code fence`);
  flush();
  return out.join('\n');
}

// ---------- share links ----------
// The link a reader shares carries where it was shared from, so the studio can see which
// network brings people back. Plain query tags on our own URL; nothing is sent anywhere by us.
const tagged = (url, source, campaign) => `${url}?utm_source=${source}&utm_medium=share&utm_campaign=${campaign}`;
const enc = encodeURIComponent;
function shareBar(a, url) {
  const t = (s) => tagged(url, s, a.slug);
  const links = [
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(t('linkedin'))}`],
    ['X', `https://x.com/intent/post?text=${enc(a.title)}&url=${enc(t('x'))}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(t('facebook'))}`],
    ['Email', `mailto:?subject=${enc(a.title)}&body=${enc(`${a.summary}\n\n${t('email')}`)}`],
  ];
  return `<div class="share" aria-label="Share this article">
    <span class="share-label">${a.kind ? `Share this ${a.kind.toLowerCase().replace(/^founder /, "")}` : "Share it"}</span>
    ${links.map(([n, h]) => `<a class="share-btn" href="${esc(h)}"${n === 'Email' ? '' : ' target="_blank" rel="noopener"'}>${n}</a>`).join('\n    ')}
    <button type="button" class="share-btn" data-copy="${esc(t('link'))}">Copy link</button>
  </div>`;
}

// ---------- page shell (the same header and footer as /case-studies) ----------
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const ICONS = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#2c1f33">`;
const ORG = { '@type': 'ProfessionalService', '@id': ORIGIN + '/#studio', name: 'Plumbline Studio', url: ORIGIN + '/' };
const crumbs = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) });
const DEFAULT_OG = '/og/resources.jpg';

// A founder essay saves to a phone's Home Screen as itself: its own manifest starts on the essay,
// not on the site's home page, and carries the essay's own name.
const homeName = (a) => a.home || a.kind.replace(/\b\w/g, (c) => c.toUpperCase());
function essayManifest(a) {
  const base = JSON.parse(fs.readFileSync(path.join(SITE, 'site.webmanifest'), 'utf8'));
  return JSON.stringify({ ...base, id: `/resources/${a.slug}/`, name: a.title, short_name: homeName(a),
    description: a.deck || a.summary, start_url: `/resources/${a.slug}/`, scope: `/resources/${a.slug}/` }, null, 2) + '\n';
}

function head({ title, share, description, canonical, noindex, image, type, jsonld, home }) {
  const img = ORIGIN + (image || DEFAULT_OG);
  const icons = home ? ICONS.replace('href="/site.webmanifest"', `href="${home.manifest}"`)
    + `\n<meta name="apple-mobile-web-app-title" content="${esc(home.name)}">` : ICONS;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="alternate" type="application/rss+xml" title="Plumbline Studio resources" href="${ORIGIN}/resources/feed.xml">
<meta property="og:site_name" content="Plumbline Studio">
<meta property="og:title" content="${esc(share || title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(share || title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${img}">
${icons}
<script type="application/ld+json">
${JSON.stringify(jsonld, null, 1)}
</script>
${LOOK}
</head>
<body>
${top('/resources/')}`;
}


const CTA = `<section class="ctaband">
  <h2>Want this in your own shop?</h2>
  <a class="cta" href="https://calendly.com/plumblinestudio/30min">Book the free 30-minute scoping call</a>
</section>`;

function articlePage(a) {
  const url = `${ORIGIN}/resources/${a.slug}/`;
  const html = render(a.body, a.slug);
  const tags = (a.tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join('');
  const run = a.code ? `  <aside class="runbox" aria-label="Run the example">
    <p class="eyebrow">Try it yourself</p>
    <p>The example for this article is small and runs on your own computer. No account needed.</p>
${a.run ? `    <pre class="code"><code>${esc(a.run)}</code></pre>\n` : ''}    <a class="cta" href="${a.code}" target="_blank" rel="noopener">See the code on GitHub</a>
  </aside>` : '';
  // A founder essay (or any article with `pdf:`) offers a branded PDF to keep or share.
  const pdfBox = a.pdf ? `  <aside class="runbox pdfbox" aria-label="Get the PDF">
    <p class="eyebrow">Take it with you</p>
    <p>A branded PDF of this ${a.kind ? esc(a.kind.toLowerCase()) : 'article'}, to keep, print or pass along.</p>
    <a class="cta" href="${a.pdf}" download>Download the PDF</a>
  </aside>` : '';
  return `${head({ title: `${a.search_title || a.title} · Plumbline Studio`, share: `${a.title} · Plumbline Studio`, description: a.meta || a.summary, canonical: url, noindex: a.visibility === 'unlisted', image: a.og, type: 'article', home: a.kind ? { manifest: `/resources/${a.slug}/app.webmanifest`, name: homeName(a) } : null, jsonld: { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: a.title, description: a.meta || a.summary, url, mainEntityOfPage: url, datePublished: a.date, dateModified: a.updated || a.date, image: ORIGIN + (a.og || DEFAULT_OG),
      ...(a.kind ? { genre: a.kind, keywords: (a.tags || []).join(', ') } : {}),
      author: { '@type': 'Person', '@id': ORIGIN + '/#kyle', name: 'Kyle Knight', url: ORIGIN + '/about/' }, publisher: ORG },
    crumbs([['Home', ORIGIN + '/'], ['Resources', ORIGIN + '/resources/'], [a.title, url]]),
  ] } })}
<main class="case article">
<div class="masthead night"><div class="wrap">
  <a class="back" href="/resources/">All resources</a>
  <header class="case-head">
    <p class="eyebrow">${a.kind ? esc(a.kind) : 'Resources'} · ${fmtDate(a.date)}</p>
    <h1>${esc(a.title)}</h1>
    <p class="lede">${esc(a.deck || a.summary)}</p>${a.byline ? `\n    <p class="byline">${esc(a.byline)}${a.pdf ? ` · <a href="${a.pdf}" download>PDF</a>` : ''}</p>` : ''}
    ${tags ? `<span class="pills">${tags}</span>` : ''}
  </header>
</div></div>
<div class="wrap">
${ctxArt(a.art, a.art_alt)}  ${shareBar(a, url)}
  <article class="body">
${html}
  </article>
${run}${pdfBox}
  ${shareBar(a, url)}
${a.companion ? `  <section class="companion" aria-label="The companion essay">\n${essayCard(bySlug.get(a.companion), 'The companion essay')}\n  </section>\n` : ''}  <p class="source"><a href="/content/resources/${a.slug}.md">Get this article as Markdown</a>.</p>
${CTA}
  <p class="source">Want more like this? <a href="${KYLE}" target="_blank" rel="noopener">Connect with me on LinkedIn</a>, or <a href="${ACCOUNTS[0][1]}" target="_blank" rel="noopener">follow Plumbline Studio</a> there.</p>
</div>
</main>
${FOOT}
<script src="/resources/share.js" defer></script>
</body>
</html>
`;
}

// "Behind the work": case studies about how my own studio runs. Their pages stay under /case-studies/,
// but they are listed here, not on the Proof index (their front matter says `listing: behind`).
const CASES = path.join(SITE, 'content', 'case-studies');
function behindTheWork() {
  if (!fs.existsSync(CASES)) return [];
  return fs.readdirSync(CASES).filter((f) => f.endsWith('.md')).map((f) => {
    const m = /^---\n([\s\S]*?)\n---/.exec(fs.readFileSync(path.join(CASES, f), 'utf8'));
    const d = {};
    for (const line of (m ? m[1] : '').split('\n')) { const kv = /^([a-z_]+):\s*(.*)$/.exec(line); if (kv) d[kv[1]] = unquote(kv[2]); }
    return { ...d, slug: f.replace(/\.md$/, ''), order: Number(d.order) };
  }).filter((c) => c.listing === 'behind' && c.visibility === 'public').sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

// `featured: true` puts an article above the list as a foundational read (with its art, if any).
// `companion: <slug>` puts the same card at the foot of an article, for the essay that goes with it.
const essayCard = (a, kicker) => `  <a class="essay-card" href="/resources/${a.slug}/">
${a.art ? `    <img class="${esc(a.art)}" src="/img/context/${esc(a.art)}-700.webp" srcset="/img/context/${esc(a.art)}-700.webp 700w, /img/context/${esc(a.art)}-1200.webp 1200w" sizes="(min-width: 820px) 420px, 100vw" width="1200" height="800" alt="" loading="lazy" decoding="async">\n` : ''}    <span class="essay-text">
      <span class="kicker">${esc(kicker || a.kind || 'Start with this')}</span>
      <h2>${esc(a.title)}</h2>
      <p>${esc(a.summary)}</p>
      <span class="essay-more">Read the essay</span>
    </span>
  </a>`;
// The answer pages are written by hand in storefront/answers/. The Resources list points to these.
const ANSWERS = [
  ['what-to-automate-first', 'What should I automate first in my business?', 'Four questions to score the work on your plate, and the rule to write before you touch any software.'],
  ['buy-software-or-build-it', 'Should I buy software, build it with AI, or pay someone?', 'Where each one works, and who looks after it in six months.'],
  ['buy-or-build-a-customer-portal', 'Should I buy a customer portal or have one built?', 'What to try by hand first, when shop software is enough, and when to build.'],
  ['customer-approval-portal-cost', 'How much does a customer approval portal cost?', 'Two sample jobs, what other builders publish, and when renting software is enough.'],
  ['did-the-job-make-money', 'How do I know if a job made what I quoted?', 'Five lines per job, a column for approved changes, and a worked example.'],
  ['keep-old-revisions-off-the-shop-floor', 'How do I keep old revisions off the shop floor?', 'How to recall paper after a change, and when paper stops being enough.'],
];

function indexPage(all) {
  // Essays read in the order they were written; two of them sit side by side as a pair.
  const feat = all.filter((a) => a.featured === 'true').sort((x, y) => x.date.localeCompare(y.date));
  const list = all.filter((a) => a.featured !== 'true');
  const cards = list.map((a) => `  <a class="card" href="/resources/${a.slug}/">
    <span class="cbody">
      <span class="client">${fmtDate(a.date)}</span>
      <h2>${esc(a.title)}</h2>
      <p>${esc(a.summary)}</p>
      <span class="pills">${a.code ? '<span class="pill k">Runnable example</span>' : ''}${(a.tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</span>
    </span>
  </a>`).join('\n');
  const behind = behindTheWork();
  const empty = `  <section class="soon" aria-label="Coming soon">
    <p class="eyebrow">Coming soon</p>
    <h2>The first articles are being written now</h2>
    <p>Each one tells a real change to how we build: what went wrong, what we changed, and what the numbers said after. Every article links to a small example you can run.</p>
    <ol class="next">
${COMING.map(([t, s]) => `      <li><b>${esc(t)}</b><span>${esc(s)}</span></li>`).join('\n')}
    </ol>
    <p class="muted-note">Want to know when the first one is out? <a href="/resources/feed.xml">Follow the RSS feed</a>, or watch the <a href="${EXAMPLES}">examples on GitHub</a>.</p>
  </section>`;
  return `${head({ title: 'Answers and essays for owner-operators · Plumbline Studio', description: 'For owners who want the business to run without everything passing through them: straight answers on automation and custom tools, essays, and how I build.', canonical: `${ORIGIN}/resources/`, type: 'website', jsonld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'Answers and essays for owner-operators', url: `${ORIGIN}/resources/`, publisher: ORG,
    mainEntity: { '@type': 'ItemList', itemListElement: [...ANSWERS.map(([slug, q]) => [q, `/answers/${slug}/`]), ...all.map((a) => [a.title, `/resources/${a.slug}/`])].map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, url: ORIGIN + at })) } }, crumbs([['Home', ORIGIN + '/'], ['Resources', `${ORIGIN}/resources/`]])] } })}
<main class="index">
<div class="masthead night">
  <header class="hero wrap">
    <p class="kicker">Resources</p>
    <h1>How we build it true</h1>
    <p class="lede">Short, plain articles on how we build software you can trust, and on the tools our partners use. When an article has code, it comes with a small example you can run yourself.</p>
  </header>
</div>
<div class="wrap">
${feat.length ? `  <section class="featured${feat.length > 1 ? ' pair' : ''}" aria-label="Why Plumbline exists">
${feat.map((a) => essayCard(a)).join('\n')}
  </section>
` : ctxArt('shelf')}${list.length ? `  <div class="grid">\n${cards}\n  </div>` : empty}
  <section class="index-head" id="answers">
    <h2>Questions owners ask</h2>
    <p>One question to a page, answered completely, for owner operators who want to automate. <a href="/answers/">All the answers</a></p>
  </section>
  <div class="grid">
${ANSWERS.map(([slug, q, s]) => `  <a class="card" href="/answers/${slug}/">
    <span class="cbody">
      <h2>${esc(q)}</h2>
      <p>${esc(s)}</p>
    </span>
  </a>`).join('\n')}
  </div>
${behind.length ? `  <section class="index-head" id="behind-the-work">
    <h2>Behind the work</h2>
    <p>How my own studio runs. This is not client work. Some of it is still being built, and each page shows where it stands.</p>
  </section>
  <div class="grid">
${behind.map((c) => `  <a class="card" href="/case-studies/${c.slug}/">
    <span class="cbody">
      <span class="client">${esc(c.client)}</span>
      <h2>${esc(c.title)}</h2>
      <p>${esc(c.summary)}</p>
    </span>
  </a>`).join('\n')}
  </div>` : ''}
${CTA}
</div>
</main>
${FOOT}
</body>
</html>
`;
}

function feed(list) {
  const items = list.map((a) => `  <item>
    <title>${esc(a.title)}</title>
    <link>${ORIGIN}/resources/${a.slug}/</link>
    <guid isPermaLink="true">${ORIGIN}/resources/${a.slug}/</guid>
    <pubDate>${new Date(a.date + 'T12:00:00Z').toUTCString()}</pubDate>
    <description>${esc(a.summary)}</description>
  </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Plumbline Studio resources</title>
  <link>${ORIGIN}/resources/</link>
  <atom:link href="${ORIGIN}/resources/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Short, plain articles on how we build software you can trust, and on the tools our partners use.</description>
  <language>en-us</language>
${items}
</channel>
</rss>
`;
}

function replaceBlock(text, name, block, file) {
  const re = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?([ \\t]*<!-- ${name}:end -->)`);
  if (!re.test(text)) fail(file, `missing the ${name}:start / ${name}:end markers`);
  return text.replace(re, `$1\n${block}\n$2`);
}

// ---------- build ----------
const files = fs.existsSync(CONTENT) ? fs.readdirSync(CONTENT).filter((f) => f.endsWith('.md')).sort() : [];
const all = files.map((f) => {
  const file = path.join(CONTENT, f);
  const { data, body } = parseFrontMatter(fs.readFileSync(file, 'utf8'), file);
  const a = { ...data, slug: f.replace(/\.md$/, ''), body };
  validate(a, file);
  return a;
});
const bySlug = new Map(all.map((a) => [a.slug, a]));
for (const a of all) if (a.companion && !bySlug.has(a.companion)) fail(path.join(CONTENT, `${a.slug}.md`), `companion "${a.companion}" is not an article`);
const newest = (x, y) => y.date.localeCompare(x.date) || x.slug.localeCompare(y.slug);
const pub = all.filter((a) => a.visibility === 'public').sort(newest);

const outputs = new Map();
outputs.set(path.join(OUT, 'index.html'), indexPage(pub));
outputs.set(path.join(OUT, 'feed.xml'), feed(pub));
for (const a of all) outputs.set(path.join(OUT, a.slug, 'index.html'), articlePage(a));
for (const a of all.filter((x) => x.kind)) outputs.set(path.join(OUT, a.slug, 'app.webmanifest'), essayManifest(a));

const changed = (a) => a.updated || a.date; // the day the page last changed, for the site map
const sitemapFile = path.join(SITE, 'sitemap.xml');
outputs.set(sitemapFile, replaceBlock(fs.readFileSync(sitemapFile, 'utf8'), 'resources',
  [`  <url><loc>${ORIGIN}/resources/</loc><lastmod>${pub.map(changed).sort().pop()}</lastmod></url>`].concat(pub.map((a) => `  <url><loc>${ORIGIN}/resources/${a.slug}/</loc><lastmod>${changed(a)}</lastmod></url>`)).join('\n'), sitemapFile));

const llmsFile = path.join(SITE, 'llms.txt');
outputs.set(llmsFile, replaceBlock(fs.readFileSync(llmsFile, 'utf8'), 'resources',
  ['## Resources', '', `Short, plain articles on how we build and on the tools our partners use; articles with code link a runnable example: [Resources](${ORIGIN}/resources/), [RSS](${ORIGIN}/resources/feed.xml), [example code](${EXAMPLES}).`]
    .concat(pub.length ? pub.map((a) => `- [${a.title}](${ORIGIN}/resources/${a.slug}/): ${a.summary} [Markdown](${ORIGIN}/content/resources/${a.slug}.md)`) : ['- No articles yet. The first is on the way.']).join('\n'), llmsFile));

// A folder for an article that no longer exists in content is stale: --check flags it, a build removes it.
const keep = new Set(all.map((a) => a.slug));
const stale = fs.existsSync(OUT) ? fs.readdirSync(OUT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !keep.has(d.name) && fs.existsSync(path.join(OUT, d.name, 'index.html')))
  .map((d) => path.join(OUT, d.name)) : [];

let drift = 0;
for (const [file, text] of outputs) {
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (now === text) continue;
  drift++;
  if (CHECK) console.error(`out of date: ${path.relative(ROOT, file)}`);
  else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
}
for (const file of stale) {
  drift++;
  if (CHECK) console.error(`stale resources folder with no content: ${path.relative(ROOT, file)}`);
  else fs.rmSync(file, { recursive: true });
}
if (CHECK && unframed.length) { console.error(`pages wearing an old frame: ${unframed.join(', ')}. Run: node scripts/frame.mjs`); process.exit(1); }
if (CHECK && drift) { console.error('Run: node scripts/build-resources.mjs'); process.exit(1); }
console.log(`resources: ${all.length} built (${pub.length} public, ${all.length - pub.length} unlisted)${CHECK ? ', all up to date' : `, ${drift} file(s) written`}`);
