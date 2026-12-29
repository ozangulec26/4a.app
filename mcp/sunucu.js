#!/usr/bin/env node
'use strict';
/* 4a.render MCP sunucusu. Claude Code, ChatGPT/Codex ve Antigravity bunu kendi içinde çalıştırır.
   Bağımlılığı yoktur: node mcp/sunucu.js */
const readline = require('node:readline'), { spawn } = require('node:child_process');
const { app, person, clean } = require('./hesap'), { Studyo } = require('./studyo'), P = require('./prompt'), VERSION = require('../package.json').version;
const NOTE = `4a.render mimari render stüdyosudur. Kullanıcı "4a.render'ı aç", "/render" ya da "stüdyoyu aç" derse: studyo_ac çağır, sonra studyo_bekle ile dinle. Soru gelince içindeki kurallara ve görsellere göre yanıtı sen yaz, studyo_yanitla ile gönder ve yeniden studyo_bekle çağır. Pencere kapanana ya da kullanıcı durdurana kadar sürdür. Pencere istemiyorsa prompt_hazirla ve kutuphane_ara yeter. Sol altta kullanıcının adı görünür: adını biliyorsan studyo_ac içinde ver, bilmiyorsan boş bırak; oturum ya da anahtar dosyalarını okuma.`;
const str = d => ({ type: 'string', description: d }), obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const TOOLS = [
  { name: 'studyo_ac', description: '4a.render stüdyosunu tarayıcıda açar. Sonra studyo_bekle ile dinlemeye başla.', inputSchema: obj({ ad: str('Kullanıcının adı. Biliyorsan ver, sol altta görünür.'), tarayici: { type: 'boolean', description: 'false ise yalnızca adresi döndürür.' } }) },
  { name: 'studyo_bekle', description: 'Stüdyodan gelecek bir sonraki soruyu bekler (en çok 45 saniye). Soru yoksa yeniden çağır.', inputSchema: obj({}), annotations: { readOnlyHint: true } },
  { name: 'studyo_yanitla', description: 'Stüdyodaki soruya yanıt gönderir. Yanıtı sorudaki kurallara göre sen yazarsın.', inputSchema: obj({ id: str('studyo_bekle sonucundaki soru kimliği'), metin: str('Kullanıcının göreceği yanıt, Markdown') }, ['id', 'metin']) },
  { name: 'hesap_adi', description: 'Sol altta görünen hesap adını değiştirir.', inputSchema: obj({ ad: str('Yeni ad') }, ['ad']) },
  { name: 'prompt_hazirla', description: 'Pencere açmadan gündüz, akşam, gece ya da doku promptu kurar. Önce görsele bakıp kat, malzeme ve arabaları yaz.', inputSchema: obj({ komut: str('Sahne: "/akşam /kış /yağmursonrası /drone". Doku için "/doku".'), kat: str('Örnek: ground floor + 5 upper floors'), malzeme: str('Her malzemenin rengi ve yeri, prompt dilinde'), arabalar: { type: 'array', items: { type: 'string' }, description: 'Görseldeki her araba: renk, model, yer. Yoksa boş.' }, kose: { type: 'boolean', description: 'Bina köşeden mi görünüyor' }, konum: str('Adres ya da koordinat. Bilmiyorsan kullanıcıya bir kez sor.'), cevre_notu: str('Kullanıcının çevre notu'), cevre: str('Görseldeki yerleşime ve konuma göre senin yazdığın çevre paragrafı. Saat, mevsim ve hava yazma.'), kutuphane: { type: 'integer', description: 'kutuphane_ara sonucundaki numara' }, bitmis_gunduz: { type: 'boolean', description: 'Akşam promptu bitmiş, fotogerçekçi bir gündüz görseline mi uygulanacak. Ham SketchUp görselinde false.' }, dil: { type: 'string', enum: ['en', 'tr'] }, cozunurluk: { type: 'string', enum: ['2K', '4K'] } }, ['komut']), annotations: { readOnlyHint: true } },
  { name: 'kutuphane_ara', description: '1248 promptluk kütüphanede arar: "villa sahil", "ofis", "p0259".', inputSchema: obj({ arama: str('Yapı, çevre, üslup ya da numara') }, ['arama']), annotations: { readOnlyHint: true } },
];
let client = app(process.env.STUDYO_AI), S = null, ready = null, auto = Promise.resolve('');
const text = t => ({ content: [{ type: 'text', text: t }] });
function browse(url) { const [c, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]]; try { const p = spawn(c, a, { stdio: 'ignore', detached: true }); p.on('error', () => {}); p.unref(); } catch { /* adres zaten yanıtta */ } }
const studio = () => (ready ||= (async () => { S = new Studyo({ ai: client, name: await auto }); await S.start(); return S; })());
const run = {
  async studyo_ac({ ad, tarayici }) { const s = await studio(); if (clean(ad)) s.rename(client.kind, clean(ad)); if (tarayici !== false) browse(s.url); return text(`Stüdyo açık: ${s.url}\nHesap: ${s.account().ai.name || client.title}\nŞimdi studyo_bekle çağır ve gelen soruları yanıtla.`); },
  async studyo_bekle() {
    if (!S) return text('Stüdyo açık değil. Önce studyo_ac çağır.'); const n = S.seen, q = await S.next(Number(process.env.STUDYO_BEKLE) || 45000);
    if (!q) return text(S.seen && !S.pages.size && S.seen === n ? 'Stüdyo penceresi kapalı. Kullanıcı yeniden açmak istemedikçe dinlemeyi bırak.' : 'Yeni soru yok. Dinlemeyi sürdürmek için studyo_bekle çağır.');
    const M = q.body?.messages || [], last = M.at(-1), parts = Array.isArray(last?.content) ? last.content : [{ type: 'text', text: String(last?.content || '') }], flat = m => Array.isArray(m.content) ? m.content.filter(c => c.type === 'text').map(c => c.text).join('\n') : m.content;
    return { content: [{ type: 'text', text: `SORU KİMLİĞİ: ${q.id}\n\n--- KURALLAR ---\n${q.body?.system || ''}\n\n${M.length > 1 ? '--- ÖNCEKİ SOHBET ---\n' + M.slice(0, -1).map(m => (m.role === 'user' ? 'Kullanıcı: ' : 'Sen: ') + flat(m)).join('\n\n') + '\n\n' : ''}--- KULLANICININ SORUSU ---\n${parts.filter(c => c.type === 'text').map(c => c.text).join('\n')}\n\nYanıtı studyo_yanitla ile gönder, sonra yeniden studyo_bekle çağır.` }, ...parts.filter(c => c.type === 'image').map(c => ({ type: 'image', data: c.source.data, mimeType: c.source.media_type }))] };
  },
  async studyo_yanitla({ id, metin }) { return S?.answer(String(id), String(metin)) ? text('Gönderildi. studyo_bekle ile dinlemeyi sürdür.') : { ...text('Bu soru artık açık değil. studyo_bekle ile sürdür.'), isError: true }; },
  async hesap_adi({ ad }) { const s = await studio(); return text('Hesap adı: ' + s.rename(client.kind, clean(ad)).ai.name); },
  async prompt_hazirla(a) { const r = P.make(a); return text('```\n' + r.text + '\n```' + (r.kutuphane ? '\n\nKütüphane: ' + r.kutuphane : '') + (r.is === 'aksam' ? '\n\nBitmiş gündüz görseliyle birlikte kullanılır.' : r.is === 'doku' ? '' : '\n\nSketchUp görseliyle birlikte kullanılır.')); },
  async kutuphane_ara({ arama }) { const r = P.search(arama); return text(`${r.toplam} sonuç\n` + r.sonuc.map(x => `${x.kod}: ${x.ad}`).join('\n')); },
};
async function handle({ id, method, params = {} }) {
  if (method === 'initialize') { const n = params.clientInfo || {}; if (!process.env.STUDYO_AI) client = app([n.name, n.title].filter(Boolean).join(' ')); auto = person(client.kind); return { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: '4a-render', title: '4a.render', version: VERSION }, instructions: NOTE }; }
  if (method === 'ping') return {}; if (method === 'tools/list') return { tools: TOOLS };
  if (method === 'tools/call') { const f = Object.hasOwn(run, params.name) && run[params.name]; if (!f) throw Object.assign(Error('Bilinmeyen araç'), { rpc: -32602 }); try { return await f(params.arguments || {}); } catch (e) { return { ...text(e.message), isError: true }; } }
  if (id === undefined) return; throw Object.assign(Error('Desteklenmiyor: ' + method), { rpc: -32601 });
}
readline.createInterface({ input: process.stdin }).on('line', async l => {
  if (!l.trim()) return; let m; try { m = JSON.parse(l); } catch { return; } const send = x => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, ...x }) + '\n');
  try { const r = await handle(m); if (m.id !== undefined) send({ result: r ?? {} }); } catch (e) { if (m.id !== undefined) send({ error: { code: e.rpc || -32603, message: e.message } }); }
}).on('close', () => { S?.close(); process.exit(0); });
