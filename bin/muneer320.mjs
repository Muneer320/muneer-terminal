#!/usr/bin/env node
import { createInterface } from 'node:readline/promises';
import { stdin, stdout, stderr } from 'node:process';
import { query, pkg, profile, publicCommands } from '../lib/profile.mjs';
import { render } from '../lib/render.mjs';
import { puzzles } from '../lib/chess.mjs';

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
const output = (cmd, rest = [], context = {}) => {
  const data = query(cmd, rest, context);
  stdout.write(machine ? `${JSON.stringify(data, null, 2)}\n` : render(cmd, rest, { width, color, data }));
  return data;
};
try {
  const initial = output(command, positional.slice(1));
  interactive ||= ['card', 'chess'].includes(command) && Boolean(stdin.isTTY && stdout.isTTY) && !machine && !forceStatic;
  if (interactive && stdin.isTTY && stdout.isTTY) {
    const choices = [...publicCommands, 'exit', ...profile.projects.map(p => `project ${p.id}`), ...puzzles.map(p => `chess ${p.id}`)];
    let chessMode = command === 'chess';
    const completer = input => [(chessMode ? [...choices, 'back', 'answer', 'reset', 'moves', 'new'] : choices).filter(choice => choice.startsWith(input)), input];
    const rl = createInterface({ input: stdin, output: stdout, completer });
    let chessData = chessMode ? initial : null;
    const playChess = (rest, fresh = false) => {
      const action = rest.join(' ').toLowerCase();
      const control = ['reset', 'undo', 'answer', 'reveal', 'moves', 'new', 'next'].includes(action) || puzzles.some(p => p.id === rest[0]);
      if (['solved', 'revealed'].includes(chessData?.status) && action && !control && !fresh) {
        stdout.write('This puzzle is finished. Type new for another, reset to replay, or back for the workbench.\n');
        return;
      }
      chessData = output('chess', fresh ? ['new'] : rest, { puzzleId: chessData?.id, chessState: chessData });
    };
    rl.on('SIGINT', () => rl.close());
    try {
      while (!rl.closed) {
        let input;
        const prompt = chessMode ? `chess / ${['solved', 'revealed'].includes(chessData.status) ? chessData.status : chessData.turn.toLowerCase()} > ` : 'muneer ~ > ';
        try { input = await rl.question(color ? `\x1b[1;32m${prompt}\x1b[0m` : prompt); } catch { break; }
        const words = input.trim().split(/\s+/);
        if (!words[0]) continue;
        if (['exit', 'quit', 'q'].includes(words[0])) break;
        try {
          if (chessMode && words[0] === 'back') { chessMode = false; output('card'); }
          else if (words[0] === 'chess') { chessMode = true; playChess(words.slice(1), words.length === 1); }
          else if (chessMode && !publicCommands.includes(words[0])) playChess(words);
          else { chessMode = false; output(words[0], words.slice(1)); }
        } catch (error) { stderr.write(`${error.message}\n`); }
      }
    } finally { rl.close(); }
    stdout.write('Back to whatever you are building. See you around.\n');
  }
} catch (error) { stderr.write(`${error.message}\n`); process.exitCode = 1; }
stdout.on('error', error => { if (error.code === 'EPIPE') process.exit(0); else throw error; });
