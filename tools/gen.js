const COLS=10,ROWS=7,DX=[1,0,-1,0],DY=[0,1,0,-1];
const MAP={'/':[3,2,1,0],x:[1,0,3,2]};
const SRC={'>':0,v:1,'<':2,'^':3};
const TGM={r:1,g:2,b:4,y:3,c:6,m:5,w:7};
const CH={1:'r',2:'g',4:'b',3:'y',6:'c',5:'m',7:'w'};
const FM={R:1,G:2,B:4,Y:3,C:6,M:5};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const blank=()=>Array.from({length:ROWS},()=>Array(COLS).fill('.'));
const clone=g=>g.map(r=>r.slice());
function trace(g,doors,open){
 const acc={},cells=[],ends=[],q=[];let id=0;
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(g[y][x] in SRC)q.push({x,y,d:SRC[g[y][x]],c:7,id:id++});
 let guard=0;
 while(q.length&&guard++<150){
  let b=q.shift(),{x,y,d,c}=b;
  for(let k=0;k<120;k++){
   const nx=x+DX[d],ny=y+DY[d];
   if(nx<0||ny<0||nx>=COLS||ny>=ROWS){ends.push({x,y,d,c,id:b.id,kind:'edge'});break}
   const ch=g[ny][nx];
   if(ch==='#'||ch in SRC||(ch in doors&&!open[ch])){ends.push({x,y,d,c,id:b.id,kind:'wall'});break}
   cells.push({x:nx,y:ny,c,id:b.id});
   if(ch in TGM||ch==='k'){const key=nx+','+ny;acc[key]=(acc[key]|0)|c;break}
   if(ch in FM){c&=FM[ch];if(!c)break;x=nx;y=ny;continue}
   if(ch in MAP){d=MAP[ch][d];x=nx;y=ny;continue}
   if(ch==='q'||ch==='z'){q.push({x:nx,y:ny,d:MAP[ch==='q'?'/':'x'][d],c,id:id++});x=nx;y=ny;continue}
   if(ch==='P'){for(const bit of [1,2,4])if(c&bit)q.push({x:nx,y:ny,d:bit===1?(d+3)%4:bit===2?d:(d+1)%4,c:bit,id:id++});break}
   x=nx;y=ny;
  }
 }
 return {acc,cells,ends};
}
function litSet(g,acc){const s=new Set();for(const k in acc){const [x,y]=k.split(',').map(Number);if(acc[k]===TGM[g[y][x]])s.add(k)}return s}
function targetsOf(g){const t=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(g[y][x] in TGM)t.push({x,y,ch:g[y][x]});return t}
function solve(g,doors){
 const T=targetsOf(g);let open={},r,lit;
 for(let i=0;i<5;i++){
  r=trace(g,doors,open);lit=litSet(g,r.acc);const no={};
  for(const d in doors){const need=T.filter(t=>t.ch===doors[d]);no[d]=need.length>0&&need.every(t=>lit.has(t.x+','+t.y))}
  if(Object.keys(doors).every(d=>no[d]===!!open[d]))break;open=no;
 }
 r=trace(g,doors,open);lit=litSet(g,r.acc);
 let bad=false;for(const k in r.acc){const [x,y]=k.split(',').map(Number);if(g[y][x]==='k')bad=true}
 return {win:T.length>0&&T.every(t=>lit.has(t.x+','+t.y))&&!bad,r,lit,open};
}
function makeLevel(spec,seed){
 const R=mulberry(seed),rint=n=>Math.floor(R()*n),pick=a=>a[rint(a.length)];
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rint(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const g=blank(),doors={};
 const cand=[];for(let y=1;y<ROWS-1;y++){cand.push([0,y,'>']);cand.push([COLS-1,y,'<'])}for(let x=1;x<COLS-1;x++){cand.push([x,0,'v']);cand.push([x,ROWS-1,'^'])}
 shuffle(cand);const srcs=[];
 for(const [x,y,c] of cand){if(srcs.length>=spec.src)break;if(srcs.some(s=>s[0]===x||s[1]===y))continue;srcs.push([x,y,c]);g[y][x]=c}
 if(srcs.length<spec.src)return null;
 const front=new Set();for(const [x,y,c] of srcs){const d=SRC[c];for(let k=1;k<=2;k++)front.add((x+DX[d]*k)+','+(y+DY[d]*k))}
 for(let i=0;i<(spec.walls||0);i++){for(let t=0;t<30;t++){const x=rint(COLS),y=rint(ROWS);if(g[y][x]==='.'&&!front.has(x+','+y)){g[y][x]='#';break}}}
 const pieces=[];const add=(n,type,inv)=>{for(let i=0;i<(n||0);i++)pieces.push({type,inv})};
 add(spec.pm,'m',false);add(spec.im,'m',true);add(spec.ps,'s',false);add(spec.is,'s',true);add(spec.fp,'P',false);add(spec.ip,'P',true);
 for(let i=0;i<(spec.fpre||0);i++)pieces.push({type:pick(['R','G','B','Y','C','M']),inv:false});
 for(const f of spec.fInv||[])pieces.push({type:f,inv:true});
 shuffle(pieces);pieces.sort((a,b)=>(a.type==='P'||a.type==='s'?0:1)-(b.type==='P'||b.type==='s'?0:1));
 const sol=[];
 for(const p of pieces){
  const r=trace(g,doors,{}),cs=r.cells.filter(c=>g[c.y][c.x]==='.'),uniq=[...new Map(cs.map(c=>[c.x+','+c.y,c])).values()];
  if(!uniq.length)return null;
  const c=pick(uniq);
  const ch=p.type==='m'?pick(['/','x']):p.type==='s'?pick(['q','z']):p.type;
  g[c.y][c.x]=ch;sol.push({x:c.x,y:c.y,ch,type:p.type,inv:p.inv});
 }
 const tg=[];
 for(let t=0;t<spec.targets;t++){
  const r=trace(g,doors,{}),len={};r.cells.forEach(c=>len[c.id]=(len[c.id]||0)+1);
  const cands=[];
  for(const e of r.ends)if(g[e.y][e.x]==='.')cands.push({x:e.x,y:e.y,mask:e.c,w:3*(1+(len[e.id]||0)/6)});
  if(spec.mix){const by={};for(const c of r.cells){if(g[c.y][c.x]!=='.')continue;const k=c.x+','+c.y;(by[k]=by[k]||{x:c.x,y:c.y,ids:new Set(),mask:0});by[k].ids.add(c.id);by[k].mask|=c.c}
   for(const k in by)if(by[k].ids.size>=2)cands.push({x:by[k].x,y:by[k].y,mask:by[k].mask,w:5})}
  const uq=[...new Map(cands.map(c=>[c.x+','+c.y,c])).values()];if(!uq.length)return null;
  let tot=uq.reduce((a,c)=>a+c.w,0),rr=R()*tot,sel=uq[0];for(const c of uq){rr-=c.w;if(rr<=0){sel=c;break}}
  g[sel.y][sel.x]=CH[sel.mask];tg.push(sel);
 }
 if(!solve(g,doors).win)return null;
 for(let d=0;d<(spec.doors||0);d++){
  const dc='DE'[d];let ok=false;
  for(let t=0;t<40&&!ok;t++){
   const T=targetsOf(g);if(T.length<2)return null;
   const t2=pick(T),t1=pick(T);if(t1.ch===t2.ch)continue;
   const r=trace(g,doors,{D:true,E:true}),ids=new Set();
   const feeding=r.cells.filter(c=>c.x===t2.x&&c.y===t2.y).map(c=>c.id);feeding.forEach(i=>ids.add(i));
   const cs=r.cells.filter(c=>ids.has(c.id)&&g[c.y][c.x]==='.');if(!cs.length)continue;
   const c=pick(cs);g[c.y][c.x]=dc;doors[dc]=t1.ch;
   if(solve(g,doors).win)ok=true;else{g[c.y][c.x]='.';delete doors[dc]}
  }
  if(!ok)return null;
 }
 const S=clone(g),init=clone(g);
 for(const p of sol){if(p.inv)init[p.y][p.x]='.';else if(p.type==='m'||p.type==='s'){const flip=R()<.75;if(flip){init[p.y][p.x]=p.type==='m'?(p.ch==='/'?'x':'/'):(p.ch==='q'?'z':'q')}}}
 const solCells=new Set(trace(S,doors,solve(S,doors).open).cells.map(c=>c.x+','+c.y));
 const ini=solve(init,doors);
 let cc=[...new Map(trace(init,doors,ini.open).cells.filter(c=>init[c.y][c.x]==='.'&&!solCells.has(c.x+','+c.y)).map(c=>[c.x+','+c.y,c])).values()];
 shuffle(cc);
 const adj=[];for(const k of solCells){const [x,y]=k.split(',').map(Number);for(let d=0;d<4;d++){const nx=x+DX[d],ny=y+DY[d];if(nx>=0&&ny>=0&&nx<COLS&&ny<ROWS&&init[ny][nx]==='.'&&!solCells.has(nx+','+ny))adj.push({x:nx,y:ny})}}
 shuffle(adj);const pool=cc.concat(adj);let placedK=0;
 for(const c of pool){if(placedK>=(spec.crystals||0))break;if(init[c.y][c.x]!=='.'||S[c.y][c.x]!=='.')continue;init[c.y][c.x]='k';S[c.y][c.x]='k';placedK++}
 if(placedK<(spec.crystals||0))return null;
 if(!solve(S,doors).win)return null;
 if(solve(init,doors).win)return null;
 for(const p of sol){
  const v=clone(S);
  if(p.type==='m')v[p.y][p.x]=p.ch==='/'?'x':'/';else if(p.type==='s')v[p.y][p.x]=p.ch==='q'?'z':'q';else v[p.y][p.x]='.';
  if(solve(v,doors).win)return null;
 }
 const inv={};for(const p of sol)if(p.inv){const k=p.type;inv[k]=(inv[k]||0)+1}
 for(const d of spec.decoy||[])inv[d]=(inv[d]||0)+1;
 const applySol=sol.map(p=>[p.x,p.y,p.ch]);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(S[y][x]==='k'&&init[y][x]!=='k')return null;
 return {grid:init.map(r=>r.join('')),inv,doors,sol:applySol,spec,stats:{pre:sol.filter(p=>!p.inv).length,invN:sol.filter(p=>p.inv).length,walls:g.flat().filter(c=>c==='#').length}};
}
function randomSearch(L,trials,seed){
 const R=mulberry(seed),g0=L.grid.map(r=>r.split('')),doors=L.doors;let wins=0;
 const empty=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(g0[y][x]==='.')empty.push([x,y]);
 const items=[];for(const k in L.inv)for(let i=0;i<L.inv[k];i++)items.push(k);
 const pre=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if('/xqz'.includes(g0[y][x]))pre.push([x,y]);
 for(let t=0;t<trials;t++){
  const g=clone(g0);
  for(const [x,y] of pre){if(R()<.5)g[y][x]=g[y][x]==='/'?'x':g[y][x]==='x'?'/':g[y][x]==='q'?'z':'q'}
  const used=new Set();
  for(const k of items){let c;do{c=empty[Math.floor(R()*empty.length)]}while(used.has(c.join()));used.add(c.join());g[c[1]][c[0]]=k==='m'?(R()<.5?'/':'x'):k==='s'?(R()<.5?'q':'z'):k}
  if(solve(g,doors).win)wins++;
 }
 return wins;
}
module.exports={makeLevel,solve,randomSearch,clone};
