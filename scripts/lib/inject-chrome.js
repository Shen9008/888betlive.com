'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const PARTIALS = path.join(ROOT, 'partials');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.cursor',
  'dist',
  'partials',
  'tools',
]);

const SKIP_CTA = new Set(['404.html']);

const HOME_HREF = [
  ['href="index.html"', 'href="/"'],
  ['href="/index.html"', 'href="/"'],
  ['href="index.html#', 'href="/#'],
];

function readPartial(name) {
  return fs.readFileSync(path.join(PARTIALS, name), 'utf8').trim();
}

function wrap(id, inner) {
  return `<!--ssr:${id}-->\n${inner}\n<!--/ssr:${id}-->`;
}

function replaceSlot(html, id, inner) {
  const wrapped = wrap(id, inner);
  const marked = new RegExp(`<!--ssr:${id}-->[\\s\\S]*?<!--/ssr:${id}-->`, 'i');
  if (marked.test(html)) return html.replace(marked, wrapped);
  const empty = new RegExp(`<div id="${id}"></div>`, 'i');
  if (empty.test(html)) return html.replace(empty, wrapped);
  return html;
}

function isBlogArticle(rel) {
  return /^blog\/[^/]+\/index\.html$/.test(rel);
}

function insertCta(html, ctaHtml, rel) {
  if (SKIP_CTA.has(rel) || isBlogArticle(rel) || rel.startsWith('scripts/')) return html;
  const wrapped = wrap('partial-cta', ctaHtml);
  if (/<!--ssr:partial-cta-->/.test(html)) {
    return html.replace(/<!--ssr:partial-cta-->[\s\S]*?<!--\/ssr:partial-cta-->/i, wrapped);
  }
  if (/<div id="partial-cta"><\/div>/i.test(html)) {
    return html.replace(/<div id="partial-cta"><\/div>/i, wrapped);
  }
  return html.replace(
    /(<main[^>]*>\s*(?:<nav class="breadcrumbs[\s\S]*?<\/nav>\s*)?<section[\s\S]*?<\/section>)/i,
    `$1\n        ${wrapped}`,
  );
}

function stripEmailObfuscation(html) {
  return html
    .replace(/<!--email_off-->\s*/g, '')
    .replace(/\s*<!--email_on-->/g, '');
}

function rewriteHomeHrefs(html) {
  let out = html;
  for (const [from, to] of HOME_HREF) {
    out = out.split(from).join(to);
  }
  return out;
}

function ensureLlmsLink(html) {
  if (html.includes('rel="llms"')) return html;
  if (!html.includes('</head>')) return html;
  return html.replace('</head>', '    <link rel="llms" href="/llms.txt">\n</head>');
}

function walkHtmlFiles(dir, acc = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkHtmlFiles(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      acc.push(full);
    }
  }
  return acc;
}

function injectChrome(opts = {}) {
  const header = readPartial('header.html');
  const footer = readPartial('footer.html');
  const cta = readPartial('cta-banner.html');

  const files = opts.files || walkHtmlFiles(ROOT);
  let changed = 0;

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    if (rel.startsWith('partials/')) continue;

    let html = fs.readFileSync(file, 'utf8');
    const original = html;

    html = replaceSlot(html, 'partial-header', header);
    html = replaceSlot(html, 'partial-footer', footer);
    html = insertCta(html, cta, rel);
    html = rewriteHomeHrefs(html);
    html = stripEmailObfuscation(html);
    html = ensureLlmsLink(html);

    if (html !== original) {
      fs.writeFileSync(file, html, 'utf8');
      changed += 1;
    }
  }

  return { files: files.length, changed };
}

if (require.main === module) {
  const result = injectChrome();
  console.log(`inject-chrome: updated ${result.changed} of ${result.files} HTML files`);
}

module.exports = { injectChrome };
