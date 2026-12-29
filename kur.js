#!/usr/bin/env node
'use strict';
/* 4a.render'ı Claude Code, ChatGPT/Codex ve Antigravity içine kurar: node kur.js   (kaldırmak için: node kur.js kaldir) */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawnSync } = require('node:child_process');
const HOME = os.homedir(), SERVER = path.join(__dirname, 'mcp', 'sunucu.js'), SKILLS = path.join(__dirname, '.agents', 'skills'), NAME = '4a-render', off = process.argv[2] === 'kaldir';
const run = (c, a) => { const r = spawnSync(c, a, { encoding: 'utf8', timeout: 30000, windowsHide: true, shell: process.platform === 'win32' }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; }, has = c => run(c, ['--version']).ok, q = s => (process.platform === 'win32' ? `"${s}"` : s);
const there = p => fs.existsSync(p), MARK = '.4a-render', skill = dir => { for (const n of [NAME, 'prompt-master', 'impeccable']) { const to = path.join(dir, n), ours = n === NAME || there(path.join(to, MARK)); if (off) { if (ours) fs.rmSync(to, { recursive: true, force: true }); continue; } if (there(to) && !ours) continue; /* kullanıcının kendi kurduğu skill'e dokunulmaz */ fs.mkdirSync(dir, { recursive: true }); fs.cpSync(path.join(SKILLS, n), to, { recursive: true }); fs.writeFileSync(path.join(to, MARK), ''); } };
const say = (n, ok, t) => console.log(`${ok ? '✓' : '–'} ${n}: ${t}`), done = off ? 'kaldırıldı' : 'kuruldu, uygulamayı yeniden başlat'; let any = false;

if (has('claude') || there(path.join(HOME, '.claude'))) {
  any = true;
  if (has('claude')) { run('claude', ['mcp', 'remove', '--scope', 'user', NAME]); const r = off ? { ok: true } : run('claude', ['mcp', 'add', '--scope', 'user', NAME, '--', q(process.execPath), q(SERVER)]); skill(path.join(HOME, '.claude', 'skills')); say('Claude Code', r.ok, r.ok ? done : r.out.trim()); }
  else say('Claude Code', false, '"claude" komutu bulunamadı. Claude Code içinde şunu yaz: /plugin marketplace add ozangulec26/4a.app');
}
if (has('codex') || there(path.join(HOME, '.codex'))) {
  any = true; const f = path.join(HOME, '.codex', 'config.toml'); let ok = true, why = '';
  if (has('codex')) { run('codex', ['mcp', 'remove', NAME]); if (!off) { const r = run('codex', ['mcp', 'add', NAME, '--', q(process.execPath), q(SERVER)]); ok = r.ok; why = r.out.trim(); } }
  else { /* yalnızca masaüstü uygulaması varsa aynı ayar dosyasına yazılır */
    let t = there(f) ? fs.readFileSync(f, 'utf8') : ''; const cut = new RegExp(`\\n?\\[mcp_servers\\.${NAME}\\]\\n(?:(?!\\[).*(?:\\n|$))*`); t = t.replace(cut, '\n'); if (there(f)) fs.copyFileSync(f, f + '.4a-yedek');
    if (!off) t = t.trimEnd() + `\n\n[mcp_servers.${NAME}]\ncommand = ${JSON.stringify(process.execPath)}\nargs = [${JSON.stringify(SERVER)}]\ntool_timeout_sec = 90\n`; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t.replace(/^\n+/, ''));
  }
  skill(path.join(HOME, '.agents', 'skills')); say('ChatGPT / Codex', ok, ok ? done : why);
}
if (['config', 'antigravity', 'antigravity-ide', 'antigravity-cli'].some(d => there(path.join(HOME, '.gemini', d))) || has('agy')) {
  any = true; const f = path.join(HOME, '.gemini', 'config', 'mcp_config.json'); let j = {}, ok = true;
  try { const t = there(f) ? fs.readFileSync(f, 'utf8').trim() : ''; j = t ? JSON.parse(t) : {}; } catch { ok = false; }
  if (ok) { if (there(f)) fs.copyFileSync(f, f + '.4a-yedek'); j.mcpServers ||= {}; if (off) delete j.mcpServers[NAME]; else j.mcpServers[NAME] = { command: process.execPath, args: [SERVER], timeoutSeconds: 90 }; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n'); skill(path.join(HOME, '.gemini', 'config', 'skills')); }
  say('Antigravity', ok, ok ? done : f + ' okunamadı, dosyaya dokunulmadı');
}
if (!any) console.log('Claude Code, Codex ya da Antigravity bulunamadı. Birini kurup bir kez açtıktan sonra yeniden çalıştır.');
else if (!off) console.log('\nUygulamayı yeniden başlat ve yaz: 4a.render\'ı aç');
