'use strict';
/* Yerel stüdyo sunucusu: yalnızca bu bilgisayardan ve tek seferlik anahtarla açılır */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { Store } = require('../src/store');
const ROOT = path.join(__dirname, '..', 'renderer'), TYPES = { '.json': 'application/json; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png' };
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const ID = /^[a-f0-9-]{36}$/;

class Studyo {
  constructor({ dir = process.env.STUDYO_DATA || path.join(os.homedir(), '.4a-render'), ai = { kind: 'claude', title: 'Claude' }, name = '' } = {}) {
    this.dir = dir; this.ai = ai; this.name = name; this.blobs = path.join(dir, 'gorseller'); fs.mkdirSync(this.blobs, { recursive: true });
    this.token = crypto.randomBytes(24).toString('hex'); this.queue = []; this.open = new Map(); this.waiters = []; this.pages = new Set(); this.seen = 0; this.listening = 0;
  }
  /* birden çok uygulama aynı klasörü kullanabilir: her işlemde dosyanın son hâli okunur */
  store(f = 'projeler.json') { return new Store(path.join(this.dir, f)); }
  account() {
    const names = this.store('ayarlar.json').get('adlar') || {}, off = (kind, title) => ({ kind, title, connected: false, name: '', hint: '', model: '', models: [], remembered: false });
    const o = { claude: off('claude', 'Claude'), openai: off('openai', 'ChatGPT'), gemini: off('gemini', 'Antigravity') }, me = { ...o[this.ai.kind], title: this.ai.title, connected: true, name: names[this.ai.kind] || this.name, remembered: true };
    return { ...o, [this.ai.kind]: me, ai: me, d5: { connected: false, name: '' } };
  }
  rename(kind, name) { const s = this.store('ayarlar.json'); s.set('adlar', { ...s.get('adlar'), [kind]: String(name).slice(0, 60) }); this.emit('account', this.account()); return this.account(); }
  emit(type, ...a) { for (const r of this.pages) r.write(`event: ${type}\ndata: ${JSON.stringify(a)}\n\n`); }

  /* sayfadaki soru sıraya girer, uygulamadaki yapay zekâ alıp yanıtlar */
  ask(id, body) { return new Promise(done => { const q = { id: String(id).slice(0, 40), body, done }; this.open.set(q.id, q); this.queue.push(q); const w = this.waiters.shift(); if (w) w(this.queue.shift()); setTimeout(() => { if (this.open.has(q.id) && this.queue.includes(q) && Date.now() - this.listening > 20000) this.emit('text', q.id, `${this.ai.title} şu an dinlemiyor. ${this.ai.title} penceresine "4a.render'ı dinle" yaz, bu mesaj sırada bekliyor.`); }, 4000); }); }
  next(ms) { this.listening = Date.now(); if (this.queue.length) return Promise.resolve(this.queue.shift()); return new Promise(r => { const w = q => { clearTimeout(t); this.listening = Date.now(); r(q); }, t = setTimeout(() => { this.waiters = this.waiters.filter(x => x !== w); this.listening = Date.now(); r(null); }, ms); this.waiters.push(w); }); }
  answer(id, text) { const q = this.open.get(id); if (!q) return false; this.open.delete(id); this.queue = this.queue.filter(x => x !== q); this.emit('text', id, text); q.done({ ok: true, text, truncated: false }); return true; }
  abort(id) { const q = this.open.get(id); if (!q) return; this.open.delete(id); this.queue = this.queue.filter(x => x !== q); q.done({ ok: false, code: 'cancelled', text: '' }); }

  api = {
    'db:all': () => this.store().all(), 'db:one': k => this.store().get(String(k)) ?? null, 'db:set': (k, v) => { this.store().set(String(k), v); }, 'db:delete': k => { this.store().delete(String(k)); },
    'blob:add': (b, type) => { if (!/^image\/(png|jpeg|webp)$/.test(type)) throw Error('Desteklenmeyen görsel türü'); const id = crypto.randomUUID(); fs.writeFileSync(path.join(this.blobs, id), Buffer.from(b, 'base64')); fs.writeFileSync(path.join(this.blobs, id + '.type'), type); return id; },
    'blob:delete': id => { if (ID.test(id)) for (const f of [id, id + '.type']) fs.rmSync(path.join(this.blobs, f), { force: true }); },
    'storage:blobs': () => Object.fromEntries(fs.readdirSync(this.blobs).filter(f => ID.test(f)).map(f => [f, fs.statSync(path.join(this.blobs, f)).size])),
    'account:get': () => this.account(), 'account:rename': (k, n) => this.rename(['claude', 'openai', 'gemini'].includes(k) ? k : this.ai.kind, n),
    'claude:send': (id, body) => this.ask(id, body), 'claude:abort': id => this.abort(String(id)),
  };
  async start() {
    if (this.url) return this.url;
    this.server = http.createServer((q, r) => this.serve(q, r).catch(e => { if (!r.headersSent) r.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); r.end(e.message); }));
    await new Promise((ok, bad) => { this.server.once('error', bad); this.server.listen(0, '127.0.0.1', ok); }); this.server.unref?.();
    this.host = '127.0.0.1:' + this.server.address().port; return (this.url = `http://${this.host}/?anahtar=${this.token}`);
  }
  async serve(q, r) {
    if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); }
    const u = new URL(q.url, 'http://' + this.host), end = (n, b = '', h = {}) => { r.writeHead(n, h); r.end(b); };
    if (q.headers.host !== this.host) return end(403); /* DNS yönlendirme saldırısına karşı */
    if (u.searchParams.get('anahtar') === this.token) return end(302, '', { location: '/', 'set-cookie': `anahtar=${this.token}; HttpOnly; SameSite=Strict; Path=/`, 'referrer-policy': 'no-referrer' });
    if (!(q.headers.cookie || '').split(/;\s*/).includes('anahtar=' + this.token)) return end(403, 'Bu pencereyi yapay zekâ uygulamandan aç.', { 'content-type': 'text/plain; charset=utf-8' });
    if (u.pathname === '/olay') { r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); r.write(':\n\n'); this.pages.add(r); this.seen++; q.on('close', () => this.pages.delete(r)); return; }
    if (u.pathname === '/api') {
      if (q.method !== 'POST' || q.headers.origin !== 'http://' + this.host || !/^application\/json/.test(q.headers['content-type'] || '')) return end(403);
      const parts = []; let n = 0; for await (const c of q) { n += c.length; if (n > 90e6) return end(413); parts.push(c); }
      const { name, args = [] } = JSON.parse(Buffer.concat(parts)), f = Object.hasOwn(this.api, name) && this.api[name]; if (!f) return end(404);
      return end(200, JSON.stringify({ v: await f(...args) }), { 'content-type': 'application/json', 'cache-control': 'no-store' });
    }
    const name = decodeURIComponent(u.pathname);
    if (name.startsWith('/_blob/')) { const id = name.slice(7), f = path.join(this.blobs, id); if (!ID.test(id) || !fs.existsSync(f)) return end(404); return end(200, fs.readFileSync(f), { 'content-type': fs.readFileSync(f + '.type', 'utf8') }); }
    if (name === '/yerel.js') return end(200, fs.readFileSync(path.join(__dirname, 'yerel.js')), { 'content-type': TYPES['.js'] });
    const file = path.normalize(path.join(ROOT, name === '/' ? 'index.html' : name)); if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return end(404);
    let body = fs.readFileSync(file); if (name === '/') body = body.toString().replace('<script src="surum.js">', '<script src="yerel.js"></script><script src="surum.js">');
    end(200, body, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' });
  }
  close() { for (const r of this.pages) r.end(); this.server?.close(); this.server?.closeAllConnections?.(); }
}
module.exports = { Studyo };
