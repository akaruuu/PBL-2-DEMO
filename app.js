let swReg = null;

// logs
function log(msg) {
  const logcontainer = document.getElementById('log');
  const time = new Date().toLocaleTimeString();
  logcontainer.textContent += `[${time}] ${msg}\n`;
  logcontainer.scrollTop = logcontainer.scrollHeight;
}

// sw
async function registerSW() {
  if (!('serviceWorker' in navigator)) {
    log('Service Workers not supported.');
    return;
  }

  try {
    swReg = await navigator.serviceWorker.register('./sw.js');
    log('Service worker registered.');
    setDot('dot-sw', 'green');

    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data.type === 'SYNC_DONE') {
        log('Background sync completed.');
        setDot('dot-sync', 'green');
      }
    });
  } catch (err) {
    log('SW registration failed: ' + err.message);
  }
}

// online / offline
function updateOnlineStatus() {
  const online = navigator.onLine;
  document.getElementById('offline-banner').classList.toggle('visible', !online);
  setDot('dot-network', online ? 'green' : 'red');
  document.getElementById('label-network').textContent = online ? 'Online' : 'Offline';
}

window.addEventListener('online',  updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// installation
let installPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  document.getElementById('btn-install').disabled = false;
  setDot('dot-install', 'yellow');
  document.getElementById('label-install').textContent = 'Prompt ready';
  log('Install prompt available.');
});

window.addEventListener('appinstalled', () => {
  setDot('dot-install', 'green');
  document.getElementById('label-install').textContent = 'Installed';
  log('App installed.');
});

document.getElementById('btn-install').addEventListener('click', async () => {
  if (!installPrompt) {
    log('Install prompt not available yet.');
    return;
  }
  await installPrompt.prompt();
  const { outcome } = await installPrompt.userChoice;
  log('Install outcome: ' + outcome);
  if (outcome === 'accepted') {
    setDot('dot-install', 'green');
    document.getElementById('label-install').textContent = 'Installed';
  }
  installPrompt = null;
});

// push notifs
document.getElementById('btn-notify').addEventListener('click', async () => {
  if (!('Notification' in window)) {
    log('Notifications not supported.');
    return;
  }

  if (Notification.permission !== 'granted') {
    const result = await Notification.requestPermission();
    if (result !== 'granted') {
      log('Notification permission denied.');
      return;
    }
  }

  new Notification('PWA Demo', { body: 'This is a push notification.' });
  setDot('dot-push', 'green');
  log('Notification sent.');
});

// bg sync
document.getElementById('btn-sync').addEventListener('click', async () => {
  if (!swReg) {
    log('Service worker not ready.');
    return;
  }
  if (!swReg.sync) {
    log('Background Sync API not available (needs HTTPS + Chrome).');
    return;
  }
  try {
    await swReg.sync.register('sync-data');
    setDot('dot-sync', 'yellow');
    log('Background sync registered - will fire when online.');
  } catch (e) {
    log('Sync registration failed: ' + e.message);
  }
});

// cache viewer
document.getElementById('btn-cache').addEventListener('click', async () => {
  if (!('caches' in window)) {
    log('Cache API unavailable.');
    return;
  }
  const names = await caches.keys();
  if (!names.length) { log('No caches found yet.'); return; }
  const cache = await caches.open(names[0]);
  const keys  = await cache.keys();
  log(`Cache "${names[0]}" - ${keys.length} file(s) cached:`);
  keys.forEach((r) => log('  ' + new URL(r.url).pathname));
});

// notes (offline storage demo)
document.getElementById('btn-save').addEventListener('click', () => {
  const text = document.getElementById('note-input').value.trim();
  if (!text) return;

  const notes = JSON.parse(localStorage.getItem('notes') || '[]');
  notes.unshift({ text, time: new Date().toLocaleString() });
  localStorage.setItem('notes', JSON.stringify(notes));

  document.getElementById('note-input').value = '';
  renderNotes();
  log('Note saved to localStorage.');
});

function renderNotes() {
  const notes = JSON.parse(localStorage.getItem('notes') || '[]');
  const container = document.getElementById('notes-list');
  container.innerHTML = notes.length
    ? notes.map((n) => `<div style="padding:6px 0;border-bottom:1px solid #eee"><small style="color:#999">${n.time}</small><br>${n.text}</div>`).join('')
    : '<span style="color:#aaa">No notes saved yet.</span>';
}

// helpers
function setDot(id, color) {
  const el = document.getElementById(id);
  if (el) {
    el.className = `dot ${color}`;
  }
}

// init
registerSW();
updateOnlineStatus();
renderNotes();
log('App loaded.');