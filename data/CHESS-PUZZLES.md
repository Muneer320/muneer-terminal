# Offline puzzle collection

Sixteen puzzles were selected from the public Lichess puzzle API on 9 December 2026, across hanging pieces, forks, pins, skewers, defensive and quiet moves, promotion, endgames, trapped pieces, discovered attacks, sacrifices and mating patterns. Each record retains its official puzzle URL, FEN, UCI solution, themes and rating snapshot. Player names and game exports are not bundled.

Lichess publishes its puzzle database under **CC0-1.0**: https://database.lichess.org/#puzzles. Its puzzle-generation process re-analyzes positions with Stockfish NNUE. The documented solver moves are unique best moves, except mate-in-one puzzles may have more than one mating move. The trainer follows those stored solutions and uses chess.js to enforce legal moves; it does not run live analysis or an AI opponent.

These records use the API's already-prepared starting FEN and solver-first solution array. The bulk CSV has a different convention: its first move is the opponent's setup move and must be applied before showing the board. Do not apply that CSV rule to these API records.

Refreshing this collection requires checking all sixteen IDs, the legality of every solution ply, alternating solver/opponent turns, varied non-mating first moves, and source/license retention. The CLI never contacts Lichess at runtime.
