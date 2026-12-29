<p align="center">
  <img src="icons/icon128.png" width="96" alt="Letterboxd Review Cleanser icon">
</p>

# letterboxd-review-cleanser

A Chrome extension that filters low-effort jokes and quips out of Letterboxd's popular reviews and digs
through further review pages in the background to find substantive ones.

**[Get it on the Chrome Web Store](https://chromewebstore.google.com/detail/letterboxd-review-cleanse/flekpeipjfnapeoadajmhfefkhpjnppf)**

![The Odyssey's popular reviews before and after, with the minimum review length set to 100 words](screenshots/before_after_the_odyssey.png)

## Install

Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/letterboxd-review-cleanse/flekpeipjfnapeoadajmhfefkhpjnppf).

### From source (unpacked)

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
- Fetched listing pages are cached in `chrome.storage.local` for 12 hours, or 5 minutes for the
  constantly changing "Newest First" sort (surviving reloads and shared across tabs). The raw review HTML is
  cached, so changed settings still apply to cached pages.

Click the extension's toolbar icon to turn filtering on or off, change the minimum word count, review
language (any by default; uses the `lang` tag Letterboxd puts on each review) and page budget, or clear
the cache. Changes apply on the next page load. Each filtered page also has a "Show all reviews" link
next to the status line to flip between filtered and original reviews instantly.

## Privacy

The extension collects no data; settings and cached pages stay in your browser. See the
[privacy policy](PRIVACY.md).

## Publishing

`python scripts/package.py` bundles the extension into `dist/letterboxd-review-cleanser-<version>.zip` for
upload to the Chrome Web Store (bump `version` in `manifest.json` first). Listing text, permission
justifications and store images are in [store/](store/listing.md).

## License

[MIT](LICENSE)

Letterboxd Review Cleanser is not affiliated with or endorsed by Letterboxd Limited.
