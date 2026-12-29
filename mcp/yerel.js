/* Claude Code, Codex ya da Antigravity içinden açılan stüdyo: masaüstündeki window.studyo'nun yerel sunucuya bağlı hâli */
(() => {
  'use strict';
  const call = async (name, ...args) => { const r = await fetch('/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, args }) }); if (!r.ok) throw Error(await r.text()); return (await r.json()).v; };
  const b64 = async bytes => { const u = await new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(new Blob([bytes])); }); return u.slice(u.indexOf(',') + 1); };
  const on = {}, E = new EventSource('/olay'); for (const k of ['text', 'account']) E.addEventListener(k, e => { for (const f of on[k] || []) f(...JSON.parse(e.data)); }); const add = k => f => (on[k] ||= []).push(f);
  const none = async () => null, acc = () => call('account:get');
  window.studyo = {
    yerel: true, platform: 'yerel', version: async () => window.SURUM || '',
    db: { all: () => call('db:all'), one: k => call('db:one', k), set: (k, v) => call('db:set', k, v), delete: k => call('db:delete', k) },
    blob: { add: async (bytes, type) => call('blob:add', await b64(bytes), type), delete: id => call('blob:delete', id) },
    save: async (name, bytes) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([bytes])); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true; },
    account: { get: acc, connect: none, use: acc, rename: (k, n) => call('account:rename', k, n), model: acc, disconnect: acc, keys: none, onChange: add('account') },
    d5: { open: async () => { window.open('https://myspace.d5render.com/login'); }, logout: acc }, prefs: { get: async () => ({}), set: async () => ({}) }, update: { check: none, apply: none, onState() {} },
    storage: { info: async () => ({ home: '', saveDir: '', items: [] }), open: none, clear: none, folder: none, blobs: () => call('storage:blobs'), backup: async () => { const t = JSON.stringify(await call('db:all'), null, 1); return window.studyo.save('4a.render yedek ' + new Date().toLocaleDateString('sv') + '.json', new TextEncoder().encode(t)); } },
    claude: { send: (id, body) => call('claude:send', id, body), abort: id => call('claude:abort', id), onText: add('text') },
  };
})();
