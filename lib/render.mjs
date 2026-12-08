import { profile, query } from './profile.mjs';

export function wrap(text, width) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && line.length + word.length + 1 > width) { lines.push(line); line = ''; }
    // Long URLs also fit a narrow terminal without losing any characters.
    let rest = word;
    while (rest.length > width && !line) { lines.push(rest.slice(0, width)); rest = rest.slice(width); }
    line += (line ? ' ' : '') + rest;
  }
  if (line) lines.push(line);
  return lines;
}

export function render(command = 'card', args = [], options = {}) {
  const width = Math.max(20, Math.min(88, options.width || 76));
  const ansi = options.color ? { h: '\x1b[1;36m', d: '\x1b[2m', a: '\x1b[1;33m', r: '\x1b[0m' } : { h: '', d: '', a: '', r: '' };
  const lines = [];
  const line = s => lines.push(...wrap(s, width));
  const title = s => { lines.push(...wrap(s, width).map(part => `${ansi.h}${part}${ansi.r}`), `${ansi.d}${'-'.repeat(Math.min(width, s.length))}${ansi.r}`); };
  const link = (label, url) => { line(`${label}: ${url}`); };
  const data = query(command, args);
  if (command === 'card') {
    title('MUNEER / WORKBENCH');
    line(`${data.name}  @${data.handle}`); line(data.headline); lines.push('');
    line(data.intro); lines.push('');
    line(`IN THE WORKS  ${data.now}`);
    line(`ELSEWHERE   ${data.interests}`); lines.push('');
    link('Work', data.links.website); link('Code', data.links.github);
    line('Explore: projects / oss / about / offscreen / links');
  } else if (command === 'projects') {
    title('BUILT TO DO SOMETHING');
    for (const p of data) { line(`${p.name} [${p.status}]`); line(p.description); line(p.repo); lines.push(''); }
    line('More detail: project <name>');
  } else if (command === 'project') {
    title(data.name); line(data.description); line(`Stage: ${data.status}`); line(`Built with: ${data.stack.join(', ')}`);
    for (const [label, url] of Object.entries(data.links)) link(label, url);
    link('Repository', data.repo);
  } else if (command === 'oss') {
    title('SMALL FIXES. SHARED FOUNDATIONS.');
    line(`${data.mergedPRs} merged PRs / ${data.repositories} upstream repositories`);
    line(`All-time / checked ${data.checked}.`);
    line('Accepted work in independent open-source projects.'); lines.push('');
    for (const item of data.highlights) { line(`${item.name} / ${item.count} merged`); line(item.work); lines.push(''); }
    title('A FEW FIXES');
    for (const item of data.examples) { line(item.description); line(item.url); lines.push(''); }
    link('More accepted work', profile.links.opensource);
  } else if (command === 'offscreen') {
    title('THERE IS MORE THAN THE EDITOR'); line(data.summary); lines.push('');
    for (const [label, detail] of Object.entries(data.details)) { line(`${label}: ${detail}`); }
    lines.push(''); line('Small detours: rain / chess');
  } else if (command === 'rain') {
    title('RAIN ON THE WINDOW');
    const span = Math.min(60, width);
    for (let y = 0; y < 12; y++) lines.push(Array.from({ length: span }, (_, x) => (x * 17 + y * 13) % 29 < 2 ? '/' : (x * 7 + y * 11) % 41 === 0 ? '.' : ' ').join(''));
    line(data.caption);
  } else if (command === 'chess') {
    title('ONE MORE MOVE'); line(data.position); lines.push('');
    data.board.forEach((row, i) => line(`${8-i} ${row}`)); line('  a b c d e f g h');
    lines.push(''); line('Uppercase: White. Lowercase: Black.'); line(data.prompt);
  } else if (command === 'about') {
    title(data.name); data.intro.split(/\n\s*\n/).forEach((paragraph, index) => { if (index) lines.push(''); line(paragraph); }); lines.push('');
    for (const entry of data.education) line(entry);
    lines.push(''); for (const entry of data.approach) line(entry);
  } else if (command === 'help') {
    title('HELP');
    const entries = Object.entries(data);
    if (width >= 52) {
      const columnWidth = Math.max(...entries.map(([label]) => label.length));
      const prefixWidth = 2 + columnWidth + 5;
      lines.push(`  ${'COMMAND'.padEnd(columnWidth)}  |  DESCRIPTION`, `  ${'-'.repeat(width - 2)}`);
      for (const [label, description] of entries) {
        wrap(description, width - prefixWidth).forEach((part, index) => {
          const commandLabel = index === 0 ? `${ansi.a}${label.padEnd(columnWidth)}${ansi.r}` : ' '.repeat(columnWidth);
          lines.push(`  ${commandLabel}${ansi.d}  |  ${ansi.r}${part}`);
        });
      }
    } else {
      for (const [label, description] of entries) {
        lines.push(`  ${ansi.a}${label}${ansi.r}`);
        lines.push(...wrap(description, width - 4).map(part => `    ${part}`), '');
      }
    }
  } else {
    title(command.toUpperCase());
    if (Array.isArray(data)) for (const entry of data) line(entry);
    else for (const [label, value] of Object.entries(data)) line(`${label.padEnd(12)} ${Array.isArray(value) ? value.join(', ') : value}`);
  }
  return `\n${lines.join('\n')}\n\n`;
}
