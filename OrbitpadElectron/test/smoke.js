const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const main = read('main.js');
const preload = read('preload.js');
const html = read('index.html');

assert.match(main, /contextIsolation:\s*true/);
assert.match(main, /nodeIntegration:\s*false/);
assert.match(main, /sandbox:\s*true/);
assert.match(main, /scene\.pkg/);
assert.match(main, /libraryfolders\.vdf/);
assert.match(main, /writeJsonAtomically/);
assert.match(main, /\.url/);
assert.match(main, /version: 3/);
assert.match(main, /sanitizeWindow/);
assert.match(main, /apps:diagnostics/);
assert.match(preload, /listWallpapers: \(force = false\)/);
assert.match(preload, /getAppDiagnostics/);
for (const id of ['wallpaperBrightness', 'wallpaperLibraryPicker', 'saveWallpaperLibrary', 'loading', 'appPathStatus']) {
  assert.match(html, new RegExp(`id="${id}"`));
}
assert.match(html, /Content-Security-Policy/);
assert.match(read('renderer.js'), /togglePinned/);
assert.match(read('renderer.js'), /wallpaper-cover/);
assert.match(read('style.css'), /object-fit: cover/);
const vm = require('node:vm');
// 显示名独立于文件名，重载后保留，移除快捷方式后不复用旧名。
{
  const context = { path, fs: { existsSync: () => true }, STATE_FILE: 'state',
    readJson: () => JSON.parse(saved), writeJsonAtomically: (_, value) => { saved = JSON.stringify(value); } };
  const id = 'Notes (2).lnk';
  let saved = JSON.stringify({ version: 3, pinned: [id], folders: { 工作: [id] } });
  vm.runInNewContext(main.slice(main.indexOf('function normalizeId'), main.indexOf('function isTrustedEvent')) +
    main.slice(main.indexOf('function sanitizeWindow'), main.indexOf('function iconPathFor')), context);
  const item = { id, name: 'Notes (2)' };
  context.saveState({ appNames: { [id]: '  笔记  ', 'blank.url': ' ', 'bad.lnk': 'x'.repeat(256) } });
  context.saveState({ settings: { columns: 8 } });
  const state = context.cleanStateForApps([item]);
  assert.equal(state.appNames['notes (2).lnk'], '笔记');
  assert.equal(state.pinned[0], id);
  assert.equal(state.folders.工作[0], id);
  assert.equal(Object.keys(context.loadState().appNames).length, 1);
  context.cleanStateForApps([]);
  assert.equal(Object.keys(context.loadState().appNames).length, 0);
}
console.log('ORBITPAD_SMOKE_OK');
