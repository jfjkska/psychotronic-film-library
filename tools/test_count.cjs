// Checks who the visitor counter counts. Pass the build folder and jsdom module path.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require(path.resolve(process.argv[3] || '_site/tooling/js/node_modules/jsdom'));
const build = path.resolve(process.argv[2] || '_site');
const script = fs.readFileSync(path.join(build, 'assets/js/count.js'), 'utf8');
const html = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const LIVE = 'https://psychotronicfilmlibrary.com/';
function visit(url, { saved, agent, platform, webdriver } = {}) {
  const { window } = new JSDOM(html, { url, runScripts: 'outside-only' });
  if (saved) window.localStorage.setItem('pfl-count', saved);
  if (agent) Object.defineProperty(window.navigator, 'userAgent', { value: agent });
  if (platform) Object.defineProperty(window.navigator, 'platform', { value: platform });
  if (webdriver) Object.defineProperty(window.navigator, 'webdriver', { value: true });
  window.eval(script);
  const beacons = window.document.querySelectorAll('script[data-cf-beacon]');
  return { window, beacons, counted: beacons.length === 1,
    saved: window.localStorage.getItem('pfl-count'),
    note: window.document.querySelector('.count-note')?.textContent };
}
if (!html.includes('data-count-token')) {
  console.log('count: skipped, not a production build');
  process.exit(0);
}
const reader = visit(LIVE);
assert(reader.counted && !reader.note);
assert.match(JSON.parse(reader.beacons[0].dataset.cfBeacon).token, /^[0-9a-f]{32}$/);
const off = visit(LIVE + '?count=off&director=x');
assert(!off.counted);
assert.equal(off.saved, 'off');
assert.match(off.note, /no longer counted/);
assert.equal(off.window.location.search, '?director=x');
assert(!visit(LIVE, { saved: 'off' }).counted);
const on = visit(LIVE + '?count=on', { saved: 'off' });
assert(on.counted && on.saved === null);
assert(!visit(LIVE, { agent: 'Mozilla/5.0 Claude/19.1 Chrome/156.0 Safari/537.36' }).counted);
assert(!visit(LIVE, { webdriver: true }).counted);
const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/156.0.0.0 Mobile Safari/537.36';
assert(!visit(LIVE, { agent: android, platform: 'MacIntel' }).counted);
assert(!visit(LIVE, { agent: android, platform: 'Win32' }).counted);
assert(visit(LIVE, { agent: android, platform: 'Linux armv81' }).counted);
assert(!visit('http://localhost:4011/').counted);
console.log('count: all checks passed');
