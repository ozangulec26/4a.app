# 4a.render

Mimarlar için render stüdyosu. Arayüz Türkçedir, kullanıcıya Türkçe, sade ve kısa yaz.

## Kullanıcı kurmak isterse

`node kur.js` çalıştır. Bilgisayardaki Claude Code, Codex ve Antigravity'yi bulur, `4a-render` araçlarını ve skill'ini ekler. Sonra uygulamanın yeniden başlatılması gerekir. Kaldırmak için `node kur.js kaldir`. Node 20 ya da üstü yeter, `npm install` gerekmez.

## Kullanıcı kullanmak isterse

"4a.render'ı aç" ya da "/render" derse `.agents/skills/4a-render/SKILL.md` dosyasını oku ve uygula.

## Kod

- `renderer/` tek arayüzdür: masaüstü (Electron), web (Claude artifact) ve yerel (`mcp/`) sürümleri aynı dosyaları kullanır. Farklar `web.js`, `bridge.js` ve `mcp/yerel.js` içindedir.
- `mcp/sunucu.js` bağımlılıksız MCP sunucusudur. `mcp/studyo.js` stüdyoyu yalnızca 127.0.0.1 üzerinde, tek seferlik anahtarla açar.
- Prompt standardı `.agents/skills/prompt-master/` (nidhinjs/prompt-master, MIT, olduğu gibi durur). Yeni ya da değişen her prompt buna uyar.
- Promptlar `renderer/sahne.js` içinde kurulur. Kütüphaneyi elle değiştirme, `scripts/kutuphane/` içini değiştirip `node scripts/kutuphane/uret.js` çalıştır.
- Değişiklikten sonra `npm test`.
- Tasarım standardı `.agents/skills/impeccable/` (pbakaus/impeccable, Apache 2.0, olduğu gibi durur). Her arayüz işinde önce o skill, `PRODUCT.md` ve `DESIGN.md` okunur, sonunda `npm run tasarim` çalıştırılır. Yenileme var olan görünümü korur: koyu, bulanık, kutusuz, küçük simgeli.
- Oturum ya da anahtar dosyası okuyan kod ekleme. API anahtarı arayüze ya da depoya yazılmaz. Melodrama font dosyası lisansı gereği depoya girmez.
