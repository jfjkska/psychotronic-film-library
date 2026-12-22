// Loads Cloudflare Web Analytics, except in browsers that shouldn't be counted:
// - any browser that has opened the site once with ?count=off (?count=on undoes it)
// - Claude's built-in browser and automated test browsers
// - desktop browsers posing as an Android phone to test the phone layout
// - copies of the site served from anywhere but the live domain
(function () {
  var tag = document.querySelector('script[data-count-token]');
  if (!tag) return;

  var KEY = 'pfl-count';
  var asked = new URLSearchParams(location.search).get('count');
  var off = asked === 'off';
  var saved = true;
  try {
    if (asked === 'off') localStorage.setItem(KEY, 'off');
    if (asked === 'on') localStorage.removeItem(KEY);
    off = localStorage.getItem(KEY) === 'off';
  } catch (e) { saved = false; }

  if (asked === 'off' || asked === 'on') {
    var note = document.createElement('p');
    note.className = 'count-note';
    note.setAttribute('role', 'status');
    note.textContent = !saved ? 'This browser blocks saved settings, so the change won’t stick.'
      : off ? 'Visits from this browser are no longer counted.'
      : 'Visits from this browser are counted again.';
    var main = document.getElementById('main');
    main.insertBefore(note, main.firstChild);
    // Drop the switch from the address so a copied link doesn't pass it on.
    var url = new URL(location.href);
    url.searchParams.delete('count');
    history.replaceState(history.state, '', url);
  }

  var fakePhone = /Android/.test(navigator.userAgent) && /^(Mac|Win)/.test(navigator.platform);
  if (off || fakePhone || navigator.webdriver || /\bClaude\//.test(navigator.userAgent)) return;
  if (location.hostname !== tag.dataset.countHost) return;

  var beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: tag.dataset.countToken }));
  document.body.appendChild(beacon);
})();
