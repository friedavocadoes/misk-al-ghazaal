import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.sha256.json'), 'utf8'));
let failed = 0;
for (const entry of manifest.files) {
  try {
    const absolute = path.resolve(root, entry.path);
    if (!absolute.startsWith(root + path.sep)) throw new Error('Invalid manifest path');
    const bytes = await readFile(absolute);
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (bytes.length !== entry.bytes || hash !== entry.sha256) throw new Error('Checksum mismatch');
  } catch (error) {
    failed++;
    process.stderr.write(`${entry.path}: ${error.message}\n`);
  }
}
process.stdout.write(`${manifest.files.length - failed}/${manifest.files.length} archived files verified.\n`);
process.exitCode = failed ? 1 : 0;
