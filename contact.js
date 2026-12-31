// Share only this public card URL, with explicit user interaction and no tracking.
const canonical = 'https://prathmesh-id.vercel.app/';
const share = document.querySelector('#share-card');
const copy = document.querySelector('#copy-card');
const status = document.querySelector('#share-status');
const fallback = document.querySelector('#share-fallback');
const url = document.querySelector('#card-url');

function showFallback() {
  fallback.hidden = false;
  url.focus();
  url.select();
  status.textContent = 'Select and copy the card link.';
}
async function copyLink() {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(canonical);
    fallback.hidden = true;
    status.textContent = 'Card link copied.';
  } catch { showFallback(); }
}
copy.hidden = false;
copy.addEventListener('click', copyLink);
if (typeof navigator.share === 'function') {
  share.hidden = false;
  share.addEventListener('click', async () => {
    try {
      await navigator.share({ title: 'Prathmesh Masurkar', text: 'Digital contact card', url: canonical });
      status.textContent = '';
    } catch (error) {
      if (error?.name !== 'AbortError') await copyLink();
    }
  });
}

// Cache only the public card, not visitor records. The vCard can then be saved offline.
const offlineStatus = document.querySelector('#offline-status');
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
    .then(() => { offlineStatus.textContent = 'Card available offline'; })
    .catch(() => {});
}
