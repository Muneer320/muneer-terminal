import { readFileSync } from 'node:fs';
import { chessPuzzle } from './chess.mjs';

export const profile = JSON.parse(readFileSync(new URL('../data/profile.json', import.meta.url), 'utf8'));
export const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export const aliases = { home: 'card', whoami: 'about', contact: 'links', quit: 'exit', q: 'exit' };
export const helpGroups = {
  'Meet the builder': ['home', 'about', 'story', 'work', 'now'],
  'Open the toolbox': ['projects', 'project <name>', 'stack', 'oss'],
  'Take a detour': ['offscreen', 'rain', 'chess'],
  'Keep in touch': ['links', 'mail', 'package', 'help', 'exit']
};
export const publicCommands = ['card', 'home', 'about', 'whoami', 'story', 'work', 'projects', 'project', 'oss', 'now', 'offscreen', 'rain', 'chess', 'stack', 'links', 'contact', 'mail', 'package', 'help'];

export function query(command = 'card', args = [], context = {}) {
  command = aliases[command] || command;
  switch (command) {
    case 'card': return { name: profile.name, handle: profile.handle, headline: profile.headline, intro: profile.intro, identity: profile.identity, upstream: { mergedPRs: profile.oss.mergedPRs, repositories: profile.oss.repositories, checked: profile.oss.checked }, now: profile.now[0], interests: profile.interests.summary, links: profile.links, snapshot: profile.snapshot };
    case 'about': return { name: profile.name, intro: profile.about, perspectives: profile.perspectives, shipped: profile.shipped, education: profile.education, approach: profile.approach };
    case 'work': return profile.work;
    case 'story': return profile.story;
    case 'projects': return profile.projects;
    case 'project': {
      const found = profile.projects.find(p => p.id === args[0]?.toLowerCase());
      if (!found) throw new Error('Choose a project from "projects". Example: project safedump');
      return found;
    }
    case 'oss': return profile.oss;
    case 'now': return profile.now;
    case 'offscreen': return profile.interests;
    case 'rain': return { caption: 'A window seat. Rain in the background. No particular hurry.' };
    case 'chess': return chessPuzzle(args, context.puzzleId, context.chessState);
    case 'stack': return profile.stack;
    case 'links': return profile.links;
    case 'mail': return { address: profile.links.email.slice('mailto:'.length), url: profile.links.email };
    case 'package': return { name: pkg.name, version: pkg.version, description: pkg.description, license: pkg.license, runtime: pkg.engines.node, dependencies: 'No install-time dependencies; chess.js 1.4.0 bundled (BSD-2-Clause)', author: pkg.author, website: profile.links.website };
    case 'help': return {
      home: 'Back to the identity card',
      about: 'The person behind the prompt',
      story: 'First programs, client work and a longer thread',
      work: 'ParaPixel, contract engineering and campus platforms',
      projects: 'Things built to earn their place',
      'project <name>': 'One project in detail: try project klicky',
      oss: 'Accepted upstream work and dated contribution totals',
      now: 'What I maintain and the Winter of Code role',
      offscreen: 'Books, rain and the rest of the picture',
      rain: 'A quiet ASCII rain sketch',
      chess: 'New random chess puzzle: play legal moves or reveal',
      stack: 'Languages and tools connected to actual work',
      links: 'Portfolio, GitHub, LinkedIn and email',
      mail: 'My email address, ready to copy',
      package: 'Actual CLI package metadata',
      help: 'This command list',
      exit: 'Leave the interactive workbench'
    };
    default: throw new Error(`Unknown command: ${command}. Try help.`);
  }
}
