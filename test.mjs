import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, open, stat } from 'node:fs/promises';
import { build, escape, link } from './build.mjs';
import { projects, papers } from './data.mjs';

// FFmpeg writes a fast-start MP4 with a version 0 movie header. Read its
// presentation duration without requiring the animation toolchain in site CI.
async function movieSeconds(path) {
  const file = await open(path);
  try {
    const header = Buffer.alloc(256);
    await file.read(header, 0, header.length, 0);
    const mvhd = header.indexOf('mvhd');
    assert.ok(mvhd >= 0 && header[mvhd+4] === 0, `Missing fast-start movie header in ${path}`);
    const ticksPerSecond = header.readUInt32BE(mvhd+16);
    return header.readUInt32BE(mvhd+20) / ticksPerSecond;
  } finally {
    await file.close();
  }
}

test('pages build with valid structure and links', async () => {
  const tools = await build();
  const directories = ['.', 'fallout76'];
  if (tools.planner) directories.push('sfskills');
  if (tools.wardogs) directories.push('wdtool');
  if (tools.stellaris) directories.push('stellaris');
  for (const dir of directories) {
    const terms = await readFile(new URL(`dist/${dir}/LICENSE`, import.meta.url), 'utf8');
    assert.match(terms, /LicenseRef-MITNC-1\.0/, dir);
    assert.match(terms, /2\. NO CLAUDE EXCLUSION AND RESERVATION OF RIGHTS\./, dir);
  }
  const home = await readFile(new URL('dist/index.html', import.meta.url), 'utf8');
  assert.ok(home.includes('href="https://mqzh.science/fallout76/"'));
  const entries = home.split('<li>').map(item => item.split('</li>')[0]);
  for (const [name, urls] of [
    ['Pocket76', ['https://www.nexusmods.com/fallout76/mods/4703', 'https://github.com/Firepanda415/Pocket76']],
    ['KeyTempo', ['https://github.com/Firepanda415/keyboard-script-creator/releases/latest/download/KeyTempo.exe', 'https://github.com/Firepanda415/keyboard-script-creator']]
  ]) {
    const entry = entries.find(item => item.includes(`>${name}`));
    assert.ok(entry, `Missing ${name} on the homepage`);
    for (const url of urls) assert.ok(entry.includes(`href="${url}"`), `${name}: missing ${url}`);
  }
  const falloutUrl = new URL('dist/fallout76/index.html', import.meta.url);
  const fallout = await readFile(falloutUrl, 'utf8');
  assert.match(fallout, /Fallout 76 Perk Planner/);
  for (const [,file] of fallout.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) await access(new URL(file, falloutUrl));
  const cards = await readFile(new URL('catalog.js', falloutUrl), 'utf8');
  assert.match(cards, /Critical Savvy/);
  assert.match(cards, /暴击领悟/);
  if (tools.stellaris) {
    const atlas = new URL('dist/stellaris/index.html', import.meta.url);
    for (const [,file] of (await readFile(atlas, 'utf8')).matchAll(/(?:src|href)="([^"]+)"/g))
      await access(new URL(file, atlas));
    await access(new URL('catalog.json', atlas));
  }
  if (tools.planner) {
    const plannerUrl = new URL('dist/sfskills/index.html', import.meta.url);
    const planner = await readFile(plannerUrl, 'utf8');
    assert.match(planner, /Starfield Skill Command Generator/);
    for (const [,asset] of planner.matchAll(/(?:src|href)="(\.\/[^\"]+)"/g)) {
      await access(new URL(asset, plannerUrl));
    }
  }
  if (tools.wardogs) {
    const wdUrl = new URL('dist/wdtool/index.html', import.meta.url);
    const wd = await readFile(wdUrl, 'utf8');
    assert.match(wd, /WARDOGS/);
    for (const [,asset] of wd.matchAll(/(?:src|href)="(\.\/[^\"]+)"/g)) await access(new URL(asset, wdUrl));
    const wdAppUrl = new URL('app.js', wdUrl);
    const wdApp = await readFile(wdAppUrl, 'utf8');
    for (const [,module] of wdApp.matchAll(/\bfrom\s*['"](\.\/[^'"]+)['"]/g)) await access(new URL(module, wdAppUrl));
    await access(new URL('THIRD_PARTY_NOTICES.md', wdUrl));
    await assert.rejects(access(new URL('assets/maps/', wdUrl)), {code:'ENOENT'});
    const tileManifest = JSON.parse(await readFile(new URL('assets/maps-display/manifest.json', wdUrl), 'utf8'));
    assert.ok(Object.keys(tileManifest.files).length > 0);
    for (const [path, {bytes}] of Object.entries(tileManifest.files)) {
      assert.equal((await stat(new URL(`assets/maps-display/${path}`, wdUrl))).size, bytes, `Missing or truncated map tile: ${path}`);
    }
  }
  assert.equal(new Set(projects.map(p=>p.id)).size,projects.length);
  const referenced = projects.flatMap(p=>p.papers);
  assert.deepEqual([...new Set(referenced)].sort(),Object.keys(papers).sort());
  assert.equal(referenced.length,new Set(referenced).size,'Do not duplicate papers between groups');
  for (const name of ['index.html','experience.html','projects.html']) {
    const html = await readFile(new URL(`dist/${name}`,import.meta.url),'utf8');
    assert.match(html,/<html lang="en">/);
    assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
    assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
    for (const [,href] of html.matchAll(/href="([^"#:]*(?:#[^"]*)?)"/g)) {
      if (!href || href.startsWith('http')) continue;
      const [file,fragment] = href.split('#');
      const path = new URL(`dist/${file.split('?')[0]||name}`,import.meta.url);
      await access(path);
      if (fragment) assert.ok((await readFile(path,'utf8')).includes(`id="${fragment}"`),`${name}: broken anchor ${href}`);
    }
  }
  const html = await readFile(new URL('dist/projects.html',import.meta.url),'utf8');
  assert.ok(html.indexOf('id="nwqlib"') < html.indexOf('id="quantum-optimization"'));
  const explained = [...Object.values(papers), ...projects].filter(p=>p.explainer);
  if (explained.length) assert.equal((html.match(/<dialog class="explainer-dialog"/g)||[]).length,1);
  for (const {explainer} of explained) {
    for (const key of ['video','poster']) {
      assert.ok((await stat(new URL(`dist/${explainer[key]}`,import.meta.url))).size > 0,`Missing explainer ${key}: ${explainer[key]}`);
    }
    const seconds = await movieSeconds(new URL(`dist/${explainer.video}`,import.meta.url));
    const [minutes, remainder] = explainer.duration.split(':').map(Number);
    assert.match(explainer.duration,/^\d+:[0-5]\d$/);
    assert.equal(seconds, 60*minutes + remainder, explainer.video);
    for (const [page, timeClass] of [[home, 'video-time'], [html, 'explainer-time']]) {
      const link = page.split(`data-explainer="${explainer.video}?v=`)[1]?.split('</a>')[0];
      assert.ok(link, `Missing player for ${explainer.video}`);
      assert.match(link, /^[0-9a-f]{10}"/);
      assert.ok(link.includes(`class="${timeClass}">${explainer.duration}</span>`), explainer.video);
    }
  }
});

test('text is escaped and unsafe link protocols rejected', () => {
  assert.equal(escape('<script a="x">&\''),'&lt;script a=&quot;x&quot;&gt;&amp;&#39;');
  assert.throws(()=>link('bad','javascript:alert(1)'));
  assert.throws(()=>link('bad','file:///etc/passwd'));
  assert.match(link('Email','mailto:a@example.com'),/mailto:a@example.com/);
});
