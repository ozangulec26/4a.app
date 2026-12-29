'use strict';
/* Sol altta görünen ad. Hiçbir uygulamanın oturum ya da anahtar dosyası okunmaz:
   1) kullanıcının verdiği ad, 2) uygulamanın kendi resmî durum komutu, 3) git adı, 4) bilgisayar kullanıcısı */
const { execFile } = require('node:child_process'), os = require('node:os');
const run = (cmd, args) => new Promise(r => { try { execFile(cmd, args, { timeout: 6000, windowsHide: true, shell: process.platform === 'win32' }, (e, out) => r(e ? '' : String(out).trim())); } catch { r(''); } });
/* bağlanan uygulama kendini tanıtır (clientInfo) */
function app(name) {
  const n = String(name || '');
  if (/claude/i.test(n)) return { kind: 'claude', title: 'Claude' };
  if (/codex|openai|chatgpt|gpt/i.test(n)) return { kind: 'openai', title: 'ChatGPT' };
  if (/antigravity|gemini|google|jetski/i.test(n)) return { kind: 'gemini', title: 'Antigravity' };
  return { kind: 'claude', title: n || 'Yapay zekâ' };
}
const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
async function person(kind, exec = run) {
  if (kind === 'claude') { try { const j = JSON.parse(await exec('claude', ['auth', 'status', '--json'])), v = clean(j.name || j.displayName || j.email?.split('@')[0]); if (v) return v; } catch { /* komut yok ya da oturum kapalı */ } }
  const g = clean(await exec('git', ['config', '--global', 'user.name'])); if (g) return g;
  if (process.platform === 'darwin') { const f = clean(await exec('id', ['-F'])); if (f) return f; }
  try { return clean(os.userInfo().username); } catch { return ''; }
}
module.exports = { app, person, clean };
