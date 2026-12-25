const { app, BrowserWindow } = require('electron');
const path = require('path');

// Keys the browser handles itself. Everything else goes to the page untouched.
function isBrowserShortcut(input) {
  if (input.type !== 'keyDown') return false;
  const mod = input.control || input.meta;
  const key = (input.key || '').toLowerCase();
  if (input.key === 'F12') return true;
  if (!mod) return false;
  if (key === 'i' && input.shift) return true;   // DevTools
  return ['t', 'w', 'l', 'r'].includes(key);     // new tab, close tab, address bar, reload
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 850,
    title: 'Chromium Browser',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
    },
  });
  win.loadFile('index.html');
}

// Sanitize every <webview> the page creates: no preload, no Node.js in pages.
app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (_e, webPreferences) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
  });

  // Shortcuts pressed while a page has focus never reach the chrome UI,
  // so forward them from the guest page to the host window.
  if (contents.getType() === 'webview') {
    contents.on('before-input-event', (event, input) => {
      if (!isBrowserShortcut(input) || !contents.hostWebContents) return;
      event.preventDefault();
      contents.hostWebContents.send('browser-key', {
        key: input.key,
        ctrl: !!(input.control || input.meta),
        shift: !!input.shift,
      });
    });
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
