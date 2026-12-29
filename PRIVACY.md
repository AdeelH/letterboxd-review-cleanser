# Privacy Policy

_Last updated: December 28, 2026_

Letterboxd Review Cleanser ("the extension") is a browser extension that filters the reviews shown on
Letterboxd film and review pages. This policy explains what data the extension handles.

## Summary

The extension does not collect, transmit, sell, or share any personal data. Everything it stores stays in
your browser.

## What the extension stores

- **Settings** (whether filtering is on, the minimum review length, the review language, and how many pages
  to search) are saved with Chrome's `storage.sync` API. If you are signed in to Chrome with sync turned on,
  Chrome syncs these settings between your own browsers. The developer cannot access them.
- **Cached review pages**: to avoid loading the same pages repeatedly, the extension keeps copies of the
  public Letterboxd review listing pages it has loaded, using Chrome's `storage.local` API on your device.
  These copies are deleted automatically after at most 12 hours, and you can delete them at any time with the
  **Clear** button in the extension's popup.

## Network requests

The extension only communicates with `letterboxd.com`. When you open a Letterboxd film or reviews page, it
loads further pages of that film's public reviews from `letterboxd.com`, the same way your browser does when
you click through review pages yourself. It does not contact any other server, does not use analytics or
tracking, and does not load remote code.

## Permissions

- **Storage**: to save your settings and the cached review pages described above.
- **Access to `https://letterboxd.com/film/*`**: to filter the reviews on Letterboxd film and review pages and
  to load further review pages.

## Changes

If this policy changes, the updated version will be published at this location with a new "Last updated"
date.

## Contact

Questions or concerns can be raised by opening an issue at
https://github.com/AdeelH/letterboxd-review-cleanser/issues.

Letterboxd Review Cleanser is not affiliated with or endorsed by Letterboxd Limited.
