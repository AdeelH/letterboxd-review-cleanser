// Runs in the page's own JS context (not the isolated content-script world) so it can use Letterboxd's
// component loader to turn the like-button placeholders on reviews added by content.js into working buttons.
document.addEventListener('lrc:mount', () => {
  const $ = window.letterboxdJQuery;
  if (!$?.fn?.react) return;
  $('.lrc-added .react-component:not(.lrc-mounted)').addClass('lrc-mounted').removeClass('lrc-likes').react();
});
