// Runs in the page's own JS context (not the isolated content-script world) so it can use Letterboxd's
// component loader to turn the like-button placeholders on reviews added by content.js into working buttons.
// Relies on Letterboxd internals, so every failure path leaves the plain-text like count from content.js.
document.addEventListener('lrc:mount', () => {
  const $ = window.letterboxdJQuery;
  if (typeof $?.fn?.react !== 'function') return;
  const targets = $('.lrc-added .react-component:not(.lrc-mounted)').addClass('lrc-mounted');
  const fallbacks = targets.toArray().map((el) => [el, el.textContent]);
  try {
    targets.react();
  } catch (err) {
    console.warn('Review Cleanser: could not mount like buttons', err);
  }
  // React clears the placeholder when it mounts; if nothing was rendered, put the like count back.
  setTimeout(() => {
    for (const [el, text] of fallbacks) {
      if (!el.childElementCount && !el.textContent.trim()) el.textContent = text;
    }
  }, 2000);
});
