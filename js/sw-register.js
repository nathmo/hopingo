// Registers the offline copy of the app (sw.js). Not on localhost, so that
// an edited file shows at once while developing (?sw turns it on there).
// ?nosw removes it from the device, with its caches.
// When sw.js has downloaded a new version, a banner offers to reload.

const params = new URLSearchParams(location.search);
const local = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);

function banner() {
  if (document.querySelector('.update-banner')) return;
  let en = false;
  try { en = localStorage.getItem('hopingo.lang') === 'en'; } catch { /* private mode */ }
  const box = document.createElement('div');
  box.className = 'update-banner';
  const text = document.createElement('span');
  text.textContent = en ? 'A new version of Hopingo is ready.' : 'Une nouvelle version de Hopingo est prête.';
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn small primary';
  go.textContent = en ? 'Reload' : 'Recharger';
  go.onclick = () => location.reload();
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'update-close';
  close.setAttribute('aria-label', en ? 'Later' : 'Plus tard');
  close.textContent = '×';
  close.onclick = () => box.remove();
  box.append(text, go, close);
  document.body.appendChild(box);
}

if ('serviceWorker' in navigator) {
  if (params.has('nosw')) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
    if (window.caches) caches.keys().then((ks) => ks.filter((k) => k.startsWith('hopingo-')).forEach((k) => caches.delete(k)));
  } else if (!local || params.has('sw')) {
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'hopingo-updated') banner(); });
    navigator.serviceWorker.register('sw.js').catch(() => { /* no offline copy: the app still works */ });
  }
}
