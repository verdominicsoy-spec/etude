importScripts('rules.js');
// Asked with the moves so far, answers with a move and a score for whoever is to play
onmessage = ({ data: q }) => { const P = new Pos(); for (const m of q.moves) P.make(m); const t = q.elo === undefined ? think(P, q.ms) : reply(P, q.elo); postMessage({ id: q.id, move: t.move, score: P.side ? -t.score : t.score }) };
