# Étude 3.0, the plan

Nothing in the app has changed on this branch yet. It holds this plan and the positions checked so far.

## To build

1. **Backups.** Save a copy to a file and bring one back, in Settings. `save()` swallows errors, so show a line on the home card when it fails. Check everything in a file before using it: `id`, `res.how` and names go straight into `innerHTML`. Replay each game to be sure its moves are legal.
2. **Saved analysis.** `readOne()` works out a score and best move for every position, then drops them. Keep them as `g.sc` and `g.best`, fill `evals` from them in `load()`, and read the last 30 games instead of 12. Then show how cleanly each game was played, and the trend in Study.
3. **Play it out.** Take a game you were winning and didn't win, and play it on against full strength. Add the endings below. Use the `play` screen with the game's own moves in front, so repetition still counts.
4. **Ideas that come back.** `notes().ideas` marks an idea solved for good. Give ideas the same `n` and `due` cards as slips, and carry over the ones already solved. Only add to the end of the lists in `lessons.js`, since progress is saved by position in the list.
5. **Opening practice.** Learn a line with the squares shown, then again without. Afterwards `book()` steers normal games into openings you've learned. "London System" is in the list three times, so names alone aren't unique.
6. **A clock.** None, 3, 5 or 10 minutes, paused while you're out of the app. Haiku plays fast, and Rubato follows your pace.
7. **Outside games.** Paste a PGN or choose a file, and pick which player is you. Never rated, and never pushes your own games out of the 300 kept.
8. **Pick a side and an opponent.** A page for a new game. Picked opponents aren't rated.

## Traps in the code

- `keep()` writes the moves on screen into `S.cur`. A practice game would overwrite a rated game that's waiting, so check the id first.
- `engine()` sends moves without a FEN, and its fallback ignores one too. Endings need both.
- `mini()` also ignores a FEN.
- `opening()` and `book()` assume the normal starting position.
- `farewell()` treats any loss that isn't a resignation as mate, so running out of time needs its own line.
- New files go in `index.html`, the list in `sw.js` and the README.

## Endings, checked with Stockfish 19

White is you, and moves first.

| Ending | Goal | Position |
| --- | --- | --- |
| Two rooks | Mate | `8/8/8/3k4/8/8/8/R3K2R w - - 0 1` |
| Queen | Mate | `8/8/8/3k4/8/8/8/Q3K3 w - - 0 1` |
| Rook | Mate | `8/8/8/3k4/8/8/8/R3K3 w - - 0 1` |
| Two bishops | Mate | `8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1` |
| King in front of the pawn | Win | `4k3/8/4K3/4P3/8/8/8/8 w - - 0 1` |
| King first, pawn later | Win | `8/8/4k3/8/4K3/8/4P3/8 w - - 0 1` |
| Stop the pawn | Draw | `8/8/8/3pk3/8/3K4/8/8 w - - 0 1` |
| Breakthrough | Win | `7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1` |
| Outside pawn | Win | `8/8/2k2p2/5p1p/P1K2P1P/8/8/8 w - - 0 1` |
| Building a bridge | Win | `3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1` |
| Holding with a rook | Draw | `8/8/8/8/3kp3/R7/7r/4K3 w - - 0 1` |
| Queen against a pawn | Win | `8/8/8/8/8/1K6/3pk3/7Q w - - 0 1` |
| A knight up | Win | `6k1/5ppp/8/8/8/5N2/5PPP/6K1 w - - 0 1` |

## New positions for Ideas

`tools/positions.jsonl` has the ones found so far. `k` is the idea, `f` the position, `line` the moves and `sc` the score, the same as in `lessons.js`. They still need a look by eye, and they lean towards free pieces and danger. The aim is eight more for each idea.

To find more, for 60 seconds:

    cd tools && npm install && node positions.js 1 60

It writes to `out1.jsonl`.
