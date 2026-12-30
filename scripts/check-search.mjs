// What a search engine or an AI assistant needs from every page, checked in CI:
// one <h1>, a title and a description of a sensible length that no other page uses, the page's own address as
// canonical, structured data that parses, questions in that data that a reader can also see, sizes and alt text
// on pictures, a place in the site map, and a link in from another page.
//
//   node scripts/check-search.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'storefront');
const ORIGIN = 'https://plumblinestudio.dev';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' ? [path.join(d, e.name)] : []));
const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const attr = (html, re) => { const m = re.exec(html); return m ? plain(m[1]) : ''; };

const sitemap = fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8');
const pages = walk(SITE).map((file) => ({ at: '/' + path.relative(SITE, file).split(path.sep).join('/').replace(/index\.html$/, ''), html: fs.readFileSync(file, 'utf8') }));
const bad = [], seen = { title: new Map(), description: new Map() }, linked = new Set();
for (const p of pages) for (const m of p.html.matchAll(/href="(\/[^"#?]*)/g)) if (m[1] !== p.at) linked.add(m[1]);

for (const { at, html } of pages) {
  const say = (what) => bad.push(`${at}: ${what}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) continue;
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) say(`${h1} <h1> headings, not one`);
  const title = attr(html, /<title>([\s\S]*?)<\/title>/), description = attr(html, /<meta name="description" content="([^"]*)"/);
  if (title.length < 15 || title.length > 80) say(`title is ${title.length} characters`);
  if (description.length < 70 || description.length > 175) say(`description is ${description.length} characters`);
  for (const [k, v] of [['title', title], ['description', description]]) {
    if (seen[k].has(v)) say(`same ${k} as ${seen[k].get(v)}`); else seen[k].set(v, at);
  }
  if (!html.includes(`<link rel="canonical" href="${ORIGIN}${at}">`)) say('canonical is not its own address');
  if (!sitemap.includes(`<loc>${ORIGIN}${at}</loc>`)) say('not in sitemap.xml');
  if (at !== '/' && !linked.has(at)) say('no other page links to it');
  for (const m of html.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<img\s[^>]*>/g)) {
    if (!/\salt="/.test(m[0])) say(`picture with no alt: ${m[0].slice(0, 90)}`);
    if (!/\swidth="\d/.test(m[0]) && !/\.svg"/.test(m[0])) say(`picture with no size: ${m[0].slice(0, 90)}`);
  }
  const words = plain(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' '));
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data; try { data = JSON.parse(m[1]); } catch (e) { say(`structured data does not parse: ${e.message}`); continue; }
    (function look(d) {
      if (Array.isArray(d)) return d.forEach(look);
      if (!d || typeof d !== 'object') return;
      if (d['@type'] === 'Question' && !words.includes(plain(String(d.name)))) say(`a question in the data is not on the page: "${d.name}"`);
      Object.values(d).forEach(look);
    })(data);
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`search: ${pages.length} pages checked, all in order`);
