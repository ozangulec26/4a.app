'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http'), { spawn } = require('node:child_process');
const { app, person } = require('../mcp/hesap'), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), '4a-'));
function client(name, dir) {
  const p = spawn(process.execPath, [path.join(__dirname, '../mcp/sunucu.js')], { env: { ...process.env, STUDYO_DATA: dir, STUDYO_BEKLE: '400', HOME: dir, USERPROFILE: dir, PATH: dir }, stdio: ['pipe', 'pipe', 'inherit'] }), wait = new Map(); let buf = '', n = 0;
  p.stdout.on('data', d => { buf += d; for (let i; (i = buf.indexOf('\n')) >= 0; buf = buf.slice(i + 1)) { const m = JSON.parse(buf.slice(0, i)); wait.get(m.id)?.(m); } });
  const ask = (method, params) => new Promise(r => { wait.set(++n, r); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); }), tool = async (name, args = {}) => (await ask('tools/call', { name, arguments: args })).result;
  return { p, ask, tool, init: () => ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name, version: '1' } }) };
}
const get = (url, opt = {}, body) => new Promise((r, j) => { const q = http.request(url, opt, s => { let t = ''; s.on('data', d => t += d).on('end', () => r({ code: s.statusCode, head: s.headers, text: t })); }); q.on('error', j); q.end(body); });

test('uygulama tanınır, ad doğru sırayla bulunur', async () => {
  assert.equal(app('claude-code').title, 'Claude'); assert.equal(app('codex-mcp-client').title, 'ChatGPT'); assert.equal(app('antigravity-client').title, 'Antigravity'); assert.equal(app('baska').title, 'baska');
  const x = o => async (c, a) => o[c + ' ' + a[0]] || ''; assert.equal(await person('claude', x({ 'claude auth': '{"loggedIn":true,"email":"ozan@x.com"}', 'git config': 'Git' })), 'ozan'); assert.equal(await person('openai', x({ 'git config': 'Ozan G' })), 'Ozan G'); assert.ok(await person('gemini', x({})));
});
test('stüdyo: soru uygulamaya gider, yanıt sayfaya döner, ad görünür', async () => {
  for (const [who, title] of [['codex-mcp-client', 'ChatGPT'], ['antigravity', 'Antigravity'], ['claude-code', 'Claude']]) {
    const c = client(who, tmp()); try {
      const i = (await c.init()).result; assert.equal(i.serverInfo.name, '4a-render'); assert.equal((await c.ask('tools/list')).result.tools.length, 6);
      const o = (await c.tool('studyo_ac', { ad: 'Ozan', tarayici: false })).content[0].text, url = /http:\S+/.exec(o)[0], base = new URL(url).origin; assert.match(o, /Hesap: Ozan/);
      assert.equal((await get(base + '/')).code, 403); assert.equal((await get(url, { headers: { host: 'kotu.com' } })).code, 403); const s = await get(url); assert.equal(s.code, 302); const cookie = s.head['set-cookie'][0].split(';')[0];
      const page = await get(base + '/', { headers: { cookie } }); assert.match(page.text, /yerel\.js"><\/script><script src="surum\.js/); assert.equal((await get(base + '/..%2fpackage.json', { headers: { cookie } })).code, 404);
      const api = (name, ...args) => get(base + '/api', { method: 'POST', headers: { cookie, origin: base, 'content-type': 'application/json' } }, JSON.stringify({ name, args })).then(r => JSON.parse(r.text).v);
      assert.equal((await get(base + '/api', { method: 'POST', headers: { cookie, origin: 'http://kotu.com', 'content-type': 'application/json' } }, '{}')).code, 403);
      const a = await api('account:get'); assert.equal(a.ai.title, title); assert.equal(a.ai.name, 'Ozan'); await api('db:set', 'projects/a', { name: 'A' }); assert.deepEqual(await api('db:one', 'projects/a'), { name: 'A' });
      const ans = api('claude:send', 'q1', { system: 'KURAL', messages: [{ role: 'user', content: 'eski' }, { role: 'assistant', content: 'yanıt' }, { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } }, { type: 'text', text: 'gündüz' }] }] });
      let q; do q = await c.tool('studyo_bekle'); while (!/SORU/.test(q.content[0].text)); assert.match(q.content[0].text, /KURAL[\s\S]*Sen: yanıt[\s\S]*gündüz/); assert.deepEqual(q.content[1], { type: 'image', data: 'QUJD', mimeType: 'image/jpeg' });
      await c.tool('studyo_yanitla', { id: 'q1', metin: 'Tamam' }); assert.deepEqual(await ans, { ok: true, text: 'Tamam', truncated: false }); assert.equal((await c.tool('studyo_yanitla', { id: 'q1', metin: 'x' })).isError, true); assert.match((await c.tool('studyo_bekle')).content[0].text, /Yeni soru yok/);
    } finally { c.p.kill(); }
  }
});
test('pencere açmadan prompt ve kütüphane', async () => {
  const c = client('codex', tmp()); try {
    await c.init(); assert.match((await c.tool('kutuphane_ara', { arama: 'modern villa sahil' })).content[0].text, /P0259: Modern villa, Sahil, Editoryal/i);
    const r = (await c.tool('prompt_hazirla', { komut: '/akşam /kış', kat: '2 floors', malzeme: 'white render, timber', arabalar: ['white SUV'], konum: 'Bodrum', kutuphane: 259 })).content[0].text; for (const x of [/architectural dusk photograph/, /Winter/, /KEEP EXACTLY THE SAME/, /DONE WHEN/, /sun is below the horizon/, /Bodrum/, /near the sea/]) assert.match(r, x);
    assert.match((await c.tool('prompt_hazirla', { komut: '/gece', bitmis_gunduz: true })).content[0].text, /finished daytime architectural photograph/); assert.equal((await c.tool('prompt_hazirla', { komut: '/sabah' })).isError, true);
  } finally { c.p.kill(); }
});
test('kurulum Codex ve Antigravity ayarını yazar, geri alır, başkasına dokunmaz', () => {
  const h = tmp(), run = (...a) => require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, '../kur.js'), ...a], { env: { ...process.env, HOME: h, USERPROFILE: h, PATH: h }, encoding: 'utf8' }), C = path.join(h, '.codex/config.toml'), A = path.join(h, '.gemini/config/mcp_config.json');
  fs.mkdirSync(path.dirname(C), { recursive: true }); fs.mkdirSync(path.dirname(A), { recursive: true }); fs.writeFileSync(C, 'model = "x"\n\n[mcp_servers.baska]\ncommand = "a"\n'); fs.writeFileSync(A, '{"mcpServers":{"baska":{"command":"b"}}}');
  run(); run(); const t = fs.readFileSync(C, 'utf8'); assert.equal(t.split('[mcp_servers.4a-render]').length, 2); assert.match(t, /model = "x"[\s\S]*baska/); assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(A)).mcpServers), ['baska', '4a-render']); assert.ok(fs.existsSync(path.join(h, '.agents/skills/prompt-master/references/templates.md')) && fs.existsSync(path.join(h, '.agents/skills/4a-render/SKILL.md')) && fs.existsSync(path.join(h, '.gemini/config/skills/4a-render/SKILL.md')));
  run('kaldir'); assert.equal(fs.readFileSync(C, 'utf8').trim(), 'model = "x"\n\n[mcp_servers.baska]\ncommand = "a"'); assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(A)).mcpServers), ['baska']); assert.ok(!fs.existsSync(path.join(h, '.agents/skills/4a-render')));
});
