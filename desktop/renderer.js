// Browser chrome UI: tabs, address bar, navigation and DevTools control.
const HOME = 'https://www.google.com';

const tabBar = document.getElementById('tabbar');
const newTabBtn = document.getElementById('newtab');
const views = document.getElementById('views');
const addressInput = document.getElementById('address');
const backBtn = document.getElementById('back');
const forwardBtn = document.getElementById('forward');
const reloadBtn = document.getElementById('reload');
const devtoolsBtn = document.getElementById('devtools');

let tabs = [];
let activeId = null;
let nextId = 1;

const current = () => tabs.find((t) => t.id === activeId);

// Turn whatever the user typed into a URL, or a search if it does not look like one.
function toUrl(input) {
  const s = input.trim();
  if (!s) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) || s.startsWith('about:')) return s;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/.test(s)) return 'http://' + s;
  if (!/\s/.test(s) && s.includes('.')) return 'https://' + s;
  return 'https://www.google.com/search?q=' + encodeURIComponent(s);
}

// Some webview methods throw until the guest page is ready; ignore those.
function safe(fn, fallback) {
  try { return fn(); } catch { return fallback; }
}

function createTab(url = HOME) {
  const id = nextId++;

  const btn = document.createElement('div');
  btn.className = 'tab';
  btn.innerHTML = '<span class="title">New tab</span><button class="close" title="Close tab">×</button>';

  const wv = document.createElement('webview');
  wv.setAttribute('partition', 'persist:main'); // shared cookies/storage across tabs
  wv.setAttribute('allowpopups', '');
  wv.setAttribute('src', url);

  const tab = { id, btn, wv, url, title: 'New tab' };

  btn.addEventListener('click', (e) => {
    if (e.target.classList.contains('close')) closeTab(id);
    else activateTab(id);
  });

  wv.addEventListener('page-title-updated', (e) => {
    tab.title = e.title || 'Untitled';
    btn.querySelector('.title').textContent = tab.title;
    btn.title = tab.title;
  });
  wv.addEventListener('did-navigate', (e) => {
    tab.url = e.url;
    if (activeId === id) addressInput.value = e.url;
    updateNav();
  });
  wv.addEventListener('did-navigate-in-page', (e) => {
    if (!e.isMainFrame) return;
    tab.url = e.url;
    if (activeId === id) addressInput.value = e.url;
    updateNav();
  });
  wv.addEventListener('did-start-loading', () => {
    btn.classList.add('loading');
    if (activeId === id) setLoading(true);
  });
  wv.addEventListener('did-stop-loading', () => {
    btn.classList.remove('loading');
    if (activeId === id) setLoading(false);
    updateNav();
  });
  wv.addEventListener('new-window', (e) => createTab(e.url)); // target=_blank, window.open
  wv.addEventListener('devtools-opened', updateDevtoolsBtn);
  wv.addEventListener('devtools-closed', updateDevtoolsBtn);

  tabBar.insertBefore(btn, newTabBtn);
  views.appendChild(wv);
  tabs.push(tab);
  activateTab(id);
  return tab;
}

function activateTab(id) {
  activeId = id;
  for (const t of tabs) {
    const on = t.id === id;
    t.btn.classList.toggle('active', on);
    t.wv.classList.toggle('active', on);
  }
  const t = current();
  addressInput.value = t.url === 'about:blank' ? '' : t.url;
  setLoading(t.btn.classList.contains('loading'));
  updateNav();
  updateDevtoolsBtn();
}

function closeTab(id) {
  const idx = tabs.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const [tab] = tabs.splice(idx, 1);
  tab.btn.remove();
  tab.wv.remove();
  if (tabs.length === 0) return createTab();
  if (activeId === id) activateTab(tabs[Math.max(0, idx - 1)].id);
}

function setLoading(loading) {
  reloadBtn.textContent = loading ? '×' : '⟳';
  reloadBtn.title = loading ? 'Stop' : 'Reload (Ctrl+R)';
}

function updateNav() {
  const wv = current().wv;
  backBtn.disabled = !safe(() => wv.canGoBack(), false);
  forwardBtn.disabled = !safe(() => wv.canGoForward(), false);
}

function updateDevtoolsBtn() {
  const open = safe(() => current().wv.isDevToolsOpened(), false);
  devtoolsBtn.classList.toggle('on', open);
}

function toggleDevTools() {
  const wv = current().wv;
  if (safe(() => wv.isDevToolsOpened(), false)) wv.closeDevTools();
  else safe(() => wv.openDevTools());
}

function reloadOrStop() {
  const t = current();
  if (t.btn.classList.contains('loading')) safe(() => t.wv.stop());
  else safe(() => t.wv.reload());
}

// Keyboard shortcuts. Returns true when the key was handled.
function handleKey(key, ctrl, shift) {
  const k = (key || '').toLowerCase();
  if (key === 'F12' || (ctrl && shift && k === 'i')) { toggleDevTools(); return true; }
  if (!ctrl) return false;
  if (k === 't') { createTab(); addressInput.focus(); return true; }
  if (k === 'w') { if (activeId !== null) closeTab(activeId); return true; }
  if (k === 'l') { addressInput.focus(); addressInput.select(); return true; }
  if (k === 'r') { reloadOrStop(); return true; }
  return false;
}

// Shortcuts pressed while the chrome UI has focus.
document.addEventListener('keydown', (e) => {
  if (handleKey(e.key, e.ctrlKey || e.metaKey, e.shiftKey)) e.preventDefault();
});

// Shortcuts pressed while a web page has focus (forwarded by the main process).
window.browserAPI.onKey(({ key, ctrl, shift }) => handleKey(key, ctrl, shift));

addressInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const url = toUrl(addressInput.value);
  if (url) current().wv.loadURL(url);
  addressInput.blur();
});

backBtn.addEventListener('click', () => safe(() => current().wv.goBack()));
forwardBtn.addEventListener('click', () => safe(() => current().wv.goForward()));
reloadBtn.addEventListener('click', reloadOrStop);
document.getElementById('home').addEventListener('click', () => current().wv.loadURL(HOME));
devtoolsBtn.addEventListener('click', toggleDevTools);
newTabBtn.addEventListener('click', () => createTab());

createTab();
