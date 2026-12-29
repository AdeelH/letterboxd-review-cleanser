(async () => {
  const CONFIG = {
    ...(await chrome.storage.sync.get(DEFAULT_SETTINGS)),
    targetCount: 12, // reviews to show per page / per "load more"
    delayMs: 1500, // min gap between background requests
    cacheTtlMs: 12 * 60 * 60 * 1000,
    newestCacheTtlMs: 5 * 60 * 1000, // newest-first listings change constantly
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const parseHtml = (html) => new DOMParser().parseFromString(html, 'text/html');

  async function fetchWithRetry(url) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(url, { credentials: 'same-origin' });
      if (res.ok) return res.text();
      if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
      const retryAfter = Number(res.headers.get('Retry-After'));
      await sleep((retryAfter || 5 * 2 ** attempt) * 1000);
    }
    throw new Error('rate limited, gave up');
  }

  // Background requests run one at a time, spaced by delayMs.
  let queue = Promise.resolve();
  function politeFetch(url) {
    const result = queue.then(() => fetchWithRetry(url));
    queue = result.catch(() => {}).then(() => sleep(CONFIG.delayMs));
    return result;
  }

  // Listing pages are cached as { expires, next, items: [listitem HTML] } so they survive reloads and
  // filters are re-applied to cached pages.
  const isFresh = (entry) => entry && Date.now() < entry.expires;

  // Letterboxd's "Newest First" sort is /reviews/ with no /by/ segment (or /by/added/).
  const isNewestFirst = (url) => !url.includes('/by/') || url.includes('/by/added/');

  async function getListingPage(url) {
    const key = CACHE_PREFIX + url;
    const cached = (await chrome.storage.local.get(key))[key];
    if (isFresh(cached)) return { ...cached, fromCache: true };
    const doc = parseHtml(await politeFetch(url));
    const page = {
      expires: Date.now() + (isNewestFirst(url) ? CONFIG.newestCacheTtlMs : CONFIG.cacheTtlMs),
      next: doc.querySelector('.pagination a.next')?.getAttribute('href') || null,
      items: [...doc.querySelectorAll('.viewing-list .listitem')].map((el) => el.outerHTML),
    };
    chrome.storage.local.set({ [key]: page }).catch(() => {});
    return page;
  }

  async function pruneCache() {
    const all = await chrome.storage.local.get(null);
    const stale = Object.keys(all).filter((k) => k.startsWith(CACHE_PREFIX) && !isFresh(all[k]));
    if (stale.length) await chrome.storage.local.remove(stale);
  }

  function htmlToElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content.firstElementChild;
  }

  function wordCount(article) {
    // Letterboxd truncates long reviews in listings; truncated means long enough.
    if (article.querySelector('.collapsed-text')) return Infinity;
    const body = article.querySelector('.js-review-body');
    return body ? body.textContent.trim().split(/\s+/).filter(Boolean).length : 0;
  }

  // Reviews without a language tag are kept; in practice those are very short anyway.
  function languageMatches(article) {
    const lang = article.querySelector('.js-review-body')?.getAttribute('lang');
    return !CONFIG.language || !lang || lang.split('-')[0].toLowerCase() === CONFIG.language;
  }

  const passes = (article) => wordCount(article) >= CONFIG.minWords && languageMatches(article);

  const languageName = CONFIG.language
    ? new Intl.DisplayNames([navigator.language], { type: 'language' }).of(CONFIG.language) + ' '
    : '';

  const reviewKey = (article) => article.querySelector('a.context')?.getAttribute('href');

  // Injected reviews don't get the site's JS behaviours, so patch up the bits that matter.
  function prepareForInjection(item) {
    const collapsed = item.querySelector('.collapsed-text');
    if (collapsed) {
      (collapsed.lastElementChild || collapsed).insertAdjacentHTML('beforeend', ' <a href="#" class="reveal lrc-expand">more</a>');
    }
    const likes = item.querySelector('.like-link-target[data-count]');
    if (likes && !likes.textContent.trim()) {
      // Fallback text; src/mount.js replaces it with Letterboxd's own like button.
      likes.textContent = `♥ ${Number(likes.dataset.count).toLocaleString()} likes`;
      likes.classList.add('lrc-likes');
    }
    item.classList.add('lrc-added');
    return document.importNode(item, true);
  }

  function bindHandlers(list) {
    list.addEventListener('click', async (e) => {
      const spoiler = e.target.closest('[data-js-trigger="spoiler.reveal"]');
      if (spoiler) {
        e.preventDefault();
        const review = spoiler.closest('.js-review');
        review.querySelector('.js-spoiler-container')?.setAttribute('hidden', '');
        review.querySelector('.js-review-body')?.removeAttribute('hidden');
        return;
      }
      const expand = e.target.closest('.lrc-expand');
      if (expand) {
        e.preventDefault();
        const body = expand.closest('.js-review-body');
        expand.textContent = 'loading…';
        try {
          // User-initiated, so not queued behind background scanning.
          const res = await fetch(body.dataset.fullTextUrl, { credentials: 'same-origin' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          body.innerHTML = await res.text();
        } catch {
          expand.textContent = 'more (failed, retry)';
        }
      }
    });
  }

  function isOriginalMode() {
    return document.documentElement.classList.contains('lrc-original');
  }

  // Switches between filtered and original reviews purely via CSS classes (see content.css).
  function setOriginalMode(on) {
    document.documentElement.classList.toggle('lrc-original', on);
    const next = document.querySelector('.pagination a.next[data-lrc-original-href]');
    if (next) next.setAttribute('href', on ? next.dataset.lrcOriginalHref : next.dataset.lrcFilteredHref);
  }

  // Returns the element to write status text into.
  function createStatus(list) {
    const status = document.createElement('p');
    status.className = 'lrc-status';
    status.innerHTML = '<span></span> <a href="#" class="lrc-toggle"></a>';
    const toggle = status.querySelector('.lrc-toggle');
    const render = () => (toggle.textContent = isOriginalMode() ? 'Show filtered reviews' : 'Show all reviews');
    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      setOriginalMode(!isOriginalMode());
      render();
    });
    render();
    list.before(status);
    return status.querySelector('span');
  }

  // Loads listing pages from `url` onwards, appending passing reviews to `list` until at least
  // `want` are added (never letting `list` exceed `max`). Only network fetches count towards
  // maxPages. Returns the URL of the first page not yet loaded (or null).
  async function scan({ list, url, want, seen, status, max = Infinity }) {
    let found = 0;
    let fetched = 0;
    let cached = 0;
    const count = () => list.querySelectorAll('.listitem:not(.lrc-original-only)').length;
    const label = () =>
      `Review Cleanser: ${count()} ${languageName}reviews with ${CONFIG.minWords}+ words from ${seen.size} scanned` +
      ` (${fetched} pages fetched, ${cached} cached)`;
    try {
      while (url && found < want && fetched < CONFIG.maxPages) {
        status.textContent = `${label()}… loading next page`;
        const page = await getListingPage(url);
        page.fromCache ? cached++ : fetched++;
        for (const item of page.items.map(htmlToElement)) {
          const article = item.querySelector('article.production-viewing');
          const key = article && reviewKey(article);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          if (passes(article) && count() < max) {
            list.append(prepareForInjection(item));
            found++;
          }
        }
        document.dispatchEvent(new CustomEvent('lrc:mount'));
        url = page.next;
      }
      status.textContent = `${label()}.`;
    } catch (err) {
      status.textContent = `${label()}. Stopped: ${err.message}`;
    }
    return url;
  }

  async function enhanceFilmPage(slug) {
    const list = document.querySelector('section.js-popular-reviews .js-viewing-list');
    if (!list) return;
    // Letterboxd shows only the first few popular reviews via this attribute + CSS. Its CSS would
    // also count our items, so remove it and mask the original items ourselves.
    const maskSize = Number(list.dataset.listitemMaskSize) || Infinity;
    list.removeAttribute('data-listitem-mask-size');
    list.querySelectorAll('.listitem').forEach((el, i) => {
      el.classList.add('lrc-original-only');
      if (i >= maskSize) el.classList.add('lrc-masked');
    });
    bindHandlers(list);
    const status = createStatus(list);
    const url = `/film/${slug}/reviews/by/activity/`;
    scan({ list, url, want: CONFIG.targetCount, max: CONFIG.targetCount, seen: new Set(), status });
  }

  function enhanceReviewsPage() {
    const list = document.querySelector('.viewing-list');
    if (!list) return;
    const seen = new Set();
    for (const item of list.querySelectorAll('.listitem')) {
      const article = item.querySelector('article.production-viewing');
      const key = article && reviewKey(article);
      if (key) seen.add(key);
      if (!article || !passes(article)) item.classList.add('lrc-original-only');
    }
    bindHandlers(list);
    const status = createStatus(list);

    const next = document.querySelector('.pagination a.next');
    let url = next?.getAttribute('href') || null;
    if (next) next.dataset.lrcOriginalHref = url;
    const button = document.createElement('button');
    button.className = 'lrc-load-more';
    button.textContent = 'Load more reviews';
    list.after(button);

    const load = async (want) => {
      button.disabled = true;
      url = await scan({ list, url, want, seen, status });
      if (next) {
        // In filtered mode, point "Next" past everything already scanned so paging doesn't revisit it.
        next.dataset.lrcFilteredHref = url || '';
        next.classList.toggle('lrc-original-only', !url);
        setOriginalMode(isOriginalMode());
      }
      button.hidden = !url;
      button.disabled = false;
    };
    button.addEventListener('click', () => load(CONFIG.targetCount));
    load(CONFIG.targetCount - list.querySelectorAll('.listitem:not(.lrc-original-only)').length);
  }

  if (!CONFIG.enabled) return;
  pruneCache().catch(() => {});
  const path = location.pathname;
  const filmMatch = path.match(/^\/film\/([^/]+)\/?$/);
  if (filmMatch) enhanceFilmPage(filmMatch[1]);
  else if (/^\/film\/[^/]+\/reviews\//.test(path)) enhanceReviewsPage();
})();
