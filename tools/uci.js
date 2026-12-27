const {spawn}=require('child_process');
module.exports=function(){const p=spawn('node',[__dirname+'/node_modules/stockfish/bin/stockfish-19-lite-single.js']);let buf='',on=null,lines=[];
p.on('exit',c=>{if(on){console.log('SF died');process.exit(3)}});p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);lines.push(l);if(on&&on.re.test(l)){const f=on;on=null;const L=lines;lines=[];f.done(L)}}});
const ask=(c,re)=>new Promise(done=>{on={re,done};p.stdin.write(c+'\n')});
return{init:()=>ask('uci\nsetoption name Hash value 64\nisready',/^readyok/),
async go(fen,depth,multi=1,ms=0){const L=await ask(`setoption name MultiPV value ${multi}\nposition fen ${fen}\ngo ${ms?"movetime "+ms:"depth "+depth}`,/^bestmove/);const r=[];for(const l of L){const m=l.match(/ depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+)(?! (?:lower|upper)).* pv (.+)/);if(m)r[m[2]-1]={d:+m[1],sc:m[3]==='cp'?+m[4]:(+m[4]>0?30000-(2*m[4]-1):-30000-2*m[4]),pv:m[5].split(' ')}}return r},
quit:()=>p.kill()}};
