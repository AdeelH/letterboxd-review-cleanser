(() => {
  const CONFIG = {
    minWords: 50,
    targetCount: 12, // reviews to show in the film page's "Popular reviews" section
    maxPages: 10, // max review pages (12 reviews each) to scan per visit
    delayMs: 1500, // min gap between requests
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let lastFetchAt = 0;
  async function politeFetch(url) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const wait = lastFetchAt + CONFIG.delayMs - Date.now();
      if (wait > 0) await sleep(wait);
      lastFetchAt = Date.now();
      const res = await fetch(url, { credentials: 'same-origin' });
      if (res.ok) return new DOMParser().parseFromString(await res.text(), 'text/html');
      if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
      const retryAfter = Number(res.headers.get('Retry-After'));
      await sleep((retryAfter || 5 * 2 ** attempt) * 1000);
    }
    throw new Error('rate limited, gave up');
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
    const article = item.querySelector('article');
    const href = reviewKey(article);
    const collapsed = article.querySelector('.collapsed-text');
    if (collapsed && href) {
      collapsed.insertAdjacentHTML('beforeend', `<p><a class="lrc-more" href="${href}">Read full review</a></p>`);
    }
    const likes = article.querySelector('.like-link-target[data-count]');
    if (likes && !likes.textContent.trim()) {
      likes.textContent = `♥ ${Number(likes.dataset.count).toLocaleString()} likes`;
      likes.classList.add('lrc-likes');
    }
    return document.importNode(item, true);
  }

  // Reveal spoilers on click (site handlers aren't bound to injected nodes).
  function bindSpoilerReveal(list) {
    list.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-js-trigger="spoiler.reveal"]');
      if (!trigger) return;
      e.preventDefault();
      const review = trigger.closest('.js-review');
      review.querySelector('.js-spoiler-container')?.setAttribute('hidden', '');
      review.querySelector('.js-review-body')?.removeAttribute('hidden');
    });
  }

  async function fillPopularReviews(slug) {
    const section = document.querySelector('section.js-popular-reviews');
    const list = section?.querySelector('.js-viewing-list');
    if (!list) return;

    list.removeAttribute('data-listitem-mask-size');
    list.querySelectorAll('.listitem').forEach((el) => el.remove());
    bindSpoilerReveal(list);
    const status = document.createElement('p');
    status.className = 'lrc-status';
    section.querySelector('.section-heading').after(status);

    const seen = new Set();
    let found = 0;
    let scanned = 0;
    let url = `/film/${slug}/reviews/by/activity/`;
    const label = () => `Review Cleanser: ${found} reviews with ${CONFIG.minWords}+ words from ${seen.size} scanned`;

    try {
      while (url && scanned < CONFIG.maxPages && found < CONFIG.targetCount) {
        status.textContent = `${label()}… (fetching page ${scanned + 1})`;
        const doc = await politeFetch(url);
        scanned++;
        for (const item of doc.querySelectorAll('.viewing-list .listitem')) {
          const article = item.querySelector('article.production-viewing');
          const key = article && reviewKey(article);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          if (passes(article) && found < CONFIG.targetCount) {
            list.append(prepareForInjection(item));
            found++;
          }
        }
        url = doc.querySelector('.pagination a.next')?.getAttribute('href');
      }
      status.textContent = label() + '.';
    } catch (err) {
      status.textContent = `${label()}. Stopped: ${err.message}`;
    }
  }

  const filmMatch = location.pathname.match(/^\/film\/([^/]+)\/?$/);
  if (filmMatch) fillPopularReviews(filmMatch[1]);
})();
