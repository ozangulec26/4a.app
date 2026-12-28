'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);
const LATEST = 'https://api.github.com/repos/ozangulec26/4a.app/releases/latest';

const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
/* bu bilgisayara uyan kurulum dosyası; özeti olmayan dosya kabul edilmez */
function pick(release, platform, arch) {
  const version = String(release?.tag_name || '').replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+$/.test(version)) return null;
  const name = `4a.render-${version}-${platform === 'darwin' ? `${arch}.dmg` : 'x64.exe'}`;
  const a = (release.assets || []).find(x => x.name === name);
  const sha = /^sha256:([0-9a-f]{64})$/.exec(a?.digest || '')?.[1];
  return a && sha && /^https:\/\/github\.com\/ozangulec26\/4a\.app\//.test(a.browser_download_url) ? { version, name, sha, url: a.browser_download_url, size: a.size } : null;
}
const hash = file => new Promise((ok, bad) => { const h = crypto.createHash('sha256'); fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', bad); });

class Updater {
  constructor({ dir, version, fetch, platform = process.platform, arch = process.arch, exe = process.execPath }) {
    Object.assign(this, { dir, version, fetch, platform, arch, exe, note: path.join(dir, 'hazir.json') });
  }
  /* yeni sürüm varsa indirir, özetini doğrular ve sonraki açılış için hazır bırakır */
  async check(progress = () => {}) {
    const r = await this.fetch(LATEST, { headers: { accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const u = pick(await r.json(), this.platform, this.arch);
    if (!u || !newer(u.version, this.version)) return null;
    fs.mkdirSync(this.dir, { recursive: true });
    const file = path.join(this.dir, u.name), part = file + '.yarim';
    if (!(fs.existsSync(file) && (await hash(file)) === u.sha)) {
      const d = await this.fetch(u.url);
      if (!d.ok) return null;
      const out = fs.createWriteStream(part);
      let got = 0;
      for await (const c of d.body) { got += c.length; if (!out.write(c)) await new Promise(ok => out.once('drain', ok)); progress(Math.min(99, Math.round(got / u.size * 100))); }
      await new Promise((ok, bad) => out.end(e => (e ? bad(e) : ok())));
      if ((await hash(part)) !== u.sha) { fs.rmSync(part, { force: true }); throw new Error('indirilen dosya doğrulanamadı'); }
      fs.renameSync(part, file);
    }
    fs.writeFileSync(this.note, JSON.stringify({ version: u.version, name: u.name, sha: u.sha, tries: 0 }));
    return u.version;
  }
  /* hazır güncelleme varsa kurar; true dönerse program kapanıp yeni sürümle açılmalıdır */
  async install() {
    let u; try { u = JSON.parse(fs.readFileSync(this.note, 'utf8')); } catch { return false; }
    const file = path.join(this.dir, path.basename(u.name));
    const stop = () => { fs.rmSync(this.note, { force: true }); fs.rmSync(file, { force: true }); return false; };
    if (!newer(u.version, this.version) || u.tries >= 2 || !fs.existsSync(file) || (await hash(file)) !== u.sha) return stop();
    fs.writeFileSync(this.note, JSON.stringify({ ...u, tries: u.tries + 1 }));
    if (this.platform === 'win32') { spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); return true; }
    return this.mac(file);
  }
  async mac(file) {
    const app = path.resolve(this.exe, '..', '..', '..');
    if (!app.endsWith('.app') || app.startsWith('/Volumes/') || app.includes('/AppTranslocation/')) return false;
    const mnt = fs.mkdtempSync(path.join(this.dir, 'disk-')), next = app + '.yeni', old = app + '.eski';
    try {
      fs.accessSync(path.dirname(app), fs.constants.W_OK);
      await run('/usr/bin/hdiutil', ['attach', file, '-nobrowse', '-readonly', '-mountpoint', mnt]);
      fs.rmSync(next, { recursive: true, force: true });
      await run('/usr/bin/ditto', [path.join(mnt, '4a.render.app'), next]);
      await run('/usr/bin/codesign', ['--verify', '--deep', next]);
      fs.rmSync(old, { recursive: true, force: true });
      fs.renameSync(app, old);
      try { fs.renameSync(next, app); } catch (e) { fs.renameSync(old, app); throw e; }
      fs.rmSync(old, { recursive: true, force: true });
      return true;
    } catch (e) { console.warn('güncelleme kurulamadı', e.message); fs.rmSync(next, { recursive: true, force: true }); return false; }
    finally { await run('/usr/bin/hdiutil', ['detach', mnt, '-force']).catch(() => {}); fs.rmSync(mnt, { recursive: true, force: true }); }
  }
}
module.exports = { Updater, newer, pick };
