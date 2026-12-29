'use strict';
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, safeStorage, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Store } = require('./store');
const { AI, owner } = require('./ai');
const { person } = require('../mcp/hesap');
let human = ''; person('').then(n => { human = n; if (config) tell(); });
const { Updater } = require('./updater');
const storage = require('./storage');

const ROOT = path.join(__dirname, '..', 'renderer');
const D5_URL = 'https://myspace.d5render.com/login';
const TYPES = { '.json': 'application/json; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png' };
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'";

if (process.env.STUDYO_DATA) app.setPath('userData', process.env.STUDYO_DATA);
else {
  /* programın adı değişmeden önceki projeler yeni klasöre bir kez kopyalanır, eskisi yerinde kalır */
  const now = app.getPath('userData'), old = path.join(app.getPath('appData'), 'Render Studyosu');
  if (!fs.existsSync(path.join(now, 'projeler.json')) && fs.existsSync(path.join(old, 'projeler.json'))) {
    fs.mkdirSync(now, { recursive: true });
    for (const f of ['projeler.json', 'gorseller']) if (fs.existsSync(path.join(old, f))) fs.cpSync(path.join(old, f), path.join(now, f), { recursive: true });
  }
}
protocol.registerSchemesAsPrivileged([{ scheme: 'studyo', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, d5 = null, store, config, blobs;
const running = new Map();
const fetchNet = (url, opt) => net.fetch(url, opt);

/* ---- API anahtarı: işletim sisteminin anahtar kasasıyla şifrelenir, arayüze asla gönderilmez ---- */
const memory = {};
function readKey(kind) {
  if (memory[kind]) return memory[kind];
  const enc = config.get(kind)?.key;
  if (!enc || !safeStorage.isEncryptionAvailable()) return '';
  try { return (memory[kind] = safeStorage.decryptString(Buffer.from(enc, 'base64'))); } catch { return ''; }
}
function writeKey(kind, key) {
  memory[kind] = key;
  const cur = { ...config.get(kind) };
  if (key && safeStorage.isEncryptionAvailable()) cur.key = safeStorage.encryptString(key).toString('base64');
  else delete cur.key;
  cur.hint = key ? key.slice(-4) : '';
  config.set(kind, cur);
}
const account = () => {
  const out = {}, d = config.get('d5') || {};
  for (const kind of Object.keys(AI)) {
    const c = config.get(kind) || {}, key = readKey(kind);
    out[kind] = { kind, title: AI[kind].title, connected: !!key, name: c.name || (key ? human : ''), hint: key ? c.hint : '', model: c.model || '', models: c.models || [], remembered: !!c.key };
  }
  /* yanıtları veren: en son giriş yapılan ya da kullanıcının seçtiği */
  const want = config.get('ai'), on = out[want]?.connected ? want : Object.keys(AI).find(k => out[k].connected);
  out.ai = on ? out[on] : { kind: '', title: '', connected: false, name: '', models: [] };
  out.d5 = { connected: !!d.connected, name: d.name || '' };
  return out;
};
const tell = () => win?.webContents.send('account:change', account());

function serve(request) {
  const url = new URL(request.url);
  if (url.hostname !== 'uygulama') return new Response('', { status: 404 });
  let file, type;
  const name = decodeURIComponent(url.pathname);
  if (name.startsWith('/_blob/')) {
    const id = name.slice(7);
    if (!/^[a-f0-9-]{36}$/.test(id)) return new Response('', { status: 404 });
    file = path.join(blobs, id);
    try { type = fs.readFileSync(file + '.type', 'utf8'); } catch { return new Response('', { status: 404 }); }
  } else {
    file = path.normalize(path.join(ROOT, name === '/' ? 'index.html' : name));
    if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 404 });
    type = TYPES[path.extname(file)] || 'application/octet-stream';
  }
  try {
    return new Response(fs.readFileSync(file), { headers: { 'content-type': type, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff' } });
  } catch { return new Response('', { status: 404 }); }
}

function openExternal(url) { if (/^https:\/\//.test(url)) shell.openExternal(url); }

function createWindow() {
  const mac = process.platform === 'darwin';
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 420, minHeight: 620, alwaysOnTop: !!config.get('ust'), backgroundColor: '#0b0d12', title: '4a.render', show: false,
    ...(mac ? { titleBarStyle: 'hidden', trafficLightPosition: { x: 14, y: 12 } } : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#ffffff', height: 38 }, autoHideMenuBar: true, icon: path.join(__dirname, '..', 'build', 'icon.png') }),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('studyo://uygulama/')) { e.preventDefault(); openExternal(url); } });
  win.on('closed', () => { win = null; for (const c of running.values()) c.abort(); });
  win.loadURL('studyo://uygulama/');
}

/* ---- D5: kendi resmi sayfası, ayrı oturumda. Program şifreyi görmez ve saklamaz ---- */
function openD5() {
  if (d5) { d5.show(); d5.focus(); return; }
  d5 = new BrowserWindow({ width: 1180, height: 820, title: 'D5', autoHideMenuBar: true, webPreferences: { partition: 'persist:d5', contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const wc = d5.webContents;
  /* başlıkta her zaman gerçek adres görünür */
  const mark = () => { try { d5?.setTitle(new URL(wc.getURL()).host + ' · D5'); } catch { /* henüz adres yok */ } };
  d5.on('page-title-updated', e => { e.preventDefault(); mark(); });
  /* My Space'te giriş sayfasının dışına geçildiyse oturum açılmıştır. Sayfanın içi okunmaz. */
  const seen = () => {
    mark();
    let u; try { u = new URL(wc.getURL()); } catch { return; }
    const inside = u.hostname === 'myspace.d5render.com' && u.pathname.length > 1 && !/login|register|reset|verify/i.test(u.pathname);
    if (inside && !config.get('d5')?.connected) { config.set('d5', { ...config.get('d5'), connected: true }); tell(); }
  };
  wc.on('did-navigate', seen); wc.on('did-navigate-in-page', seen);
  wc.setWindowOpenHandler(({ url }) => {
    let host = ''; try { host = new URL(url).hostname; } catch { return { action: 'deny' }; }
    if (/^https:/.test(url) && /(^|\.)d5render\.com$|(^|\.)d5works\.com$/.test(host)) { d5.loadURL(url); return { action: 'deny' }; }
    openExternal(url); return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => { if (!/^https:\/\//.test(url)) e.preventDefault(); });
  d5.on('closed', () => { d5 = null; });
  d5.loadURL(D5_URL).catch(() => {});
}

function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: '4a.render', submenu: [{ role: 'about', label: 'Hakkında' }, { type: 'separator' }, { role: 'hide', label: 'Gizle' }, { role: 'hideOthers', label: 'Diğerlerini gizle' }, { role: 'unhide', label: 'Tümünü göster' }, { type: 'separator' }, { role: 'quit', label: 'Çık' }] }] : []),
    { label: 'Düzen', submenu: [{ role: 'undo', label: 'Geri al' }, { role: 'redo', label: 'Yinele' }, { type: 'separator' }, { role: 'cut', label: 'Kes' }, { role: 'copy', label: 'Kopyala' }, { role: 'paste', label: 'Yapıştır' }, { role: 'selectAll', label: 'Tümünü seç' }] },
    { label: 'Görünüm', submenu: [{ role: 'reload', label: 'Yenile' }, { role: 'resetZoom', label: 'Gerçek boyut' }, { role: 'zoomIn', label: 'Büyüt' }, { role: 'zoomOut', label: 'Küçült' }, { role: 'togglefullscreen', label: 'Tam ekran' }] },
    { label: 'Pencere', submenu: [{ role: 'minimize', label: 'Küçült' }, { role: 'close', label: 'Kapat' }] },
  ]));
}

/* ---- arayüzle konuşma: yalnızca kendi sayfamızdan gelen istekler kabul edilir ---- */
const own = e => e.senderFrame?.url?.startsWith('studyo://uygulama/');
const handle = (name, fn) => ipcMain.handle(name, (e, ...a) => { if (!own(e)) throw new Error('izin yok'); return fn(...a); });

/* görsellerin dışarı kaydedildiği klasör: kullanıcı seçmediyse İndirilenler */
const saveDir = () => { const d = config.get('kayit'); return d && fs.existsSync(d) ? d : app.getPath('downloads'); };
const usage = async () => { const r = await storage.report({ data: app.getPath('userData'), exe: process.execPath, platform: process.platform, saveDir: saveDir() }); r.home = app.getPath('home'); return r; };

function wire() {
  handle('storage:info', usage);
  handle('storage:blobs', async () => { const o = {}; for (const f of fs.readdirSync(blobs)) if (!f.endsWith('.type')) o[f] = fs.statSync(path.join(blobs, f)).size; return o; });
  handle('storage:backup', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return '';
    const t = new Date(), z = n => String(n).padStart(2, '0');
    const to = path.join(r.filePaths[0], `4a.render yedek ${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())} ${z(t.getHours())}.${z(t.getMinutes())}.${z(t.getSeconds())}`);
    await fs.promises.mkdir(to);
    if (fs.existsSync(store.file)) await fs.promises.copyFile(store.file, path.join(to, 'projeler.json'));
    await fs.promises.cp(blobs, path.join(to, 'gorseller'), { recursive: true });
    shell.showItemInFolder(to);
    return to;
  });
  const prefs = () => ({ top: !!config.get('ust'), login: app.getLoginItemSettings().openAtLogin, auto: config.get('oto') !== false, canUpdate, platform: process.platform });
  handle('prefs:get', prefs);
  handle('prefs:set', (k, v) => {
    v = !!v;
    if (k === 'top') { config.set('ust', v); win?.setAlwaysOnTop(v); }
    if (k === 'login') app.setLoginItemSettings({ openAtLogin: v });
    if (k === 'auto') config.set('oto', v);
    return prefs();
  });
  handle('storage:open', async id => {
    if (id === 'kayit') return void shell.openPath(saveDir());
    const i = (await usage()).items.find(x => x.id === id);
    if (i) { if (fs.existsSync(i.path)) shell.showItemInFolder(i.path); else shell.openPath(app.getPath('userData')); }
  });
  handle('storage:clear', async () => {
    for (const s of [session.defaultSession, session.fromPartition('persist:d5')]) { await s.clearCache(); await s.clearCodeCaches({}); }
    return usage();
  });
  handle('storage:folder', async () => {
    const r = await dialog.showOpenDialog(win, { defaultPath: saveDir(), properties: ['openDirectory', 'createDirectory'] });
    if (!r.canceled && r.filePaths[0]) config.set('kayit', r.filePaths[0]);
    return usage();
  });
  handle('db:all', () => store.all());
  handle('db:set', (key, value) => store.set(String(key), value));
  handle('db:delete', key => store.delete(String(key)));
  handle('blob:add', (bytes, type) => {
    if (!/^image\/(png|jpeg|webp)$/.test(type)) throw new Error('Desteklenmeyen görsel türü');
    const id = crypto.randomUUID();
    fs.writeFileSync(path.join(blobs, id), Buffer.from(bytes));
    fs.writeFileSync(path.join(blobs, id + '.type'), type);
    return id;
  });
  handle('blob:delete', id => { if (/^[a-f0-9-]{36}$/.test(id)) for (const f of [id, id + '.type']) fs.rmSync(path.join(blobs, f), { force: true }); });
  handle('file:save', async (name, bytes) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(saveDir(), path.basename(String(name))) });
    if (r.canceled || !r.filePath) return false;
    await fs.promises.writeFile(r.filePath, Buffer.from(bytes));
    config.set('kayit', path.dirname(r.filePath));
    return true;
  });
  handle('account:get', account);
  const known = k => (Object.hasOwn(AI, k) ? k : null);
  handle('account:connect', async (kind, key, name) => {
    key = String(key || '').trim();
    if (!known(kind)) return { ok: false, code: 'failed' };
    if (!key) return { ok: false, code: 'empty' };
    const who = owner(key); if (who && who !== kind) return { ok: false, code: 'other_key', title: AI[who].title };
    const r = await AI[kind].listModels(fetchNet, key);
    if (!r.ok) return r;
    if (!r.models.length) return { ok: false, code: 'no_model' };
    writeKey(kind, key);
    const c = config.get(kind), model = r.models.some(m => m.id === c.model) ? c.model : AI[kind].choose(r.models).id;
    config.set(kind, { ...c, models: r.models, model, name: String(name || '').slice(0, 60) }); config.set('ai', kind);
    return { ok: true, account: account() };
  });
  handle('account:use', kind => { if (known(kind) && readKey(kind)) config.set('ai', kind); return account(); });
  handle('account:model', (kind, id) => { const c = known(kind) && config.get(kind); if (c && (c.models || []).some(m => m.id === id)) config.set(kind, { ...c, model: id }); return account(); });
  handle('account:disconnect', kind => { if (known(kind)) { memory[kind] = ''; config.set(kind, {}); } return account(); });
  handle('account:rename', (kind, name) => { if (known(kind) || kind === 'd5') config.set(kind, { ...config.get(kind), name: String(name).slice(0, 60) }); return account(); });
  handle('account:keys', kind => { if (known(kind)) openExternal(AI[kind].keys); });
  handle('app:version', () => app.getVersion());
  handle('d5:open', openD5);
  handle('d5:logout', async () => { d5?.close(); await session.fromPartition('persist:d5').clearStorageData(); config.set('d5', {}); return account(); });
  handle('claude:send', async (id, body) => {
    const ai = account().ai, key = ai.kind && readKey(ai.kind);
    if (!key) return { ok: false, code: 'no_key' };
    const ctl = new AbortController();
    running.set(id, ctl);
    try {
      return await AI[ai.kind].streamMessage(fetchNet, key, { ...body, model: ai.model }, ctl.signal, text => win?.webContents.send('claude:text', id, text));
    } finally { running.delete(id); }
  });
  handle('claude:abort', id => running.get(id)?.abort());
}

/* Taşınabilir exe kendini değiştiremez; o sürümde güncelleme kapalıdır */
const canUpdate = app.isPackaged && process.platform !== 'linux' && !process.env.PORTABLE_EXECUTABLE_FILE;
async function relaunch() { if (process.platform === 'darwin') app.relaunch(); app.exit(0); }

app.whenReady().then(async () => {
  const data = app.getPath('userData');
  const updater = canUpdate ? new Updater({ dir: path.join(data, 'guncelleme'), version: app.getVersion(), fetch: fetchNet }) : null;
  if (updater && await updater.install().catch(() => false)) return relaunch();
  blobs = path.join(data, 'gorseller');
  fs.mkdirSync(blobs, { recursive: true });
  store = new Store(path.join(data, 'projeler.json'));
  config = new Store(path.join(data, 'ayarlar.json'));
  protocol.handle('studyo', serve);
  for (const s of [session.defaultSession, session.fromPartition('persist:d5')]) { s.setSpellCheckerEnabled(false); s.setPermissionRequestHandler((_w, p, cb) => cb(p === 'clipboard-sanitized-write' || p === 'fullscreen' || (p === 'local-fonts' && s === session.defaultSession))); }
  wire(); menu(); createWindow();
  handle('update:apply', async () => { if (updater && await updater.install()) await relaunch(); });
  let look = null, busy = null;
  handle('update:check', () => { if (!look) return 'kapali'; busy ||= look().finally(() => { busy = null; }); return busy; });
  if (updater) {
    const say = (state, x) => win?.webContents.send('update:state', state, x);
    look = () => updater.check(p => say('indiriliyor', p)).then(v => { say(v ? 'hazir' : 'yok', v); return v ? 'hazir' : 'yok'; }).catch(e => { console.warn(e.message); say('yok'); return 'hata'; });
    if (config.get('oto') !== false) look();
  }
  app.on('activate', () => { if (!win) createWindow(); });
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
