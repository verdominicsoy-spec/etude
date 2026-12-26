importScripts('rules.js');
// Asked with the moves so far, answers with a move and a score for whoever is to play
onmessage = ({ data: q }) => { const P = new Pos(q.fen); for (const m of q.moves) P.make(m); const t = q.elo === undefined ? think(P, q.ms) : q.bend === undefined ? reply(P, q.elo) : rubato(P, q.elo, q.bend); postMessage({ id: q.id, bend: t.bend, at: t.at, lead: t.lead, move: t.move, score: P.side ? -t.score : t.score }) };
