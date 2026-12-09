import { readFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { Chess } from './vendor/chess.js';

export const puzzles = JSON.parse(readFileSync(new URL('../data/chess-puzzles.json', import.meta.url), 'utf8'));
export const puzzleGame = puzzle => new Chess(puzzle.fen);
const uci = move => move.from + move.to + (move.promotion || '');
const play = (game, input) => {
  const coordinate = /^([a-h][1-8])[-]?([a-h][1-8])([qrbn])?$/i.exec(input);
  return game.move(coordinate ? { from: coordinate[1].toLowerCase(), to: coordinate[2].toLowerCase(), promotion: coordinate[3]?.toLowerCase() || 'q' } : input);
};

export function chessPuzzle(args = [], currentId, previous) {
  const rest = [...args];
  const explicit = puzzles.find(p => p.id === rest[0]);
  if (explicit) rest.shift();
  const action = rest.length === 1 ? rest[0].toLowerCase() : '';
  const fresh = ['new', 'next'].includes(action);
  const candidates = puzzles.filter(p => !fresh || p.id !== currentId);
  const puzzle = explicit || (!fresh && puzzles.find(p => p.id === currentId)) || candidates[randomInt(candidates.length)];
  const old = !explicit && !fresh && previous?.id === puzzle.id ? previous : null;
  const reset = fresh || ['reset', 'undo'].includes(action);
  let userMoves = [...(old?.userMoves || [])];
  if (fresh || action === 'reset') userMoves = [];
  if (action === 'undo') userMoves.pop();
  let game = puzzleGame(puzzle);
  const initialFen = game.fen();
  const turn = game.turn() === 'w' ? 'White' : 'Black';
  let step = 0;
  // Rebuild only accepted moves and their stored opponent replies.
  const accept = input => {
    const move = play(game, input);
    const alternateMate = step === puzzle.solution.length - 1 && game.isCheckmate();
    if (uci(move) !== puzzle.solution[step] && !alternateMate) { game.undo(); return null; }
    step++;
    if (step < puzzle.solution.length) { play(game, puzzle.solution[step]); step++; }
    return uci(move);
  };
  for (const move of userMoves) {
    if (!accept(move)) throw new Error('Invalid puzzle session. Use chess to start another puzzle.');
  }
  let status = step === puzzle.solution.length ? 'solved' : step ? 'continue' : 'playing';
  let prompt = step ? 'Find your next best move in the continuation.' : `Find the best move for ${turn}.`;
  const reveal = ['answer', 'reveal'].includes(action);
  const controls = ['new', 'next', 'reset', 'undo', 'moves', 'answer', 'reveal'];
  if (reveal || action === 'moves' && old?.status === 'revealed') {
    game = puzzleGame(puzzle); step = 0;
    while (step < puzzle.solution.length) { play(game, puzzle.solution[step]); step++; }
    status = 'revealed'; prompt = 'Solution revealed. The line includes the opponent\'s replies.';
  } else if (!controls.includes(action)) {
    for (const input of rest) {
      if (step === puzzle.solution.length) break;
      try {
        const accepted = accept(input);
        if (!accepted) { status = 'try-again'; prompt = 'Legal move, but not the puzzle\'s best line. Position kept; try another move.'; break; }
        userMoves.push(accepted);
        status = step === puzzle.solution.length ? 'solved' : 'continue';
        prompt = status === 'solved' ? 'Solved. You found the best line.' : 'Correct. The opponent has replied; find your next best move.';
      } catch { status = 'illegal'; prompt = 'That move is not legal in this position. Use algebraic notation or coordinates such as e2e4.'; break; }
    }
  }
  if (action === 'moves' && old && !reset) { status = old.status; prompt = old.prompt; }
  if (status === 'solved') prompt = 'Solved. You found the best line.';
  const finished = ['solved', 'revealed'].includes(status);
  return {
    id: puzzle.id, title: puzzle.title, goal: 'Find the best move', turn, status,
    position: `${puzzle.title} / ${finished ? status === 'solved' ? 'Solved' : 'Solution shown' : turn + ' to move'}`,
    board: game.board().map(rank => rank.map(p => p ? p.color === 'w' ? p.type.toUpperCase() : p.type : '.').join(' ')),
    initialFen, fen: game.fen(), userMoves, line: game.history(),
    progress: status === 'revealed' ? `${userMoves.length} accepted / solution shown` : `${userMoves.length} / ${Math.ceil(puzzle.solution.length / 2)} moves`,
    source: puzzle.source, rating: puzzle.rating,
    ...(action === 'moves' ? { legalMoves: game.moves(), legalSide: game.turn() === 'w' ? 'White' : 'Black' } : {}),
    prompt,
    controls: 'Enter your move / answer / reset / undo / moves / new / back. Opponent replies are automatic. Type chess for a different random puzzle. One shot: chess <id> <your moves|answer>.'
  };
}
