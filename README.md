# Étude

Chess against one opponent that keeps up with you. Win and it gets harder, lose and it eases off, even in the middle of a game.

## [▶ Play it here](https://verdominicsoy-spec.github.io/etude/)

On an iPhone, open that in Safari, tap Share, then Add to Home Screen. It gets its own icon, plays full screen and works offline.

| File | What's in it |
| --- | --- |
| `rules.js` | The rules of chess and the engine |
| `worker.js` | Runs the engine off the main thread |
| `openings.js` | Opening names, which the opponent also plays from |
| `news.js` | The version and what changed. Add an entry at the top for each release |
| `voices.js` | Who your opponents are |
| `study.js` | Study: your own slips, given back to you |
| `teach.js` | Works out why a move is good or bad |
| `lessons.js` | Positions for each idea, checked with Stockfish |
| `talk.js` | What your opponent says, and when |
| `haptics.js` | Taps you can feel |
| `wash.js` | The marbled paper behind everything |
| `app.js`, `style.css` | Everything you see |
| `sw.js` | Keeps it working offline. A file the app loads has to be on its list |
| `test/` | Tests, not part of the app. Run them with `node --test` before a release |
