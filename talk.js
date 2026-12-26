'use strict';
// What your opponent says. Now and then, about something that just happened, and never the same thing twice until it has run out of other things.
// {p} the piece, {to} its square, {t} what it took, {o} the opening, {n} the move number
const LINES = {
  // hello
  first: ['Nice to meet you. Your move.', 'New board. I like it already.', 'Take your time. I’ll learn how you play.'],
  hello: ['Good to see you.', 'Ready when you are.', 'There you are.', 'Let’s make something of this.', 'Fresh paper. Let’s mark it.', 'I’ve been looking forward to this.', 'Again? Good.', 'Go on, surprise me.', 'Sixty-four squares. Pick one.', 'I’ll try to be good company.', 'All thirty-two present. Shall we?', 'No rush. I’m not going anywhere.', 'What’s it going to be today?', 'Let’s see where this one goes.'],
  rematch: ['I’ve thought about that last one.', 'You got me last time.', 'Round two. I took notes.', 'I’d like that one back, please.', 'You won. I’ve almost forgiven you.', 'New game, same grudge.', 'Last time was yours. This one’s open.', 'I know what I did wrong. I think.'],
  again: ['Shake it off. New game.', 'Last one was closer than it felt.', 'Clean slate.', 'That’s behind us now.', 'You’ll want that one back, I expect.', 'Different game, different story.', 'I like that you came back.', 'Everyone loses to someone. Again?'],
  level: ['We settle it now, then.', 'A draw leaves things unfinished.', 'Half a point each. Not today.', 'Someone should win this one.'],
  streak: ['Someone’s in form.', 'You’re on a run. I’ve noticed.', 'I’m going to have to try harder.', 'Winning again? We’ll see.', 'You’re making this a habit.', 'I hear you’re hard to beat lately.'],
  away: ['It’s been a while. I kept your seat.', 'You came back. Good.', 'Dusty pieces. Let’s wake them up.', 'I’ve been practising. Have you?', 'Long time. Remember how knights go?', 'The board missed you.'],
  late: ['Late one? Me too.', 'Quiet hour. Good for chess.', 'One more before bed, is it?', 'Nobody plays well at this hour. Perfect.', 'The best mistakes happen at night.', 'Shouldn’t you be asleep?'],
  early: ['Up early. I respect that.', 'Chess before breakfast. Bold.', 'Morning. Coffee first?', 'Good morning. Gently, please.'],
  many: ['Still here? So am I.', 'Another? You’re keen today.', 'I’m losing count of today’s games.', 'We’re getting through some paper today.', 'You and me again, then.'],
  // your first moves
  e4: ['Straight to the middle.', 'King’s pawn. The classic.', 'Two squares, no nonsense.', 'e4. I’ve heard good things.', 'Open lines, then. Fine by me.', 'An honest start.'],
  d4: ['Queen’s pawn. Solid.', 'd4. You’ve got plans.', 'A patient start.', 'Settling in for a long one?', 'Quiet, but I know what’s behind it.', 'Sensible shoes, that move.'],
  c4: ['From the side. Interesting.', 'c4. Very grown up.', 'You’re circling already.', 'Sneaking up on the centre, are we?'],
  Nf3: ['Horse first. Fair enough.', 'Keeping your options open.', 'Not telling me yet, I see.', 'Knight before pawns. Mysterious.'],
  odd: ['Well, that’s one way in.', 'I haven’t seen that in a while.', '{to}. Really?', 'Original. I’ll give you that.', 'You’re not here for theory, then.', 'I’ll have to think for myself now.', 'That’s not in my book.'],
  opening: ['The {o}. Good taste.', '{o}. I know a few roads from here.', 'Ah, the {o}.', '{o}? All right.', 'So it’s the {o}.', '{o}. This could go anywhere.', 'I wondered if we’d get the {o}.', 'I’ve lost sleep over the {o}.', '{o}. Don’t mind if I do.'],
  // what you do
  youQueen: ['I was using that.', 'My queen. Right. Okay.', 'Well. That hurt.', 'I’ll just manage without her, then.', 'That was the good one.', 'Take a bow. I need a minute.', 'I’d like to speak to someone about that.', 'And there goes the plan.', 'I had such hopes for her.', 'Careless of me. Lovely of you.'],
  youRook: ['There goes a tower.', 'I’ll miss that rook.', 'That rook had barely moved.', 'You’re taking the walls down.', 'Expensive, that.', 'Rook’s gone. Moving on.', 'I felt that one.', 'I was saving it for later.'],
  youMinor: ['There goes my {t}.', 'I liked that {t}.', 'The {t} had a good run.', 'One {t} lighter. Fine.', 'You’ve been eyeing that {t}.', 'Goodbye, little {t}.', 'I’ll remember what you did to that {t}.', 'That {t} was load-bearing.', 'Fair. The {t} was asking for it.', 'Put the {t} somewhere nice.'],
  youPawn: ['Just a pawn, I tell myself.', 'Every one counts, you know.', 'Pocketing pawns now?', 'I’ll want that back.', 'Small change. For now.', 'You noticed that one, then.', 'He was going to be a queen one day.', 'That’s how it starts.', 'Help yourself.', 'I hope he was worth it.'],
  trade: ['An even swap. Fine.', 'Tidy.', 'Fewer pieces, fewer excuses.', 'One each. Fair’s fair.', 'Clearing the table, are we?', 'The board’s getting roomier.', 'I can live with that trade.', 'That thins things out.'],
  queensOff: ['No queens. It gets quiet now.', 'Both gone. Now it’s about patience.', 'Without them it’s a different game.', 'Queens off. Let’s see your endgame.', 'Calmer. Not easier.'],
  youCheck: ['I saw that. Eventually.', 'Rude. But legal.', 'Yes, yes, I’m moving.', 'My king wasn’t busy anyway.', 'Knock first next time.', 'All right, you have my attention.', 'He needed the exercise.', 'Check. So it is.', 'That’s closer than I’d like.', 'Making me dance, are you?', 'Noted. Stepping aside.'],
  youCastle: ['Tucked in safe.', 'Sensible. Home before dark.', 'I’ll find another way in.', 'King’s in bed. Now the real game.', 'The castle’s up. I’ll bring a ladder.', 'Safe. For the moment.', 'Good housekeeping.'],
  youCastleLong: ['The long way round. Brave.', 'Queenside. So it’s a race.', 'That side’s draughty, you know.', 'Bold side to live on.'],
  youPromote: ['Look at him now.', 'He walked the whole way for that.', 'All that way, on foot.', 'From pawn to {p}. Good for him.', 'I really should have stopped that.', 'A new {p}. Just what I needed.', 'Every pawn’s dream, that.'],
  youPassant: ['In passing. Very elegant.', 'You know that rule. Of course you do.', 'I was hoping you’d forget that one.', 'The strangest rule in chess. Well used.', 'En passant. Naturally.'],
  earlyQueen: ['She’s out early.', 'Your queen’s keen today.', 'Bringing her out already?', 'Careful, she’s easy to chase out here.', 'Straight to the queen. No small talk.', 'She’ll catch a cold out there.'],
  rim: ['A knight on the edge. Dim, they say.', 'He won’t see much from {to}.', 'Out on the rim. There’s a rhyme about that.', 'Knights like the middle, usually.', 'Quiet spot he’s found on {to}.'],
  outpost: ['That knight looks comfortable.', '{to} suits him.', 'He’s not leaving {to}, is he?', 'Now that’s a good square for a horse.', 'I don’t love that knight.', 'Pulled up a chair on {to}, has he?'],
  storm: ['Here come the pawns.', 'That pawn’s in a hurry.', 'You’re coming for me, aren’t you?', 'Marching already?', 'I can hear footsteps on the {f} file.', 'Someone’s feeling brave on the {f} file.'],
  deep: ['I’m keeping an eye on that pawn.', 'That little one worries me.', 'He’s nearly there. I don’t like it.', 'Two more steps and we have a problem.', '{to}? He’s getting ideas.'],
  kingWalk: ['Your king’s gone for a stroll.', 'Out for some air, is he?', 'Kings don’t usually walk this early.', 'That’s castling off the menu, then.', 'He could have sent someone else.'],
  kingFight: ['Even the king’s working now.', 'All hands on deck.', 'He’s earning his crown today.', 'Now the king joins in. Quite right.', 'About time he did something.'],
  battery: ['Those rooks look pleased with themselves.', 'Rooks together. That’s never good news.', 'Your rooks have found each other.'],
  shuffle: ['That piece again?', 'Your {p} is getting its steps in.', 'He’s been busy, that {p}.', 'The others would like a turn.', 'Back on the move, that {p}.'],
  // how it's going
  slip: ['Oh? If you insist.', 'You’re sure about that?', 'I wasn’t expecting that.', 'I’ll take what I’m given.', 'Interesting. For me, mostly.', 'That one might sting.', 'You left a door open there.', 'I almost missed it too.', 'I had to look twice.', 'Thank you. I think.', 'Hmm. I like my side a little more now.', 'That gives me ideas.', 'Happens to the best of us.', 'I’ll pretend I planned this.'],
  strong: ['That’s annoying. Well played.', 'Hm. I don’t like that at all.', 'Good. Very good, actually.', 'You saw that, didn’t you?', 'I was hoping you wouldn’t.', 'Yes. That’s the move, isn’t it.', 'You’ve done this before.', 'I may have underestimated you.', 'That changes things.', 'Ouch. Politely.', 'I need to sit up for this.', 'Now you’re just showing off.', 'Where was that hiding?', 'I felt that from over here.'],
  slow: ['Worth the wait.', 'You really thought about that one.', 'I nearly put the kettle on.', 'Good. Think. I like that.', 'I can hear you calculating.', 'Long thought. Must be a trap.'],
  quick: ['You knew that already.', 'No hesitation. Hm.', 'You’d decided before I moved.', 'Am I that predictable?', 'Quick hands.', 'You read my mind. Stop that.'],
  undo: ['I didn’t see a thing.', 'We’ll call that one a sketch.', 'Erased. Go again.', 'Second draft. Always better.', 'That never happened.', 'I’ve got all day.'],
  helped: ['A little advice, was it?', 'Good hint. Whoever gave it.', 'Two against one now?', 'I won’t tell.', 'Someone’s whispering to you.'],
  // what I do
  meQueen: ['I’m sorry about your queen. A bit.', 'That one’s coming with me.', 'She was lovely. She’s mine now.', 'I had to. You understand.', 'You may want to look at {to}.', 'I’ll take good care of her.', 'I didn’t think you’d let me.'],
  meRook: ['One rook, thank you.', 'That corner looked unattended.', 'I’ve wanted that rook for a while.', 'I’ll put it with the others.', 'Mind the gap where your rook was.'],
  meMinor: ['That {t} is mine now.', 'I’ll have the {t}, please.', 'One {t}, to go.', 'Your {t} looked lonely.', 'Sorry. He was right there.', 'A {t} for my collection.', 'I couldn’t leave that {t} alone.', 'Nothing personal, {t}.'],
  mePawn: ['I’ll have that.', 'Just a nibble.', 'Mine, I think.', 'Pawns add up.', 'He won’t be missed. Will he?', 'A small one. Don’t mind me.', 'You weren’t using that, were you?'],
  meCheck: ['Check. Politely.', 'Your king has a visitor.', 'Just saying hello to your king.', 'Mind your king.', 'Check. Nothing serious. Yet.', 'Up he gets.', 'Knock knock.', 'I’d move him, if I were you.', 'A gentle nudge.', 'He looked too comfortable.'],
  meCastle: ['I’ll be in here if you need me.', 'Doors locked.', 'Home, finally.', 'There. Come and find me.', 'My king prefers the corner.', 'Tucked in. Your turn.'],
  mePromote: ['She made it. I’m so proud.', 'He had one job, and he did it.', 'Long walk. Worth it.', 'That’s my favourite kind of pawn.', 'Meet the new queen.'],
  mePassant: ['In passing. I love that rule.', 'En passant. It is legal, I promise.', 'You can look it up. It’s real.'],
  // the shape of the game
  endgame: ['Not many of us left.', 'Endgame. Every step counts now.', 'So quiet now. I like this part.', 'The board’s all sky.', 'This is where it gets honest.', 'Few pieces. No hiding.'],
  far: ['Move {n}. We’re making a night of this.', '{n} moves. Neither of us gives up easily.', 'Still going. I admire that.', 'This one’s turning into a novel.', 'We’ll need more paper.'],
  behind: ['I’ve been in worse. I think.', 'It’s going well. For you.', 'I’m not done yet.', 'I’ll make you earn it.', 'Don’t relax. That’s when I strike.', 'I’m playing for pride now.', 'I still have a trick or two. Maybe one.', 'You could at least look worried.', 'I’ve started admiring your side instead.'],
  ahead: ['Don’t give up. I do silly things.', 'Stranger comebacks have happened.', 'It’s not over. Honestly.', 'Look for the mess. There’s always one.', 'I get careless when I’m winning.', 'Hang in there. I might wobble.', 'One good move changes everything.', 'I’ve thrown away better than this.'],
  close: ['This is a good one.', 'I can’t tell who’s better. Can you?', 'Nicely balanced, this.', 'Neither of us is blinking.', 'I’d frame this one.', 'We’re well matched today.', 'There’s nothing in it.'],
  // nothing in particular
  musing: ['Hm.', 'I have a plan. It’s mostly a feeling.', 'Your move. No pressure.', 'I like the shape of this.', 'Something’s about to happen.', 'The knights are restless.', 'There’s always a better move. Annoying.', 'I moved. Did you see?', 'This square felt right.', 'I’m thinking three moves ahead. Two, really.', 'Let’s see what you do with that.', 'That one was mostly instinct.', 'I’m improvising a little.', 'Don’t read too much into that one.', 'Do read into that one, actually.', 'I could stare at this all day.', 'The bishops send their regards.', 'It’s a small move. I’m fond of it.', 'I’ll explain later. If it works.', 'You’ve gone quiet.', 'I hope you like puzzles.', 'Every plan is good until you move.', 'My {p} wanted a change of scene.', '{to} has a nice view.', 'I’ve always liked {to}.', 'Patience. I’m told it’s a virtue.', 'The {p} volunteered.', 'Just stretching the {p}’s legs.', 'Nothing to see on {to}. Carry on.', 'Is it warm on your side too?'],
  bendy: ['I follow your tempo. That’s the idea.', 'Play freely. I’ll keep up.', 'A little slower here, I think.', 'You set the tempo. I’ll colour it in.', 'Listen for the quiet moves.', 'This part’s marked with feeling.', 'You rush, I linger. It evens out.', 'We’re finding a rhythm.'],
  // goodbye
  lostMate: ['Beautifully done.', 'I didn’t see it. You did.', 'Mate. I’ll be thinking about that.', 'That’s a proper finish.', 'Yours. Fair and square.', 'I’d applaud, but, no hands.', 'Frame that one.', 'Lovely. Annoying, but lovely.', 'Well played. Truly.', 'You were always going to find that.', 'Right. Again?', 'I walked right into it.'],
  wonMate: ['Good game. That was close.', 'Mate. You made me work.', 'That’s that. Again?', 'I got lucky with that one.', 'You had chances there.', 'Look back at it. It’s a good one.', 'Next one’s yours, I can feel it.', 'I enjoyed that. Did you?', 'I’ll be gracious about it. Mostly.', 'There was a way out. Have a look.', 'Thanks for the game.'],
  gaveUp: ['No shame in that.', 'I’d have played on. Then again.', 'Fair. Another?', 'You bow out well.', 'I’ll take it, quietly.', 'It was getting tricky. For us both.', 'Until next time.', 'A wise king knows when.', 'Fresh one?', 'We’ll call it a draft.'],
  drew: ['Nobody wins. Nobody sulks.', 'Half each. I’ll take it.', 'Even. As it should be.', 'A draw. How very civil.', 'We cancelled each other out.', 'Peace, then.', 'Honours even.', 'That’s one for the diplomats.'],
  stuck: ['Stalemate. I’ve never been so stuck.', 'Nowhere to go. What a way to end.', 'Stuck fast. Half a point each.', 'Stalemate. Someone’s annoyed, surely.', 'The quietest ending there is.'],
};
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], WORTH = [0, 1, 3, 3, 5, 9, 0];
// Remembers across games. The longest unsaid goes first, and if even that is recent it would rather say nothing
const voice = () => VOICES[called(G)] || VOICES.Rubato;
const lines = key => { const v = voice().say, k = !v ? key : v[key] ? key : KIND[key]; return v ? v[k] ? [called(G) + k, v[k].split('|')] : [] : [key, LINES[key] || []] };
function pick(key, fill = {}) {
  const [name, L] = lines(key), id = i => name + i, said = S.said ??= []; if (!L) return;
  const all = L.map((s, i) => [s, said.lastIndexOf(id(i)), i]).filter(([s]) => [...s.matchAll(/\{(\w+)\}/g)].every(m => fill[m[1]])), fresh = all.filter(a => a[1] < 0);
  let c = fresh.length ? fresh[Math.random() * fresh.length | 0] : all.sort((a, b) => a[1] - b[1])[0]; if (!c || c[1] >= 0 && said.length - c[1] < 50) return;
  said.push(id(c[2])); if (said.length > 900) said.splice(0, 200); const s = c[0].replace(/\{(\w+)\}/g, (_, k) => fill[k]); return s[0].toUpperCase() + s.slice(1);
}
// Offers are [what, how much it matters 0 to 3, how likely]. The more it matters, the sooner after the last remark it may come
function choose(offers) {
  const t = G.talk ??= { gap: 9, last: [] }; t.gap++;
  for (const [key, much, odds, fill] of offers.sort((a, b) => b[1] - a[1] || Math.random() - .5)) {
    if (t.gap < [5, 3, 2, 1][much] || t.last.includes(lines(key)[0]) || much < 3 && Math.random() > odds * voice().odds) continue;
    const s = pick(key, fill); if (!s) continue; t.gap = 0; t.last = [lines(key)[0], ...t.last].slice(0, 4); return s;
  }
}
function say(s) { G.remark = s ? { s, n: G.moves.length, t: performance.now() } : null; if (s) $('#heard').textContent = `${called(G)} says: ${s}` }
function greet() {
  if (!S.opt.talk) return; const g = S.games, l = g[0], h = new Date().getHours(), o = [['hello', 0, 1]], today = g.filter(x => new Date(x.date).toDateString() === new Date().toDateString()).length;
  if (!l) o.push(['first', 3, 1]); else {
    if (Date.now() - l.date > 4 * 864e5) o.push(['away', 3, .9]); if (g.length > 2 && g.slice(0, 3).every(x => x.res.s === 1)) o.push(['streak', 2, .6]);
    o.push([l.res.s === 1 ? 'rematch' : l.res.s ? 'level' : 'again', 1, .5]); if (today > 3) o.push(['many', 1, .35]);
  }
  const me = called(G); if (!(S.met ??= []).includes(me)) { S.met.push(me); const hi = pick('meet'); if (hi) return say(hi) }
  if (h >= 23 || h < 4) o.push(['late', 1, .45]); if (h > 4 && h < 8) o.push(['early', 1, .45]); say(choose(o));
}
// Called as they move: what did you just do, what are they doing, and is any of it worth a word?
function remark(m, lead) {
  G.remark = null; if (!S.opt.talk) return; const was = G.lead; G.lead = lead; const n = G.moves.length, o = [], add = (...a) => o.push(a), no = Math.floor(n / 2) + 1;
  const score = P => { let s = 0, men = 0, q = 0; P.b.forEach((p, i) => { if (p && !(i & 136)) { s += (p >> 3 === G.me ? 1 : -1) * WORTH[p & 7]; if ((p & 7) > 1 && (p & 7) < 6) men++; if ((p & 7) === 5) q++ } }); return { s, men, q } };
  const look = (P, m) => { const p = P.b[from(m)] & 7, a = from(m), b = to(m), ep = p === 1 && !P.b[b] && (a & 7) !== (b & 7); return { p, a, b, ep, t: ep ? 1 : P.b[b] & 7, up: promo(m), castle: p === 6 && Math.abs((a & 7) - (b & 7)) === 2 ? (b & 7) === 6 ? 1 : 2 : 0 } };
  const now = G.pos, mine = score(now), y = n && G.moves[n - 1], before = n && play(G.moves.slice(0, n - 1)), x = look(now, m), words = v => ({ p: NAMES[v.up || v.p], to: sqName(v.b), t: v.t && NAMES[v.t], f: FILES[v.b & 7], n: no });
  const after = play([...G.moves, m]), next = score(after);
  if (y) {
    const u = look(before, y), w = words(u), rank8 = G.me ? 7 - (u.b >> 4) : u.b >> 4, prev = n > 2 && G.moves[n - 3], prior = n > 1 && look(play(G.moves.slice(0, n - 2)), G.moves[n - 2]);
    if (n === 1) add({ e4: 'e4', d4: 'd4', c4: 'c4', Nf3: 'Nf3' }[G.sans[0]] || 'odd', 1, .7, w);
    if (G.undone) add('undo', 2, .7); if (G.helped) add('helped', 2, .6);
    if (u.up) add('youPromote', 3, 1, w); if (u.castle) add(u.castle === 1 ? 'youCastle' : 'youCastleLong', 1, .55);
    // A fair swap is one thing, taking for nothing another
    if (u.ep) add('youPassant', 3, 1); else if (u.t) { const back = x.t && x.b === u.b; if (back && WORTH[u.t] === WORTH[x.t] || prior && prior.t && prior.b === u.b) { if (mine.q + next.q && !next.q || u.t === 5 && !mine.q) add('queensOff', 3, .9); else add('trade', 1, .35) } else add(u.t === 5 ? 'youQueen' : u.t === 4 ? 'youRook' : u.t > 1 ? 'youMinor' : 'youPawn', u.t === 5 ? 3 : u.t > 1 ? 2 : 1, u.t === 5 ? 1 : u.t > 1 ? .6 : .3, w) }
    if (now.check()) add('youCheck', 2, .45);
    if (u.p === 5 && n < 9) add('earlyQueen', 1, .6); if (u.p === 6 && !u.castle && !before.check()) mine.men > 6 ? n < 30 && add('kingWalk', 1, .5) : add('kingFight', 1, .3);
    if (u.p === 2 && !u.t && ((u.b & 7) === 0 || (u.b & 7) === 7)) add('rim', 1, .4, w); if (u.p === 2 && rank8 >= 4 && rank8 < 6 && (u.b & 7) > 1 && (u.b & 7) < 6 && !(x.b === u.b)) add('outpost', 1, .35, w);
    if (u.p === 1 && !u.t && x.b !== u.b) { if (rank8 >= 5 && rank8 < 7) add('deep', 2, .45, w); else if (rank8 >= 3 && n < 40 && ((u.b & 7) === 0 || (u.b & 7) > 5)) add('storm', 1, .4, w) }
    if (u.p === 4 && !u.t) { const r = []; now.b.forEach((p, s) => { if (!(s & 136) && p === (4 | G.me << 3)) r.push(s) }); if (r.length === 2 && (r[0] & 7) === (r[1] & 7)) add('battery', 1, .5) }
    if (prev && to(prev) === u.a && n < 24 && !u.t && u.p > 1 && u.p < 6) add('shuffle', 1, .35, w);
    if (lead !== undefined && was !== undefined) { const d = Math.max(-900, Math.min(900, lead)) - Math.max(-900, Math.min(900, was)); if (d <= -220 && was > -500) add('slip', 2, .55); if (d >= 200 && was < 600 && !u.ep) add('strong', 2, .5) }
    if (G.took > 45e3 && G.took < 6e5) add('slow', 1, .4); if (G.took < 900 && n > 6) add('quick', 1, .2);
    const known = G.open; if (known && known !== G.named && !/Pawn$|Knight$|^(Open|Closed|Indian|Centre) Game/.test(known) && n > 2 && n < 13) { G.named = known; add('opening', 1, .5, { o: known.split(',')[0] }) }
  }
  const w = words(x); if (x.up) add('mePromote', 3, 1, w); else if (x.ep) add('mePassant', 3, 1);
  else if (x.t && !(y && to(y) === x.b && before.b[x.b])) add(x.t === 5 ? 'meQueen' : x.t === 4 ? 'meRook' : x.t > 1 ? 'meMinor' : 'mePawn', x.t === 5 ? 3 : x.t > 1 ? 2 : 1, x.t === 5 ? 1 : x.t > 1 ? .55 : .3, w);
  if (after.check() && after.legal().length) add('meCheck', 2, .4); if (x.castle) add('meCastle', 1, .5);
  if (next.men < 5 && !G.few) { G.few = true; add('endgame', 2, .8) } if (no >= 40 && no % 10 === 0) add('far', 1, .7, w);
  if (n > 16) { if (next.s >= 5) add('behind', 0, .3); else if (next.s <= -5) add('ahead', 0, .3); else if (n > 30 && Math.abs(next.s) < 2) add('close', 0, .2) }
  if (n > 5) { add('musing', 0, .22, w); if (G.bend !== undefined) add('bendy', 0, .06) }
  G.undone = G.helped = false; G.after = choose(o);
}
function farewell() { if (!S.opt.talk) return say(); const { s, how } = G.res; say(pick(how === 'resigning' ? 'gaveUp' : how === 'stalemate' ? 'stuck' : s === 1 ? 'lostMate' : s ? 'drew' : 'wonMate', { o: /Pawn$|Knight$|^(Open|Closed|Indian|Centre) Game/.test(G.open || '') ? '' : G.open?.split(',')[0] })) }
