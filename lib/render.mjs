import { profile, query, aliases, helpGroups } from './profile.mjs';

export function wrap(text, width) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && line.length + word.length + 1 > width) { lines.push(line); line = ''; }
    let rest = word;
    while (rest.length > width && !line) { lines.push(rest.slice(0, width)); rest = rest.slice(width); }
    line += (line ? ' ' : '') + rest;
  }
  if (line) lines.push(line);
  return lines;
}

// The layout uses single-cell box drawing and ASCII content. Colour never changes
// wrapping, and URLs remain visible/copyable without terminal-specific link support.
export function render(command = 'card', args = [], options = {}) {
  command = aliases[command] || command;
  const data = options.data ?? query(command, args);
  const width = Math.max(20, Math.min(88, options.width || 76));
  const inside = width - 4;
  const tones = { title: '1;38;2;68;147;248', command: '1;38;2;63;185;80', accent: '1;38;2;227;179;65', dim: '38;2;145;152;161', body: '0' };
  const ink = (value, tone = 'body') => options.color ? `\x1b[${tones[tone]}m${value}\x1b[0m` : String(value);
  const visible = s => s.replace(/\x1b\[[0-9;]*m/g, '').length;
  const lines = [];
  let longLink = false;
  const edge = (left, right) => lines.push(ink(left + '─'.repeat(width - 2) + right, 'dim'));
  const row = (s = '') => lines.push(`${ink('│', 'dim')} ${s}${' '.repeat(Math.max(0, inside - visible(s)))} ${ink('│', 'dim')}`);
  const text = (s, tone = 'body') => wrap(s, inside).forEach(part => row(ink(part, tone)));
  const gap = () => row();
  const bullet = s => wrap(s, inside - 2).forEach((part, i) => row(`${i ? '  ' : ink('+ ', 'command')}${part}`));
  const rule = () => edge('├', '┤');
  const kv = (label, value, tone = 'body') => {
    const labelWidth = Math.max(12, label.length);
    if (inside < 44) { text(label.toUpperCase(), 'title'); text(value, tone); }
    else wrap(value, inside - labelWidth - 2).forEach((part, i) => row(`${ink((i ? '' : label).padEnd(labelWidth), 'title')}  ${ink(part, tone)}`));
  };
  const panel = (title, body) => {
    longLink = false;
    edge('╭', '╮'); text(title, 'command'); rule(); body();
    if (longLink) {
      gap(); text('Copy full links from your shell:', 'dim');
      text(`npx muneer320 ${command === 'card' ? 'links' : command}${command === 'project' ? ` ${data.id}` : ''} --json`, 'command');
    }
    edge('╰', '╯'); lines.push('');
  };
  const nav = s => { text(s, 'command'); };
  const url = (label, value) => {
    if (inside >= 44 && value.length <= inside - Math.max(12, label.length) - 2) kv(label, value, 'title');
    else { text(label.toUpperCase(), 'dim'); text(value, 'title'); }
    if (value.length > inside) longLink = true;
  };
  const projectCard = p => {
    text(`${p.name} / ${p.status}`, 'accent');
    text(p.description);
    kv('Built with', p.stack.join(' / '));
    nav(`> project ${p.id}`);
  };

  if (command === 'card') {
    panel('muneer / workbench', () => {
      text(data.name, 'title'); text(`@${data.handle}`, 'dim');
      gap(); text(data.headline, 'accent'); rule();
      for (const [label, value] of Object.entries(data.identity)) kv(label, value);
      kv('Upstream', `${data.upstream.mergedPRs} merged PRs / ${data.upstream.repositories} independent repositories`);
      kv('Counted', data.upstream.checked);
      rule(); url('Portfolio', data.links.website); url('Email', data.links.email.slice(7));
    });
    panel('choose a door', () => {
      kv('Build', 'projects / work', 'command');
      kv('Meet', 'about / story / offscreen', 'command');
      kv('Explore', 'oss / stack / now', 'command');
      kv('Detour', 'rain / chess', 'command');
      kv('Connect', 'links / mail', 'command');
      gap(); text('Interactive: type a command. Tab completes it.', 'dim');
      text('One shot: npx muneer320 project klicky', 'dim');
    });
  } else if (command === 'about') {
    panel('about / the person behind the prompt', () => {
      for (const [label, value] of Object.entries(data.perspectives)) { kv(label, value); gap(); }
      rule(); text('SHIPPED SOFTWARE & DISTRIBUTION', 'title');
      for (const [label, value] of Object.entries(data.shipped)) kv(label, value);
      gap(); nav('> project klicky   > project safedump   > project codelines');
      rule(); text('HOW I WORK', 'title');
      for (const entry of data.approach) { bullet(entry); gap(); }
      rule(); for (const entry of data.education) text(entry);
      gap(); nav('> work   > story   > offscreen');
    });
  } else if (command === 'work') {
    panel('work / from a brief to something people use', () => {
      data.forEach((item, i) => {
        if (i) { gap(); rule(); }
        text(item.name, 'accent'); text(item.role, 'dim'); gap(); text(item.description);
        if (item.areas) { gap(); item.areas.forEach(area => text(`+ ${area}`)); }
        if (item.reach) { gap(); kv('Reach', item.reach); kv('Ownership', item.ownership); }
        if (item.url) { gap(); url('Read more', item.url); }
      });
    });
  } else if (command === 'story') {
    panel('story / a few waypoints', () => {
      data.forEach((item, i) => {
        if (i) { gap(); text('|', 'dim'); }
        text(`+ ${item.when}`, 'command'); text(item.title, 'accent'); text(item.detail);
      });
      gap(); nav('> now   /   the current chapter');
    });
  } else if (command === 'projects') {
    panel('projects / things built to earn their place', () => {
      text('Tools, operational platforms and experiments.', 'dim'); gap();
      data.forEach((p, i) => { if (i) { gap(); rule(); } projectCard(p); });
      rule(); text('Open a card for repository, live links and project details.', 'dim');
    });
  } else if (command === 'project') {
    panel(`projects / ${data.name}`, () => {
      text(data.description, 'accent'); gap();
      kv('Built for', data.purpose); gap();
      kv('Stage', data.status); kv('Built with', data.stack.join(' / '));
      if (data.platforms) kv('Platforms', data.platforms);
      rule(); text('WHAT IT DOES', 'title');
      for (const feature of data.features) { bullet(feature); gap(); }
      rule(); text('UNDER THE HOOD', 'title'); text(data.engineering);
      if (data.scope) { gap(); kv('Scope', data.scope); }
      rule(); text('START HERE', 'title'); text(data.gettingStarted); gap();
      rule(); if (data.repo) url('Repository', data.repo);
      for (const [label, value] of Object.entries(data.links)) url(label, value);
      gap(); nav('> projects   /   back to the shelf');
    });
  } else if (command === 'oss') {
    panel('oss / small fixes, shared foundations', () => {
      text(`${data.mergedPRs} MERGED PRs / ${data.repositories} UPSTREAM REPOSITORIES`, 'accent');
      text(`All-time snapshot / checked ${data.checked}`, 'dim');
      text('Accepted work in independent open-source projects.'); rule();
      for (const item of data.highlights) { kv(`${item.name} (${item.count})`, item.work); gap(); }
      rule(); text('A FEW FIXES', 'title');
      for (const item of data.examples) { text(item.description); url('Merged PR', item.url); gap(); }
      url('More work', profile.links.opensource);
    });
  } else if (command === 'offscreen') {
    panel('offscreen / more than the editor', () => {
      text(data.summary, 'accent'); gap();
      for (const [label, detail] of Object.entries(data.details)) { kv(label, detail); gap(); }
      rule(); nav('> rain   /   a window seat'); nav('> chess  /   just one more move');
    });
  } else if (command === 'rain') {
    panel('rain / a window seat', () => {
      for (let y = 0; y < 10; y++) row(ink(Array.from({ length: inside }, (_, x) => (x * 17 + y * 13) % 29 < 2 ? '/' : (x * 7 + y * 11) % 41 === 0 ? '.' : ' ').join(''), 'title'));
      rule(); text(data.caption, 'accent'); gap(); nav('> offscreen   /   back indoors');
    });
  } else if (command === 'chess') {
    panel('chess / find the best move', () => {
      text(data.position, 'accent'); kv('Puzzle', data.id); kv('Progress', data.progress); gap();
      const compact = inside < 17;
      data.board.forEach((boardRow, i) => row(ink(`${8-i} ${compact ? boardRow.replaceAll(' ', '') : boardRow}`)));
      row(ink(compact ? '  abcdefgh' : '  a b c d e f g h', 'dim'));
      gap(); text('Uppercase: White. Lowercase: Black.', 'dim'); rule(); text(data.prompt, 'command');
      if (data.legalMoves) { gap(); kv(`Legal (${data.legalSide})`, data.legalMoves.length ? data.legalMoves.join(' / ') : 'None'); }
      if (data.line.length) { gap(); kv(data.status === 'revealed' ? 'Solution' : 'Played', data.line.join(' / ')); }
      gap(); text(data.controls, 'dim');
      if (['solved', 'revealed'].includes(data.status)) { gap(); url('Puzzle source', data.source); }
    });
  } else if (command === 'help') {
    panel('help / choose your next door', () => {
      for (const [group, commands] of Object.entries(helpGroups)) {
        text(group.toUpperCase(), 'title');
        for (const cmd of commands) {
          if (inside >= 44) {
            wrap(data[cmd], inside - 18).forEach((part, i) => row(`${ink((i ? '' : cmd).padEnd(16), 'command')}  ${part}`));
          } else { text(cmd, 'command'); text(data[cmd]); gap(); }
        }
        gap();
      }
      rule(); text('Tab to complete / Up to recall / Ctrl+C to leave', 'dim');
      text('Aliases: whoami = about / contact = links / q = exit', 'dim');
      text('One shot: npx muneer320 project klicky', 'accent');
    });
  } else if (command === 'now') {
    panel('now / on the workbench', () => {
      data.forEach((item, i) => { text(`0${i + 1} / ${item}`, 'accent'); gap(); });
      rule(); nav('> project klicky   > project safedump');
    });
  } else if (command === 'mail') {
    panel('mail / say hello', () => {
      url('Email', data.address); gap();
      text('Software, a useful tool, a stubborn bug, or a good book.');
      rule(); url('Compose', data.url);
      text('Copy the address or follow the mailto link in a supported terminal.', 'dim');
    });
  } else {
    panel(`${command} / ${command === 'links' ? 'find me here' : command === 'stack' ? 'tools with a job to do' : 'under the hood'}`, () => {
      for (const [label, value] of Object.entries(data)) { if (command === 'links') url(label, value); else kv(label, Array.isArray(value) ? value.join(' / ') : value); gap(); }
    });
  }
  return `\n${lines.join('\n')}\n`;
}
