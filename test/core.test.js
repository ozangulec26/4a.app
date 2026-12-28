'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Store } = require('../src/store');
const { listModels, streamMessage } = require('../src/claude');
const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'studyo-')), 'a.json');
const sse = (...ev) => ev.map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const reply = (text, cut) => async () => new Response(new ReadableStream({ start(c) { const b = Buffer.from(text); for (let i = 0; i < b.length; i += cut) c.enqueue(b.subarray(i, i + cut)); c.close(); } }));
const body = { model: 'm', system: 's', messages: [] };

test('kayıt yeniden açılınca durur', () => { const f = tmp(); new Store(f).set('projects/a', { name: 'Çarşı' }); assert.deepEqual(new Store(f).get('projects/a'), { name: 'Çarşı' }); });
test('bozuk kayıt silinmez, kenara alınır', () => { const f = tmp(); fs.writeFileSync(f, '{yarım'); assert.deepEqual(new Store(f).all(), {}); assert.ok(fs.readdirSync(path.dirname(f)).some(n => n.includes('bozuk'))); });
test('yanıt, Türkçe harfler bölünse de doğru birleşir', async () => {
  const seen = [], t = sse({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'Gündüz ' } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: 'ışığı' } }, { type: 'message_delta', delta: { stop_reason: 'end_turn' } });
  const r = await streamMessage(reply(t, 7), 'k', body, new AbortController().signal, x => seen.push(x));
  assert.deepEqual(r, { ok: true, text: 'Gündüz ışığı', truncated: false }); assert.deepEqual(seen, ['Gündüz ', 'Gündüz ışığı']);
});
test('sınıra takılan yanıt işaretlenir', async () => { const r = await streamMessage(reply(sse({ type: 'message_delta', delta: { stop_reason: 'max_tokens' } }), 50), 'k', body, new AbortController().signal, () => {}); assert.equal(r.truncated, true); });
test('hatalar anlaşılır koda çevrilir', async () => {
  const f = (status, error) => async () => new Response(JSON.stringify({ error }), { status });
  assert.equal((await listModels(f(401, { type: 'authentication_error' }), 'k')).code, 'bad_key');
  assert.equal((await listModels(f(400, { type: 'invalid_request_error', message: 'Your credit balance is too low' }), 'k')).code, 'no_credit');
  assert.equal((await listModels(async () => { throw new Error('x'); }, 'k')).code, 'offline');
});
