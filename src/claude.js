'use strict';
const API = 'https://api.anthropic.com/v1';
const headers = key => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' });

function code(status, body) {
  const t = body?.error?.type || '', m = body?.error?.message || '';
  if (/credit balance/i.test(m) || t === 'billing_error') return 'no_credit';
  if (status === 401 || status === 403) return 'bad_key';
  if (status === 429) return 'rate_limited';
  if (status === 529 || status >= 500) return 'busy';
  if (status === 413 || (status === 400 && /image/i.test(m))) return 'image_rejected';
  return 'failed';
}
const parse = async r => { try { return await r.json(); } catch { return null; } };

async function listModels(fetch, key) {
  let r;
  try { r = await fetch(`${API}/models?limit=50`, { headers: headers(key) }); } catch { return { ok: false, code: 'offline' }; }
  const body = await parse(r);
  if (!r.ok) return { ok: false, code: code(r.status, body) };
  return { ok: true, models: (body?.data || []).map(m => ({ id: m.id, name: m.display_name || m.id })) };
}

/* Sunucu olaylarını satır satır okur; parça parça gelen metni onText'e verir. */
async function streamMessage(fetch, key, body, signal, onText) {
  let text = '', stop = '';
  try {
    const r = await fetch(`${API}/messages`, { method: 'POST', headers: headers(key), signal, body: JSON.stringify({ model: body.model, max_tokens: 8000, stream: true, system: [{ type: 'text', text: body.system, cache_control: { type: 'ephemeral' } }], messages: body.messages }) });
    if (!r.ok) return { ok: false, code: code(r.status, await parse(r)) };
    const dec = new TextDecoder();
    let buf = '';
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const ev = JSON.parse(line.slice(5));
        if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { text += ev.delta.text; onText(text); }
        else if (ev.type === 'message_delta') stop = ev.delta?.stop_reason || stop;
        else if (ev.type === 'error') return { ok: false, code: ev.error?.type === 'overloaded_error' ? 'busy' : 'failed', text };
      }
    }
    return { ok: true, text, truncated: stop === 'max_tokens' };
  } catch {
    return { ok: false, code: signal.aborted ? 'cancelled' : 'offline', text };
  }
}
module.exports = { listModels, streamMessage };
