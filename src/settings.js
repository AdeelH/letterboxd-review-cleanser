// Shared by the content script and the popup.
const DEFAULT_SETTINGS = {
  enabled: true,
  minWords: 50,
  language: navigator.language.split('-')[0], // primary language code; '' means any language
  maxPages: 10, // max review pages (12 reviews each) to fetch per scan
};

const CACHE_PREFIX = 'page:';
