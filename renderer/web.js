/* Web sürümü: sayfa Claude içinde açılınca bilgisayara özel kısımların yerini tutar.
   Masaüstünde window.studyo preload'dan gelir ve bu dosya hiçbir şey yapmaz. */
(() => {
  'use strict';
  if (window.studyo) return;
  document.documentElement.classList.add('web');
  const use = n => (window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  const none = async () => null, me = { kind: 'claude', title: 'Claude', connected: true, name: '', hint: '', model: '', models: [], remembered: true };
  const off = (kind, title) => ({ kind, title, connected: false, name: '', hint: '', model: '', models: [], remembered: false });
  let who = null; /* sol altta Claude hesabının adı; izin yoksa "Claude" yazar */
  const person = () => (who ||= use('user').then(async u => { if (!u) return ''; const id = await u.id(); return (await u.profiles([id]))[id]?.name || ''; }).catch(() => ''));
  const account = async () => (me.name = await Promise.race([person(), new Promise(r => setTimeout(() => r(''), 2500))]), { ai: me, claude: me, openai: off('openai', 'ChatGPT'), gemini: off('gemini', 'Gemini'), d5: { connected: false, name: '' } });
  async function all() {
    const db = await use('db'), out = {}; if (!db) return out;
    const P = await db.collection('projects').get(); for (const p of P.docs) out['projects/' + p.id] = p.data();
    await Promise.all(P.docs.flatMap(p => ['images', 'messages'].map(async c => { const k = `projects/${p.id}/${c}`; for (const d of (await db.collection(k).get()).docs) out[k + '/' + d.id] = d.data(); }))); return out;
  }
  window.studyo = {
    web: true, platform: /Mac|iP(hone|ad)/.test(navigator.platform) ? 'darwin' : 'web', version: async () => window.SURUM || '',
    db: { all, one: async k => { const db = await use('db'), s = db && await db.doc(k).get(); return s?.exists ? s.data() : undefined; }, set: async (k, v) => (await use('db'))?.doc(k).set(v) },
    account: { get: account, connect: none, use: account, rename: account, model: account, disconnect: account, keys: none, onChange: f => { person().then(async n => { if (n) f(await account()); }); } },
    d5: { open: none, logout: account }, prefs: { get: async () => ({}), set: async () => ({}) }, update: { check: none, apply: none, onState() {} },
    storage: {
      info: async () => ({ home: '', saveDir: '', items: [] }), open: none, clear: none, folder: none,
      blobs: async () => { const a = await use('assets'), l = a ? await a.list().catch(() => null) : null; return Object.fromEntries((l?.assets || []).map(x => [x.id, x.sizeBytes || 0])); },
      backup: async () => { const d = await use('downloads'); if (!d) return false; await d.save({ filename: '4a.render yedek ' + new Date().toLocaleDateString('sv') + '.json', data: new Blob([JSON.stringify(await all(), null, 1)], { type: 'application/json' }) }); return true; },
    },
  };
})();
