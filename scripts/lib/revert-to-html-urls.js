'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

const REPLACEMENTS = [
  [/\bhref="\/slots"/g, 'href="/slots.html"'],
  [/\bhref="\/live-casino"/g, 'href="/live-casino.html"'],
  [/\bhref="\/table-games"/g, 'href="/table-games.html"'],
  [/\bhref="\/promotions"/g, 'href="/promotions.html"'],
  [/\bhref="\/payments"/g, 'href="/payments.html"'],
  [/\bhref="\/terms"/g, 'href="/terms.html"'],
  [/\bhref="\/privacy"/g, 'href="/privacy.html"'],
  [/\bhref="\/contact"/g, 'href="/contact.html"'],
  [/\bhref="\/responsible-gambling"/g, 'href="/responsible-gambling.html"'],
  [/\bhref="\/help"/g, 'href="/help-center.html"'],
  [/\bhref="\/about(?!-us)/g, 'href="/about-us.html"'],
  [/\bhref="\/about#lucas-matsson"/g, 'href="/about-us.html#lucas-matsson"'],
  [/\bhref="\/about#trust-resources"/g, 'href="/about-us.html#trust-resources"'],
  [/https:\/\/888betlive\.com\/slots(?!\.html)/g, 'https://888betlive.com/slots.html'],
  [/https:\/\/888betlive\.com\/live-casino(?!\.html)/g, 'https://888betlive.com/live-casino.html'],
  [/https:\/\/888betlive\.com\/table-games(?!\.html)/g, 'https://888betlive.com/table-games.html'],
  [/https:\/\/888betlive\.com\/promotions(?!\.html)/g, 'https://888betlive.com/promotions.html'],
  [/https:\/\/888betlive\.com\/payments(?!\.html)/g, 'https://888betlive.com/payments.html'],
  [/https:\/\/888betlive\.com\/terms(?!\.html)/g, 'https://888betlive.com/terms.html'],
  [/https:\/\/888betlive\.com\/privacy(?!\.html)/g, 'https://888betlive.com/privacy.html'],
  [/https:\/\/888betlive\.com\/contact(?!\.html)/g, 'https://888betlive.com/contact.html'],
  [/https:\/\/888betlive\.com\/responsible-gambling(?!\.html)/g, 'https://888betlive.com/responsible-gambling.html'],
  [/https:\/\/888betlive\.com\/help(?!-center)/g, 'https://888betlive.com/help-center.html'],
  [/https:\/\/888betlive\.com\/about(?!-us)/g, 'https://888betlive.com/about-us.html'],
];

function walk(dir, acc = []) {
  const skip = new Set(['node_modules', '.git', 'partials', 'tools', 'dist']);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skip.has(entry.name)) continue;
      walk(full, acc);
    } else if (entry.name.endsWith('.html') || entry.name === 'sitemap.xml') {
      acc.push(full);
    }
  }
  return acc;
}

for (const file of walk(ROOT)) {
  let text = fs.readFileSync(file, 'utf8');
  for (const [re, to] of REPLACEMENTS) {
    text = text.replace(re, to);
  }
  fs.writeFileSync(file, text, 'utf8');
}

console.log('revert-to-html-urls: done');