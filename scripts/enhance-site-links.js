'use strict';

const fs = require('fs');
const path = require('path');
const { injectAllInternalLinks } = require('./lib/inject-internal-links.js');

const ROOT = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT, 'blog');
const BLOGS_JSON = path.join(ROOT, 'assets/data/blogs.json');

const PROSE_INNER =
  /(<div class="article-prose(?: [^"]*)?">\s*)([\s\S]*?)(\s*<\/div>\s*\n(?:\s*<!--ssr:blog-eeat-resources-->[\s\S]*?<!--\/ssr:blog-eeat-resources-->\s*\n)?\s*<aside class="blog-end-cta")/;

const RELATED_PANEL =
  /<section class="blog-related-panel" id="related-posts"[\s\S]*?<\/section>/;

const SIDEBAR_LIST =
  /(<ul class="blog-sidebar-list" id="sidebar-posts">)[\s\S]*?(<\/ul>)/;

const HUB_MAIN_END = /(\s*<\/main>)/;

const HUB_PAGES = new Map([
  ['index', ['888bet', 'guide', 'bonus', 'withdrawal', 'live']],
  ['slots', ['slot', 'megaways', 'rtp', 'volatility', 'jackpot']],
  ['live-casino', ['live', 'baccarat', 'roulette', 'dealer', 'blackjack']],
  ['table-games', ['blackjack', 'roulette', 'baccarat', 'poker', 'rng']],
  ['promotions', ['bonus', 'wagering', 'cashback', 'free bet', 'promotion']],
  ['payments', ['withdrawal', 'payout', 'deposit', 'payment', 'transaction']],
  ['help-center', ['registration', 'join', 'kyc', 'help', 'account']],
  ['about-us', ['888betlive', 'platform', 'trust', 'review']],
  ['responsible-gambling', ['responsible', 'habit', 'limit', 'safer']],
]);

const EXTERNAL_EEAT =
  '<p class="hub-editorial-links__external">Independent references: ' +
  '<a href="https://www.gamingcontrolcuracao.org/" target="_blank" rel="noopener noreferrer">Curaçao Gaming Authority</a> · ' +
  '<a href="https://cert.cga.cw/" target="_blank" rel="noopener noreferrer">CGA certificate portal</a> · ' +
  '<a href="https://www.begambleaware.org/" target="_blank" rel="noopener noreferrer">BeGambleAware</a> · ' +
  '<a href="https://www.gamcare.org.uk/" target="_blank" rel="noopener noreferrer">GamCare</a> · ' +
  '<a href="https://gamblingtherapy.org/" target="_blank" rel="noopener noreferrer">Gambling Therapy</a> · ' +
  '<a href="https://www.responsiblegambling.org/" target="_blank" rel="noopener noreferrer">Responsible Gambling Council</a>.</p>';

const EEAT_BLOCK_MARKER = '<!--ssr:blog-eeat-resources-->';

function loadBlogs() {
  return JSON.parse(fs.readFileSync(BLOGS_JSON, 'utf8'));
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scorePost(post, terms) {
  const hay = `${post.slug} ${post.title} ${post.focus_keyword || ''} ${(post.keywords || []).join(' ')}`.toLowerCase();
  let score = 0;
  for (const t of terms) {
    if (hay.includes(t.toLowerCase())) score += 2;
  }
  return score;
}

function pickPosts(blogs, terms, limit, excludeSlug) {
  return blogs
    .filter((b) => b.slug !== excludeSlug)
    .map((b) => ({ post: b, score: scorePost(b, terms) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.post.published_date || '').localeCompare(a.post.published_date || '');
    })
    .slice(0, limit)
    .map((x) => x.post);
}

function buildPostListItems(posts) {
  return posts
    .map(
      (p) =>
        `<li><a href="/blog/${p.slug}/">${escapeHtml(p.title)}</a></li>`,
    )
    .join('\n              ');
}

function buildEeatResources(post) {
  const hubs =
    '<p class="blog-eeat-resources__hubs">888bet guides: ' +
    '<a href="/">Home</a> · <a href="/slots">Slots</a> · <a href="/live-casino">Live casino</a> · ' +
    '<a href="/table-games">Table games</a> · <a href="/promotions">Promotions</a> · ' +
    '<a href="/payments">Payments</a> · <a href="/help">Help Center</a> · <a href="/about">About</a>.</p>';
  return (
    `${EEAT_BLOCK_MARKER}\n` +
    `          <section class="blog-eeat-resources" aria-labelledby="blog-eeat-heading">\n` +
    `            <h2 id="blog-eeat-heading">Editorial resources &amp; trust</h2>\n` +
    `            <p>Reviewed by <a href="/about#lucas-matsson">Lucas Matsson</a> for <a href="/about">888bet Live</a>. ` +
    `We are an independent guide — not the operator. Operator licence stated as Curaçao Gaming Authority ` +
    `<strong>OGL/2024/1262/0493</strong> (<a href="https://www.gamingcontrolcuracao.org/" target="_blank" rel="noopener noreferrer">verify on CGA</a>).</p>\n` +
    `            ${hubs}\n` +
    `            <p>Correction? <a href="/contact">Contact editorial</a> or email ` +
    `<a href="mailto:sparta4444@protonmail.com">sparta4444@protonmail.com</a>.</p>\n` +
    `            <p class="blog-eeat-resources__external">Safer play: ` +
    `<a href="/responsible-gambling">Responsible gambling hub</a> · ` +
    `<a href="https://www.begambleaware.org/" target="_blank" rel="noopener noreferrer">BeGambleAware</a> · ` +
    `<a href="https://www.gamcare.org.uk/" target="_blank" rel="noopener noreferrer">GamCare</a>.</p>\n` +
    `          </section>\n` +
    `          <!--/ssr:blog-eeat-resources-->`
  );
}

function buildHubSection(pageKey, blogs) {
  const terms = HUB_PAGES.get(pageKey) || ['888bet'];
  const posts = pickPosts(blogs, terms, 5, null);
  const headingId = `hub-editorial-${pageKey.replace(/[^a-z0-9]+/gi, '-')}`;
  const list = buildPostListItems(posts);
  return (
    `\n        <section class="section hub-editorial-links section--tight" aria-labelledby="${headingId}">\n` +
    `            <div class="container prose">\n` +
    `                <h2 id="${headingId}">From the 888bet Live blog</h2>\n` +
    `                <p>Curated reading for this topic, reviewed by <a href="/about#lucas-matsson">Lucas Matsson</a>. ` +
    `Browse all posts on the <a href="/blog/">blog index</a> or jump to hubs: ` +
    `<a href="/slots">slots</a>, <a href="/live-casino">live casino</a>, <a href="/promotions">promotions</a>, ` +
    `<a href="/payments">payments</a>, <a href="/help">help</a>.</p>\n` +
    `                <ul class="hub-editorial-links__list">\n              ${list}\n                </ul>\n` +
    `                ${EXTERNAL_EEAT}\n` +
    `            </div>\n` +
    `        </section>\n`
  );
}

function getArticlePaths() {
  const paths = [];
  for (const e of fs.readdirSync(BLOG_DIR, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = path.join(BLOG_DIR, e.name, 'index.html');
    if (fs.existsSync(p)) paths.push(p);
  }
  return paths;
}

const LEGACY_PROSE =
  /<div class="article-prose blog-prose">\s*([\s\S]*?)(\s*<section class="section section--tight blog-inline-cta">)/;

const LEGACY_RELATED =
  /<section class="article-related blog-related" id="related-posts"[\s\S]*?<\/section>/;

function normalizeRelativeHubLinks(html) {
  return html
    .split('../../promotions.html').join('/promotions')
    .split('../../help-center.html').join('/help')
    .split('../../about-us.html').join('/about')
    .split('../../slots.html').join('/slots')
    .split('../../live-casino.html').join('/live-casino')
    .split('../../table-games.html').join('/table-games')
    .split('../../payments.html').join('/payments');
}

function enhanceLegacyArticle(filePath, blogs, slug, blogEntry) {
  let html = normalizeRelativeHubLinks(fs.readFileSync(filePath, 'utf8'));
  const match = html.match(LEGACY_PROSE);
  if (!match) return null;

  let inner = match[1];
  const relatedSlugs = new Set(blogEntry?.related_posts || []);
  let bodyHtml = injectAllInternalLinks(inner, blogs, slug, {
    relatedSlugs,
    maxLinks: 8,
    maxHubLinks: 5,
  });
  const editorialTail =
    '<p class="editorial-more-links"><strong>888bet Live guides:</strong> ' +
    '<a href="/slots">Slots</a> · <a href="/live-casino">Live casino</a> · ' +
    '<a href="/promotions">Promotions</a> · <a href="/payments">Payments</a> · ' +
    '<a href="/help">Help</a> · <a href="/blog/">Blog index</a>.</p>';
  if (!bodyHtml.includes('editorial-more-links')) {
    bodyHtml = `${bodyHtml}\n${editorialTail}`;
  }

  const eeat = buildEeatResources(blogEntry);
  html = html.replace(
    LEGACY_PROSE,
    `<div class="article-prose blog-prose">\n${bodyHtml}\n          </div>\n\n          ${eeat}\n\n$2`,
  );

  const relatedFromMeta = (blogEntry?.related_posts || [])
    .map((s) => blogs.find((b) => b.slug === s))
    .filter(Boolean);
  const relatedHtml = buildPostListItems(relatedFromMeta.slice(0, 4));
  const relatedSection =
    `<section class="article-related blog-related" id="related-posts" aria-label="Related posts">\n` +
    `            <h2 class="section__title blog-related__title">Related posts</h2>\n` +
    `            <ul class="blog-related-list">\n              ${relatedHtml}\n            </ul>\n` +
    `          </section>`;
  if (LEGACY_RELATED.test(html)) {
    html = html.replace(LEGACY_RELATED, relatedSection);
  }

  const recent = pickPosts(blogs, ['cashback', 'bonus', '888bet'], 6, slug);
  const sidebarHtml = buildPostListItems(recent);
  html = html.replace(
    /<ul class="blog-sidebar-list" id="sidebar-posts">[\s\S]*?<\/ul>/,
    `<ul class="blog-sidebar-list" id="sidebar-posts">\n              ${sidebarHtml}\n            </ul>`,
  );
  html = html.replace('../../promotions.html', '/promotions');

  fs.writeFileSync(filePath, html, 'utf8');
  return { status: 'updated', legacy: true };
}

function enhanceArticle(filePath, blogs, force) {
  let html = fs.readFileSync(filePath, 'utf8');
  const slug = path.basename(path.dirname(filePath));
  const blogEntry = blogs.find((b) => b.slug === slug);

  if (html.includes('article-prose blog-prose')) {
    const legacy = enhanceLegacyArticle(filePath, blogs, slug, blogEntry);
    if (legacy) return legacy;
  }
  const relatedSlugs = new Set(blogEntry?.related_posts || []);

  const proseMatch = html.match(PROSE_INNER);
  if (!proseMatch) return { status: 'skip', reason: 'prose block' };

  let inner = proseMatch[2];
  if (force) {
    inner = inner.replace(/<a href="\/blog\/[^"]+\/"[^>]*>([^<]+)<\/a>/g, '$1');
    inner = inner.replace(/<a href="\/(slots|live-casino|table-games|promotions|payments|help|about|responsible-gambling|#lucas-matsson)[^"]*">([^<]+)<\/a>/g, '$2');
    inner = inner.replace(/<a href="\/">([^<]+)<\/a>/g, '$1');
  }

  const injected = injectAllInternalLinks(inner, blogs, slug, {
    relatedSlugs,
    maxLinks: 8,
    maxHubLinks: 5,
  });

  const editorialTail =
    '<p class="editorial-more-links"><strong>888bet Live guides:</strong> ' +
    '<a href="/slots">Slots</a> · <a href="/live-casino">Live casino</a> · ' +
    '<a href="/promotions">Promotions</a> · <a href="/payments">Payments</a> · ' +
    '<a href="/help">Help</a> · <a href="/blog/">Blog index</a>.</p>';
  let bodyHtml = injected;
  if (!bodyHtml.includes('editorial-more-links')) {
    bodyHtml = `${bodyHtml}\n${editorialTail}`;
  }
  html = html.replace(PROSE_INNER, `${proseMatch[1]}${bodyHtml}${proseMatch[3]}`);

  const relatedPosts = pickPosts(
    blogs,
    [slug.split('-').slice(0, 2).join(' '), blogEntry?.focus_keyword || ''].filter(Boolean),
    3,
    slug,
  );
  const relatedFromMeta = (blogEntry?.related_posts || [])
    .map((s) => blogs.find((b) => b.slug === s))
    .filter(Boolean);
  const mergedRelated = [...relatedFromMeta];
  for (const p of relatedPosts) {
    if (mergedRelated.length >= 4) break;
    if (!mergedRelated.find((x) => x.slug === p.slug)) mergedRelated.push(p);
  }

  const relatedHtml = buildPostListItems(mergedRelated.slice(0, 4));
  const relatedSection =
    `<section class="blog-related-panel" id="related-posts" aria-label="Related posts">\n` +
    `            <div class="blog-related-panel__head">\n` +
    `              <h2 class="blog-related-panel__title">Related posts</h2>\n` +
    `              <p class="blog-related-panel__sub">More from the blog</p>\n` +
    `            </div>\n` +
    `            <ul class="blog-related-list">\n              ${relatedHtml}\n            </ul>\n` +
    `          </section>`;
  if (RELATED_PANEL.test(html)) {
    html = html.replace(RELATED_PANEL, relatedSection);
  }

  const recent = pickPosts(blogs, ['888bet', 'casino', 'bonus'], 6, slug);
  const sidebarHtml = buildPostListItems(recent);
  if (SIDEBAR_LIST.test(html)) {
    html = html.replace(SIDEBAR_LIST, `$1\n              ${sidebarHtml}\n            $2`);
  }

  const eeat = buildEeatResources(blogEntry);
  if (html.includes(EEAT_BLOCK_MARKER)) {
    html = html.replace(/<!--ssr:blog-eeat-resources-->[\s\S]*?<!--\/ssr:blog-eeat-resources-->/, eeat);
  } else {
    html = html.replace(
      /<aside class="blog-end-cta"/,
      `${eeat}\n\n          <aside class="blog-end-cta"`,
    );
  }

  if (html.includes('../../promotions.html')) {
    html = html.split('../../promotions.html').join('/promotions');
  }

  fs.writeFileSync(filePath, html, 'utf8');
  return { status: 'updated' };
}

function enhanceHub(filePath, pageKey, blogs) {
  let html = fs.readFileSync(filePath, 'utf8');
  const section = buildHubSection(pageKey, blogs);
  const marker = `<!--ssr:hub-editorial-links:${pageKey}-->`;

  if (html.includes(marker)) {
    html = html.replace(
      new RegExp(`<!--ssr:hub-editorial-links:${pageKey}-->[\\s\\S]*?<!--/ssr:hub-editorial-links:${pageKey}-->`, 'i'),
      `${marker}${section}<!--/ssr:hub-editorial-links:${pageKey}-->`,
    );
  } else if (!html.includes('hub-editorial-links')) {
    html = html.replace(HUB_MAIN_END, `${section}${marker}<!--/ssr:hub-editorial-links:${pageKey}-->$1`);
  }

  fs.writeFileSync(filePath, html, 'utf8');
  return { status: 'updated' };
}

function enhanceBlogIndex(blogs) {
  const filePath = path.join(BLOG_DIR, 'index.html');
  let html = fs.readFileSync(filePath, 'utf8');
  const posts = pickPosts(blogs, ['888bet', 'bonus', 'live', 'slot'], 8, null);
  const list = buildPostListItems(posts);
  const block =
    `\n        <section class="section hub-editorial-links section--tight" aria-labelledby="blog-index-editorial">\n` +
    `            <div class="container prose">\n` +
    `                <h2 id="blog-index-editorial">Start with these guides</h2>\n` +
    `                <p>Pair articles below with our hubs: <a href="/slots">888bet slots</a>, ` +
    `<a href="/live-casino">live casino</a>, <a href="/promotions">promotions</a>, ` +
    `<a href="/payments">payments</a>, <a href="/help">help</a>. Methodology: ` +
    `<a href="/about#lucas-matsson">Lucas Matsson</a> · <a href="/terms">editorial terms</a>.</p>\n` +
    `                <ul class="hub-editorial-links__list">\n              ${list}\n                </ul>\n` +
    `                ${EXTERNAL_EEAT}\n` +
    `            </div>\n` +
    `        </section>\n`;

  html = html.replace(
    /<!--ssr:blog-index-editorial-->[\s\S]*?<!--\/ssr:blog-index-editorial-->/,
    `<!--ssr:blog-index-editorial-->${block}<!--/ssr:blog-index-editorial-->`,
  );
  if (!html.includes('<!--ssr:blog-index-editorial-->')) {
    html = html.replace(
      /<section class="section section--blog-feed">/,
      `<!--ssr:blog-index-editorial-->${block}<!--/ssr:blog-index-editorial-->\n        <section class="section section--blog-feed">`,
    );
  }
  fs.writeFileSync(filePath, html, 'utf8');
}

function run() {
  const force = process.argv.includes('--force');
  const blogs = loadBlogs();
  const articles = getArticlePaths();
  let aUp = 0;
  let aSkip = 0;

  for (const p of articles) {
    const r = enhanceArticle(p, blogs, force);
    if (r.status === 'updated') aUp++;
    else aSkip++;
  }

  let hUp = 0;
  for (const [pageKey, file] of [
    ['index', 'index.html'],
    ['slots', 'slots.html'],
    ['live-casino', 'live-casino.html'],
    ['table-games', 'table-games.html'],
    ['promotions', 'promotions.html'],
    ['payments', 'payments.html'],
    ['help-center', 'help-center.html'],
    ['about-us', 'about-us.html'],
    ['responsible-gambling', 'responsible-gambling.html'],
    ['terms', 'terms.html'],
    ['privacy', 'privacy.html'],
  ]) {
    const fp = path.join(ROOT, file);
    if (fs.existsSync(fp)) {
      enhanceHub(fp, pageKey, blogs);
      hUp++;
    }
  }

  enhanceBlogIndex(blogs);

  console.log(`enhance-site-links: ${aUp} articles updated, ${aSkip} skipped; ${hUp} hubs + blog index.`);
}

run();