(async () => {
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const status = document.getElementById('status');

  fillLanguageOptions(document.getElementById('language'), settings.language);

  for (const name of Object.keys(DEFAULT_SETTINGS)) {
    const input = document.getElementById(name);
    const isSwitch = input.type === 'checkbox';
    const isNumber = input.type === 'number';
    if (isSwitch) input.checked = settings[name];
    else input.value = settings[name];
    input.addEventListener('change', async () => {
      const value = isSwitch ? input.checked : isNumber ? Number(input.value) : input.value;
      if (isNumber && (!input.checkValidity() || !Number.isInteger(value))) return;
      await chrome.storage.sync.set({ [name]: value });
      status.textContent = 'Saved. Reload the Letterboxd page to see the change.';
    });
  }

  document.getElementById('clearCache').addEventListener('click', async () => {
    const keys = Object.keys(await chrome.storage.local.get(null)).filter((k) => k.startsWith(CACHE_PREFIX));
    await chrome.storage.local.remove(keys);
    status.textContent = `Cleared ${keys.length} saved page${keys.length === 1 ? '' : 's'}.`;
  });
})();

function fillLanguageOptions(select, current) {
  const common = ['ar', 'cs', 'da', 'de', 'en', 'es', 'fi', 'fr', 'he', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'no', 'pl', 'pt', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh'];
  const names = new Intl.DisplayNames([navigator.language], { type: 'language' });
  const options = [...new Set([...common, navigator.language.split('-')[0], current])]
    .filter(Boolean)
    .map((code) => new Option(names.of(code), code))
    .sort((a, b) => a.text.localeCompare(b.text));
  select.append(new Option('Any language', ''), ...options);
}
