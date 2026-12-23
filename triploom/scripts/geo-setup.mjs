import { mkdir, writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import * as OpenCC from 'opencc-js';

const simplify = OpenCC.Converter({ from: 'tw', to: 'cn' });
const norm = s => simplify(s.normalize('NFKD')).toLowerCase().replace(/[\u0300-\u036f\s,，、·・/.'’-]+/g, '').replace(/臺/g, '台');
const tmp = await mkdtemp(join(tmpdir(), 'trip-geo-'));
try {
  const zip = join(tmp, 'cities.zip');
  if (process.argv[2])
    await writeFile(zip, await readFile(process.argv[2]));
  else {
    console.log('Downloading GeoNames cities500…');
    const r = await fetch('https://download.geonames.org/export/dump/cities500.zip');
    if (!r.ok)
      throw Error(`HTTP ${r.status}`);
    await writeFile(zip, Buffer.from(await r.arrayBuffer()));
  }
  const txt = execFileSync('unzip', ['-p', zip, 'cities500.txt'], { maxBuffer: 350 * 1024 * 1024, encoding: 'utf8' });
  const rows = [], index = Object.create(null);
  for (const line of txt.split('\n')) {
    const a = line.split('\t');
    if (a.length < 19 || !a[17] || !a[8])
      continue;
    const lat = Number(a[4]), lng = Number(a[5]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng))
      continue;
    const aliases = [a[1], a[2], ...a[3].split(',')];
    const chinese = aliases.find(x => /^[\p{Script=Han}]+$/u.test(x));
    const id = rows.length;
    rows.push([a[0], chinese || a[1], a[1], a[8], a[17], lat, lng, Number(a[14]) || 0]);
    for (const key of new Set(aliases.map(norm).filter(Boolean))) {
      (index[key] ??= []).push(id);
      if (key.endsWith('市'))
        (index[key.slice(0, -1)] ??= []).push(id);
    }
  }
  const out = 'public/geo';
  await mkdir(out, { recursive: true });
  await writeFile(join(out, 'cities.json'), JSON.stringify({ rows, index }));
  console.log(`Indexed ${rows.length} cities / ${Object.keys(index).length} names. GeoNames CC BY 4.0.`);
}
finally {
  await rm(tmp, { recursive: true, force: true });
}
