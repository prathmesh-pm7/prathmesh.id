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

// Only copy the already published contact value when the visitor explicitly asks.
document.querySelectorAll('[data-copy-detail]').forEach(button=>{
  button.hidden=false;
  button.addEventListener('click',async()=>{
    const email=button.dataset.copyDetail==='email';
    const link=button.closest('.contact-row').querySelector('a');
    const value=link.getAttribute('href').replace(/^(mailto:|tel:)/,'');
    const fallback=document.querySelector('#detail-fallback');
    const status=document.querySelector('#detail-status');
    try {
      if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);fallback.hidden=true;
      status.textContent=email?'Email copied.':'Phone number copied.';
    } catch {
      fallback.hidden=false;
      const field=document.querySelector('#detail-value');field.value=value;field.focus();field.select();
      status.textContent='Select and copy the detail.';
    }
  });
});
