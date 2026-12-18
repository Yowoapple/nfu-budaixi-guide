import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const WORKER = 'sw.js';
const PLACEHOLDER = "'__PRECACHE_MANIFEST__'";

async function walk(dir, base = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full, base)));
    else files.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return files;
}

export function precache() {
  let outDir = 'dist';
  return {
    name: 'precache-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const workerPath = path.join(outDir, WORKER);
      const source = await fs.readFile(workerPath, 'utf8').catch(() => null);
      if (!source) return;
      const files = (await walk(outDir)).filter((file) => file !== WORKER).sort();
      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(file);
        hash.update(await fs.readFile(path.join(outDir, file)));
      }
      const manifest = { version: hash.digest('hex').slice(0, 12), files };
      await fs.writeFile(workerPath, source.replace(PLACEHOLDER, JSON.stringify(manifest)));
    },
  };
}
