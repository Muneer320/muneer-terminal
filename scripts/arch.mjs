import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
const recipe = source => `# Maintainer: Muneer Alam <muneer.alam320@gmail.com>
pkgname=muneer320
pkgver=${pkg.version}
pkgrel=1
pkgdesc="Muneer Alam's terminal workbench: software, open source and life outside the editor"
arch=('any')
url='https://muneer320.tech'
license=('MIT')
depends=('nodejs>=22')
source=("${source}")
sha256sums=('${hash}')

package() {
  install -Dm755 "$srcdir/package/bin/muneer320.mjs" "$pkgdir/usr/lib/muneer320/bin/muneer320.mjs"
  # npm normalizes executable shebangs; makepkg must do that explicitly.
  sed -i '1s/\\r$//' "$pkgdir/usr/lib/muneer320/bin/muneer320.mjs"
  for file in profile.mjs render.mjs; do
    install -Dm644 "$srcdir/package/lib/$file" "$pkgdir/usr/lib/muneer320/lib/$file"
  done
  install -Dm644 "$srcdir/package/data/profile.json" "$pkgdir/usr/lib/muneer320/data/profile.json"
  install -Dm644 "$srcdir/package/package.json" "$pkgdir/usr/lib/muneer320/package.json"
  install -Dm644 "$srcdir/package/LICENSE" "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
  install -Dm644 "$srcdir/package/README.md" "$pkgdir/usr/share/doc/$pkgname/README.md"
  install -d "$pkgdir/usr/bin"
  ln -s /usr/lib/muneer320/bin/muneer320.mjs "$pkgdir/usr/bin/muneer320"
}
`;
await writeFile(path.join(out, 'PKGBUILD'), recipe(packed.filename));
await writeFile(path.join(out, 'PKGBUILD.aur-draft'), recipe(`${packed.filename}::https://registry.npmjs.org/${pkg.name}/-/${packed.filename}`));
await writeFile(path.join(out, 'SHA256SUMS'), `${hash}  ${packed.filename}\n`);
console.log(`Packed ${packed.filename}; wrote local PKGBUILD and a separate unpublished AUR recipe.`);
