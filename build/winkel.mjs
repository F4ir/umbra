// Makes everything for the store in the folder winkel: the package, the readable source and the pictures. node build/winkel.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), W = path.join(root, 'winkel'), tar = path.join(process.env.SystemRoot, 'System32/tar.exe'), ext = path.join(root, 'out/umbra-chrome');
fs.mkdirSync(W, { recursive: true });
const zip = (name, cwd, args) => { const z = path.join(W, name); fs.rmSync(z, { force: true }); execFileSync(tar, ['-a', '-c', '-f', z, ...args], { cwd }); console.log(name, (fs.statSync(z).size / 1e6).toFixed(1) + ' MB'); };
// The browser makes _metadata itself, a store refuses it.
zip('umbra-pakket.zip', ext, fs.readdirSync(ext).filter(f => f !== '_metadata'));
zip('umbra-broncode.zip', root, ['--exclude=build/node_modules', '--exclude=build/lists', '--exclude=build/auto.*', '--exclude=build/*.tgz', '--exclude=build/vendor/*.tgz', 'ext', 'build', 'README.md']);
// One zip to give to friends: a folder Umbra and a short explanation.
const tmp = fs.mkdtempSync(path.join(root, 'out/.vrienden-')), out = path.join(root, 'out/Umbra-voor-vrienden.zip');
fs.cpSync(ext, path.join(tmp, 'Umbra'), { recursive: true, filter: f => path.basename(f) !== '_metadata' });
fs.copyFileSync(path.join(root, 'build/vrienden.txt'), path.join(tmp, 'LEES MIJ.txt')); fs.rmSync(out, { force: true });
execFileSync(tar, ['-a', '-c', '-f', out, 'LEES MIJ.txt', 'Umbra'], { cwd: tmp }); fs.rmSync(tmp, { recursive: true, force: true });
console.log(path.basename(out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
