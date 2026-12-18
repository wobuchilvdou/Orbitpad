const state = {
  apps: [], wallpapers: [], recent: [], pinned: [], folders: Object.create(null), wallpaperId: '', wallpaperIds: [], diagnostics: null,
  settings: { opacity: 92, iconSize: 72, columns: 10, rowsPerPage: 0, wallpaperBrightness: 100, wallpaperMode: 'desktop', appearance: 'wallpaper', glassCard: 'plain', glassIntensity: 100 },
  edit: false, selected: new Set(), dragId: '', dragPageTimer: null, dragEdge: '', query: '', filter: 'all', page: 0, saveTimer: null, orderQueue: Promise.resolve(), wallpaperRequest: 0,
};

const $ = (id) => document.getElementById(id);
const grid = $('grid');
function normalize(value) { return String(value || '').trim().toLocaleLowerCase('en-US'); }
function showToast(message, isError = false) { const toast = $('toast'); toast.textContent = message; toast.classList.toggle('error', isError); toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 3200); }
const launchStamps = new Map();
function launchBlocked(id) {
  const key = normalize(id);
  const last = launchStamps.get(key);
  if (last === 'pending' || Date.now() - last < 400) return true;
  launchStamps.set(key, 'pending');
  return false;
}
function clearLaunching(card) { clearTimeout(card.launchingTimer); card.classList.remove('launching'); if (card.launchingHandler) { card.removeEventListener('animationend', card.launchingHandler); card.launchingHandler = null; } }
function startLaunching(card) { clearLaunching(card); card.launchingHandler = (event) => { if (event.target === card) clearLaunching(card); }; card.addEventListener('animationend', card.launchingHandler); void card.offsetWidth; card.classList.add('launching'); card.launchingTimer = setTimeout(() => clearLaunching(card), 700); }
function folderApps(name) { return (state.folders[name] || []).map((id) => state.apps.find((appItem) => normalize(appItem.id) === normalize(id))).filter(Boolean); }
function containedIds() { return new Set(Object.values(state.folders).flat().map(normalize)); }
function visibleApps() {
  const contained = containedIds(); let apps = state.apps.filter((appItem) => !contained.has(normalize(appItem.id)));
  if (state.filter === 'recent') apps = state.recent.map((id) => state.apps.find((appItem) => normalize(appItem.id) === normalize(id))).filter(Boolean).filter((appItem) => !contained.has(normalize(appItem.id)));
  if (state.filter === 'work') apps = apps.filter((appItem) => /office|excel|word|powerpoint|钉钉|企业微信|微信|qq|会议|飞书/i.test(`${appItem.name} ${appItem.target}`));
  if (state.filter === 'creative') apps = apps.filter((appItem) => /photoshop|剪映|premiere|obs|wallpaper|vscode|visual|python|figma/i.test(`${appItem.name} ${appItem.target}`));
  const query = state.query.toLocaleLowerCase('zh-CN');
  return apps.filter((appItem) => !query || `${appItem.name} ${appItem.target}`.toLocaleLowerCase('zh-CN').includes(query));
}
function createFallback() { const fallback = document.createElement('span'); fallback.className = 'fallback'; fallback.textContent = '✦'; return fallback; }
function togglePinned(id) { const key = normalize(id); state.pinned = state.pinned.some((item) => normalize(item) === key) ? state.pinned.filter((item) => normalize(item) !== key) : [id, ...state.pinned].slice(0, 64); scheduleStateSave(); render(); }
function createAppCard(appItem, index) {
  const card = document.createElement('article'); card.className = 'card'; card.style.setProperty('--index', index); card.dataset.id = appItem.id; card.draggable = state.edit; card.tabIndex = 0;
  const icon = appItem.icon ? new Image() : createFallback();
  if (appItem.icon) { icon.src = appItem.icon; icon.alt = ''; icon.addEventListener('error', () => icon.replaceWith(createFallback()), { once: true }); }
  const pin = document.createElement('button'); pin.className = 'pin-action'; pin.type = 'button'; pin.textContent = state.pinned.some((id) => normalize(id) === normalize(appItem.id)) ? '★' : '☆'; pin.title = pin.textContent === '★' ? '取消固定' : '固定到常用应用'; pin.setAttribute('aria-label', pin.title); pin.addEventListener('click', (event) => { event.stopPropagation(); togglePinned(appItem.id); });
  const label = document.createElement('label'); label.textContent = appItem.name; card.append(pin, icon, label);
  card.title = `${appItem.target}\n右键或按 F2 重命名`;
  card.addEventListener('contextmenu', (event) => { event.preventDefault(); card.focus(); renameApp(appItem); });
  card.addEventListener('keydown', (event) => { if (event.key === 'F2') { event.preventDefault(); renameApp(appItem); } });
  card.addEventListener('click', (event) => { if (state.edit) toggleSelection(appItem.id, card, event.ctrlKey || event.metaKey); else launchApp(appItem, card); });
  card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (state.edit) toggleSelection(appItem.id, card, event.ctrlKey || event.metaKey); else launchApp(appItem, card); } });
  card.addEventListener('dragstart', (event) => { if (!state.edit) return event.preventDefault(); state.dragId = appItem.id; card.classList.add('dragging'); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', appItem.id); });
  card.addEventListener('dragend', () => { state.dragId = ''; state.dragEdge = ''; clearTimeout(state.dragPageTimer); card.classList.remove('dragging'); $('trash').classList.remove('hot'); grid.classList.remove('edge-left', 'edge-right'); });
  card.addEventListener('dragover', (event) => { if (!state.edit) return; event.preventDefault(); event.dataTransfer.dropEffect = 'move'; grid.classList.remove('drop-target'); card.classList.add('drop-target'); });
  card.addEventListener('dragleave', () => card.classList.remove('drop-target'));
  card.addEventListener('drop', (event) => { if (!state.edit) return; event.preventDefault(); card.classList.remove('drop-target'); moveBefore(state.dragId || event.dataTransfer.getData('text/plain'), appItem.id); });
  return card;
}
function createFolderCard(name, index) {
  const card = document.createElement('article'); card.className = 'card folder-card'; card.style.setProperty('--index', index);
  const icon = document.createElement('div'); icon.className = 'folder-icon';
  folderApps(name).slice(0, 4).forEach((appItem) => { const image = appItem.icon ? new Image() : createFallback(); if (appItem.icon) image.src = appItem.icon; icon.append(image); });
  const label = document.createElement('label'); label.textContent = name; card.append(icon, label); card.addEventListener('click', () => openFolder(name)); return card;
}
function toggleSelection(id, card, additive) { if (!additive) state.selected.clear(); if (state.selected.has(id)) state.selected.delete(id); else state.selected.add(id); card.classList.toggle('selected', state.selected.has(id)); if (!additive) render(); }
let pageMetricsCache = null;
function clearPageMetrics() { pageMetricsCache = null; }
function elementSpan(element) { if (!element || element.hidden || getComputedStyle(element).display === 'none') return 0; const style = getComputedStyle(element); return element.getBoundingClientRect().height + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0); }
function measuredCardHeight() { const card = grid.querySelector('.card'); return card ? card.getBoundingClientRect().height : 118; }
function measurePageMetrics() { const container = document.querySelector('main'); const containerStyle = getComputedStyle(container); const gridStyle = getComputedStyle(grid); const rowGap = parseFloat(gridStyle.rowGap) || 0; const columnGap = parseFloat(gridStyle.columnGap) || 0; const padding = (parseFloat(containerStyle.paddingTop) || 0) + (parseFloat(containerStyle.paddingBottom) || 0); const occupied = [document.querySelector('.heading'), $('favorites'), $('loading'), $('empty'), $('appStatus'), document.querySelector('.pager')].reduce((sum, element) => sum + elementSpan(element), 0); const available = Math.max(0, container.clientHeight - padding - occupied); const width = grid.clientWidth || window.innerWidth; const columns = Math.max(1, Math.min(state.settings.columns, Math.floor((width + columnGap) / (72 + columnGap)))); const autoRows = Math.max(1, Math.min(8, Math.floor((available + rowGap) / (measuredCardHeight() + rowGap)))); const rows = Number(state.settings.rowsPerPage) > 0 ? Math.max(1, Math.min(8, Number(state.settings.rowsPerPage))) : autoRows; return { perPage: columns * rows }; }
function pageMetrics(total) { if (!pageMetricsCache) pageMetricsCache = measurePageMetrics(); return { perPage: pageMetricsCache.perPage, pages: Math.max(1, Math.ceil(total / pageMetricsCache.perPage)) }; }
function render(direction = 0) {
  const apps = visibleApps(); const folders = Object.keys(state.folders).filter((name) => !state.query || name.toLocaleLowerCase('zh-CN').includes(state.query.toLocaleLowerCase('zh-CN'))).map((name) => ({ folder: name }));
  const list = [...folders, ...apps]; const metrics = pageMetrics(list.length); state.page = Math.min(state.page, metrics.pages - 1);
  grid.replaceChildren(); list.slice(state.page * metrics.perPage, (state.page + 1) * metrics.perPage).forEach((item, index) => grid.append(item.folder ? createFolderCard(item.folder, index) : createAppCard(item, index)));
  if (direction) { const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; grid.style.animation = 'none'; void grid.offsetWidth; grid.style.animation = `${reduced ? 'grid-fade' : `grid-slide-${direction > 0 ? 'left' : 'right'}`} ${reduced ? '.2s' : '.38s'} cubic-bezier(.25,.8,.35,1)`; grid.addEventListener('animationend', () => { grid.style.animation = ''; }, { once: true }); }
  $('empty').hidden = list.length > 0; $('count').textContent = `${list.length} 项`; $('pageLabel').textContent = `第 ${state.page + 1} / ${metrics.pages} 页`; $('prevPage').disabled = state.page === 0; $('nextPage').disabled = state.page >= metrics.pages - 1;
  const dots = $('dots'); dots.replaceChildren(); for (let index = 0; index < metrics.pages; index += 1) { const dot = document.createElement('button'); dot.type = 'button'; dot.className = index === state.page ? 'active' : ''; dot.setAttribute('aria-label', `第 ${index + 1} 页`); dot.addEventListener('click', () => { const previous = state.page; state.page = index; render(index > previous ? 1 : -1); }); dots.append(dot); }
  renderFavorites();
}
function handleGridDragOver(event) { if (!state.edit || !state.dragId) return; event.preventDefault(); event.dataTransfer.dropEffect = 'move'; const rect = grid.getBoundingClientRect(); const edge = event.clientX < rect.left + Math.min(110, rect.width * .2) ? 'left' : event.clientX > rect.right - Math.min(110, rect.width * .2) ? 'right' : ''; grid.classList.toggle('edge-left', edge === 'left'); grid.classList.toggle('edge-right', edge === 'right'); if (!edge || edge === state.dragEdge) return; state.dragEdge = edge; clearTimeout(state.dragPageTimer); state.dragPageTimer = setTimeout(() => { const next = state.page + (edge === 'right' ? 1 : -1); const metrics = pageMetrics(visibleApps().length + Object.keys(state.folders).length); if (next >= 0 && next < metrics.pages) { state.page = next; render(edge === 'right' ? 1 : -1); } state.dragEdge = ''; }, 500); }
function handleGridDrop(event) { if (!state.edit) return; event.preventDefault(); const id = state.dragId || event.dataTransfer.getData('text/plain'); grid.classList.remove('edge-left', 'edge-right', 'drop-target'); clearTimeout(state.dragPageTimer); if (!id) return; const target = event.target.closest('.card[data-id]'); if (target) return moveBefore(id, target.dataset.id); moveBefore(id, null); }
function renderFavorites() { const ids = [...state.pinned, ...state.recent].filter((id, index, all) => all.findIndex((candidate) => normalize(candidate) === normalize(id)) === index).slice(0, 8); const favorites = ids.map((id) => state.apps.find((appItem) => normalize(appItem.id) === normalize(id))).filter(Boolean); $('favorites').hidden = !favorites.length; $('favorites').querySelector('small').textContent = state.pinned.length ? '固定与最近使用' : '最近使用'; const wrap = $('favoriteGrid'); wrap.replaceChildren(); favorites.forEach((appItem, index) => wrap.append(createAppCard(appItem, index))); }
let stateRevision = 0;
let savedRevision = 0;
let stateSaveInFlight = null;
function flushStateSave() {
  clearTimeout(state.saveTimer);
  if (stateSaveInFlight) return stateSaveInFlight;
  if (savedRevision === stateRevision) return Promise.resolve(true);
  stateSaveInFlight = (async () => {
    while (savedRevision < stateRevision) {
      const revision = stateRevision;
      const { settings, recent, pinned, folders, wallpaperId, wallpaperIds } = state;
      await window.orbitpad.saveState({ settings, recent, pinned, folders, wallpaperId, wallpaperIds });
      savedRevision = revision;
    }
    $('stateSaveStatus').textContent = '';
    $('retryStateSave').hidden = true;
    return true;
  })().catch((error) => {
    const message = `保存失败：${error.message}。修改仍在当前窗口，可以重试。`;
    $('stateSaveStatus').textContent = message;
    $('retryStateSave').hidden = false;
    showToast(message, true);
    return false;
  }).finally(() => { stateSaveInFlight = null; });
  return stateSaveInFlight;
}
function scheduleStateSave() {
  stateRevision += 1;
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(flushStateSave, 240);
}
$('retryStateSave').addEventListener('click', async () => {
  if (await flushStateSave()) showToast('修改已保存。');
});
window.orbitpad.onPrepareClose(async () => {
  const saved = await flushStateSave();
  if (!saved) $('settingsPanel').hidden = false;
  await window.orbitpad.finishClose(saved);
});
async function launchApp(appItem, card) {
  if (launchBlocked(appItem.id)) return;
  const key = normalize(appItem.id);
  if (card) startLaunching(card);
  showToast(`正在启动 ${appItem.name}…`);
  try {
    await window.orbitpad.launchApp(appItem.id);
    launchStamps.set(key, Date.now());
    state.recent = [appItem.id, ...state.recent.filter((id) => normalize(id) !== key)].slice(0, 8);
    scheduleStateSave(); renderFavorites();
  } catch (error) {
    launchStamps.delete(key);
    showToast(`无法启动 ${appItem.name}：${error.message}`, true);
  } finally { if (card) clearLaunching(card); }
}
async function moveBefore(from, to) { if (!from || from === to) return; const fromIndex = state.apps.findIndex((item) => normalize(item.id) === normalize(from)); const toIndex = to ? state.apps.findIndex((item) => normalize(item.id) === normalize(to)) : state.apps.length; if (fromIndex < 0 || (to && toIndex < 0)) return; const [item] = state.apps.splice(fromIndex, 1); const insertAt = to ? state.apps.findIndex((candidate) => normalize(candidate.id) === normalize(to)) : state.apps.length; state.apps.splice(insertAt < 0 ? state.apps.length : insertAt, 0, item); render(); const ids = state.apps.map((appItem) => appItem.id); state.orderQueue = state.orderQueue.then(() => window.orbitpad.saveOrder(ids)).catch((error) => showToast(`保存排序失败：${error.message}`, true)); await state.orderQueue; }
function openFolder(name) { $('folderTitle').textContent = name; $('folderPanel').dataset.folder = name; const content = $('folderGrid'); content.replaceChildren(); folderApps(name).forEach((appItem, index) => content.append(createAppCard(appItem, index))); $('folderPanel').hidden = false; }
const folderNameError = '文件夹名称不能为空，且不能超过 40 个字符或包含 Windows 保留符号。';
function validFolderName(value, silent = false) { const clean = String(value || '').trim(); if (!clean || clean.length > 40 || /[\\/:*?"<>|]/.test(clean)) { if (!silent) showToast(folderNameError, true); return null; } return clean; }
let nameDialogResolve = null; let nameDialogOpener = null;
function closeNameDialog(result) { if (!nameDialogResolve) return; const resolve = nameDialogResolve; nameDialogResolve = null; $('nameDialog').hidden = true; const opener = nameDialogOpener; nameDialogOpener = null; if (opener && document.contains(opener)) opener.focus(); resolve(result); }
function submitNameDialog() {
  if (!nameDialogResolve) return;
  const input = $('nameInput');
  const isApp = $('nameDialog').dataset.kind === 'app';
  const clean = isApp ? input.value.trim() : validFolderName(input.value, true);
  if (!clean) {
    $('nameError').textContent = isApp ? '快捷方式名称不能为空。' : folderNameError;
    input.focus(); return;
  }
  closeNameDialog(clean);
}
async function askName(initialValue, kind = 'folder') {
  if (nameDialogResolve) return null;
  const dialog = $('nameDialog'); const input = $('nameInput');
  dialog.dataset.kind = kind;
  $('nameDialogTitle').textContent = kind === 'app' ? '重命名快捷方式' : '文件夹名称';
  input.maxLength = kind === 'app' ? 255 : 40;
  nameDialogOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  $('nameError').textContent = '';
  input.value = String(initialValue ?? '');
  dialog.hidden = false;
  input.focus(); input.select();
  return new Promise((resolve) => { nameDialogResolve = resolve; });
}
async function renameApp(appItem) {
  const name = await askName(appItem.name, 'app');
  if (!name || name === appItem.name) return;
  try {
    const saved = await window.orbitpad.renameApp(appItem.id, name);
    const item = state.apps.find((candidate) => normalize(candidate.id) === normalize(appItem.id));
    if (!item) return;
    item.name = saved;
    render();
    if (!$('folderPanel').hidden) openFolder($('folderPanel').dataset.folder);
  } catch (error) { showToast(`重命名失败：${error.message}`, true); }
}
$('nameConfirm').addEventListener('click', submitNameDialog);
$('nameCancel').addEventListener('click', () => closeNameDialog(null));
$('nameDialog').addEventListener('click', (event) => { if (event.target === $('nameDialog')) closeNameDialog(null); });
$('nameDialog').addEventListener('keydown', (event) => { if (event.isComposing) return; if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); submitNameDialog(); } else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeNameDialog(null); } });
async function createFolder() {
  if (!state.edit || state.selected.size < 2) return showToast('请先点击“整理”，再选择至少两个应用。', true);
  if (state.selected.size > 64) return showToast('每个文件夹最多可加入 64 个应用。', true);
  if (Object.keys(state.folders).length >= 100) return showToast('最多可创建 100 个文件夹。', true);
  const selected = [...state.selected];
  const clean = await askName('新文件夹');
  if (!clean) return;
  if (Object.keys(state.folders).some((existing) => normalize(existing) === normalize(clean))) return showToast('已存在同名文件夹。', true);
  state.folders[clean] = selected;
  state.selected.clear();
  state.query = '';
  $('search').value = '';
  const folderIndex = Object.keys(state.folders).indexOf(clean);
  const { perPage } = pageMetrics();
  state.page = Math.floor(folderIndex / perPage);
  scheduleStateSave();
  render();
  grid.children[folderIndex % perPage]?.scrollIntoView({ block: 'nearest' });
  await flushStateSave();
}
async function renameFolder() { const oldName = $('folderPanel').dataset.folder; const clean = await askName(oldName); if (!clean || clean === oldName) return; if (Object.keys(state.folders).some((name) => normalize(name) === normalize(clean) && name !== oldName)) return showToast('已存在同名文件夹。', true); state.folders[clean] = state.folders[oldName]; delete state.folders[oldName]; $('folderPanel').hidden = true; scheduleStateSave(); render(); }
function deleteFolder() { const name = $('folderPanel').dataset.folder; if (!name) return; delete state.folders[name]; $('folderPanel').hidden = true; scheduleStateSave(); render(); }
function setEdit(enabled) { state.edit = enabled; state.selected.clear(); document.body.classList.toggle('editing', enabled); $('edit').textContent = enabled ? '完成' : '整理'; $('folder').disabled = !enabled; $('mode').textContent = enabled ? 'EDIT MODE / 整理' : 'APPLICATIONS / 应用'; $('title').textContent = enabled ? '整理应用' : '所有应用'; render(); }

function stopWallpaperMedia() { const video = $('wallpaperVideo'); video.pause(); video.removeAttribute('src'); video.load(); video.classList.remove('wallpaper-cover'); video.hidden = true; const web = $('wallpaperWeb'); web.src = 'about:blank'; web.hidden = true; $('wallpaperImage').classList.remove('wallpaper-cover'); }

function applyAppearance() {
  const glass = state.settings.appearance === 'glass';
  document.body.classList.toggle('appearance-glass', glass);
  document.body.classList.toggle('glass-card', glass && state.settings.glassCard === 'card');
  $('appearanceMode').value = glass ? 'glass' : 'wallpaper';
  $('glassCard').value = state.settings.glassCard === 'card' ? 'card' : 'plain';
  $('glassCard').disabled = !glass;
  $('glassIntensity').disabled = !glass;
  $('glassOnlyHint').hidden = glass;
  $('wallpaperControls').hidden = glass;
  $('wallpaperModeHint').hidden = !glass;
  $('refreshDesktopWallpaper').hidden = glass || state.settings.wallpaperMode !== 'desktop';
}
async function applyWallpaper() {
  const request = ++state.wallpaperRequest;
  if (state.settings.appearance === 'glass') { stopWallpaperMedia(); $('wallpaperStatus').textContent = ''; return; }
  const mode = state.settings.wallpaperMode; let item = null; let source = null; let mediaType = 'image';
  if (mode === 'desktop') source = await window.orbitpad.getDesktopWallpaper(); else { item = currentWallpaper(selectedWallpapers()); source = item?.available ? item.source : null; mediaType = item?.mediaType || 'image'; }
  if (request !== state.wallpaperRequest) return;
  const wallpaper = $('wallpaper'); const image = $('wallpaperImage'); stopWallpaperMedia(); image.style.removeProperty('background-image');
  if (!source) {
    wallpaper.hidden = true;
    if (mode === 'desktop') $('wallpaperStatus').textContent = '未读取到当前桌面壁纸，将使用默认背景。';
    else $('wallpaperStatus').textContent = (state.wallpaperId || item) ? '当前壁纸暂不可用，将使用默认背景。' : '请选择一张可用的本地壁纸。';
    return;
  }
  wallpaper.hidden = false;
  if (mediaType === 'video') { const video = $('wallpaperVideo'); video.classList.add('wallpaper-cover'); video.src = source; video.hidden = false; await video.play().catch(() => { if (request === state.wallpaperRequest) showToast('视频壁纸无法自动播放。', true); }); }
  else if (mediaType === 'web') { const web = $('wallpaperWeb'); web.src = source; web.hidden = false; }
  else { image.classList.toggle('wallpaper-cover', Boolean(item?.cover)); image.style.backgroundImage = `url("${source.replace(/"/g, '%22')}")`; }
  $('wallpaperStatus').textContent = mode === 'desktop' ? '正在使用当前 Windows 桌面壁纸。点击“刷新当前桌面壁纸”可手动更新。' : `正在使用：${item.name}${mediaType === 'web' ? '（Web 壁纸）' : mediaType === 'video' ? '（视频壁纸）' : ''}`;
}
function savedWallpaperIds() {
  const { wallpaperId, wallpaperIds } = state;
  if (wallpaperId && !wallpaperIds.some((id) => normalize(id) === normalize(wallpaperId))) return [...wallpaperIds, wallpaperId];
  return wallpaperIds;
}
function selectedWallpapers() {
  const scanned = new Map(state.wallpapers.map((item) => [normalize(item.id), item]));
  return savedWallpaperIds().map((id) => scanned.get(normalize(id)) || {
    id, name: `Wallpaper ${id.split(/[\\/]/).pop()}`, available: false,
  });
}
function currentWallpaper(items) {
  return state.wallpaperId ? items.find((item) => normalize(item.id) === normalize(state.wallpaperId)) : items.find((item) => item.available);
}
function renderWallpapers() {
  const selected = selectedWallpapers();
  const select = $('wallpaperSelect');
  const active = currentWallpaper(selected);
  select.replaceChildren();
  if (!active) {
    const placeholder = new Option(state.wallpaperId ? '当前壁纸暂不可用' : '请先在下方列表中勾选壁纸并保存', '');
    placeholder.disabled = true;
    select.append(placeholder);
  }
  for (const item of selected) {
    const option = new Option(item.available ? item.name : `${item.name}（暂不可用）`, item.id);
    option.disabled = !item.available;
    select.append(option);
  }
  select.value = active?.id || '';
  select.disabled = !selected.some((item) => item.available);
  $('wallpaperMode').value = state.settings.wallpaperMode;
  $('wallpaperPicker').hidden = state.settings.wallpaperMode !== 'custom';
  $('refreshDesktopWallpaper').hidden = state.settings.appearance === 'glass' || state.settings.wallpaperMode !== 'desktop';
  const manager = $('wallpaperLibraryPicker');
  manager.replaceChildren();
  const selectedIds = new Set(selected.map((item) => normalize(item.id)));
  const scannedIds = new Set(state.wallpapers.map((item) => normalize(item.id)));
  const items = [...state.wallpapers, ...selected.filter((item) => !scannedIds.has(normalize(item.id)))];
  for (const item of items) {
    const row = document.createElement('label');
    row.className = `wallpaper-library-item${item.available ? '' : ' unavailable'}`;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = item.id;
    input.checked = selectedIds.has(normalize(item.id));
    input.disabled = !item.available && !input.checked;
    const label = document.createElement('span');
    const media = item.mediaType === 'image' ? '图片' : item.mediaType === 'video' ? '视频' : 'Web';
    const availability = input.checked ? `暂不可用${item.reason ? ` · ${item.reason}` : ''}` : item.reason;
    label.textContent = `${item.name} · ${item.available ? media : availability}`;
    row.append(input, label);
    manager.append(row);
  }
}
async function scanWallpapers() {
  $('wallpaperStatus').textContent = '正在扫描 Steam Wallpaper Engine 本地库…';
  try {
    state.wallpapers = await window.orbitpad.listWallpapers(true);
    renderWallpapers();
    await applyWallpaper();
  } catch (error) { $('wallpaperStatus').textContent = `扫描失败：${error.message}`; }
}
function applySettings() { const root = document.documentElement; root.style.setProperty('--icon-size', `${state.settings.iconSize}px`); root.style.setProperty('--columns', state.settings.columns); root.style.setProperty('--window-opacity', state.settings.opacity / 100); root.style.setProperty('--wallpaper-brightness', state.settings.wallpaperBrightness / 100); root.style.setProperty('--glass-intensity', state.settings.glassIntensity / 100); for (const [id, key, suffix] of [['opacity', 'opacity', '%'], ['iconSize', 'iconSize', 'px'], ['columns', 'columns', ''], ['wallpaperBrightness', 'wallpaperBrightness', '%'], ['glassIntensity', 'glassIntensity', '%']]) { $(id).value = state.settings[key]; $(`${id}Value`).textContent = `${state.settings[key]}${suffix}`; } $('rowsPerPage').value = String(Number(state.settings.rowsPerPage) || 0); }
let loginItemBusy = false;
async function updateLoginItem(requested) {
  if (loginItemBusy) return;
  loginItemBusy = true;
  const checkbox = $('launchAtLogin');
  const status = $('loginItemStatus');
  checkbox.disabled = true;
  status.textContent = requested === undefined ? '正在读取 Windows 启动项…' : '正在更新 Windows 启动项…';
  try {
    const result = requested === undefined ? await window.orbitpad.getLoginItem() : await window.orbitpad.setLoginItem(requested);
    checkbox.checked = result.enabled;
    checkbox.indeterminate = false;
    checkbox.disabled = !result.available;
    status.textContent = result.available ? '' : '登录启动仅在打包版可用。';
    if (requested !== undefined && result.available) {
      if (result.enabled === requested) showToast(requested ? '已开启登录启动。' : '已关闭登录启动。');
      else {
        const actual = result.enabled ? '开启' : '关闭';
        status.textContent = `Windows 启动项仍处于${actual}状态，设置未生效。`;
        showToast(status.textContent, true);
      }
    }
  } catch (error) {
    const actual = requested === undefined ? null : await window.orbitpad.getLoginItem().catch(() => null);
    checkbox.indeterminate = actual?.available !== true;
    checkbox.checked = actual?.enabled === true;
    checkbox.disabled = actual?.available !== true;
    const operation = requested === undefined ? '读取' : '更新';
    const retry = checkbox.disabled ? '。重新打开设置可重试读取。' : '';
    status.textContent = `${operation} Windows 启动项失败：${error.message}${retry}`;
    if (requested !== undefined) showToast(status.textContent, true);
  } finally { loginItemBusy = false; }
}
async function load() {
  $('loading').hidden = false;
  $('empty').hidden = true;
  try {
    const result = await window.orbitpad.listApps();
    state.apps = result.apps;
    Object.assign(state, {
      recent: result.state.recent, pinned: result.state.pinned || [], folders: Object.assign(Object.create(null), result.state.folders),
      wallpaperId: result.state.wallpaperId, wallpaperIds: result.state.wallpaperIds, settings: { ...result.state.settings }, diagnostics: result.diagnostics,
    });
    applySettings();
    applyAppearance();
    renderWallpapers();
    $('settings').disabled = false;
    updateLoginItem();
    $('loading').hidden = true;
    clearPageMetrics();
    render();
    updateDiagnostics();
    await scanWallpapers();
  } finally { $('loading').hidden = true; }
}

function updateDiagnostics() { const diagnostics = state.diagnostics; if (!diagnostics) return; const status = $('appStatus'); if (status) status.hidden = true; const pathStatus = $('appPathStatus'); if (pathStatus) pathStatus.textContent = `应用目录：${diagnostics.appDirectory || '默认目录'}`; }

$('search').addEventListener('input', (event) => { state.query = event.target.value; state.page = 0; render(); });
document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item === button)); state.filter = button.dataset.filter; state.page = 0; render(); }));
$('prevPage').addEventListener('click', () => { state.page = Math.max(0, state.page - 1); render(-1); }); $('nextPage').addEventListener('click', () => { state.page += 1; render(1); });
$('edit').addEventListener('click', () => setEdit(!state.edit)); $('folder').addEventListener('click', createFolder); $('folderClose').addEventListener('click', () => { $('folderPanel').hidden = true; }); $('folderRename').addEventListener('click', renameFolder); $('folderDelete').addEventListener('click', deleteFolder);
$('settings').addEventListener('click', () => { $('settingsPanel').hidden = false; updateLoginItem(); }); $('settingsClose').addEventListener('click', () => { $('settingsPanel').hidden = true; }); $('min').addEventListener('click', () => window.orbitpad.minimize()); $('close').addEventListener('click', () => window.orbitpad.close());
let syncBusy = false;
$('sync').addEventListener('click', async () => { if (syncBusy) return; if (!window.confirm('同步会将桌面上的快捷方式移动到 Orbitpad 应用目录，是否继续？')) return; syncBusy = true; $('sync').disabled = true; try { const result = await window.orbitpad.syncDesktop(); const refreshed = await window.orbitpad.refreshApps(); state.apps = Array.isArray(refreshed) ? refreshed : refreshed.apps; state.diagnostics = await window.orbitpad.getAppDiagnostics(); render(); updateDiagnostics(); showToast(`同步完成：移入 ${result.moved} 个，跳过 ${result.skipped || 0} 个（目标不是程序），失败 ${result.failed} 个。`); } catch (error) { showToast(`同步失败：${error.message}`, true); } finally { syncBusy = false; $('sync').disabled = false; } });
for (const [id, key] of [['opacity', 'opacity'], ['iconSize', 'iconSize'], ['columns', 'columns'], ['wallpaperBrightness', 'wallpaperBrightness'], ['glassIntensity', 'glassIntensity']]) $(id).addEventListener('input', (event) => { state.settings[key] = Number(event.target.value); applySettings(); if (key === 'columns' || key === 'iconSize') clearPageMetrics(); if (key !== 'opacity') render(); scheduleStateSave(); });
$('rowsPerPage').addEventListener('change', (event) => { state.settings.rowsPerPage = Number(event.target.value) || 0; clearPageMetrics(); state.page = 0; render(); scheduleStateSave(); });
$('launchAtLogin').addEventListener('change', (event) => updateLoginItem(event.target.checked));
$('appearanceMode').addEventListener('change', async (event) => { state.settings.appearance = event.target.value === 'glass' ? 'glass' : 'wallpaper'; applyAppearance(); scheduleStateSave(); await applyWallpaper(); });
$('glassCard').addEventListener('change', (event) => { state.settings.glassCard = event.target.value === 'card' ? 'card' : 'plain'; applyAppearance(); scheduleStateSave(); });
$('wallpaperMode').addEventListener('change', async (event) => { state.settings.wallpaperMode = event.target.value; renderWallpapers(); scheduleStateSave(); await applyWallpaper(); });
$('wallpaperSelect').addEventListener('change', async (event) => { state.wallpaperId = event.target.value; scheduleStateSave(); await applyWallpaper(); });
$('refreshWallpapers').addEventListener('click', scanWallpapers);
$('refreshDesktopWallpaper').addEventListener('click', async () => {
  if (state.settings.appearance !== 'glass' && state.settings.wallpaperMode === 'desktop') await applyWallpaper();
});
$('saveWallpaperLibrary').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const ids = [...document.querySelectorAll('#wallpaperLibraryPicker input:checked')].map((input) => input.value);
  if (ids.length > 200 || ids.some((id) => id.length > 500)) return showToast('壁纸库最多可保存 200 项，项目路径不能超过 500 个字符。', true);
  const selectedIds = new Set(ids.map(normalize));
  const removed = savedWallpaperIds().filter((id) => !selectedIds.has(normalize(id)));
  if (removed.length && !window.confirm(`确定从我的壁纸库移除 ${removed.length} 项吗？`)) return;
  state.wallpaperIds = ids;
  if (removed.some((id) => normalize(id) === normalize(state.wallpaperId))) state.wallpaperId = '';
  renderWallpapers();
  scheduleStateSave();
  button.disabled = true;
  try {
    const saved = await flushStateSave();
    if (saved) showToast('我的壁纸库已保存。');
  } finally { button.disabled = false; }
  await applyWallpaper();
});
grid.addEventListener('dragover', handleGridDragOver); grid.addEventListener('drop', handleGridDrop); grid.addEventListener('dragleave', (event) => { if (!grid.contains(event.relatedTarget)) grid.classList.remove('edge-left', 'edge-right'); }); $('trash').addEventListener('dragover', (event) => { if (state.edit) { event.preventDefault(); $('trash').classList.add('hot'); } }); $('trash').addEventListener('dragleave', () => $('trash').classList.remove('hot')); $('trash').addEventListener('drop', async (event) => { event.preventDefault(); $('trash').classList.remove('hot'); const id = event.dataTransfer.getData('text/plain'); if (!state.edit || !id) return; try { await window.orbitpad.recycleApp(id); state.apps = state.apps.filter((item) => normalize(item.id) !== normalize(id)); render(); } catch (error) { showToast(`移入回收站失败：${error.message}`, true); } });
window.addEventListener('resize', () => { clearPageMetrics(); render(); }); document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('search').focus(); return; }
  if (event.key === 'Escape') { $('settingsPanel').hidden = true; $('folderPanel').hidden = true; if (state.edit) setEdit(false); return; }
  if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(event.key) && document.activeElement?.classList.contains('card')) {
    const cards = [...document.querySelectorAll('#grid .card')]; const index = cards.indexOf(document.activeElement); if (index < 0) return; const columns = Math.max(1, Number(getComputedStyle(grid).gridTemplateColumns.split(' ').length)); const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? columns : -columns; const next = cards[index + delta]; if (next) { event.preventDefault(); next.focus(); }
  }
  if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !document.activeElement?.classList.contains('card') && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLSelectElement) && !$('nameDialog').matches(':not([hidden])')) {
    const label = $('pageLabel').textContent; const match = label.match(/第 (\d+) \/ (\d+) 页/); const pages = match ? Number(match[2]) : 1;
    if (pages > 1) { event.preventDefault(); const current = state.page; state.page = event.key === 'ArrowRight' ? Math.min(pages - 1, state.page + 1) : Math.max(0, state.page - 1); if (state.page !== current) render(event.key === 'ArrowRight' ? 1 : -1); }
  }
});
load().catch((error) => showToast(`启动失败：${error.message}`, true));
