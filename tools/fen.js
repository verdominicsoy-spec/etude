const R=require('../rules.js');const N=' PNBRQK';
exports.fen=P=>{let s='';for(let r=7;r>=0;r--){let e=0;for(let f=0;f<8;f++){const p=P.b[r*16+f];if(!p)e++;else{if(e)s+=e;e=0;s+=p>>3?N[p&7].toLowerCase():N[p&7]}}if(e)s+=e;if(r)s+='/'}
const c=(P.castle&1?'K':'')+(P.castle&2?'Q':'')+(P.castle&4?'k':'')+(P.castle&8?'q':'');return`${s} ${P.side?'b':'w'} ${c||'-'} ${P.ep===127?'-':R.sqName(P.ep)} ${P.half} ${P.full}`};
exports.uci=(P,u)=>P.legal().find(m=>R.sqName(R.from(m))+R.sqName(R.to(m))+['','','n','b','r','q'][R.promo(m)]===u);
