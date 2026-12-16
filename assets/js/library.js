// Search, filter and sort the library. The full shelf remains readable without JS.
(function () {
  var finder = document.querySelector('[data-finder]');
  if (!finder) return;
  var input = finder.querySelector('[data-finder-input]');
  var genreSelect = finder.querySelector('[data-genre-select]');
  var rack = document.querySelector('[data-rack]');
  var more = document.querySelector('[data-more-cards]');
  var showMore = document.querySelector('[data-show-more]');
  var batch = Number(rack.getAttribute('data-batch')) || Infinity;
  var limit = batch;
  var cards;
  var empty = document.querySelector('[data-empty]');
  var decade = finder.querySelector('[data-decade]');
  var country = finder.querySelector('[data-country]');
  var rating = finder.querySelector('[data-rating]');
  var sort = finder.querySelector('[data-sort]');
  var count = document.querySelector('[data-result-count]');
  var reset = document.querySelector('[data-reset-finder]');
  var filterToggle = finder.querySelector('[data-filter-toggle]');
  var filterCount = finder.querySelector('[data-filter-count]');
  var genre = '';

  if (filterToggle) {
    finder.classList.add('is-compact');
    filterToggle.hidden = false;
    filterToggle.addEventListener('click', function () {
      var open = finder.classList.toggle('is-open');
      filterToggle.setAttribute('aria-expanded', String(open));
      if (open && filterToggle.getClientRects().length) genreSelect.focus();
    });
    finder.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && finder.classList.contains('is-open') && filterToggle.getClientRects().length) {
        finder.classList.remove('is-open');
        filterToggle.setAttribute('aria-expanded', 'false');
        filterToggle.focus();
      }
    });
  }

  function norm(s) {
    return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/colours?/g, 'color').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function countries(s) { return (s || '').split(/\s*[,/;]\s*/).filter(Boolean); }
  function record(card, index) {
    var data = card.dataset;
    return {
      card: card, index: index, title: data.title || '', year: Number(data.year) || 0,
      date: Number(data.date) || 0, rating: Number(data.rating) || 0,
      countries: countries(data.country), genres: (data.genres || '').split('|'),
      hay: norm([data.title, data.aka, data.cast, data.music, data.director, data.year, data.country, data.genres].join(' '))
    };
  }
  // The homepage starts with the newest batch; the rest of the library waits
  // in a <template> and joins the rack the first time it is needed.
  var pending = more ? Array.prototype.slice.call(more.content.querySelectorAll('.card')) : [];
  var records = Array.prototype.slice.call(rack.querySelectorAll('.card')).map(record);
  var everyCard = records.map(function (r) { return r.card; }).concat(pending);
  cards = everyCard;
  function loadAll() {
    if (!pending.length) return;
    pending.forEach(function (card) { card.hidden = true; records.push(record(card, records.length)); });
    rack.appendChild(more.content);
    pending = [];
  }
  function addOptions(select, values, label) {
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = value; option.textContent = label ? label(value) : value;
      select.appendChild(option);
    });
  }
  var decades = [];
  var nations = [];
  everyCard.map(record).forEach(function (r) {
    var d = String(Math.floor(r.year / 10) * 10);
    if (r.year && decades.indexOf(d) === -1) decades.push(d);
    r.countries.forEach(function (c) { if (nations.indexOf(c) === -1) nations.push(c); });
  });
  addOptions(decade, decades.sort(), function (d) { return d + 's'; });
  addOptions(country, nations.sort(function (a, b) { return a.localeCompare(b); }));
  finder.querySelector('[data-finder-controls]').hidden = false;

  // ⟳ Posters: each tap moves every visible card on to its next poster; after the last set all go back to the originals.
  var cycleButton = finder.querySelector('[data-cycle-posters]');
  var artRound = 0;
  var cyclePosters = cycleButton && function (advance) {
    var visible = Array.prototype.filter.call(rack.querySelectorAll('.card'), function (c) { return !c.hidden; });
    var sets = visible.map(function (c) { return c.dataset.posters ? c.dataset.posters.split('|') : []; });
    var rounds = Math.max.apply(null, [1].concat(sets.map(function (a) { return a.length; })));
    if (advance) artRound = (artRound + 1) % rounds; else if (artRound >= rounds) artRound = 0;
    visible.forEach(function (card, i) {
      var art = sets[i], img = card.querySelector('img');
      if (!img || art.length < 2) return;
      if (!img.dataset.srcset && img.getAttribute('srcset')) img.dataset.srcset = img.getAttribute('srcset');
      var n = artRound ? 1 + (artRound - 1) % (art.length - 1) : 0;
      if (n) { img.removeAttribute('srcset'); img.src = art[n]; }
      else { img.src = art[0]; if (img.dataset.srcset) img.setAttribute('srcset', img.dataset.srcset); }
    });
    cycleButton.disabled = rounds < 2;
    cycleButton.setAttribute('aria-label', artRound + 1 === rounds ? 'Show original posters' : 'Show alternative posters');
  };
  if (cycleButton) {
    cycleButton.hidden = false;
    cycleButton.addEventListener('click', function () { cyclePosters(true); });
  }
  var noJsBrowse = document.querySelector('[data-nojs-browse]');
  if (noJsBrowse) noJsBrowse.hidden = true;

  function browsing() {
    return !(input.value.trim() || genre || decade.value || country.value || rating.value);
  }
  function apply(updateURL) {
    if (!browsing() || sort.value !== 'newest') loadAll();
    var words = norm(input.value).split(' ').filter(Boolean);
    var shown = 0;
    var capped = browsing();
    records.forEach(function (r) {
      var ok = (!genre || r.genres.indexOf(genre) !== -1) &&
        words.every(function (word) { return r.hay.indexOf(word) !== -1; }) &&
        (!decade.value || Math.floor(r.year / 10) * 10 === Number(decade.value)) &&
        (!country.value || r.countries.indexOf(country.value) !== -1) &&
        (!rating.value || r.rating >= Number(rating.value));
      r.ok = ok;
      if (ok) shown++;
    });
    var ordered = records.slice().sort(function (a, b) {
      var result = 0;
      if (sort.value === 'title') result = a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
      else if (sort.value === 'rating') result = b.rating - a.rating;
      else if (sort.value === 'year-asc') result = (a.year || Infinity) - (b.year || Infinity);
      else if (sort.value === 'year-desc') result = b.year - a.year;
      else result = b.date - a.date;
      return result || a.index - b.index;
    });
    var fragment = document.createDocumentFragment();
    var listed = 0;
    ordered.forEach(function (r) {
      r.card.hidden = !r.ok || (capped && listed >= limit);
      if (!r.card.hidden) listed++;
      fragment.appendChild(r.card);
    });
    rack.appendChild(fragment);
    if (showMore) showMore.hidden = !(capped && listed < cards.length);
    if (empty) empty.hidden = shown !== 0;
    var filtered = !browsing();
    var heading = finder.querySelector('.latest');
    heading.textContent = filtered ? 'Search results' : sort.value === 'newest' ? 'Latest reviews' : 'All reviews';
    count.textContent = shown + (shown === 1 ? ' review' : ' reviews');
    var sortName = finder.querySelector('[data-sort-name]');
    if (sortName) sortName.textContent = { rating: 'Rating', title: 'A–Z', 'year-asc': 'Oldest', 'year-desc': 'Newest' }[sort.value] || 'Sort';
    document.querySelector('[data-finder-summary]').hidden = !filtered;
    var chosen = finder.querySelector('.chosen');
    chosen.replaceChildren();
    [input, genreSelect, decade, country, rating].forEach(function (field) {
      if (!field.value) return;
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'active';
      chip.textContent = (field === input ? field.value : field.selectedOptions[0].text) + ' ×';
      chip.addEventListener('click', function () {
        if (field === genreSelect) genre = '';
        field.value = field === sort ? 'newest' : '';
        apply(true);
        input.focus();
      });
      chosen.appendChild(chip);
    });
    var random = document.querySelector('.dice');
    random.hidden = filtered && !shown;
    random.querySelector('span').textContent = filtered ? 'Random of ' + shown : 'Random review';
    random.title = random.textContent.trim();
    if (filtered) {
      random.dataset.matches = JSON.stringify(records.filter(function (r) { return r.ok; }).map(function (r) {
        return r.card.querySelector('a').getAttribute('href');
      }));
    } else delete random.dataset.matches;
    if (filterCount) {
      var active = [genre, decade.value, country.value, rating.value].filter(Boolean).length;
      filterCount.textContent = active ? ' (' + active + ')' : '';
      filterCount.hidden = active === 0;
    }
    reset.hidden = true;
    if (cyclePosters) cyclePosters(false);
    if (updateURL) {
      var url = new URL(location.href);
      var values = { q: input.value.trim(), genre: genre, decade: decade.value, country: country.value, rating: rating.value, sort: sort.value === 'newest' ? '' : sort.value };
      Object.keys(values).forEach(function (key) {
        if (values[key]) url.searchParams.set(key, values[key]); else url.searchParams.delete(key);
      });
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }
  function restore() {
    var params = new URLSearchParams(location.search);
    input.value = params.get('q') || '';
    genre = params.get('genre') || '';
    genreSelect.value = genre;
    if (genreSelect.selectedIndex < 0) genreSelect.value = genre = '';
    [decade, country, rating, sort].forEach(function (select) {
      var value = params.get(select.name) || (select === sort ? 'newest' : '');
      select.value = value;
      if (select.selectedIndex < 0) select.selectedIndex = 0;
    });
    apply(false);
  }
  genreSelect.addEventListener('change', function () {
    genre = genreSelect.value;
    apply(true);
  });
  input.addEventListener('input', function () { apply(true); });
  [decade, country, rating, sort].forEach(function (select) { select.addEventListener('change', function () { apply(true); }); });
  function addBatch() {
    loadAll();
    limit += batch;
    apply(false);
  }
  if (showMore) showMore.addEventListener('click', function () {
    addBatch();
    // Move focus to the first newly shown card so keyboard users carry on from there.
    var next = Array.prototype.filter.call(rack.querySelectorAll('.card'), function (c) { return !c.hidden; })[limit - batch];
    if (next) next.querySelector('a').focus({ preventScroll: false });
  });
  // Scrolling near the end of the list brings in the next batch on its own;
  // the button stays for keyboard users and as a fallback.
  if (showMore) {
    var waiting = false;
    window.addEventListener('scroll', function () {
      if (waiting) return;
      waiting = true;
      setTimeout(function () {
        waiting = false;
        if (!showMore.hidden && showMore.getBoundingClientRect().top < window.innerHeight + 800) addBatch();
      }, 120);
    }, { passive: true });
  }
  reset.addEventListener('click', function () {
    finder.reset(); genre = ''; apply(true); input.focus();
  });
  finder.addEventListener('submit', function (e) { e.preventDefault(); });
  window.addEventListener('popstate', restore);
  restore();
})();

// Screening room: swap the thumbnail for a YouTube embed only when pressed.
(function () {
  var players = document.querySelectorAll('[data-player]');
  var playback = document.getElementById('playback');
  if (!playback) return;
  var opener;
  playback.querySelector('button').addEventListener('click', function () {
    playback.querySelector('iframe').remove();
    playback.hidden = true;
    opener.focus();
  });
  Array.prototype.forEach.call(players, function (box) {
    var thumbnail = box.querySelector('img');
    function usePoster() {
      var poster = document.querySelector('.poster-frame img');
      if (poster) thumbnail.src = poster.currentSrc || poster.src;
    }
    if (thumbnail.complete && !thumbnail.naturalWidth) usePoster();
    else thumbnail.addEventListener('error', usePoster, { once: true });
    var btn = box.querySelector('.player-face');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var id = box.getAttribute('data-player');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
      f.title = btn.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      opener = btn;
      var old = playback.querySelector('iframe');
      if (old) old.remove();
      playback.querySelector('strong').textContent = f.title.replace(/^Play /, '');
      playback.appendChild(f);
      playback.hidden = false;
      playback.scrollIntoView({block: 'nearest'});
    });
  });
})();

// Roll the dice: open a review at random. Falls back to the shelf without JS.
(function () {
  var dice = document.querySelector('[data-dice]');
  var reel = document.querySelector('[data-reel]');
  if (!dice || !reel) return;
  var urls;
  try { urls = JSON.parse(reel.textContent); } catch (e) { return; }
  if (!urls || !urls.length) return;
  document.querySelectorAll('[data-dice]').forEach(function (link) {
    if (!link.dataset.matches) link.hidden = false;
    link.addEventListener('click', function (e) {
    e.preventDefault();
    var here = location.pathname.replace(/\/$/, '');
    var pool = link.dataset.matches ? JSON.parse(link.dataset.matches) : urls.filter(function (u) { return u.replace(/\/$/, '') !== here; });
    var pick = (pool.length ? pool : urls)[Math.floor(Math.random() * (pool.length ? pool : urls).length)];
    location.href = pick;
    });
  });
})();

// Other posters: tap a thumbnail to swap it into the frame.
(function () {
  var row = document.querySelector('[data-poster-alts]');
  var frame = document.querySelector('.poster-frame img');
  if (!frame) return;
  var artLabel = document.querySelector('[data-open-poster]');
  artLabel.addEventListener('click', function (e) {
    e.preventDefault();
    var intro = document.querySelector('.intro-poster');
    var firstAlt = row && row.querySelectorAll('.alt')[1];
    if (intro && intro.getClientRects().length && firstAlt) { firstAlt.click(); return; }
    document.querySelector('[data-poster-enlarge]').click();
  });
  if (!row) return;
  row.addEventListener('click', function (e) {
    var btn = e.target.closest('.alt');
    if (!btn) return;
    var source = frame.parentNode.querySelector('source');
    if (source) source.remove();
    frame.src = btn.getAttribute('data-src');
    var enlarge = document.querySelector('[data-poster-enlarge]');
    if (enlarge) {
      enlarge.href = frame.src;
      if (document.querySelector('dialog.lightbox')) enlarge.click();
    }
    Array.prototype.forEach.call(row.querySelectorAll('.alt'), function (b) { b.classList.toggle('is-on', b === btn); });
  });
})();

// Posters and stills: native modal dialog, keyboard navigation and touch swipes.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (!links.length) return;
  var dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Image viewer');
  dialog.innerHTML = '<div class="lightbox-panel">' +
    '<button type="button" class="lightbox-close" aria-label="Close image viewer">Close ×</button>' +
    '<button type="button" class="lightbox-prev" aria-label="Previous image">‹</button>' +
    '<div class="lightbox-stage"><img class="lightbox-image" alt=""></div>' +
    '<button type="button" class="lightbox-next" aria-label="Next image">›</button>' +
    '<div class="lightbox-caption"><p aria-live="polite" aria-atomic="true"></p><a target="_blank" rel="noopener">Open full image</a></div></div>';
  document.body.appendChild(dialog);
  var image = dialog.querySelector('img');
  var caption = dialog.querySelector('p');
  var original = dialog.querySelector('a');
  var previous = dialog.querySelector('.lightbox-prev');
  var next = dialog.querySelector('.lightbox-next');
  var close = dialog.querySelector('.lightbox-close');
  var items = [], index = 0, opener, touch;
  var title = document.querySelector('.review-head h1').textContent;
  function show(position) {
    index = (position + items.length) % items.length;
    image.alt = items[index].alt;
    image.src = items[index].src;
    original.href = items[index].src;
    caption.textContent = items[index].alt + ' · ' + (index + 1) + ' of ' + items.length;
    previous.hidden = next.hidden = items.length < 2;
  }
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = document.activeElement.matches('.alt, [data-open-poster]') ? document.activeElement : link;
      if (link.dataset.lightbox === 'posters') {
        var variants = Array.prototype.slice.call(document.querySelectorAll('[data-poster-alts] [data-src]'));
        items = variants.length ? variants.map(function (b, i) { return { src: b.dataset.src, alt: title + ' — poster ' + (i + 1) }; }) : [{ src: link.getAttribute('href'), alt: title + ' — poster' }];
      } else {
        items = links.filter(function (l) { return l.dataset.lightbox === 'stills'; }).map(function (l) { return { src: l.getAttribute('href'), alt: l.querySelector('img').alt }; });
      }
      var current = items.findIndex(function (item) { return new URL(item.src, location.href).href === link.href; });
      show(current < 0 ? 0 : current);
      if (!dialog.open) dialog.showModal();
      document.documentElement.classList.add('lightbox-open');
      close.focus();
    });
  });
  close.addEventListener('click', function () { dialog.close(); });
  previous.addEventListener('click', function () { show(index - 1); });
  next.addEventListener('click', function () { show(index + 1); });
  dialog.addEventListener('click', function (event) { if (event.target === dialog || event.target.classList.contains('lightbox-panel')) dialog.close(); });
  dialog.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
  });
  dialog.addEventListener('close', function () {
    document.documentElement.classList.remove('lightbox-open');
    image.removeAttribute('src');
    if (opener) opener.focus();
  });
  image.addEventListener('error', function () { caption.textContent = 'This image could not be loaded. Try opening the full image.'; });
  image.addEventListener('touchstart', function (event) {
    touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  image.addEventListener('touchend', function (event) {
    if (!touch || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - touch.x;
    var dy = event.changedTouches[0].clientY - touch.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });
})();

// Share a review: copy its link, or open the device's share sheet where there is one.
(function () {
  var box = document.querySelector('[data-share]');
  var toggle = document.querySelector('[data-share-toggle]');
  if (!box || !toggle) return;
  var url = box.getAttribute('data-share-url') || location.href;
  var title = box.getAttribute('data-share-title') || document.title;
  var status = box.querySelector('[data-share-status]');
  var copy = box.querySelector('[data-copy-link]');
  function open(show) {
    box.hidden = !show;
    toggle.setAttribute('aria-expanded', String(show));
  }
  function fallbackCopy() {
    var field = document.createElement('textarea');
    field.value = url; field.setAttribute('readonly', '');
    field.style.position = 'absolute'; field.style.left = '-9999px';
    document.body.appendChild(field); field.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(field);
    if (ok) copy.textContent = 'Copied ✓'; else status.textContent = url;
  }
  toggle.hidden = false;
  toggle.addEventListener('click', function () {
    if (typeof navigator.share === 'function') {
      navigator.share({ title: title, url: url }).catch(function (e) { if (e && e.name !== 'AbortError') open(true); });
      return;
    }
    open(box.hidden);
  });
  copy.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { copy.textContent = 'Copied ✓'; }, fallbackCopy);
    } else fallbackCopy();
  });
})();

// Keep the route back to a filtered list when arriving from the library.
(function () {
  var back = document.querySelector('[data-back]');
  if (!back || !document.referrer) return;
  var from = new URL(document.referrer);
  if (from.origin !== location.origin) return;
  var labels = { '/shelf/': 'Browse', '/top-shelf/': 'Top Rated', '/': from.search ? 'Search results' : 'Library' };
  if (!labels[from.pathname]) return;
  back.href = from.href;
  back.textContent = '← ' + labels[from.pathname];
})();

// "Stills" opens the gallery viewer on the first still, as in the mockup; without JS it scrolls to the strip.
(function () {
  var jump = document.querySelector('[data-jump-stills]');
  var first = document.querySelector('[data-lightbox="stills"]');
  if (!jump || !first || typeof HTMLDialogElement !== 'function') return;
  jump.addEventListener('click', function (event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    first.click();
  });
})();
