(async () => {
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const status = document.getElementById('status');

  for (const name of Object.keys(DEFAULT_SETTINGS)) {
    const input = document.getElementById(name);
    const isSwitch = input.type === 'checkbox';
    if (isSwitch) input.checked = settings[name];
    else input.value = settings[name];
    input.addEventListener('change', async () => {
      const value = isSwitch ? input.checked : Number(input.value);
      if (!isSwitch && (!input.checkValidity() || !Number.isInteger(value))) return;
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
