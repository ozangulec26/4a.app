/* Arayüzün beklediği claude.use(...) yeteneklerini bilgisayardaki kayıtlara ve Claude API'ye bağlar. */
(() => {
  'use strict';
  const host = window.studyo, copy = v => JSON.parse(JSON.stringify(v));
  const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const err = (code, message, x) => Object.assign(new Error(message || code), { code }, x);

  const ready = host.db.all();
  let data = {}; ready.then(d => { data = d; });
  const subs = new Set();
  const parent = key => key.slice(0, key.lastIndexOf('/'));
  const touch = key => { for (const s of [...subs]) if (s.path === key || s.path === parent(key)) queueMicrotask(s.fire); };
  const snap = key => ({ id: key.split('/').pop(), exists: key in data, data: () => (key in data ? copy(data[key]) : undefined), metadata: { fromCache: false } });
  const put = async (key, v) => { await ready; data[key] = copy(v); touch(key); await host.db.set(key, data[key]); };
  const listen = (path, make, f, bad) => {
    let on = true;
    const s = { path, fire: () => { if (on) try { f(make()); } catch (e) { bad ? bad(e) : console.error(e); } } };
    subs.add(s); ready.then(s.fire, e => bad?.(e));
    return () => { on = false; subs.delete(s); };
  };
  const doc = key => ({
    id: key.split('/').pop(), path: key,
    get: async () => { await ready; return snap(key); },
    set: v => put(key, v),
    update: async v => { await ready; if (!(key in data)) throw err('not_found'); return put(key, { ...data[key], ...v }); },
    delete: async () => { await ready; delete data[key]; touch(key); await host.db.delete(key); },
    onSnapshot: (f, bad) => listen(key, () => snap(key), f, bad),
    collection: n => collection(key + '/' + n),
  });
  const query = (path, order, n) => {
    const run = () => {
      let keys = Object.keys(data).filter(k => parent(k) === path);
      if (order) { const [f, d] = order, s = d === 'desc' ? -1 : 1; keys = keys.filter(k => data[k][f] !== undefined).sort((a, b) => (data[a][f] < data[b][f] ? -s : data[a][f] > data[b][f] ? s : 0)); }
      const docs = keys.slice(0, n).map(snap);
      return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } };
    };
    return { orderBy: (f, d) => query(path, [f, d], n), limit: m => query(path, order, m), get: async () => { await ready; return run(); }, onSnapshot: (f, bad) => listen(path, run, f, bad) };
  };
  const collection = path => ({ ...query(path), doc: id => doc(path + '/' + (id || newId())), add: async v => { const r = doc(path + '/' + newId()); await r.set(v); return r; } });
  const db = { doc, collection };

  const assets = { upload: async f => ({ id: await host.blob.add(new Uint8Array(await f.arrayBuffer()), f.type) }), delete: id => host.blob.delete(id) };
  const downloads = { save: async ({ filename, data: d }) => { if (!(await host.save(filename, new Uint8Array(await new Blob([d]).arrayBuffer())))) throw err('cancelled'); return { status: 'saved' }; } };

  /* büyük render'lar API sınırına sığsın diye en uzun kenar 2000 piksele iner */
  async function image(blob) {
    const b = await createImageBitmap(blob), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.9).split(',')[1] } };
  }
  const waiting = new Map();
  host.claude.onText((id, text) => waiting.get(id)?.({ text }));

  const DEMO = 'Demo modundayım, bu hazır bir yanıt. Claude API anahtarı girilmediği için mesajını ve görsellerini okumadım.\n\nGerçek yanıtlar için sol alttaki Giriş yap düğmesine bas ve API anahtarını gir. Proje açma, görsel ekleme, karşılaştırma ve arka plan ayarları anahtarsız da çalışır.';
  async function demo(opt) {
    let t = '';
    for (const w of DEMO.split(/(?<=\s)/)) {
      if (opt.signal?.aborted) throw err('cancelled');
      t += w; opt.onText?.({ text: t }); await new Promise(r => setTimeout(r, 22));
    }
    return { text: DEMO, truncated: false };
  }
  /* ilk mesaj kurallardır, system alanına gider; geri kalanı sohbet geçmişidir */
  async function sample(input, opt = {}) {
    if (!(await host.account.get()).claude.connected) return demo(opt);
    const [rules, ...rest] = input;
    while (rest.length > 1 && rest[0].role !== 'user') rest.shift();
    const messages = rest.map(m => ({ role: m.role, content: m.content }));
    if (opt.images?.length) {
      let pics; try { pics = await Promise.all(opt.images.map(image)); } catch { throw err('image_rejected'); }
      const last = messages[messages.length - 1];
      last.content = [...pics, { type: 'text', text: last.content }];
    }
    const id = newId(), stop = () => host.claude.abort(id);
    if (opt.signal?.aborted) throw err('cancelled');
    waiting.set(id, m => opt.onText?.(m));
    opt.signal?.addEventListener('abort', stop, { once: true });
    try {
      const r = await host.claude.send(id, { system: rules.content, messages });
      if (!r.ok) throw err(r.code, r.code, { text: r.text });
      return { text: r.text, truncated: r.truncated };
    } finally { waiting.delete(id); opt.signal?.removeEventListener('abort', stop); }
  }
  sample.limits = async () => ({ images: { maxCount: 2 } });

  const all = { db, assets, downloads, sample };
  window.claude = { use: async n => all[n] ?? null };
  document.documentElement.classList.add(host.platform === 'darwin' ? 'mac' : 'pc');
})();
