// Prepares storage and the encryption key, then starts MultiLLM.
import { existsSync, readFileSync, writeFileSync, chownSync, readdirSync, mkdirSync, accessSync, constants } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import path from 'node:path';

const writable = dir => { try { accessSync(dir, constants.W_OK); return true; } catch { return false; } };
const env = process.env;
env.FREEAPI_DB_PATH ||= writable('/data') ? '/data/multillm.db' : '/tmp/multillm/multillm.db';
const dir = path.dirname(env.FREEAPI_DB_PATH);
mkdirSync(dir, { recursive: true });

let key = env.ENCRYPTION_KEY;
if (!key) {
  const file = path.join(dir, '.multillm-key');
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
  key = readFileSync(file, 'utf8').trim();
}
// The server needs 64 hex characters; any other value is hashed into that shape.
env.ENCRYPTION_KEY = /^[0-9a-f]{64}$/i.test(key) ? key : createHash('sha256').update(key).digest('hex');
if (dir.startsWith('/tmp/')) console.warn('WARNING: no writable /data volume. Data will be lost on restart.');

// Volumes are often mounted root-owned: hand it to the "node" user and drop root.
if (process.getuid?.() === 0) {
  try {
    for (const name of ['.', ...readdirSync(dir)]) chownSync(path.join(dir, name), 1000, 1000);
    process.setgroups([1000]);
    process.setgid(1000);
    process.setuid(1000);
  } catch (error) {
    console.warn('Could not drop root:', error.message);
  }
}
await import('./server/dist/main.js');
