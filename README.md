# Muneer / Workbench

**Software for people. Infrastructure for life.**

A few doors into my world: software products, ParaPixel client work, packaged software, developer tools, open source, books, rain and a move on the chessboard.

A framed, colour-coded terminal portfolio: an identity card, a project shelf, a personal timeline, client-work and shipped-software panels, and a few offscreen detours. It adapts to narrow terminals and keeps the same structure without colour.

The same curated profile powers an offline Node CLI, text/JSON HTTP responses, a clonable Git content export and an Arch package. No install-time dependencies, telemetry, remote joke APIs, machine scans or install hooks. The BSD-2-Clause chess.js rules library is bundled with its license.

## Explore locally

Requires Node.js 22 or newer. Git is required only to build the Git export.

```sh
node bin/muneer320.mjs
node bin/muneer320.mjs projects
node bin/muneer320.mjs work
node bin/muneer320.mjs story
node bin/muneer320.mjs project safedump
node bin/muneer320.mjs oss
node bin/muneer320.mjs offscreen
node bin/muneer320.mjs rain
node bin/muneer320.mjs chess
node bin/muneer320.mjs --help
```

In a terminal, the default card opens an interactive prompt. Tab completes commands and project names; Up recalls earlier commands. `home` returns to the card, `help` shows the grouped command map, and `exit` or Ctrl+C leaves. `links` shows public URLs and `mail` displays the email address and mailto link. Links use the full panel width before wrapping; in very narrow terminals, add `--json` for unwrapped, copyable addresses. Click support depends on your terminal.

Use `--static` for a single card, `--json` for structured output, `--width=40` for narrow output, and `--no-color` or `NO_COLOR=1` for plain text. Piped output exits immediately. Interactive commands read profile data; they do not execute shell commands or launch apps. Aliases: `whoami` for `about`, `contact` for `links`, and `q` for `exit`.

Individual project cards cover purpose, features, implementation, maturity, getting started and direct links. About distinguishes shipped desktop/npm/PyPI software from the languages and prototypes in the wider portfolio.

Two small detours make this a personal corner rather than only a resume: an ASCII rain sketch and **sixteen bundled best-move chess puzzles**, including quiet moves, material wins, defence, promotion, endgames and mating ideas. Both work offline.

`chess` opens a random puzzle and enters chess mode; entering it again picks a different puzzle. Play SAN moves or coordinates such as `e2e4`. The bundled chess.js 1.4.0 rules engine checks legality. The trainer follows verified Lichess solution lines and plays the opponent's replies automatically. A check or checkmate is not required for success. Illegal or off-line attempts keep your current position.

`answer` reveals the full line and updates the board, `reset` replays the same puzzle, `undo` rolls back your last accepted move and reply, `moves` lists legal moves without resetting progress, `new` chooses another puzzle, and `back` returns to the workbench. This is a puzzle trainer, with no AI opponent or live network analysis.

For a repeatable one-shot example: `npx muneer320 chess fqDpQ Nxd7 Qxe2 --static`. Use `chess fqDpQ answer` to reveal that puzzle. HTTP clients can use `/chess/fqDpQ?move=Nxd7&move=Qxe2&format=json`. The displayed puzzle ID lets you return to a position.

The puzzle collection comes from Lichess's CC0 database. Its sources, snapshot and API/CSV conventions are documented in `data/CHESS-PUZZLES.md`; each puzzle retains its official link.

## npm / npx

```sh
npx muneer320
npx muneer320 about
npx muneer320 work
npx muneer320 project klicky
npx muneer320 mail
npx muneer320 offscreen
npx muneer320 oss
```

No setup for the first visit. Once installed, the workbench works offline.

The actual package can be built and run locally:

```sh
node scripts/arch.mjs
npx --yes --offline --package ./dist/muneer320-0.3.0.tgz -- muneer320 --static
```

The packed npm distribution includes only the CLI, renderer, public data, package metadata, README and license. It works offline after installation.

## curl / Git

```sh
curl -fsSL https://muneer320.tech
git clone https://muneer320.tech
cd muneer320.tech
npm start
```

The main domain serves the website in browsers, a text card to terminal clients, and a generated developer portrait to Git. This repository maintains the executable npm card and its compatible standalone service.

For local development:

```sh
npm run build
npm run serve
# From another terminal:
curl http://127.0.0.1:8770
curl http://127.0.0.1:8770/offscreen
curl http://127.0.0.1:8770/oss
curl 'http://127.0.0.1:8770/projects?format=json'
git clone http://127.0.0.1:8770 muneer-profile
node muneer-profile/bin/muneer320.mjs --static
```

The server binds to loopback by default. Text is plain UTF-8, with optional `?color=always` and `?width=40`. `/profile.json` returns the shared public data. The Git endpoint uses static dumb HTTP and a clean generated content export with one snapshot commit, explicitly separate from actual project history. Only public Git object/ref paths are served; no working checkout, credentials, hooks or repository config are exposed. The export is also available at `/git`.

`api/index.mjs` and `vercel.json` host the standalone curl/Git service. It is separate from my portfolio website.

## Arch Linux / pacman / yay

```sh
node scripts/arch.mjs
cd dist
makepkg -s
sudo pacman -U ./muneer320-0.3.0-1-any.pkg.tar.zst
pacman -Qi muneer320
muneer320
```

The generated PKGBUILD uses the real npm archive SHA-256. It installs the CLI under `/usr/lib/muneer320` and a launcher in `/usr/bin`; `pacman -Qi` shows actual package metadata. `yay -U` can install the same local package. AUR publication is on hold; `yay -S muneer320` is not available. `pacman -S muneer320` would require a configured package repository, not merely an AUR entry. No custom package repository is configured on your machine.

`dist/PKGBUILD.aur-draft` is a separate publication draft pointing to the intended npm release. Publish the npm source first, verify its digest, then generate `.SRCINFO` with `makepkg --printsrcinfo` and review the AUR submission.

## Data and maintenance

Edit `data/profile.json`, then rebuild. This is a dated public snapshot, not a live activity tracker. The all-time open-source total covers a reviewed selection of independent public upstream repositories; the dataset includes every counted merged PR URL. Personal, agency, college, hackathon-team and promotional work is excluded. These contributions do not imply employment by the upstream organizations.

Project stages distinguish released tools, web apps, local demos and prototypes. The contact section contains public professional links. Only curated public profile data is packaged; private contact details and raw personal records are excluded.

```sh
npm test
npm run build
node scripts/arch.mjs
```

## Inspiration

Shwetank Gupta's [terminal card](https://github.com/shwetankg07/npx-card) and [domain portfolio](https://github.com/shwetankg07/shwetank.is-a.dev) inspired the multi-protocol entry points. This implementation, data, wording and terminal design are original. It does not reproduce his personal information or playful fictional package dependencies.

The portfolio code is MIT-licensed. Bundled chess.js retains its BSD-2-Clause license in `lib/vendor/LICENSE.chess.js`; its pinned version and update procedure are in `lib/vendor/README.md`. Source: [Muneer320/muneer-terminal](https://github.com/Muneer320/muneer-terminal). The npm package and curl/Git service share the same curated public data. AUR publication is deferred.
