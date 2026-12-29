# Chrome Web Store listing

Copy-paste material for the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole).
Upload `dist/letterboxd-review-cleanser-<version>.zip` (built with `python scripts/package.py`).

## Store listing tab

**Name** (from `manifest.json`): Letterboxd Review Cleanser

**Summary** (from `manifest.json`, max 132 characters): Filters low-effort reviews out of Letterboxd's popular
reviews and digs deeper for substantive ones.

**Category**: Entertainment (suggested; pick the closest match in the dashboard's list)

**Language**: English

**Description**:

```text
Letterboxd's popular reviews are often dominated by one-line jokes and quips. Letterboxd Review Cleanser is a minimal open source extension that hides these junk reviews and quietly loads further review pages to find substantive ones, so the reviews you see are worth reading.

GitHub repo: https://github.com/AdeelH/letterboxd-review-cleanser

Features
• Film pages: the "Popular reviews" section shows the first 12 popular reviews that meet your minimum length.
• Reviews pages: short reviews are hidden, the page is topped up from the following pages, and a "Load more reviews" button keeps digging.
• Long reviews expand in place.
• Optional language filter.

Gentle on Letterboxd
Pages are loaded one at a time, at least 1.5 seconds apart, at most 10 per search by default, and cached for up to 12 hours.

Privacy
No data is collected or sent anywhere. Settings and cached pages stay in your browser.

Letterboxd Review Cleanser is not affiliated with or endorsed by Letterboxd Limited.
```

**Graphic assets** (in this folder):

| Field                      | File                                                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Store icon (128x128)       | `../icons/icon128.png`                                                                                                |
| Screenshots (1280x800)     | `screenshot-the-matrix-1280x800.png`, `screenshot-eyes-wide-shut-1280x800.png`, `screenshot-the-odyssey-1280x800.png` |
| Small promo tile (440x280) | `promo-small-440x280.png`                                                                                             |

**Homepage URL**: https://github.com/AdeelH/letterboxd-review-cleanser

**Support URL**: https://github.com/AdeelH/letterboxd-review-cleanser/issues

## Privacy practices tab

**Single purpose**: Filters the reviews shown on Letterboxd film and review pages so that low-effort reviews
are hidden and substantive ones are shown instead.

**Permission justifications**:

- **storage**: Saves the user's settings (filtering on/off, minimum review length, review language, pages to
  search) and caches Letterboxd review listing pages for up to 12 hours so they don't have to be loaded again.
- **Host permission (`https://letterboxd.com/film/*`)**: The content script runs only on Letterboxd film and
  review pages. It filters the reviews shown there and loads further review listing pages from
  letterboxd.com to find reviews that pass the filter.

**Remote code**: No, I am not using remote code.

**Data usage**: Leave all data-type boxes unchecked. Page content is only processed and cached locally; nothing
is transmitted off the device. Tick all three certifications (no selling/transferring data, no unrelated use,
no creditworthiness use).

**Privacy policy URL**: https://github.com/AdeelH/letterboxd-review-cleanser/blob/master/PRIVACY.md
(requires the repository to be public).

## Distribution tab

Free, public, all regions.
