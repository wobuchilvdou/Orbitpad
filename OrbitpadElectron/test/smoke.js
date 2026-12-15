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
// 在内存文件系统中验证同步，不移动真实桌面文件。
const vm = require('node:vm');
void (async () => {
const syncSource = main.slice(main.indexOf("ipcMain.handle('desktop:sync'"), main.indexOf("ipcMain.handle('wallpaper:desktop'"));
for (const failCopy of [false, true]) {
  const desktop = 'D:/Desktop';
  const publicDesktop = path.join('C:/Users/Public', 'Desktop');
  const appDir = 'C:/QuickApps';
  const personal = path.join(desktop, 'Personal.lnk');
  const shared = path.join(publicDesktop, 'Shared.lnk');
  const files = new Map([[personal, Buffer.from('personal')], [shared, Buffer.from('shared')], [path.join(appDir, 'Shared.lnk'), Buffer.from('different')]]);
  let sync;
  const context = {
    ipcMain: { handle: (_, handler) => { sync = handler; } }, assertTrustedEvent() {},
    DESKTOP_DIR: desktop, APP_DIR: appDir, appCacheLoaded: true, path,
    process: { env: { PUBLIC: 'C:/Users/Public' } }, normalizeId: (value) => value.toLowerCase(),
    isLaunchableTarget: Boolean,
    readLnkTargets: () => new Map([['Personal.lnk', 'personal.exe'], ['Shared.lnk', 'shared.exe']]),
    fs: {
      constants: fs.constants,
      existsSync: (file) => [desktop, publicDesktop].includes(file) || files.has(file),
      readdirSync: (directory) => [...files.keys()].filter((file) => path.dirname(file) === path.normalize(directory)).map((file) => ({ name: path.basename(file), isFile: () => true })),
      readFileSync: (file) => files.get(file),
      renameSync: () => { throw Object.assign(new Error('跨盘'), { code: 'EXDEV' }); },
      copyFileSync: (source, target, flags) => {
        assert.equal(flags, fs.constants.COPYFILE_EXCL);
        assert.equal(files.has(target), false);
        if (failCopy) throw new Error('复制失败');
        files.set(target, files.get(source));
      },
      unlinkSync: (file) => { assert.notEqual(file, shared); files.delete(file); },
    },
  };
  vm.runInNewContext(syncSource, context);
  const first = await sync({});
  assert.equal(first.moved, failCopy ? 0 : 2);
  assert.equal(first.failed, failCopy ? 2 : 0);
  assert.equal(files.has(shared), true);
  assert.equal(files.has(personal), failCopy);
  if (!failCopy) {
    assert.equal(files.get(path.join(appDir, 'Shared (2).lnk')).toString(), 'shared');
    const second = await sync({});
    assert.equal(second.moved, 0);
    assert.equal(second.skipped, 1);
  }
}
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
// 首次扫描在读取元数据、提取图标时都要让出事件循环，失败时保留旧缓存。
{
  const metadata = Promise.withResolvers();
  const icons = Promise.withResolvers();
  let cleanCount = 0;
  const scan = {
    path, APP_DIR: 'QuickApps', ORDER_FILE: 'order', appCache: [], appCacheLoaded: false,
    fs: { existsSync: (file) => file.endsWith('.lnk'), statSync: () => ({ mtimeMs: 1 }) },
    readShortcutMetadata: () => metadata.promise, extractIcons: () => icons.promise,
    normalizeId: (id) => id.toLowerCase(), isLaunchableTarget: Boolean, iconPathFor: () => 'icon.png',
    readJson: () => [], sanitizeIds: (ids) => ids,
    cleanStateForApps: () => { cleanCount++; return { appNames: { 'editor.lnk': '编辑器' } }; },
  };
  vm.runInNewContext(main.slice(main.indexOf('async function readApps()'), main.indexOf('function saveOrder')), scan);
  const pendingScan = scan.readApps();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(scan.appCacheLoaded, false);
  metadata.resolve([{ id: 'Editor.lnk', target: 'Editor.exe' }]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(scan.appCacheLoaded, false);
  icons.resolve();
  const apps = await pendingScan;
  assert.equal(scan.appCacheLoaded, true);
  assert.equal(apps[0].name, '编辑器');
  scan.readShortcutMetadata = async () => { throw new Error('扫描超时'); };
  assert.equal(await scan.readApps(), apps);
  assert.equal(cleanCount, 1);
}
// 启动快捷方式走异步系统 Shell，不能在主进程同步等待 PowerShell。
  const launchSource = main.slice(main.indexOf("ipcMain.handle('app:launch'"), main.indexOf("ipcMain.handle('app:rename'"));
  assert.doesNotMatch(launchSource, /runPowerShell|spawnSync/);
  let launch;
  let openedPath;
  let trusted = false;
  let openResult;
  let timeout;
  const context = {
    setTimeout: (callback, ms) => { assert.equal(ms, 10000); timeout = callback; return callback; },
    clearTimeout: (handle) => { assert.equal(handle, timeout); timeout = null; },
    ipcMain: { handle: (channel, handler) => { assert.equal(channel, 'app:launch'); launch = handler; } },
    assertTrustedEvent: () => { trusted = true; },
    resolveVisibleApp: (id) => { assert.equal(id, 'Editor.lnk'); return { file: 'C:/QuickApps/Editor.lnk' }; },
    shell: { openPath: (file) => { openedPath = file; return openResult; } },
  };
  vm.runInNewContext(launchSource, context);
  let settled = false;
  let finishOpen;
  openResult = new Promise((resolve) => { finishOpen = resolve; });
  const pending = launch({}, 'Editor.lnk').then(() => { settled = true; });
  assert.equal(trusted, true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(openedPath, 'C:/QuickApps/Editor.lnk');
  assert.equal(settled, false);
  finishOpen('');
  await pending;
  assert.equal(settled, true);
  openResult = Promise.resolve('目标程序不存在。');
  await assert.rejects(launch({}, 'Editor.lnk'), /目标程序不存在/);
  openResult = new Promise(() => {});
  const timedOut = launch({}, 'Editor.lnk');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(typeof timeout, 'function');
  timeout();
  await assert.rejects(timedOut, /等待系统响应超时/);
  assert.equal(timeout, null);
  console.log('ORBITPAD_SMOKE_OK');
})().catch((error) => { console.error(error); process.exitCode = 1; });
