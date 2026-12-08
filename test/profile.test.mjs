import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { profile } from '../lib/profile.mjs';
import { render } from '../lib/render.mjs';
import { handler } from '../scripts/serve.mjs';

const cli = new URL('../bin/muneer320.mjs', import.meta.url);
const run = (args, env = {}) => spawnSync(process.execPath, [fileURLToPath(cli), ...args], { encoding: 'utf8', timeout: 5000, env: Object.fromEntries(Object.entries({ ...process.env, ...env }).filter(([, value]) => value !== undefined)) });

test('piped default exits, prints the profile and contains no terminal escapes', () => {
  const result = run([]);
  assert.equal(result.status, 0); assert.match(result.stdout, /Muneer Alam/);
  assert.doesNotMatch(result.stdout, /\x1b/);
});
test('machine output is valid JSON and NO_COLOR overrides forced colour', () => {
  assert.equal(JSON.parse(run(['oss', '--json']).stdout).mergedPRs, 107);
  assert.doesNotMatch(run(['--color'], { NO_COLOR: '1' }).stdout, /\x1b/);
  assert.match(run(['--color'], { TERM: 'xterm', NO_COLOR: undefined }).stdout, /\x1b/);
});
test('invalid input fails without blocking or running a shell', () => {
  for (const args of [['unknown'], ['project','missing'], ['--width=NaN'], ['--wat'], ['--json','-i']]) assert.equal(run(args).status, 1);
});
test('all content fits narrow and wide plain terminals without truncation', () => {
  for (const width of [20, 40, 76]) for (const command of ['card','about','projects','oss','now','offscreen','rain','chess','links','stack','package','help']) {
    const output = render(command, [], { width });
    for (const line of output.split('\n')) assert.ok(line.length <= width, `${command} at ${width}: ${line}`);
  }
});
test('OSS counts reconcile to distinct public accepted PR records', () => {
  assert.equal(new Set(profile.oss.acceptedWork.map(p => p.url)).size, profile.oss.mergedPRs);
  assert.equal(new Set(profile.oss.acceptedWork.map(p => p.repository)).size, profile.oss.repositories);
  assert.equal(profile.projects.length, new Set(profile.projects.map(p => p.id)).size);
  for (const item of profile.oss.highlights) {
    const owners = { Gookit: 'gookit', Chroma: 'alecthomas/chroma', Microsoft: 'microsoft', Google: 'google', NVIDIA: 'NVIDIA', Apache: 'apache', OpenSSF: 'ossf' };
    const key = owners[item.name].toLowerCase();
    assert.equal(profile.oss.acceptedWork.filter(p => p.repository.toLowerCase() === key || p.repository.toLowerCase().startsWith(key+'/')).length, item.count, item.name);
  }
});
test('HTTP serves genuine text and JSON, rejects writes and private paths', async t => {
  const server = createServer(handler()).listen(0, '127.0.0.1');
  await once(server, 'listening'); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(base, { headers: { 'User-Agent': 'curl/8' } });
  assert.match(response.headers.get('content-type'), /^text\/plain/); assert.match(await response.text(), /Muneer Alam/);
  assert.equal((await (await fetch(base+'/oss?format=json')).json()).repositories, 40);
  assert.equal((await fetch(base+'/profile.json')).status, 200);
  assert.equal((await fetch(base+'/project/safedump')).status, 200);
  for (const suffix of ['/git/config','/.env','/git/../package.json','/nope']) assert.equal((await fetch(base+suffix)).status, 404);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  assert.equal((await fetch(base+'/?width=999999999')).status, 400);
  assert.equal((await fetch(base, { method: 'HEAD' })).status, 200);
});
