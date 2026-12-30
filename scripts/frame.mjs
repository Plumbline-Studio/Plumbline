// The frame every page wears: the links in <head> that load the look, the bar at the top and the foot.
// Written once here. build-case-studies.mjs and build-resources.mjs use it for the pages they make, and
// `node scripts/frame.mjs` puts it on the pages written by hand (`--check` fails if one is out of date;
// the resources check in CI runs it too).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'storefront');
const ORCHESTRATOR = 'https://orchestrator.plumblinestudio.dev/';

// The type is served from here (storefront/fonts/), so a page asks no other company for it and draws sooner.
export const LOOK = `<link rel="preload" href="/fonts/playfair-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<script src="/js/theme.js"></script>
<link rel="stylesheet" href="/css/look.css">`;
/** The same four lines on a page written by hand, in today's form or the older one that called Google Fonts. */
const LOOK_WAS = /<link rel="(?:preconnect" href="https:\/\/fonts\.googleapis\.com"|preload" href="\/fonts\/)[\s\S]*?<link rel="stylesheet" href="\/css\/look\.css">/;

const PAGES = [['Products', '/products/'], ['How we work', '/partners/'], ['Proof', '/case-studies/'], ['About', '/about/'], ['Resources', '/resources/']];

/** The bar at the top. `here` is the address of the menu entry this page belongs to. */
export const top = (here) => `<header class="top night">
  <div class="bar">
    <a class="brand" href="/"${here === '/' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5l6.4 7.5-6.4 7.5L5.6 12z"/></svg>Plumbline Studio</a>
    <nav class="links" id="menu" aria-label="Site">${PAGES.map(([name, at]) => `<a href="${at}"${at === here ? ' aria-current="page"' : ''}>${name}</a>`).join('')}<a class="signin" href="https://clients.plumblinestudio.dev/">Sign in</a></nav>
    <a class="act" href="${ORCHESTRATOR}">What's stuck?</a>
    <button class="navbtn" type="button" aria-label="Menu" aria-controls="menu" aria-expanded="false" onclick="var t=this.closest('.top');t.classList.toggle('open');this.setAttribute('aria-expanded',t.classList.contains('open'))"><i></i><i></i></button>
  </div>
</header>`;

/** The studio's own accounts, named in the foot of every page. The home page's structured data (`sameAs`)
 *  and llms.txt name the same ones: change them together. Kyle's own LinkedIn is on /about/. */
export const ACCOUNTS = [
  ['LinkedIn', 'https://www.linkedin.com/company/plumbline-studio-roanoke/'],
  ['Facebook', 'https://www.facebook.com/plumblinestudio'],
  ['Instagram', 'https://www.instagram.com/plumblinestudio/'],
  ['X', 'https://x.com/plumblinestudio'],
  ['Reddit', 'https://www.reddit.com/user/plumblinestudio/'],
];
const FOOT_LINKS = [
  ['Work', [['Products', '/products/'], ['Proof', '/case-studies/'], ['How a build runs', '/how-a-build-runs/'], ['Custom software in Roanoke', '/owners/']]],
  ['Studio', [['Meet Kyle', '/about/'], ['How we work', '/partners/'], ['Resources', '/resources/'], ['Straight answers', '/resources/#answers'], ['Trust', '/trust/']]],
  ['Start', [['The Orchestrator', ORCHESTRATOR], ['Book 30 minutes', 'https://calendly.com/plumblinestudio/30min'], ['Client sign in', 'https://clients.plumblinestudio.dev/']]],
];
export const FOOT = `<footer class="foot night">
  <div class="wrap">
    <div class="foot-mark"><p class="tagline">Build it true.</p><p>Plumbline Studio LLC<br>Roanoke, Virginia<br><a href="mailto:kyle@plumblinestudio.dev">kyle@plumblinestudio.dev</a></p><p>In the Roanoke area? <a href="/owners/#roanoke">We can meet in person.</a></p></div>
${FOOT_LINKS.map(([name, links]) => `    <div><h2>${name}</h2><ul>${links.map(([t, at]) => `<li><a href="${at}">${t}</a></li>`).join('')}</ul></div>`).join('\n')}
    <div><h2>Follow</h2><ul>${ACCOUNTS.map(([t, at]) => `<li><a href="${at}" target="_blank" rel="noopener" aria-label="Plumbline Studio on ${t}">${t}</a></li>`).join('')}</ul></div>
    <div class="foot-end"><span class="mode" role="group" aria-label="Look"><button type="button" data-t="dark" aria-pressed="true">Dark</button><button type="button" data-t="light" aria-pressed="false">Light</button></span><button type="button" class="quiet-btn" aria-pressed="false">Quiet Mode</button><a href="/trust/#privacy">Privacy</a><a href="/resources/feed.xml">RSS</a></div>
  </div>
</footer>`;

// ---------- the pages written by hand ----------
const MADE = /^(case-studies|resources)\//;
function handPages(dir = SITE, at = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const name = at + e.name;
    if (e.isDirectory()) return MADE.test(name + '/') ? [] : handPages(path.join(dir, e.name), name + '/');
    return name.endsWith('.html') ? [name] : [];
  });
}
/** Puts the frame on each hand-written page, or lists the ones that differ. */
export function framePages(check) {
  const stale = [];
  for (const name of handPages()) {
    const file = path.join(SITE, name), was = fs.readFileSync(file, 'utf8');
    const here = '/' + name.replace(/index\.html$/, '');
    const now = was
      .replace(LOOK_WAS, () => LOOK)
      .replace(/<header class="top night">[\s\S]*?<\/header>/, () => top(here))
      .replace(/<footer class="foot night">[\s\S]*?<\/footer>/, () => FOOT);
    if (now === was) continue;
    stale.push(name);
    if (!check) fs.writeFileSync(file, now);
  }
  return stale;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), stale = framePages(check);
  console.log(stale.length ? `${check ? 'out of date' : 'framed'}: ${stale.join(', ')}` : 'frame: every page is up to date');
  if (check && stale.length) process.exit(1);
}
