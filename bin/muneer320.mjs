#!/usr/bin/env node
import { createInterface } from 'node:readline/promises';
import { stdin, stdout, stderr } from 'node:process';
import { query, pkg, profile, publicCommands } from '../lib/profile.mjs';
import { render } from '../lib/render.mjs';

// The card makes no network requests, scans no machine information and opens no apps.
const args = process.argv.slice(2);
const has = flag => args.includes(flag);
let interactive = has('--interactive') || has('-i');
const machine = has('--json');
const forceStatic = has('--static');
const widthArg = args.find(x => x.startsWith('--width='));
const width = widthArg ? Number(widthArg.slice(8)) : stdout.columns || 76;
const known = new Set(['--json', '--static', '--interactive', '-i', '--color', '--no-color', '--version', '-v', '--help', '-h']);
for (const arg of args) if (arg.startsWith('-') && !known.has(arg) && !arg.startsWith('--width=')) {
  stderr.write(`Unknown option: ${arg}\n`); process.exit(1);
}
if (!Number.isInteger(width) || width < 20 || width > 240) { stderr.write('Width must be an integer from 20 to 240.\n'); process.exit(1); }
const color = !has('--no-color') && !('NO_COLOR' in process.env) && process.env.TERM !== 'dumb' && (has('--color') || Boolean(stdout.isTTY));
const positional = args.filter(x => !x.startsWith('-'));
const command = has('--help') || has('-h') ? 'help' : positional[0] || 'card';
if (has('--version') || has('-v')) { stdout.write(`${pkg.version}\n`); process.exit(0); }
if (machine && interactive) { stderr.write('--json and --interactive cannot be combined.\n'); process.exit(1); }
const output = (cmd, rest = []) => stdout.write(machine ? `${JSON.stringify(query(cmd, rest), null, 2)}\n` : render(cmd, rest, { width, color }));
try {
  output(command, positional.slice(1));
  interactive ||= command === 'card' && Boolean(stdin.isTTY && stdout.isTTY) && !machine && !forceStatic;
  if (interactive && stdin.isTTY && stdout.isTTY) {
    const choices = [...publicCommands, 'exit', ...profile.projects.map(p => `project ${p.id}`)];
    const completer = input => [choices.filter(choice => choice.startsWith(input)), input];
    const rl = createInterface({ input: stdin, output: stdout, completer });
    rl.on('SIGINT', () => rl.close());
    try {
      while (!rl.closed) {
        let input;
        try { input = await rl.question(color ? '\x1b[1;32mmuneer ~ >\x1b[0m ' : 'muneer ~ > '); } catch { break; }
        const words = input.trim().split(/\s+/);
        if (!words[0]) continue;
        if (['exit', 'quit', 'q'].includes(words[0])) break;
        try { output(words[0], words.slice(1)); } catch (error) { stderr.write(`${error.message}\n`); }
      }
    } finally { rl.close(); }
    stdout.write('Back to whatever you are building. See you around.\n');
  }
} catch (error) { stderr.write(`${error.message}\n`); process.exitCode = 1; }
stdout.on('error', error => { if (error.code === 'EPIPE') process.exit(0); else throw error; });
