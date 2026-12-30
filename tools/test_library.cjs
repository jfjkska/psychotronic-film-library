// Integration checks against a Jekyll build. Pass the build folder and jsdom module path.
// Example: node tools/test_library.cjs _site/preview _site/tooling/js/node_modules/jsdom
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require(path.resolve(process.argv[3] || '_site/tooling/js/node_modules/jsdom'));
const build = path.resolve(process.argv[2] || '_site');
const script = fs.readFileSync(path.join(build, 'assets/js/library.js'), 'utf8');
function page(file, query = '') {
  const dom = new JSDOM(fs.readFileSync(path.join(build, file), 'utf8'), {
    url: 'https://psychotronicfilmlibrary.com/' + query, runScripts: 'outside-only', pretendToBeVisual: true
  });
  // jsdom does not implement native dialog methods. Browser tests cover the native modal.
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new dom.window.Event('close')); };
  dom.window.eval(script);
  return dom;
}
function change(dom, selector, value, event = 'change') {
  const element = dom.window.document.querySelector(selector);
  element.value = value;
  element.dispatchEvent(new dom.window.Event(event, { bubbles: true }));
}
function visible(dom) { return [...dom.window.document.querySelectorAll('[data-rack] .card')].filter(c => !c.hidden); }
function titles(dom) { return visible(dom).map(c => c.dataset.title); }
function reset(dom) { dom.window.document.querySelector('[data-reset-finder]').click(); }

const home = page('index.html');
const total = Number(home.window.document.querySelector('[data-rack]').dataset.total);
assert(total >= 83);
// The homepage starts with one batch; the rest waits in a template until needed.
const batch = Number(home.window.document.querySelector('[data-rack]').dataset.batch);
assert.equal(home.window.document.querySelectorAll('[data-rack] .card').length, batch, 'Only the newest batch is in the page at first');
assert.equal(visible(home).length, batch);
assert.equal(home.window.document.querySelector('[data-show-more]').hidden, false, 'Show more is offered');
assert(home.window.document.querySelector('.rack-more a[href="/shelf/#a-to-z"]'), 'Every review stays reachable without JS');
home.window.document.querySelector('[data-show-more]').click();
assert.equal(home.window.document.querySelector('[data-result-count]').textContent, total + ' reviews');
assert.equal(visible(home).length, Math.min(total, batch * 2), 'Show more adds a batch');
assert.equal(home.window.document.querySelectorAll('[data-rack] .card').length, total, 'All cards present once more is asked for');
// Scrolling near the end brings in the next batch without a click.
{
  const w = home.window, before = visible(home).length;
  w.document.querySelector('[data-show-more]').getBoundingClientRect = () => ({ top: 100 });
  const realTimeout = w.setTimeout;
  w.setTimeout = fn => fn();
  w.dispatchEvent(new w.Event('scroll'));
  w.setTimeout = realTimeout;
  assert.equal(visible(home).length, Math.min(total, before + batch), 'Scrolling near the end adds a batch');
}
while (!home.window.document.querySelector('[data-show-more]').hidden) home.window.document.querySelector('[data-show-more]').click();
assert.equal(visible(home).length, total, 'Show more reaches the whole library');
const fresh = page('index.html');
change(fresh, '[data-finder-input]', 'Blood Camp Thatcher', 'input');
assert.deepEqual(titles(fresh), ['Turkey Shoot'], 'Search covers reviews beyond the first batch');
fresh.window.close();
change(home, '[data-genre-select]', 'giallo');
assert(visible(home).length > 0 && visible(home).every(c => c.dataset.genres.split('|').includes('giallo')), 'Genre dropdown filters reviews');
assert.equal(new URLSearchParams(home.window.location.search).get('genre'), 'giallo');
reset(home);
assert.equal(home.window.document.querySelector('[data-genre-select]').value, '');
const genreLink = page('index.html', '?genre=british+horror');
assert.equal(genreLink.window.document.querySelector('[data-genre-select]').value, 'british horror');
assert(visible(genreLink).length > 0 && visible(genreLink).every(c => c.dataset.genres.split('|').includes('british horror')), 'Genre links restore the dropdown and results');
genreLink.window.close();
change(home, '[data-finder-input]', 'Blood Camp Thatcher', 'input');
assert.deepEqual(titles(home), ['Turkey Shoot'], 'Alternative title search');
reset(home);
change(home, '[data-finder-input]', 'Dennis Hopper', 'input');
assert(titles(home).includes('Queen of Blood'), 'Cast search');
change(home, '[data-finder-input]', 'Queen of Blood', 'input');
change(home, '[data-decade]', '1960');
change(home, '[data-country]', 'USA');
change(home, '[data-rating]', '3');
assert.deepEqual(titles(home), ['Queen of Blood'], 'Combined filters');
change(home, '[data-decade]', '1970');
assert.equal(visible(home).length, 0);
assert.equal(home.window.document.querySelector('[data-empty]').hidden, false);
reset(home);
assert.equal(visible(home).length, total);
assert.equal(home.window.location.search, '');
assert.equal(home.window.document.activeElement.id, 'finder-q');
const coproduction = visible(home).find(c => c.dataset.country.includes('/'));
change(home, '[data-country]', coproduction.dataset.country.split('/')[1].trim());
assert(visible(home).includes(coproduction), 'Co-production can be found through either country');
reset(home);
change(home, '[data-rating]', '5');
assert(visible(home).length > 0 && visible(home).every(c => Number(c.dataset.rating) === 5));
reset(home);
change(home, '[data-sort]', 'year-asc');
assert(visible(home).every((c, i, all) => !i || Number(all[i - 1].dataset.year) <= Number(c.dataset.year)));
change(home, '[data-sort]', 'rating');
assert(visible(home).every((c, i, all) => !i || Number(all[i - 1].dataset.rating) >= Number(c.dataset.rating)));
const restored = page('index.html', '?q=Blood+Camp+Thatcher&country=Australia');
assert.deepEqual(titles(restored), ['Turkey Shoot'], 'Shared search URL restores state');
const invalid = page('index.html', '?country=Nowhere&sort=invalid&genre=unknown');
assert.equal(visible(invalid).length, batch, 'Unknown filters fall back safely to the first batch');

const review = page('reviews/queen-of-blood/index.html');
const doc = review.window.document;
// Poster switching is checked on a review that has one alternative poster.
const pdoc = page('reviews/satans-slave/index.html').window.document;
const poster = pdoc.querySelector('[data-poster-enlarge]');
pdoc.querySelectorAll('[data-poster-alts] button')[1].click();
assert.equal(poster.href, pdoc.querySelector('.poster-frame img').src);
poster.click();
const pdialog = pdoc.querySelector('dialog');
assert.equal(pdialog.open, true);
assert(pdoc.querySelector('.lightbox-caption').textContent.includes('2 of 2'));
pdoc.querySelector('.lightbox-next').click();
assert(pdoc.querySelector('.lightbox-caption').textContent.includes('1 of 2'), 'Poster navigation wraps');
pdoc.querySelector('.lightbox-close').click();
assert.equal(pdialog.open, false);
assert.equal(pdoc.activeElement, poster, 'Focus returns to the opener');
const dialog = doc.querySelector('dialog');
doc.querySelectorAll('[data-lightbox="stills"]')[2].click();
assert(doc.querySelector('.lightbox-caption').textContent.includes('3 of 7'));
dialog.dispatchEvent(new review.window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
assert(doc.querySelector('.lightbox-caption').textContent.includes('2 of 7'));
const img = doc.querySelector('.lightbox-image');
function touchEvent(type, x, y) {
  const event = new review.window.Event(type);
  Object.defineProperty(event, type === 'touchstart' ? 'touches' : 'changedTouches', { value: [{ clientX: x, clientY: y }] });
  img.dispatchEvent(event);
}
touchEvent('touchstart', 200, 100); touchEvent('touchend', 80, 105);
assert(doc.querySelector('.lightbox-caption').textContent.includes('3 of 7'), 'Horizontal swipe advances');
touchEvent('touchstart', 200, 100); touchEvent('touchend', 195, 220);
assert(doc.querySelector('.lightbox-caption').textContent.includes('3 of 7'), 'Vertical gestures do not change image');
doc.querySelector('.lightbox-close').click();
assert(!doc.documentElement.classList.contains('lightbox-open'));
const connections = [...doc.querySelectorAll('.related .card')];
assert(connections.length > 0 && connections.length <= 4);
assert(connections.every(c => c.querySelector('.card-reason') && !c.querySelector('a').href.endsWith('/queen-of-blood/')));
assert(doc.querySelector('.watch a[href="https://www.justwatch.com/uk/movie/queen-of-blood-1966"]'));
const apaches = page('reviews/apaches/index.html');
assert(apaches.window.document.querySelector('.related a[href="/reviews/the-finishing-line/"]'), 'Public information films connect');
assert(apaches.window.document.querySelector('.watch a[href*="replay.bfi.org.uk"]'));
// Every cast and music link on a review lands on a homepage search that finds that review.
for (const slug of ['psychomania', 'the-bloodstained-shadow', 'queen-of-blood']) {
  const film = page(`reviews/${slug}/index.html`).window.document;
  const filmTitle = film.querySelector('h1').textContent.trim();
  const links = [...film.querySelectorAll('.credits a[href^="/?q="]')];
  assert(links.length > 0, `${slug}: credits link to search`);
  for (const link of links) {
    const search = page('index.html', link.getAttribute('href').slice(1));
    assert(titles(search).includes(filmTitle), `${slug}: ${link.textContent} search finds the review`);
    search.window.close();
  }
  assert(film.querySelector('.signrow [data-share-toggle]'), `${slug}: Share sits beside the byline`);
  assert(film.querySelector('.film-intro .intro-poster img'), `${slug}: lead poster beside the title on phones`);
  assert(!film.querySelector('.review-head [data-dice]'), `${slug}: no random link under the title`);
  assert(!film.querySelector('footer input[type="search"]'), 'No search box in review footers');
}
const shareButton = doc.querySelector('[data-share-toggle]');
assert.equal(shareButton.hidden, false, 'Share is offered with JS');
assert.equal(doc.querySelector('#sharing').hidden, true, 'Share options start closed');
shareButton.click();
assert.equal(doc.querySelector('#sharing').hidden, false, 'Without a share sheet, Share opens Copy link and Email');
assert.equal(shareButton.getAttribute('aria-expanded'), 'true');
// ⟳ Posters cycles every card with alternatives and returns to the originals.
const hdoc = home.window.document;
reset(home);
const cycle = hdoc.querySelector('[data-cycle-posters]');
assert.equal(cycle.hidden, false, 'Posters button is shown with JS');
const flipCard = [...hdoc.querySelectorAll('.card')].find(c => !c.hidden && c.dataset.posters);
const flipImg = flipCard.querySelector('img'), firstSrc = flipImg.getAttribute('src');
for (const u of flipCard.dataset.posters.split('|')) assert(fs.existsSync(path.join(build, decodeURI(u))), `Missing cycle poster ${u}`);
cycle.click();
assert.notEqual(flipImg.getAttribute('src'), firstSrc, 'Posters shows an alternative');
assert(!flipImg.hasAttribute('srcset'), 'Alternative poster drops the original srcset');
for (let i = 0; i < 12 && flipImg.getAttribute('src') !== firstSrc; i++) cycle.click();
assert.equal(flipImg.getAttribute('src'), firstSrc, 'Posters comes back round to the originals');
assert.equal(home.window.document.querySelectorAll('h1').length, 1, 'Homepage has one H1');
assert.equal(home.window.document.querySelector('h1 .banner img').alt, 'Psychotronic Film Library', 'Homepage H1 is the banner, named by its alt text');
assert.equal(home.window.document.querySelectorAll('input[type=search]').length, 1, 'Homepage keeps its own finder only');
assert([...home.window.document.querySelectorAll('.card img')].every(i => i.alt.startsWith('Poster for ')), 'Card posters have alt text');
// Card and banner images: every src and srcset candidate exists, and cards use the small WebP copies.
for (const img of home.window.document.querySelectorAll('img')) {
  const urls = [img.getAttribute('src'), ...(img.getAttribute('srcset') || '').split(',').map(s => s.trim().split(' ')[0])].filter(Boolean);
  for (const u of urls) assert(fs.existsSync(path.join(build, decodeURI(u))), `Missing image ${u}`);
}
assert([...home.window.document.querySelectorAll('.card img')].every(i => /\/thumbs\/posters\/.+-400\.webp$/.test(i.getAttribute('src'))), 'Cards use poster thumbnails');
// Swapping posters drops the desktop thumbnail source so the chosen image shows.
assert.equal(pdoc.querySelector('.poster-frame source'), null, 'Swapping posters drops the thumbnail source');
// Director, country and decade pages: one H1, self canonical, in the sitemap, ItemList matches the cards.
const sitemap = fs.readFileSync(path.join(build, 'sitemap.xml'), 'utf8');
const indexPages = ['director', 'country', 'decade', 'genre'].flatMap(kind => fs.readdirSync(path.join(build, kind)).map(slug => `${kind}/${slug}/`));
assert(indexPages.length >= 15, 'Index pages generated');
for (const rel of indexPages) {
  const d = new JSDOM(fs.readFileSync(path.join(build, rel, 'index.html'), 'utf8')).window.document;
  assert.equal(d.querySelectorAll('h1').length, 1, `${rel}: one H1`);
  assert.equal(d.querySelector('link[rel="canonical"]').href, `https://psychotronicfilmlibrary.com/${rel}`, `${rel}: canonical`);
  assert(sitemap.includes(`<loc>https://psychotronicfilmlibrary.com/${rel}</loc>`), `${rel}: in sitemap`);
  const list = [...d.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)).find(x => x['@type'] === 'ItemList');
  const cards = [...d.querySelectorAll('.rack .card-link')].map(a => 'https://psychotronicfilmlibrary.com' + a.getAttribute('href'));
  assert(cards.length >= 2, `${rel}: lists several films`);
  assert.deepEqual(list.itemListElement.map(i => i.url), cards, `${rel}: ItemList matches cards`);
}
// Genre chips lead to genre pages, and every tag on the shelf is mapped or knowingly left out.
assert(fs.existsSync(path.join(build, 'genre/giallo/index.html')), 'Giallo has a page');
assert(doc.querySelector('.credits .chips a[href^="/genre/"]'), 'Genre chips link to genre pages');
// Every internal link on every review (chips, director, strap, credits) resolves to a built page.
for (const slug of fs.readdirSync(path.join(build, 'reviews'))) {
  const d = new JSDOM(fs.readFileSync(path.join(build, 'reviews', slug, 'index.html'), 'utf8')).window.document;
  for (const a of d.querySelectorAll('.strap a, .credits a[href^="/"]')) {
    const target = a.getAttribute('href').split(/[?#]/)[0];
    assert(fs.existsSync(path.join(build, decodeURI(target), target.endsWith('/') ? 'index.html' : '')), `${slug}: ${a.getAttribute('href')} resolves`);
  }
}
const margheriti = new JSDOM(fs.readFileSync(path.join(build, 'director/antonio-margheriti/index.html'), 'utf8')).window.document;
assert.equal(margheriti.querySelectorAll('.rack .card').length, 5, 'Credited names (as Anthony M. Dawson) join the person page');
// Links inside review text: first mention only, never to itself, never nested, always resolving.
let autolinks = 0;
for (const slug of fs.readdirSync(path.join(build, 'reviews'))) {
  const d = new JSDOM(fs.readFileSync(path.join(build, 'reviews', slug, 'index.html'), 'utf8')).window.document;
  const links = [...d.querySelectorAll('.review-body a.autolink')];
  autolinks += links.length;
  const hrefs = links.map(a => a.getAttribute('href'));
  assert.equal(new Set(hrefs).size, hrefs.length, `${slug}: each film or director linked once`);
  for (const a of links) {
    const href = a.getAttribute('href');
    assert.notEqual(href, `/reviews/${slug}/`, `${slug}: no link to itself`);
    assert(!a.parentElement.closest('a, h1, h2, h3, h4, h5, h6'), `${slug}: not inside a link or heading`);
    assert(fs.existsSync(path.join(build, decodeURI(href), 'index.html')), `${slug}: ${href} resolves`);
  }
}
assert(autolinks > 40, 'Reviews link to each other');
const mania = new JSDOM(fs.readFileSync(path.join(build, 'reviews/psychomania/index.html'), 'utf8')).window.document;
assert(mania.querySelector('.review-body a.autolink[href="/reviews/the-virgin-witch/"]'), 'Psychomania links The Virgin Witch');
const updates = page('updates/index.html');
assert(updates.window.document.querySelector('a[href="/feed.xml"]'));
console.log(`PASS: ${total} reviews; search, combined filters, co-productions, sorts, shared URLs, gallery navigation, swipes, focus, recommendations and viewing links.`);
[home, restored, invalid, review, apaches, updates].forEach(dom => dom.window.close());

// Reader navigation, guest credit, inline media and title spelling.
const colours = page('index.html', '?q=all+the+colours+of+the+dark').window.document;
assert(colours.querySelector('.card:not([hidden]) a[href="/reviews/all-the-colors-of-the-dark/"]'));
assert(colours.querySelector('.primary a[href="/top-shelf/"]').textContent.includes('Top Rated'));
const guest = page('reviews/django-kill/index.html').window.document;
assert(guest.querySelector('.desc + .signrow .signature').textContent.includes('Mark Burnett'));
const cannibal = page('reviews/cannibal-apocalypse/index.html').window.document;
assert.equal(cannibal.querySelectorAll('#score [data-player]').length, 2);
assert(!cannibal.querySelector('.signrow + .next, #sharing + .next'));
assert(cannibal.querySelector('.signrow + #sharing + .media'));
assert(cannibal.querySelector('.thumbs .alt'));
const directory = page('shelf/index.html').window;
directory.eval(fs.readFileSync(path.join(build,'assets/js/browse.js'),'utf8'));
assert.equal(directory.document.querySelectorAll('#directory .list a').length,total);
const wide = page('reviews/turkey-shoot/index.html').window.document;
assert.equal(wide.querySelectorAll('.gallery a:not([hidden])').length,4);
wide.querySelectorAll('.gallery a')[3].click();
wide.querySelector('.lightbox-next').click();
assert.match(wide.querySelector('.lightbox-caption').textContent,/still 5 · 5 of 6/);
wide.querySelector('.lightbox-next').click();
assert.match(wide.querySelector('.lightbox-caption').textContent,/artwork 1 · 6 of 6/);
