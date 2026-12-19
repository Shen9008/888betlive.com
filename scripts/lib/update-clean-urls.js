'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

const HUB_CANONICAL = [
  ['slots.html', 'slots'],
  ['live-casino.html', 'live-casino'],
  ['table-games.html', 'table-games'],
  ['promotions.html', 'promotions'],
  ['payments.html', 'payments'],
  ['help-center.html', 'help-center'],
  ['about-us.html', 'about-us'],
  ['terms.html', 'terms'],
  ['privacy.html', 'privacy'],
  ['responsible-gambling.html', 'responsible-gambling'],
  ['contact.html', 'contact'],
];

const BODY_REPLACES = [
  ['href="about-us.html#lucas-matsson"', 'href="/about-us#lucas-matsson"'],
  ['href="/about-us.html#lucas-matsson"', 'href="/about-us#lucas-matsson"'],
  ['href="about-us.html#trust-resources"', 'href="/about-us#trust-resources"'],
  ['href="/about-us.html#trust-resources"', 'href="/about-us#trust-resources"'],
  ['https://888betlive.com/about-us.html', 'https://888betlive.com/about-us'],
  ['https://888betlive.com/help-center.html', 'https://888betlive.com/help-center'],
  ['https://888betlive.com/slots.html', 'https://888betlive.com/slots'],
  ['https://888betlive.com/live-casino.html', 'https://888betlive.com/live-casino'],
  ['https://888betlive.com/table-games.html', 'https://888betlive.com/table-games'],
  ['https://888betlive.com/promotions.html', 'https://888betlive.com/promotions'],
  ['https://888betlive.com/payments.html', 'https://888betlive.com/payments'],
  ['https://888betlive.com/terms.html', 'https://888betlive.com/terms'],
  ['https://888betlive.com/privacy.html', 'https://888betlive.com/privacy'],
  ['https://888betlive.com/responsible-gambling.html', 'https://888betlive.com/responsible-gambling'],
  ['href="/help-center.html"', 'href="/help"'],
  ['href="slots.html"', 'href="/slots"'],
  ['href="live-casino.html"', 'href="/live-casino"'],
  ['href="table-games.html"', 'href="/table-games"'],
  ['href="promotions.html"', 'href="/promotions"'],
  ['href="payments.html"', 'href="/payments"'],
  ['href="help-center.html"', 'href="/help-center"'],
  ['href="about-us.html"', 'href="/about-us"'],
  ['href="terms.html"', 'href="/terms"'],
  ['href="privacy.html"', 'href="/privacy"'],
  ['href="responsible-gambling.html"', 'href="/responsible-gambling"'],
  ['href="/slots.html"', 'href="/slots"'],
  ['href="/live-casino.html"', 'href="/live-casino"'],
  ['href="/table-games.html"', 'href="/table-games"'],
  ['href="/promotions.html"', 'href="/promotions"'],
  ['href="/payments.html"', 'href="/payments"'],
  ['href="/help-center.html"', 'href="/help-center"'],
  ['href="/about-us.html"', 'href="/about-us"'],
  ['href="/about"', 'href="/about-us"'],
  ['href="/help"', 'href="/help-center"'],
  ['href="/terms.html"', 'href="/terms"'],
  ['href="/privacy.html"', 'href="/privacy"'],
  ['href="/responsible-gambling.html"', 'href="/responsible-gambling"'],
  ['rel="noopener sponsored"', 'rel="sponsored noopener noreferrer"'],
];

function apply(file) {
  let html = fs.readFileSync(file, 'utf8');
  const base = path.basename(file);
  const hub = HUB_CANONICAL.find(([f]) => f === base);
  if (hub) {
    const [, slug] = hub;
    const url = `https://888betlive.com/${slug}`;
    html = html.replace(
      new RegExp(`href="https://888betlive\\.com/${base.replace('.', '\\.')}"`, 'g'),
      `href="${url}"`,
    );
    html = html.replace(
      new RegExp(`content="https://888betlive\\.com/${base.replace('.', '\\.')}"`, 'g'),
      `content="${url}"`,
    );
    html = html.replace(
      new RegExp(`"url":"https://888betlive\\.com/${base.replace('.', '\\.')}"`, 'g'),
      `"url":"${url}"`,
    );
    html = html.replace(
      new RegExp(`"item":"https://888betlive\\.com/${base.replace('.', '\\.')}"`, 'g'),
      `"item":"${url}"`,
    );
  }
  for (const [from, to] of BODY_REPLACES) {
    html = html.split(from).join(to);
  }
  html = html.replace(/<!--email_off-->\s*/g, '').replace(/\s*<!--email_on-->/g, '');
  fs.writeFileSync(file, html, 'utf8');
}

function walkHtmlFiles(dir, acc = []) {
  const skip = new Set(['node_modules', '.git', 'partials', 'tools', 'dist']);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skip.has(entry.name)) continue;
      walkHtmlFiles(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      acc.push(full);
    }
  }
  return acc;
}

const files = walkHtmlFiles(ROOT);
for (const file of files) {
  apply(file);
}

console.log(`update-clean-urls: ${files.length} HTML files processed`);