// Openings by name. They label the game, and the opponents play from them too.
const OPENINGS = `King's Pawn|e4
Queen's Pawn|d4
English Opening|c4
Réti Opening|Nf3
Bird's Opening|f4
Larsen's Opening|b3
Open Game|e4 e5
King's Knight|e4 e5 Nf3
Queen's Knight|e4 e5 Nf3 Nc6
Italian Game|e4 e5 Nf3 Nc6 Bc4
Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5
Giuoco Pianissimo|e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 c3 d6 O-O O-O
Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4
Two Knights Defence|e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O
Ruy López|e4 e5 Nf3 Nc6 Bb5
Ruy López, Morphy Defence|e4 e5 Nf3 Nc6 Bb5 a6
Ruy López, Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3
Ruy López, Exchange|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O
Ruy López, Berlin Defence|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6
Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6
Three Knights|e4 e5 Nf3 Nc6 Nc3
Four Knights|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O
Petrov's Defence|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3
Philidor Defence|e4 e5 Nf3 d6 d4
Vienna Game|e4 e5 Nc3 Nf6 f4 d5
Bishop's Opening|e4 e5 Bc4 Nf6 d3
King's Gambit|e4 e5 f4
King's Gambit Accepted|e4 e5 f4 exf4 Nf3 g5
Centre Game|e4 e5 d4
Sicilian Defence|e4 c5
Sicilian, Open|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3
Sicilian, Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7
Sicilian, Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6
Sicilian, Classical|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6
Sicilian, Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6
Sicilian, Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6
Sicilian, Kan|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6
Sicilian, Alapin|e4 c5 c3 Nf6 e5 Nd5 d4 cxd4
Sicilian, Closed|e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6
Smith-Morra Gambit|e4 c5 d4 cxd4 c3
French Defence|e4 e6 d4 d5
French, Winawer|e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7
French, Classical|e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7
French, Tarrasch|e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6
French, Advance|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6
French, Exchange|e4 e6 d4 d5 exd5 exd5 Nf3 Nf6
Caro-Kann Defence|e4 c6 d4 d5
Caro-Kann, Classical|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6
Caro-Kann, Advance|e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5
Caro-Kann, Exchange|e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6
Scandinavian Defence|e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6
Pirc Defence|e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O
Modern Defence|e4 g6 d4 Bg7
Alekhine's Defence|e4 Nf6 e5 Nd5 d4 d6
Closed Game|d4 d5
Queen's Gambit|d4 d5 c4
Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O
Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3
Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5
Semi-Slav Defence|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3
London System|d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6
London System|d4 d5 Nf3 Nf6 Bf4
London System|d4 Nf6 Bf4
Colle System|d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 c3
Indian Game|d4 Nf6
King's Indian Defence|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6
Grünfeld Defence|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7
Nimzo-Indian Defence|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3
Queen's Indian Defence|d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7
Catalan Opening|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O
Benoni Defence|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6
Benko Gambit|d4 Nf6 c4 c5 d5 b5
Trompowsky Attack|d4 Nf6 Bg5
Dutch Defence|d4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O
English, Symmetrical|c4 c5 Nf3 Nf6 Nc3 Nc6
English, Reversed Sicilian|c4 e5 Nc3 Nf6 Nf3 Nc6 g3
King's Indian Attack|Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3`;
