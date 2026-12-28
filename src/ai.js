'use strict';
/* Üç sağlayıcı, tek arayüz. Her biri kendi resmî API'siyle ve kullanıcının kendi anahtarıyla çalışır.
   Mesajlar ortak biçimde gelir: { role, content: 'metin' | [{ type: 'image', source: { media_type, data } }, { type: 'text', text }] } */
const claude = require('./claude');
const parse = async r => { try { return await r.json(); } catch { return null; } };
const parts = c => (typeof c === 'string' ? [{ type: 'text', text: c }] : c);

/* sunucu olaylarını satır satır okur */
async function* events(res) {
  const dec = new TextDecoder(); let buf = '';
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true }); let i;
    while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l.startsWith('data:') && l.slice(5).trim() !== '[DONE]') yield JSON.parse(l.slice(5)); }
  }
  if (buf.trim().startsWith('data:') && buf.trim().slice(5).trim() !== '[DONE]') yield JSON.parse(buf.trim().slice(5));
}
const newest = list => { const v = id => (/(\d+(?:\.\d+)?)/.exec(id) || [0, 0])[1]; return [...list].sort((a, b) => v(b.id) - v(a.id) || a.id.length - b.id.length); };

/* ---- ChatGPT: OpenAI Responses API ---- */
const OA = 'https://api.openai.com/v1', oaHead = key => ({ authorization: 'Bearer ' + key, 'content-type': 'application/json' });
function oaCode(status, body) {
  const e = body?.error || {}, c = String(e.code || e.type || '');
  if (/insufficient_quota|billing/.test(c)) return 'no_credit';
  if (status === 401 || status === 403) return 'bad_key';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'busy';
  if (status === 413 || /image/i.test(c + (e.message || ''))) return 'image_rejected';
  return 'failed';
}
const openai = {
  title: 'ChatGPT', keys: 'https://platform.openai.com/api-keys',
  choose: m => m.find(x => /^gpt-[\d.]+-terra$/.test(x.id)) || m.find(x => /^gpt-[\d.]+-sol$/.test(x.id)) || m[0],
  async listModels(fetch, key) {
    let r; try { r = await fetch(OA + '/models', { headers: oaHead(key) }); } catch { return { ok: false, code: 'offline' }; }
    const b = await parse(r); if (!r.ok) return { ok: false, code: oaCode(r.status, b) };
    const ids = (b?.data || []).filter(m => /^gpt-[4-9]/.test(m.id) && !/image|audio|realtime|transcribe|tts|search|codex|instruct|cyber|healthcare|live|preview|\d{4}-\d{2}-\d{2}/.test(m.id));
    return { ok: true, models: newest(ids.map(m => ({ id: m.id, name: m.id.replace(/^gpt/, 'GPT').replace(/-([a-z])/g, (_, c) => ' ' + c.toUpperCase()) }))) };
  },
  async streamMessage(fetch, key, body, signal, onText) {
    let text = '', cut = false;
    try {
      const input = body.messages.map(m => ({ role: m.role, content: parts(m.content).map(p => (p.type === 'image' ? { type: 'input_image', image_url: `data:${p.source.media_type};base64,${p.source.data}` } : { type: m.role === 'assistant' ? 'output_text' : 'input_text', text: p.text })) }));
      const r = await fetch(OA + '/responses', { method: 'POST', headers: oaHead(key), signal, body: JSON.stringify({ model: body.model, instructions: body.system, input, stream: true, store: false, max_output_tokens: 16000 }) });
      if (!r.ok) return { ok: false, code: oaCode(r.status, await parse(r)) };
      for await (const e of events(r)) {
        if (e.type === 'response.output_text.delta') { text += e.delta; onText(text); }
        else if (e.type === 'response.incomplete') cut = true;
        else if (e.type === 'response.failed' || e.type === 'error') return { ok: false, code: oaCode(0, { error: e.response?.error || e.error || e }), text };
      }
      return text ? { ok: true, text, truncated: cut } : { ok: false, code: 'failed' };
    } catch { return { ok: false, code: signal.aborted ? 'cancelled' : 'offline', text }; }
  },
};

/* ---- Gemini: Google Generative Language API ---- */
const GG = 'https://generativelanguage.googleapis.com/v1beta', ggHead = key => ({ 'x-goog-api-key': key, 'content-type': 'application/json' });
function ggCode(status, body) {
  const m = JSON.stringify((Array.isArray(body) ? body[0] : body)?.error || {});
  if (/API_KEY_INVALID|API key not valid|API key expired/i.test(m) || status === 401 || status === 403) return 'bad_key';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'busy';
  if (status === 413 || /image/i.test(m)) return 'image_rejected';
  return 'failed';
}
const gemini = {
  title: 'Gemini', keys: 'https://aistudio.google.com/apikey',
  choose: m => m.find(x => /^gemini-[\d.]+-flash$/.test(x.id)) || m[0],
  async listModels(fetch, key) {
    let r; try { r = await fetch(GG + '/models?pageSize=1000', { headers: ggHead(key) }); } catch { return { ok: false, code: 'offline' }; }
    const b = await parse(r); if (!r.ok) return { ok: false, code: ggCode(r.status, b) };
    const list = (b?.models || []).filter(m => /^models\/gemini-\d/.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent') && !/image|tts|audio|live|embedding|robotics|computer|exp|-\d{3}$|\d{2}-\d{4}/.test(m.name));
    return { ok: true, models: newest(list.map(m => ({ id: m.name.slice(7), name: m.displayName || m.name.slice(7) }))) };
  },
  async streamMessage(fetch, key, body, signal, onText) {
    let text = '', cut = false, why = '';
    try {
      const contents = body.messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: parts(m.content).map(p => (p.type === 'image' ? { inlineData: { mimeType: p.source.media_type, data: p.source.data } } : { text: p.text })) }));
      const r = await fetch(`${GG}/models/${encodeURIComponent(body.model)}:streamGenerateContent?alt=sse`, { method: 'POST', headers: ggHead(key), signal, body: JSON.stringify({ systemInstruction: { parts: [{ text: body.system }] }, contents, generationConfig: { maxOutputTokens: 16000 } }) });
      if (!r.ok) return { ok: false, code: ggCode(r.status, await parse(r)) };
      for await (const e of events(r)) {
        if (e.error) return { ok: false, code: ggCode(e.error.code || 0, e), text };
        const c = e.candidates?.[0]; for (const p of c?.content?.parts || []) if (p.text && !p.thought) { text += p.text; onText(text); }
        if (c?.finishReason) { why = c.finishReason; cut = why === 'MAX_TOKENS'; } if (e.promptFeedback?.blockReason) why = 'BLOCK';
      }
      return text ? { ok: true, text, truncated: cut } : { ok: false, code: 'failed' };
    } catch { return { ok: false, code: signal.aborted ? 'cancelled' : 'offline', text }; }
  },
};

const AI = { claude: { title: 'Claude', keys: 'https://platform.claude.com/settings/keys', choose: m => m.find(x => /sonnet/.test(x.id)) || m[0], ...claude }, openai, gemini };
/* anahtarın kime ait olduğu başından anlaşılır; emin olunamazsa null */
const owner = key => (/^sk-ant-/.test(key) ? 'claude' : /^sk-/.test(key) ? 'openai' : /^(AIza|AQ\.)/.test(key) ? 'gemini' : null);
module.exports = { AI, owner };
