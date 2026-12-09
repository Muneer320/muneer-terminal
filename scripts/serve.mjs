import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, query, publicCommands } from '../lib/profile.mjs';
import { render } from '../lib/render.mjs';
import { puzzles } from '../lib/chess.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const commands = new Set(publicCommands);
export function handler() {
  return async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      const gitPath = pathname.startsWith('/git/') ? pathname.slice(5) : pathname.slice(1);
      // Only the four public Git protocol surfaces are exposed, never config/hooks/logs.
      if (/^(HEAD|info\/refs|objects\/info\/packs|objects\/[a-f0-9]{2}\/[a-f0-9]{38}|objects\/pack\/pack-[a-f0-9]{40}\.(pack|idx)|refs\/heads\/[a-zA-Z0-9._-]+)$/.test(gitPath)) {
        const data = await readFile(path.join(root, 'dist/git', gitPath));
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : data); return;
      }
      let content;
      let randomChess = false;
      let type = 'text/plain; charset=utf-8';
      if (pathname === '/profile.json') { content = JSON.stringify(profile, null, 2) + '\n'; type = 'application/json; charset=utf-8'; }
      else {
        const [part = 'card', arg] = pathname.slice(1).split('/');
        const command = part || 'card';
        if (!commands.has(command)) { res.writeHead(404); res.end('Not found. Try /help\n'); return; }
        if (command === 'chess') {
          const explicit = puzzles.some(p => p.id === arg);
          const control = ['answer', 'reveal', 'reset', 'moves', 'new', 'next'].includes(arg);
          if (arg && !explicit && !control) { res.writeHead(404); res.end('Unknown puzzle ID. Try /chess\n'); return; }
          randomChess = !explicit;
        }
        const width = Number(url.searchParams.get('width') || 76);
        if (!Number.isInteger(width) || width < 20 || width > 240) throw new Error('Width must be from 20 to 240.');
        const args = command === 'chess' ? [arg, ...url.searchParams.getAll('move')].filter(Boolean) : arg ? [arg] : [];
        if (url.searchParams.get('format') === 'json') { content = JSON.stringify(query(command, args), null, 2) + '\n'; type = 'application/json; charset=utf-8'; }
        else content = render(command, args, { width, color: url.searchParams.get('color') === 'always' });
      }
      res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': randomChess ? 'no-store' : 'public, max-age=300' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(error.code === 'ENOENT' ? 'Not found. Run npm run build to generate the Git export.\n' : 'Invalid request.\n');
    }
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8770);
  const server = createServer(handler());
  server.listen(port, '127.0.0.1', () => console.log(`Terminal preview: http://127.0.0.1:${port}`));
}
