// self-play, then keep positions with one clearly best move for one idea
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../rules.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../teach.js','utf8').replace("'use strict';",'')+'\n'+fs.readFileSync(__dirname+'/../openings.js','utf8');
const M={exports:{}};const L=new Function('module',src+';return {Pos,think,reply,idea,settled,OPENINGS,from,to,sqName}')(M);const{fen,uci}=require('./fen');const id=process.argv[2];
const END=Date.now()+(+process.argv[3])*1000,seen=new Set();let cnt=0;setInterval(()=>console.log(cnt),10000).unref();
(async()=>{const e=require('./uci')();await e.init();const ops=L.OPENINGS.split('\n').map(l=>l.split('|')[1].split(' '));
while(Date.now()<END){const P=new L.Pos();for(const s of ops[Math.random()*ops.length|0])P.make(P.find(s));const elo=300+Math.random()*1000,used={};
 for(let n=0;n<110&&!P.over()&&Date.now()<END;n++){
  const f=fen(P),key=f.split(' ')[0];
  if(!seen.has(key)){seen.add(key);cnt++;const q=await e.go(f,7,2);const ok=(a)=>a[0]&&a[1]&&(a[0].sc>29000?a[0].sc>=29997&&a[1].sc<900:a[0].sc-a[1].sc>=200&&a[1].sc<250&&a[0].sc>-60);
   if(ok(q)){const r=await e.go(f,18,2);if(ok(r)){let line=[],k=0;for(const u of r[0].pv){const m=uci(P,u);if(!m)break;line.push(m);P.make(m);k++;const d=r[0].sc>29000;if(d?P.over():line.length>=7||line.length>2&&L.settled(P))break}while(k--)P.undo();
     const d=L.idea(P,line,r[0].sc);let kk=d.k;if(kk==='mate')kk=d.n===1?'mate1':'mate2';if(kk!=='quiet'&&(used[kk]||0)<1){used[kk]=1;fs.appendFileSync(__dirname+`/out${id}.jsonl`,JSON.stringify({k:kk,f,line,sc:r[0].sc,sec:r[1].sc,men:key.replace(/[^a-z]/gi,'').length})+'\n')}}}}
  const m=L.reply(P,elo).move;P.make(m)}}
e.quit()})()
