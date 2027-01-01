// Builds Multillm.exe. Usage (Node 24):
//   node desktop-exe/build.cjs <node.exe of the same version> <output file>
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const [nodeBinary, output] = process.argv.slice(2);
const release = path.join(__dirname, '..', 'release');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sea-'));
const files = ['package.json', 'desktop/package.json', 'server/dist/main.js',
  ...fs.readdirSync(path.join(release, 'client/dist'), { recursive: true })
    .map(f => 'client/dist/' + f.split(path.sep).join('/'))
    .filter(f => fs.statSync(path.join(release, f)).isFile())];
fs.writeFileSync(path.join(tmp, 'files.json'), JSON.stringify(files));
const assets = Object.fromEntries(files.map(f => [f, path.join(release, f)]));
assets['files.json'] = path.join(tmp, 'files.json');
const config = { main: path.join(__dirname, 'launcher.cjs'), output: path.join(tmp, 'app.blob'),
  disableExperimentalSEAWarning: true, useSnapshot: false, useCodeCache: false, assets };
fs.writeFileSync(path.join(tmp, 'sea.json'), JSON.stringify(config));
execFileSync(process.execPath, ['--experimental-sea-config', path.join(tmp, 'sea.json')], { stdio: 'inherit' });
fs.copyFileSync(nodeBinary, output);
execFileSync('npx', ['--yes', 'postject@1.0.0-alpha.6', path.resolve(output), 'NODE_SEA_BLOB', config.output,
  '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'], { stdio: 'inherit', shell: process.platform === 'win32' });
