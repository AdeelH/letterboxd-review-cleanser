(() => {
  const CONFIG = {
    minWords: 50,
    targetCount: 12, // reviews to show per page / per "load more"
    maxPages: 10, // max review pages (12 reviews each) to fetch per scan
    delayMs: 1500, // min gap between background requests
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

  function wordCount(article) {
    // Letterboxd truncates long reviews in listings; truncated means long enough.
    if (article.querySelector('.collapsed-text')) return Infinity;
    const body = article.querySelector('.js-review-body');
    return body ? body.textContent.trim().split(/\s+/).filter(Boolean).length : 0;
  }

  const passes = (article) => wordCount(article) >= CONFIG.minWords;

  const reviewKey = (article) => article.querySelector('a.context')?.getAttribute('href');

  // Injected reviews don't get the site's JS behaviours, so patch up the bits that matter.
  function prepareForInjection(item) {
    const collapsed = item.querySelector('.collapsed-text');
    if (collapsed) {
      (collapsed.lastElementChild || collapsed).insertAdjacentHTML('beforeend', ' <a href="#" class="reveal lrc-expand">more</a>');
    }
    const likes = item.querySelector('.like-link-target[data-count]');
    if (likes && !likes.textContent.trim()) {
      likes.textContent = `♥ ${Number(likes.dataset.count).toLocaleString()} likes`;
      likes.classList.add('lrc-likes');
    }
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

  function createStatus(list) {
    const status = document.createElement('p');
    status.className = 'lrc-status';
    list.before(status);
    return status;
  }

  // Fetches listing pages from `url` onwards, appending passing reviews to `list` until at
  // least `want` are added (never letting `list` exceed `max`). Returns the URL of the first page
  // not yet fetched (or null).
  async function scan({ list, url, want, seen, status, max = Infinity }) {
    let found = 0;
    let pages = 0;
    const count = () => list.querySelectorAll('.listitem').length;
    const label = () => `Review Cleanser: ${count()} reviews with ${CONFIG.minWords}+ words from ${seen.size} scanned`;
    try {
      while (url && found < want && pages < CONFIG.maxPages) {
        status.textContent = `${label()}… (fetching page ${pages + 1})`;
        const doc = parseHtml(await politeFetch(url));
        pages++;
        for (const item of doc.querySelectorAll('.viewing-list .listitem')) {
          const article = item.querySelector('article.production-viewing');
          const key = article && reviewKey(article);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          if (passes(article) && count() < max) {
            list.append(prepareForInjection(item));
            found++;
          }
        }
        url = doc.querySelector('.pagination a.next')?.getAttribute('href') || null;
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
    list.removeAttribute('data-listitem-mask-size');
    list.querySelectorAll('.listitem').forEach((el) => el.remove());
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
      if (!article || !passes(article)) item.remove();
    }
    bindHandlers(list);
    const status = createStatus(list);

    const next = document.querySelector('.pagination a.next');
    let url = next?.getAttribute('href') || null;
    const button = document.createElement('button');
    button.className = 'lrc-load-more';
    button.textContent = 'Load more reviews';
    list.after(button);

    const load = async (want) => {
      button.disabled = true;
      url = await scan({ list, url, want, seen, status });
      // Point "Next" past everything already scanned so paging doesn't revisit it.
      if (next) url ? next.setAttribute('href', url) : next.remove();
      button.hidden = !url;
      button.disabled = false;
    };
    button.addEventListener('click', () => load(CONFIG.targetCount));
    load(CONFIG.targetCount - list.querySelectorAll('.listitem').length);
  }

  const path = location.pathname;
  const filmMatch = path.match(/^\/film\/([^/]+)\/?$/);
  if (filmMatch) enhanceFilmPage(filmMatch[1]);
  else if (/^\/film\/[^/]+\/reviews\//.test(path)) enhanceReviewsPage();
})();
