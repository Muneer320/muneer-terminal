import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pkg } from '../lib/profile.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
await mkdir(out, { recursive: true });
const npmArgs = ['pack', '--json', '--pack-destination', 'dist'];
const npmCommand = process.platform === 'win32' ? process.execPath : 'npm';
if (process.platform === 'win32') npmArgs.unshift(process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'));
const report = JSON.parse(execFileSync(npmCommand, npmArgs, { cwd: root, encoding: 'utf8' }));
const packed = Array.isArray(report) ? report[0] : report[pkg.name];
const hash = createHash('sha256').update(await readFile(path.join(out, packed.filename))).digest('hex');
const recipe = (source, checksum = hash) => `# Maintainer: Muneer Alam <muneer.alam320@gmail.com>
pkgname=muneer320
pkgver=${pkg.version}
pkgrel=1
pkgdesc="Muneer Alam's terminal workbench: software, open source and life outside the editor"
arch=('any')
url='https://muneer320.tech'
license=('MIT' 'BSD-2-Clause' 'CC0-1.0')
depends=('nodejs>=22')
source=("${source}")
sha256sums=('${checksum}')

package() {
  install -Dm755 "$srcdir/package/bin/muneer320.mjs" "$pkgdir/usr/lib/muneer320/bin/muneer320.mjs"
  # npm normalizes executable shebangs; makepkg must do that explicitly.
  sed -i '1s/\\r$//' "$pkgdir/usr/lib/muneer320/bin/muneer320.mjs"
  for file in profile.mjs render.mjs chess.mjs; do
    install -Dm644 "$srcdir/package/lib/$file" "$pkgdir/usr/lib/muneer320/lib/$file"
  done
  install -Dm644 "$srcdir/package/lib/vendor/chess.js" "$pkgdir/usr/lib/muneer320/lib/vendor/chess.js"
  install -Dm644 "$srcdir/package/lib/vendor/LICENSE.chess.js" "$pkgdir/usr/share/licenses/$pkgname/chess.js"
  install -Dm644 "$srcdir/package/data/chess-puzzles.json" "$pkgdir/usr/lib/muneer320/data/chess-puzzles.json"
  install -Dm644 "$srcdir/package/data/profile.json" "$pkgdir/usr/lib/muneer320/data/profile.json"
  install -Dm644 "$srcdir/package/package.json" "$pkgdir/usr/lib/muneer320/package.json"
  install -Dm644 "$srcdir/package/LICENSE" "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
  install -Dm644 "$srcdir/package/README.md" "$pkgdir/usr/share/doc/$pkgname/README.md"
  install -Dm644 "$srcdir/package/data/CHESS-PUZZLES.md" "$pkgdir/usr/share/doc/$pkgname/CHESS-PUZZLES.md"
  install -d "$pkgdir/usr/bin"
  ln -s /usr/lib/muneer320/bin/muneer320.mjs "$pkgdir/usr/bin/muneer320"
}
`;
await writeFile(path.join(out, 'PKGBUILD'), recipe(packed.filename));
// A published network source must use the registry bytes, not a local repack.
const registryArchive = `https://registry.npmjs.org/${pkg.name}/-/${packed.filename}`;
const draft = path.join(out, 'PKGBUILD.aur-draft');
try {
  const response = await fetch(registryArchive, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Registry archive returned ${response.status}`);
  const registryHash = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
  await writeFile(draft, recipe(`${pkg.name}-${pkg.version}-registry.tgz::${registryArchive}`, registryHash));
} catch {
  await rm(draft, { force: true });
  console.log('Network recipe skipped: the published archive could not be verified.');
}
await writeFile(path.join(out, 'SHA256SUMS'), `${hash}  ${packed.filename}\n`);
console.log(`Packed ${packed.filename}; wrote the local PKGBUILD; network recipe requires verified registry bytes.`);
