// Entry point of Multillm.exe: unpacks the app on first run, starts it, opens an app window.
const sea = require('node:sea');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');

const env = process.env;
const home = env.MULTILLM_HOME || path.join(env.LOCALAPPDATA || os.homedir(), 'MultiLLM');
const port = env.PORT || '3001';
const url = `http://localhost:${port}`;

function fail(error) {
  console.error('\nMultiLLM could not run:', error.message || error);
  console.error('Press Enter to close.');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(1));
}

function openWindow() {
  if (process.platform !== 'win32' || env.MULTILLM_NO_WINDOW) return;
  const edge = [env['ProgramFiles(x86)'], env.ProgramFiles]
    .filter(Boolean)
    .map(dir => path.join(dir, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))
    .find(file => fs.existsSync(file));
  const child = edge
    ? spawn(edge, [`--app=${url}`], { detached: true, stdio: 'ignore' })
    : spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log('Open this address in your browser: ' + url));
  child.unref();
}

async function main() {
  // Unpack the embedded files (again after every update).
  const files = JSON.parse(sea.getAsset('files.json', 'utf8'));
  const app = path.join(home, 'app');
  for (const name of files) {
    const target = path.join(app, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(sea.getAsset(name)));
  }
  const data = path.join(home, 'data');
  fs.mkdirSync(data, { recursive: true });
  const keyFile = path.join(data, 'encryption.key');
  if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, randomBytes(32).toString('hex'));
  env.ENCRYPTION_KEY ||= fs.readFileSync(keyFile, 'utf8').trim();
  env.FREEAPI_DB_PATH ||= path.join(data, 'multillm.db');
  env.CLIENT_DIST = path.join(app, 'client', 'dist');
  env.NODE_ENV = 'production';
  env.HOST ||= '127.0.0.1'; // only this computer can connect
  env.PORT = port;

  const alreadyRunning = await fetch(url + '/api/ping').then(r => r.ok, () => false);
  if (alreadyRunning) return openWindow();

  const entry = path.join(app, 'server', 'dist', 'main.js');
  createRequire(entry)(entry);
  console.log(`\nMultiLLM is starting at ${url}`);
  console.log('Keep this window open. Close it to stop MultiLLM.');
  console.log('Your data is in ' + data + '\n');
  for (let i = 0; i < 60; i++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    if (await fetch(url + '/api/ping').then(r => r.ok, () => false)) return openWindow();
  }
}

process.on('uncaughtException', fail);
main().catch(fail);
