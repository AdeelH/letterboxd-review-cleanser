// Shared by the content script and the popup.
const DEFAULT_SETTINGS = {
  minWords: 50,
  maxPages: 10, // max review pages (12 reviews each) to fetch per scan
};

const CACHE_PREFIX = 'page:';
