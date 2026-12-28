# letterboxd-review-cleanser

A Chrome extension that filters low-effort jokes and quips out of Letterboxd's popular reviews and digs
through further review pages in the background to find substantive ones.

## Install (local, unpacked)

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this repository's folder.
3. Visit any film page (e.g. https://letterboxd.com/film/the-matrix/) or its reviews pages
   (e.g. https://letterboxd.com/film/the-matrix/reviews/by/activity/).

After editing the code, click the reload icon on the extension's card and refresh the Letterboxd tab.

## How it works

- Letterboxd's official API is only available to approved partners, so the extension reads the site's own
  HTML instead. A content script fetches review listing pages same-origin (direct, non-browser requests
  are blocked by Cloudflare).
- Review listings (`/film/<slug>/reviews/by/activity/page/N/`) have 12 reviews per page in the same markup
  as the film page, so matching reviews can be moved straight into the page.
- Long reviews are truncated in listings (`.collapsed-text`); a truncated review is treated as long enough.
  Clicking "more" expands it in place via the site's `/s/full-text/viewing:<id>/` endpoint.
- Rate limits aren't documented, so the extension limits itself: background requests are queued one at a
  time, at least 1.5s apart, at most 10 network fetches per scan (configurable), with backoff on HTTP 429/5xx.
- Fetched listing pages are cached in `chrome.storage.local` for 12 hours (surviving reloads and shared
  across tabs). The raw review HTML is cached, so changed settings still apply to cached pages.

Click the extension's toolbar icon to turn filtering on or off, change the minimum word count, review
language (defaults to the browser's language; uses the `lang` tag Letterboxd puts on each review) and page
budget, or clear the cache. Changes apply on the next page load. Each filtered page also has a
"Show all reviews" link next to the status line to flip between filtered and original reviews instantly.

## Plan

1. **Film page** (done): replace the "Popular reviews" list with the first 12 popular reviews that have
   at least 50 words, scanning `/reviews/by/activity/` pages as needed.
2. **Full reviews page** (done; `/film/<slug>/reviews/...`, any sort order): drops short reviews from the
   current page, scans following pages to fill it back up to 12, and adds a "Load more reviews" button.
   The site's "Next" link is rewritten to skip pages already scanned.
3. **Settings and caching** (done): a toolbar popup for the word minimum and page budget, and a 12-hour
   page cache so reloads and moving between the film and reviews pages don't refetch.
4. **More filters**: language filter (done). Other candidates considered after sampling ~260 popular
   reviews across 8 films: hiding spoiler-flagged reviews (~10% of reviews), one review per reviewer,
   muted reviewers, muted words. All-caps/emoji detection and minimum likes looked low-value.
