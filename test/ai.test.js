'use strict';
const test = require('node:test'), assert = require('node:assert');
const { AI, owner } = require('../src/ai');
const stream = (text, cut = 9) => new Response(new ReadableStream({ start(c) { const b = Buffer.from(text); for (let i = 0; i < b.length; i += cut) c.enqueue(b.subarray(i, i + cut)); c.close(); } }));
const data = (...e) => e.map(x => `data: ${JSON.stringify(x)}\n\n`).join(''), pic = { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } };
const body = { model: 'm', system: 'kural', messages: [{ role: 'user', content: 'merhaba' }, { role: 'assistant', content: 'selam' }, { role: 'user', content: [pic, { type: 'text', text: 'gündüz' }] }] }, sig = () => new AbortController().signal;
const fail = (status, b) => async () => new Response(JSON.stringify(b), { status });

test('ChatGPT: istek biçimi ve akış', async () => {
  let q, seen = []; const r = await AI.openai.streamMessage(async (u, o) => { q = { u, o, b: JSON.parse(o.body) }; return stream(data({ type: 'response.output_text.delta', delta: 'Gündüz ' }, { type: 'response.output_text.delta', delta: 'ışığı' }, { type: 'response.completed' }) + 'data: [DONE]\n\n'); }, 'sk-x', body, sig(), t => seen.push(t));
  assert.deepEqual(r, { ok: true, text: 'Gündüz ışığı', truncated: false }); assert.equal(seen.length, 2); assert.equal(q.u, 'https://api.openai.com/v1/responses'); assert.equal(q.o.headers.authorization, 'Bearer sk-x'); assert.equal(q.b.instructions, 'kural'); assert.equal(q.b.store, false);
  assert.deepEqual(q.b.input[1].content, [{ type: 'output_text', text: 'selam' }]); assert.deepEqual(q.b.input[2].content[0], { type: 'input_image', image_url: 'data:image/jpeg;base64,QUJD' });
});
test('Gemini: istek biçimi, düşünce atlanır, sınır işaretlenir', async () => {
  let q; const r = await AI.gemini.streamMessage(async (u, o) => { q = { u, o, b: JSON.parse(o.body) }; return stream(data({ candidates: [{ content: { parts: [{ text: 'gizli', thought: true }, { text: 'Akşam ' }] } }] }, { candidates: [{ content: { parts: [{ text: 'ışığı' }] }, finishReason: 'MAX_TOKENS' }] })); }, 'AIzaX', body, sig(), () => {});
  assert.deepEqual(r, { ok: true, text: 'Akşam ışığı', truncated: true }); assert.match(q.u, /models\/m:streamGenerateContent\?alt=sse$/); assert.doesNotMatch(q.u, /AIza/); assert.equal(q.o.headers['x-goog-api-key'], 'AIzaX'); assert.equal(q.b.contents[1].role, 'model'); assert.deepEqual(q.b.contents[2].parts[0], { inlineData: { mimeType: 'image/jpeg', data: 'QUJD' } }); assert.equal(q.b.systemInstruction.parts[0].text, 'kural');
});
test('model listeleri süzülür, uygun olan seçilir', async () => {
  const o = await AI.openai.listModels(fail(200, { data: ['gpt-4o', 'gpt-image-2', 'gpt-5.6-terra', 'gpt-6-astra', 'gpt-6.1-terra', 'gpt-6.1-terra-2026-10-01', 'gpt-realtime-2.1', 'whisper-1'].map(id => ({ id })) }), 'k');
  assert.deepEqual(o.models.map(m => m.id), ['gpt-6.1-terra', 'gpt-6-astra', 'gpt-5.6-terra', 'gpt-4o']); assert.equal(AI.openai.choose(o.models).id, 'gpt-6.1-terra'); assert.equal(o.models[0].name, 'GPT 6.1 Terra'.replace('GPT 6', 'GPT-6'));
  const g = await AI.gemini.listModels(fail(200, { models: ['gemini-3.8-flash', 'gemini-4-argon', 'gemini-3.6-flash', 'gemini-3-pro-image', 'gemini-embedding'].map(n => ({ name: 'models/' + n, displayName: n, supportedGenerationMethods: ['generateContent'] })) }), 'k');
  assert.deepEqual(g.models.map(m => m.id), ['gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.6-flash']); assert.equal(AI.gemini.choose(g.models).id, 'gemini-3.8-flash');
});
test('hatalar ve anahtar sahibi', async () => {
  assert.equal((await AI.openai.listModels(fail(401, {}), 'k')).code, 'bad_key'); assert.equal((await AI.openai.streamMessage(fail(429, { error: { code: 'insufficient_quota' } }), 'k', body, sig(), () => {})).code, 'no_credit');
  assert.equal((await AI.gemini.listModels(fail(400, { error: { message: 'API key not valid.', details: [{ reason: 'API_KEY_INVALID' }] } }), 'k')).code, 'bad_key'); assert.equal((await AI.gemini.streamMessage(fail(429, {}), 'k', body, sig(), () => {})).code, 'rate_limited');
  assert.deepEqual(['sk-ant-1', 'sk-proj-1', 'AIzaS', 'xyz'].map(owner), ['claude', 'openai', 'gemini', null]);
});
