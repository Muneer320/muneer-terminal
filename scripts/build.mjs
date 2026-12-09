import { mkdir, writeFile, mkdtemp, cp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, query, publicCommands } from '../lib/profile.mjs';
import { render } from '../lib/render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
await mkdir(out, { recursive: true });
// Retire only these generated responses when rebuilding an older checkout.
for (const name of ['systems.txt', 'systems.json']) await rm(path.join(out, name), { force: true });
await mkdir(path.join(root, 'public'), { recursive: true });
await writeFile(path.join(root, 'public', 'card.txt'), render('card'));
for (const command of publicCommands.filter(command => command !== 'project')) {
  const data = query(command);
  await writeFile(path.join(out, `${command}.txt`), render(command, [], { data }));
  await writeFile(path.join(out, `${command}.json`), JSON.stringify(data, null, 2) + '\n');
}
await writeFile(path.join(out, 'profile.json'), JSON.stringify(profile, null, 2) + '\n');
// A clean, curated content export: never copy an existing .git or private checkout.
const work = await mkdtemp(path.join(tmpdir(), 'muneer-public-export-'));
if (!path.resolve(work).startsWith(path.resolve(tmpdir()) + path.sep + 'muneer-public-export-')) throw new Error('Unexpected export path');
const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'pipe', env: { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_'))), GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_CONFIG_NOSYSTEM: '1' } });
try {
await writeFile(path.join(work, 'README.md'), '# Muneer Alam\n\n' + profile.intro + '\n\nThis is a generated profile-content export, not my project Git history.\n\nRun `node bin/muneer320.mjs` to explore the offline workbench.\n');
for (const dir of ['bin', 'lib', 'data']) await cp(path.join(root, dir), path.join(work, dir), { recursive: true });
for (const file of ['package.json', 'LICENSE']) await cp(path.join(root, file), path.join(work, file));
git('init', '-q', '-b', 'main'); git('-c', 'core.autocrlf=input', 'add', '.');
git('-c', 'user.name=Muneer profile export', '-c', 'user.email=profile-export@users.noreply.github.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'Snapshot of public profile content');
git('update-server-info');
// Copy the generated transport objects; source checkouts are never removed.
const head = git('rev-parse', 'HEAD').toString().trim();
const gitOutput = path.resolve(out, 'git');
await mkdir(gitOutput, { recursive: true });
for (const item of ['HEAD', 'info', 'objects', 'refs']) await cp(path.join(work, '.git', item), path.join(out, 'git', item), { recursive: true, force: true });
await writeFile(path.join(out, 'build.json'), JSON.stringify({ profileSnapshot: profile.snapshot, generatedCommit: head }, null, 2) + '\n');
console.log(`Built terminal responses and clean Git export (${head.slice(0, 7)}).`);

} finally {
  await rm(work, { recursive: true, force: true });
}
