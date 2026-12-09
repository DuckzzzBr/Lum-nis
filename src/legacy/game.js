// Legacy prototype code, moved verbatim from Luminis.html. Being split into modules step by step.
// @ts-nocheck
const BGM_URL=import.meta.env.BASE_URL+'audio/bgm.mp3';
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const COLS=10,ROWS=7,S=60;
// > v < ^ fontes de luz branca | / x espelhos | P prisma | # parede | D E portas
// r g b y c m w alvos | R G B Y C M filtros
const levels=[
 {name:'Primeiros espelhos',info:'Escolha Espelho no inventário e clique numa casa vazia para colocá-lo. Clique num espelho para girá-lo. Leve a luz ao alvo branco.',
  inv:{m:2},grid:['..........','.......w..','..........','>.....#...','..........','..........','..........']},
 {name:'Divisão',info:'O prisma separa a luz: vermelho desvia para a esquerda, verde segue reto, azul desvia para a direita. Cada cor vai ao alvo da mesma cor.',
  inv:{P:1,m:2},grid:['......r...','..........','..........','>........g','..........','..........','......b...']},
 {name:'Mistura',info:'Duas cores que chegam ao mesmo alvo se misturam: vermelho + verde = amarelo.',
  inv:{m:3},grid:['..........','..........','..........','>.P...y...','..........','..........','..........']},
 {name:'Filtros',info:'Um filtro só deixa passar as cores dele. O filtro C mantém verde e azul (ciano); o Y mantém vermelho e verde (amarelo).',
  inv:{C:1,Y:1},grid:['..........','>.../.....','..........','..........','....c.....','>.......y.','..........']},
 {name:'Magenta',info:'Vermelho + azul = magenta. O verde não pode chegar ao alvo: a parede cuida disso.',
  inv:{m:2},grid:['..........','..x.......','..........','>.P.#.m...','..........','../.......','..........']},
 {name:'Duas fontes',info:'Cada fonte precisa passar por um filtro de uma cor diferente. As duas cores se misturam no alvo.',
  inv:{R:1,G:1,B:1,m:2},grid:['..........','>.........','..........','.......y..','..........','>.........','..........']},
 {name:'Engrenagem II',info:'Cada porta tem a cor do alvo que a abre. Amarelo (vermelho + verde) abre uma fonte; azul abre a outra.',
  doors:{D:'y',E:'b'},grid:['..........','..x..y....','...ww.....','>.P..x....','..../..E.<','../..b....','.../..D..<']},
 {name:'Reunião',info:'Vermelho, verde e azul juntos formam branco. A parede bloqueia o verde: desvie-o. Você tem espelhos de sobra.',
  inv:{m:8},grid:['..........','..........','..........','>.P.#.w...','..........','..........','..........']},
 {name:'Chave de cor',info:'O alvo ciano abre a porta da segunda fonte, que precisa de um filtro magenta. Um dos filtros é isca.',
  doors:{D:'c'},inv:{C:1,M:1,Y:1},grid:['..........','>.../.....','..........','..../...c.','..........','>.....D.m.','..........']},
 {name:'Cadeia final',info:'Magenta abre a porta do verde; o verde aceso abre a porta da última fonte. Resolva na ordem.',
  doors:{D:'m',E:'g'},inv:{m:2},grid:['..........','..x....m..','..........','>.P..D...g','..........','../.......','...w.E...<']},
 {name:"Cruzamento",info:"Novo: o Divisor (espelho semitransparente) deixa a luz passar e também a desvia. Toque nele para girar.",inv:{"s": 1, "m": 1},grid:["..........", "..........", ".........w", "...##.....", ">...../...", "..........", "...w......"]},
 {name:"Dois Caminhos",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"s": 1, "m": 1},grid:["..........", ">../......", "w.........", "......#w..", "..........", ".......#..", "...w....^."]},
 {name:"Trio",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"s": 1, "m": 2},grid:[".w#..#....", "..........", "..........", "..........", "w........#", ">x........", "..^/.....w"]},
 {name:"Luz Dividida",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"s": 1, "m": 2},grid:["........#.", "...g#.#...", "......b...", "..........", "......x...", "/.P......<", "......w..."]},
 {name:"Tecelagem",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"m": 2},grid:[".#b.v.....", "..q.P..#..", "..........", "....../...", ".........g", "w.....x...", "...#....^."]},
 {name:"Cristais",info:"Novo: Cristais escuros. Se a luz tocar um cristal, a fase falha. Mantenha os feixes longe deles.",inv:{"s": 1, "m": 1},grid:["...w......", ".../.....#", "..../x....", "w....k....", ".....k....", "..........", "#..#^....."]},
 {name:"Campo Minado",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"s": 1, "m": 2},grid:[".k......#w", "..........", "#.....#...", ">/........", ".../.....x", ".........k", ".w.^.w...k"]},
 {name:"Filtro Fino",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"m": 2, "C": 1},grid:[".....kb...", ".........g", "kP...qx...", "..........", "......k...", "...../....", ".^#.#.#.b."]},
 {name:"Aurora",info:"Combine tudo o que aprendeu. Há uma única solução.",inv:{"m": 2, "Y": 1},grid:["...#rk..y.", "...q/.....", ".....k....", "....x.....", "..#..k#...", ">..P./....", "...b^....g"]},
 {name:"Espectro Cheio",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",inv:{"s": 1, "M": 1, "C": 1, "m": 2},grid:["...x/k..v.", "#......#Pr", "..k.......", "........./", "......#..g", "c...q....<", "w...k...k."]},
 {name:"Primeira Chave",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "w"},inv:{"s": 1, "m": 2},grid:[".../..D..r", "b......#..", ">..P#.....", "..#.......", "........k.", "./.......w", ".^.k......"]},
 {name:"Fechadura",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "y"},inv:{"m": 2, "Y": 1},grid:[".k......#.", ".k........", "......#...", ">/.#......", "....../...", ".k.PD/q..y", "..r^.by..."]},
 {name:"Duas Portas",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "w", "E": "r"},inv:{"s": 1, "m": 3},grid:[".#..wv....", ".r...x...k", ".D........", ">P....k.xg", "..#E......", "........xk", "..#.g....."]},
 {name:"Constelação",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "b"},inv:{"m": 2, "M": 1},grid:["......v...", "../.......", "...w#./.Dw", "...#../..b", ">.zP...k.k", "k../.....<", "...#..w..."]},
 {name:"Eclipse",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "r", "E": "r"},inv:{"m": 3, "Y": 1, "C": 1},grid:[".........g", ".......D.b", "...#/Pz..<", "r/.k..E...", ">P..x....g", ".#.#......", "kk..k/...r"]},
 {name:"Labirinto de Luz",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "r", "E": "b"},inv:{"s": 1, "m": 3, "R": 1, "C": 1},grid:[".c...x/kv.", ">..q.x....", "cq......k.", "..E#....k.", "..c.....k.", "..#.#.P.D/", ".....r^..b"]},
 {name:"Relojoeiro",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "m", "E": "m"},inv:{"s": 2, "m": 3, "M": 1, "Y": 1},grid:["gw./v.....", "D.......m.", ".....#.#..", "/Px./...P<", ".../kkk.z.", "........Ew", "...^k..#r."]},
 {name:"Grande Mecanismo",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "w", "E": "w"},inv:{"s": 2, "m": 4, "M": 1, "C": 1},grid:["kx......v.", ">P...b#...", "b.#.......", "..b/./kk.k", "/./Ez..Dz#", ".w........", "....b^b.Pk"]},
 {name:"Órbita Final",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "g", "E": "c"},inv:{"s": 2, "P": 1, "m": 3, "C": 1, "Y": 1},grid:[".#k...gv..", "#.P..#....", ">..r.w...k", "kk.k...qDw", ".xP.x.x..<", ".c/..q....", "w..E..x..."]},
 {name:"O Principia",info:"Fase difícil: várias fontes, portas e cristais. Planeje a ordem.",doors:{"D": "r", "E": "w"},inv:{"s": 2, "m": 4, "Y": 1, "M": 1},grid:["w.P..bv...", ".zx#b.P..k", "........xr", ">.D.E....#", "kkx../....", "..z..#k...", "/w^...ky.."]}
];
const DX=[1,0,-1,0],DY=[0,1,0,-1];
const MAP={'/':[3,2,1,0],'x':[1,0,3,2]};
const SRC={'>':0,'v':1,'<':2,'^':3};
const TGM={r:1,g:2,b:4,y:3,c:6,m:5,w:7};
const FM={R:1,G:2,B:4,Y:3,C:6,M:5};
const SPL={q:'/',z:'x'};
const COL={1:'#ff4d4d',2:'#4dff88',4:'#4da6ff',3:'#ffe14d',6:'#4de8ff',5:'#ff4de8',7:'#ffffff'};
const NAME={s:'Divisor',m:'Espelho',P:'Prisma',R:'Filtro R',G:'Filtro G',B:'Filtro B',Y:'Filtro Y',C:'Filtro C',M:'Filtro M'};
let li=0,grid,placed,inv,tool,moves,result,open,won,timer;
function load(i){
 clearTimeout(timer);li=i;won=false;moves=0;tool=null;placed=new Set();
 const L=levels[i];
 grid=L.grid.map(r=>r.split(''));inv=Object.assign({},L.inv||{});
 document.getElementById('info').textContent=L.info;
 msg('');buildTools();recalc();
}
function msg(t){document.getElementById('msg').textContent=t}
const ICON={
 m:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#dfe8ff" stroke-width="3" stroke-linecap="round"/></svg>',
 s:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#9fe8ff" stroke-width="3" stroke-dasharray="3 3" stroke-linecap="round"/><path d="M4 12h16" stroke="#dfe8ff" stroke-width="1.6" opacity=".7"/></svg>',
 P:'<svg viewBox="0 0 24 24"><path d="M12 3.5L21 20H3Z" fill="rgba(160,200,255,.25)" stroke="#cfe4ff" stroke-width="1.8" stroke-linejoin="round"/></svg>',
 del:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#ff8a8a" stroke-width="2.6" stroke-linecap="round"/></svg>'
};
function icon(k){if(ICON[k])return ICON[k];const c=COL[FM[k]];return '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="'+c+'" fill-opacity=".4" stroke="'+c+'" stroke-width="2"/></svg>'}
function buildTools(){
 const keys=Object.keys(inv);let h='';
 for(const k of keys)h+='<button class="tool'+(tool===k?' sel':'')+'" '+(inv[k]<1?'disabled':'')+' data-k="'+k+'" onclick="pick(this.dataset.k)">'+icon(k)+'<span class="tn">'+NAME[k]+'</span><b>'+inv[k]+'</b></button>';
 if(keys.length)h+='<button class="tool'+(tool==='del'?' sel':'')+'" data-k="del" onclick="pick(this.dataset.k)">'+icon('del')+'<span class="tn">Remover</span></button>';
 document.getElementById('tools').innerHTML=h;
}
function pick(k){tool=tool===k?null:k;buildTools()}
window.pick=pick; // inline onclick handlers in buildTools() need a global
function trace(isOpen){
 const segs=[],acc={},q=[],DOORS=levels[li].doors||{};
 const ctr=(x,y)=>[x*S+S/2,y*S+S/2];
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const ch=grid[y][x];if(ch in SRC)q.push({x,y,d:SRC[ch],c:7})}
 let guard=0;
 while(q.length&&guard++<80){
  let {x,y,d,c}=q.shift(),sp=ctr(x,y);
  for(let k=0;k<120;k++){
   const nx=x+DX[d],ny=y+DY[d];
   const edge=()=>{const p=ctr(x,y);return [p[0]+DX[d]*S/2,p[1]+DY[d]*S/2]};
   if(nx<0||ny<0||nx>=COLS||ny>=ROWS){segs.push([sp,edge(),c]);break}
   const ch=grid[ny][nx];
   if(ch==='#'||ch in SRC||(ch in DOORS&&!isOpen[ch])){segs.push([sp,edge(),c]);break}
   if(ch in TGM||ch==='k'){segs.push([sp,ctr(nx,ny),c]);const key=nx+','+ny;acc[key]=(acc[key]|0)|c;break}
   if(ch in SPL){segs.push([sp,ctr(nx,ny),c]);q.push({x:nx,y:ny,d:MAP[SPL[ch]][d],c});x=nx;y=ny;sp=ctr(x,y);continue}
   if(ch in FM){segs.push([sp,ctr(nx,ny),c]);c&=FM[ch];if(!c)break;x=nx;y=ny;sp=ctr(x,y);continue}
   if(ch in MAP){segs.push([sp,ctr(nx,ny),c]);d=MAP[ch][d];x=nx;y=ny;sp=ctr(x,y);continue}
   if(ch==='P'){
    segs.push([sp,ctr(nx,ny),c]);
    for(const bit of [1,2,4])if(c&bit)q.push({x:nx,y:ny,d:bit===1?(d+3)%4:bit===2?d:(d+1)%4,c:bit});
    break;
   }
   x=nx;y=ny;
  }
 }
 const lit=new Set();
 const hitK=new Set();let bad=false;for(const key in acc){const [x,y]=key.split(',').map(Number);if(grid[y][x]==='k'){bad=true;hitK.add(key)}else if(acc[key]===TGM[grid[y][x]])lit.add(key)}
 return {segs,lit,bad,hitK};
}
function targets(){
 const t=[];
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(grid[y][x] in TGM)t.push({x,y,ch:grid[y][x]});
 return t;
}
function recalc(){
 const L=levels[li],T=targets(),doors=L.doors||{};
 open={};
 for(let i=0;i<5;i++){
  result=trace(open);
  const no={};
  for(const d in doors){const need=T.filter(t=>t.ch===doors[d]);no[d]=need.length>0&&need.every(t=>result.lit.has(t.x+','+t.y))}
  if(Object.keys(doors).every(d=>no[d]===!!open[d]))break;
  open=no;
 }
 result=trace(open);
 document.getElementById('lvlnum').textContent='Fase '+(li+1)+' de '+levels.length;
 document.getElementById('lvlname').textContent=L.name;
 document.getElementById('dots').innerHTML=levels.map((_,i)=>'<i class="'+(i===li?'on':i<li?'done':'')+'"></i>').join('');
 document.getElementById('mv').textContent='Ações '+moves;
 if(!won&&!result.bad&&T.every(t=>result.lit.has(t.x+','+t.y))){
  won=true;Sfx.win();vib([40,60,80]);
  msg(li<levels.length-1?'Fase completa! ✨':'Todas as fases completas! ✨');
  {const L0=li;timer=setTimeout(()=>finishLevel(L0),1800)}
 }
}
cv.addEventListener('click',e=>{
 if(won)return;
 const r=cv.getBoundingClientRect();
 const x=Math.floor((e.clientX-r.left)/r.width*COLS),y=Math.floor((e.clientY-r.top)/r.height*ROWS);
 if(x<0||y<0||x>=COLS||y>=ROWS)return;
 const ch=grid[y][x],key=x+','+y;
 if(tool==='del'){
  if(placed.has(key)){inv[ch==='/'||ch==='x'?'m':ch==='q'||ch==='z'?'s':ch]++;grid[y][x]='.';placed.delete(key);moves++;Sfx.remove()}
 }else if(ch==='.'&&tool&&inv[tool]>0){
  grid[y][x]=tool==='m'?'/':tool==='s'?'q':tool;placed.add(key);inv[tool]--;moves++;Sfx.place();vib(15);
  if(inv[tool]<1)tool=null;
 }else if(ch==='/'||ch==='x'||ch==='q'||ch==='z'){grid[y][x]=ch==='/'?'x':ch==='x'?'/':ch==='q'?'z':'q';moves++;Sfx.tick();vib(8)}
 else return;
 buildTools();recalc();draw();
});
function rr(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)}
function draw(){
 ctx.setTransform(2,0,0,2,0,0);
 const t=ST.calm?0:performance.now(),GL=ST.glow/100,HF='700 15px Cinzel,Georgia,serif';
 const bg=ctx.createLinearGradient(0,0,0,420);bg.addColorStop(0,'#10162b');bg.addColorStop(1,'#080b15');
 ctx.fillStyle=bg;ctx.fillRect(0,0,600,420);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  rr(x*S+3,y*S+3,S-6,S-6,9);ctx.fillStyle='rgba(255,255,255,.025)';ctx.fill();
  ctx.strokeStyle='rgba(232,200,114,.08)';ctx.lineWidth=1;ctx.stroke();
 }
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(const [a,b,c] of result.segs){
  ctx.strokeStyle=COL[c];ctx.shadowColor=COL[c];ctx.shadowBlur=14*GL;ctx.lineWidth=c===7?4:3.5;
  ctx.globalAlpha=Math.min(1,.45+.45*GL);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 }
 ctx.restore();
 const doors=levels[li].doors||{};
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const ch=grid[y][x],cx=x*S+S/2,cy=y*S+S/2,pl=placed.has(x+','+y);
  if(ch==='#'){
   const g=ctx.createLinearGradient(0,y*S,0,y*S+S);g.addColorStop(0,'#4a5373');g.addColorStop(1,'#252b42');
   rr(x*S+5,y*S+5,S-10,S-10,8);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=1;ctx.stroke();
   ctx.strokeStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.moveTo(x*S+14,cy);ctx.lineTo(x*S+S-14,cy);ctx.stroke();
  }
  else if(ch in SRC){
   const d=SRC[ch],tw=1+.1*Math.sin(t/330+x*1.7+y),R=27*tw;
   const hg=ctx.createRadialGradient(cx,cy,0,cx,cy,30);hg.addColorStop(0,'rgba(255,255,255,.55)');hg.addColorStop(.35,'rgba(255,245,215,.18)');hg.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=hg;ctx.beginPath();ctx.arc(cx,cy,30,0,7);ctx.fill();
   const star=(r,k)=>{ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.quadraticCurveTo(cx+r*k,cy-r*k,cx+r,cy);ctx.quadraticCurveTo(cx+r*k,cy+r*k,cx,cy+r);ctx.quadraticCurveTo(cx-r*k,cy+r*k,cx-r,cy);ctx.quadraticCurveTo(cx-r*k,cy-r*k,cx,cy-r);ctx.closePath()};
   ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=16;ctx.fillStyle='#fff';star(R,.1);ctx.fill();ctx.restore();
   ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.translate(-cx,-cy);ctx.fillStyle='rgba(255,255,255,.85)';star(R*.55,.3);ctx.fill();ctx.restore();
   ctx.fillStyle='#fff6d6';ctx.beginPath();ctx.arc(cx,cy,3.2,0,7);ctx.fill();
   ctx.fillStyle='#e8c872';ctx.beginPath();
   ctx.moveTo(cx+DX[d]*31,cy+DY[d]*31);ctx.lineTo(cx+DX[d]*25-DY[d]*4.5,cy+DY[d]*25+DX[d]*4.5);ctx.lineTo(cx+DX[d]*25+DY[d]*4.5,cy+DY[d]*25-DX[d]*4.5);ctx.closePath();ctx.fill();
  }
  else if(ch==='/'||ch==='x'){
   rr(x*S+8,y*S+8,S-16,S-16,9);ctx.fillStyle='rgba(122,108,255,.09)';ctx.fill();
   ctx.strokeStyle=pl?'#e8c872':'rgba(165,155,255,.6)';ctx.lineWidth=1.5;ctx.stroke();
   const p=()=>{ctx.beginPath();if(ch==='/'){ctx.moveTo(cx-18,cy+18);ctx.lineTo(cx+18,cy-18)}else{ctx.moveTo(cx-18,cy-18);ctx.lineTo(cx+18,cy+18)}};
   ctx.save();ctx.lineCap='round';ctx.shadowColor='#9fb4ff';ctx.shadowBlur=10;ctx.strokeStyle='#cfdaff';ctx.lineWidth=6;p();ctx.stroke();ctx.restore();
   ctx.lineCap='round';ctx.strokeStyle='#fff';ctx.lineWidth=1.8;p();ctx.stroke();
  }
  else if(ch==='q'||ch==='z'){
   rr(x*S+8,y*S+8,S-16,S-16,9);ctx.fillStyle='rgba(80,220,255,.10)';ctx.fill();
   ctx.strokeStyle=pl?'#e8c872':'rgba(120,225,255,.75)';ctx.lineWidth=1.5;ctx.stroke();
   const p=()=>{ctx.beginPath();if(ch==='q'){ctx.moveTo(cx-18,cy+18);ctx.lineTo(cx+18,cy-18)}else{ctx.moveTo(cx-18,cy-18);ctx.lineTo(cx+18,cy+18)}};
   ctx.save();ctx.lineCap='round';ctx.shadowColor='#7fe6ff';ctx.shadowBlur=10;ctx.strokeStyle='#bff2ff';ctx.lineWidth=6;ctx.setLineDash([7,6]);p();ctx.stroke();ctx.restore();
   ctx.lineCap='round';ctx.strokeStyle='#fff';ctx.lineWidth=1.6;p();ctx.stroke();
  }
  else if(ch==='k'){
   const hit=result.bad&&result.hitK&&result.hitK.has(x+','+y);
   ctx.save();ctx.shadowColor=hit?'#ff3b3b':'#6a3cff';ctx.shadowBlur=hit?24:10;
   ctx.beginPath();ctx.moveTo(cx,cy-21);ctx.lineTo(cx+16,cy);ctx.lineTo(cx,cy+21);ctx.lineTo(cx-16,cy);ctx.closePath();
   const kg=ctx.createLinearGradient(cx-16,cy-21,cx+16,cy+21);kg.addColorStop(0,hit?'#ff7a7a':'#3a2a66');kg.addColorStop(1,hit?'#a01818':'#120a26');
   ctx.fillStyle=kg;ctx.fill();ctx.strokeStyle=hit?'#ffb0b0':'#8a6cff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
   ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx,cy-21);ctx.lineTo(cx,cy+21);ctx.moveTo(cx-16,cy);ctx.lineTo(cx+16,cy);ctx.stroke();
  }
  else if(ch==='P'){
   const pg=ctx.createLinearGradient(cx-22,cy-22,cx+22,cy+20);pg.addColorStop(0,'rgba(255,255,255,.6)');pg.addColorStop(1,'rgba(120,170,255,.18)');
   ctx.beginPath();ctx.moveTo(cx,cy-23);ctx.lineTo(cx+23,cy+19);ctx.lineTo(cx-23,cy+19);ctx.closePath();
   ctx.fillStyle=pg;ctx.fill();ctx.strokeStyle=pl?'#e8c872':'#d7e8ff';ctx.lineWidth=2;ctx.lineJoin='round';ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx,cy-14);ctx.lineTo(cx-10,cy+10);ctx.stroke();
  }
  else if(ch in FM){
   const c=COL[FM[ch]];
   rr(x*S+10,y*S+10,S-20,S-20,10);ctx.globalAlpha=.38;ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1;
   ctx.strokeStyle=pl?'#e8c872':c;ctx.lineWidth=2.5;ctx.stroke();
   ctx.fillStyle='#fff';ctx.font=HF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ch,cx,cy+1);
  }
  else if(ch in TGM){
   const c=COL[TGM[ch]],on=result.lit.has(x+','+y),pu=1+.07*Math.sin(t/280);
   ctx.beginPath();ctx.arc(cx,cy,20,0,7);ctx.fillStyle='#0a0d18';ctx.fill();
   ctx.strokeStyle=c;ctx.lineWidth=2.5;ctx.setLineDash(on?[]:[3,4]);ctx.stroke();ctx.setLineDash([]);
   if(on){
    ctx.save();ctx.shadowColor=c;ctx.shadowBlur=22;ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,12*pu,0,7);ctx.fill();ctx.restore();
    ctx.globalAlpha=.35;ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,25*pu,0,7);ctx.stroke();ctx.globalAlpha=1;
   }else if(!ST.cb){ctx.globalAlpha=.7;ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,4,0,7);ctx.fill();ctx.globalAlpha=1}
   if(ST.cb){ctx.fillStyle=on?'#0a0d18':'#fff';ctx.font=HF;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ch.toUpperCase(),cx,cy+1)}
  }
  else if(ch in doors){
   const dc=COL[TGM[doors[ch]]],op=!!open[ch];
   ctx.save();ctx.globalAlpha=op?.16:1;if(!op){ctx.shadowColor=dc;ctx.shadowBlur=14}
   const g=ctx.createLinearGradient(cx-7,0,cx+7,0);g.addColorStop(0,dc);g.addColorStop(.5,'#fff');g.addColorStop(1,dc);
   rr(cx-7,y*S+3,14,S-6,6);ctx.fillStyle=g;ctx.fill();ctx.restore();
   if(ST.cb&&!op){ctx.fillStyle='#0a0d18';ctx.font='700 11px Cinzel,Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(doors[ch].toUpperCase(),cx,cy)}
  }
 }
}
document.getElementById('reset').onclick=()=>{load(li);draw()};
document.getElementById('prev').onclick=()=>{load(Math.max(0,li-1));draw()};
document.getElementById('next').onclick=()=>{if(li+1<=Prog.unlocked){load(li+1);draw()}else msg('Fase bloqueada: conclua esta primeiro.')};
const Music=(()=>{
 const a=document.getElementById('bgm');let on=false,fade,vol=.55;
 a.loop=true;a.volume=0;
 function ramp(to,ms,done){clearInterval(fade);const from=a.volume,t0=performance.now();fade=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);a.volume=from+(to-from)*k;if(k>=1){clearInterval(fade);if(done)done()}},50)}
 function go(){if(!a.src)a.src=BGM_URL;const p=a.play();if(p&&p.catch)p.catch(()=>{})}
 function start(){if(on)return;on=true;go();ramp(vol,1800)}
 function stop(){if(!on)return;on=false;ramp(0,500,()=>a.pause())}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)a.pause();else if(on)go()});
 function setVol(v){vol=v;if(on){clearInterval(fade);a.volume=v}}
 return {start,stop,setVol,get on(){return on},get el(){return a}};
})();
const DEF={music:true,musicVol:55,sfx:true,sfxVol:70,bright:100,glow:100,calm:false,cb:false,vib:true};
let ST=Object.assign({},DEF);
try{Object.assign(ST,JSON.parse(localStorage.getItem('luminis-settings')||'{}'))}catch(e){}
function saveS(){try{localStorage.setItem('luminis-settings',JSON.stringify(ST))}catch(e){}}
function vib(p){if(ST.vib&&navigator.vibrate){try{navigator.vibrate(p)}catch(e){}}}
const Sfx=(()=>{
 let ac;
 function A(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume();return ac}
 function tone(f,t0,d,type,v){
  const a=A();if(!a)return;const o=a.createOscillator(),g=a.createGain(),T=a.currentTime+t0,V=Math.max(.0002,v*ST.sfxVol/100);
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(V,T+.012);g.gain.exponentialRampToValueAtTime(.0001,T+d);
  o.connect(g);g.connect(a.destination);o.start(T);o.stop(T+d+.05);
 }
 const ok=()=>ST.sfx&&ST.sfxVol>0;
 return {
  tick(){if(ok())tone(620,0,.08,'triangle',.25)},
  place(){if(ok()){tone(523,0,.28,'sine',.28);tone(784,.07,.32,'sine',.2)}},
  remove(){if(ok())tone(330,0,.16,'triangle',.22)},
  win(){if(ok())[523,659,784,1047].forEach((f,i)=>tone(f,i*.11,.65,'sine',.24))}
 };
})();
const TOG=['music','sfx','calm','cb','vib'],RNG=['musicVol','sfxVol','bright','glow'];
function applyS(){
 document.documentElement.style.filter=ST.bright===100?'':'brightness('+ST.bright/100+')';
 document.body.classList.toggle('calm',!!ST.calm);
 Music.setVol(ST.musicVol/100);
}
function syncUI(){
 for(const k of TOG)document.getElementById('s-'+k).checked=!!ST[k];
 for(const k of RNG)document.getElementById('s-'+k).value=ST[k];
}
for(const k of TOG)document.getElementById('s-'+k).onchange=e=>{
 ST[k]=e.target.checked;saveS();applyS();
 if(k==='music'){ST.music?Music.start():Music.stop()}
 if(k==='vib'&&ST.vib)vib(30);
 if(k==='sfx'&&ST.sfx)Sfx.place();
};
for(const k of RNG)document.getElementById('s-'+k).oninput=e=>{ST[k]=+e.target.value;saveS();applyS()};
document.getElementById('s-sfxVol').onchange=()=>Sfx.place();
if(!navigator.vibrate)document.getElementById('row-vib').hidden=true;
const modal=document.getElementById('settings');
function openS(){syncUI();modal.hidden=false;document.getElementById('s-close').focus()}
function closeS(){modal.hidden=true}
document.getElementById('gear').onclick=openS;
document.getElementById('menuSettings').onclick=openS;
document.getElementById('s-close').onclick=closeS;
modal.addEventListener('click',e=>{if(e.target===modal)closeS()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)closeS()});
document.getElementById('s-reset').onclick=()=>{ST=Object.assign({},DEF);saveS();applyS();syncUI();ST.music?Music.start():Music.stop()};
applyS();
const Prog={unlocked:0,done:[],cur:0};
try{Object.assign(Prog,JSON.parse(localStorage.getItem('luminis-progress')||'{}'))}catch(e){}
function saveP(){try{localStorage.setItem('luminis-progress',JSON.stringify(Prog))}catch(e){}}
const World=(()=>{
 const cv=document.getElementById('world'),ui=document.getElementById('worldUI'),u=ui.getContext('2d');
 let gl=null;try{gl=cv.getContext('webgl',{antialias:(window.devicePixelRatio||1)<2,alpha:false,powerPreference:'high-performance'})||cv.getContext('experimental-webgl')}catch(e){}
 let W=300,H=300,dpr=1,vis=false,raf=0,last=0,tm=0,bt=0,ready=false,qs=1,avg=16,slow=0;
 const PATH=[[-12,12,0],[-8,12.5],[-5,11,1],[-2.5,9],[-3,5.5,2],[-6,2.5],[-7,-1,3],[-4.5,-3.5],[-1,-4,4],[2,-2.5],[5,-3,5],[8,-5.5],[8.5,-9,6],[6,-11.5],[2.5,-12,7],[-1,-14.5],[-5,-15,8],[-8,-18],[-6.5,-21.5,9]];
 for(let k=10;k<30;k++){const j=k-9,x=-6.5+9*Math.sin(j*.55)-j*.15,z=-21.5-3.15*j,px=-6.5+9*Math.sin((j-1)*.55)-(j-1)*.15,pz=-21.5-3.15*(j-1);PATH.push([(x+px)/2+(k%2?1.3:-1.3),(z+pz)/2],[x,z,k])}

 const pts=PATH.map(p=>({x:p[0],z:p[1],n:p.length>2?p[2]:-1}));
 const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z));
 const nodes=[];pts.forEach((p,i)=>{if(p.n>=0)nodes[p.n]={x:p.x,z:p.z,s:cum[i],sx:-999,sy:-999}});
 const END=cum[cum.length-1];
 function at(s){s=Math.max(0,Math.min(END,s));let i=1;while(i<cum.length-1&&cum[i]<s)i++;const a=pts[i-1],b=pts[i],l=(cum[i]-cum[i-1])||1,k=(s-cum[i-1])/l;return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,h:Math.atan2(b.x-a.x,b.z-a.z)}}
 function dPath(x,z){let m=1e9;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;let k=((x-a.x)*dx+(z-a.z)*dz)/l2;k=Math.max(0,Math.min(1,k));m=Math.min(m,Math.hypot(x-a.x-dx*k,z-a.z-dz*k))}return m}
 function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const SUN=(()=>{const v=[-.55,.62,.5],l=Math.hypot(...v);return v.map(a=>a/l)})();
 // ---------- geometria (vértice: pos3 normal3 cor3 material param)
 let TF=null,MT=0,MP=0,JIT=0;
 const mat=(m,p)=>{MT=m;MP=p||0};
 function poly(o,p,col,ctr,vp){
  if(TF){p=p.map(TF);if(ctr)ctr=TF(ctr)}
  let nx=0,ny=0,nz=0,mx=0,my=0,mz=0;
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);mx+=a[0];my+=a[1];mz+=a[2]}
  mx/=p.length;my/=p.length;mz/=p.length;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  if(ctr){if(nx*(mx-ctr[0])+ny*(my-ctr[1])+nz*(mz-ctr[2])<0){nx=-nx;ny=-ny;nz=-nz}}else if(ny<0){nx=-nx;ny=-ny;nz=-nz}
  if(MT===2){nx=0;ny=1;nz=0}
  const j=JIT?1+(Math.random()-.5)*JIT:1,r=col[0]/255*j,g=col[1]/255*j,b=col[2]/255*j;
  for(let i=1;i<p.length-1;i++)for(const k of [0,i,i+1]){const q=p[k];o.push(q[0],q[1],q[2],nx,ny,nz,r,g,b,MT,vp?vp[k]:MP)}
 }
 function quad(o,c,ax,ay,w,h,col,m,pr){
  const uv=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(const k of [0,1,2,0,2,3]){const a=uv[k][0],b=uv[k][1];o.push(c[0]+ax[0]*a*w+ay[0]*b*h,c[1]+ax[1]*a*w+ay[1]*b*h,c[2]+ax[2]*a*w+ay[2]*b*h,a,b,0,col[0],col[1],col[2],m,pr)}
 }
 const BF=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
 function box(o,x,y,z,w,h,d,col){const hx=w/2,hz=d/2,y1=y+h,c=[x,y+h/2,z];const v=[[x-hx,y,z-hz],[x+hx,y,z-hz],[x+hx,y,z+hz],[x-hx,y,z+hz],[x-hx,y1,z-hz],[x+hx,y1,z-hz],[x+hx,y1,z+hz],[x-hx,y1,z+hz]];for(const f of BF)poly(o,f.map(i=>v[i]),col,c)}
 function cyl(o,x,y,z,r,h,n,col){const c=[x,y+h/2,z],top=[];for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832,x0=x+Math.cos(a0)*r,z0=z+Math.sin(a0)*r,x1=x+Math.cos(a1)*r,z1=z+Math.sin(a1)*r;poly(o,[[x0,y,z0],[x1,y,z1],[x1,y+h,z1],[x0,y+h,z0]],col,c);top.push([x0,y+h,z0])}poly(o,top,col,c)}
 function cone(o,x,y,z,r,h,n,col){const c=[x,y+h*.35,z],ap=[x,y+h,z];for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832;poly(o,[[x+Math.cos(a0)*r,y,z+Math.sin(a0)*r],[x+Math.cos(a1)*r,y,z+Math.sin(a1)*r],ap],col,c)}}
 function sph(o,x,y,z,r,col,ns,nl){const c=[x,y,z];const ring=j=>{const la=-Math.PI/2+Math.PI*j/nl,cy=Math.cos(la),sy=Math.sin(la),a=[];for(let i=0;i<ns;i++){const lo=i/ns*6.2832;a.push([x+Math.cos(lo)*cy*r,y+sy*r,z+Math.sin(lo)*cy*r])}return a};let prev=ring(0);for(let j=1;j<=nl;j++){const cur=ring(j);for(let i=0;i<ns;i++){const i2=(i+1)%ns;poly(o,[prev[i],prev[i2],cur[i2],cur[i]],col,c)}prev=cur}}
 function disc(o,x,z,r,n,col,y){const a=[];for(let i=0;i<n;i++){const t=i/n*6.2832;a.push([x+Math.cos(t)*r,y,z+Math.sin(t)*r])}poly(o,a,col,null)}
 // ---------- cenário estático
 let OPS=[],SHS=[],nOP=0,nSH=0;
 function buildStatic(){
  const o=OPS,R=rng(11);JIT=.07;mat(0);
  poly(o,[[-500,0,-500],[500,0,-500],[500,0,500],[-500,0,500]],[96,150,72],null);
  // trilha com borda
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),ux=-dz/l,uz=dx/l;
   for(const [w,y,c] of [[1.3,.045,[158,118,76]],[.98,.055,[203,162,106]]])poly(o,[[a.x+ux*w,y,a.z+uz*w],[b.x+ux*w,y,b.z+uz*w],[b.x-ux*w,y,b.z-uz*w],[a.x-ux*w,y,a.z-uz*w]],c,null)}
  pts.forEach(p=>{disc(o,p.x,p.z,1.3,14,[158,118,76],.045);disc(o,p.x,p.z,.98,14,[203,162,106],.055)});
  for(let i=0;i<80;i++){const p=at(R()*END),sd=R()<.5?-1:1,off=sd*(1.4+R()*.35);sph(o,p.x+Math.cos(p.h)*off,.07,p.z-Math.sin(p.h)*off,.09+R()*.11,[154,148,150],5,2)}
  // lagoa
  const pond=(r,y,c,m)=>{mat(m);const a=[];for(let i=0;i<18;i++){const t=i/18*6.2832;a.push([16+Math.cos(t)*r*(1+.12*Math.sin(t*3)),y,-6+Math.sin(t)*r*.8])}poly(o,a,c,null)};
  pond(5.2,.035,[190,172,126],0);pond(4.5,.045,[66,134,186],1);mat(0);
  for(const [x,z] of [[14.5,-5],[17.5,-7],[15.5,-7.3],[18,-4.8]]){disc(o,x,z,.5,8,[74,152,84],.06)}
  disc(o,17.5,-7,.14,6,[250,170,200],.08);
  // campo arado
  for(let i=0;i<9;i++){const z0=8+i*1.1;poly(o,[[12,.03,z0],[27,.03,z0],[27,.03,z0+.8],[12,.03,z0+.8]],i%2?[124,88,60]:[108,74,50],null)}
  for(let i=0;i<9;i++)for(let j=0;j<10;j++)cone(o,12.8+j*1.5,.03,8.4+i*1.1,.14,.42,5,[96,172,80]);
  // celeiro
  const bx=-18,bz=9,hx=2.8,hz=2.3;mat(5);
  box(o,bx,0,bz,hx*2,3,hz*2,[178,60,52]);
  mat(0);const rc=[104,66,52],rcen=[bx,3.6,bz],wc=[178,60,52];
  poly(o,[[bx-hx,3,bz+hz],[bx+hx,3,bz+hz],[bx,4.8,bz+hz]],wc,rcen);poly(o,[[bx-hx,3,bz-hz],[bx+hx,3,bz-hz],[bx,4.8,bz-hz]],wc,rcen);
  for(const sd of [-1,1])poly(o,[[bx+sd*(hx+.3),2.9,bz+hz+.3],[bx+sd*(hx+.3),2.9,bz-hz-.3],[bx,4.95,bz-hz-.3],[bx,4.95,bz+hz+.3]],rc,rcen);
  box(o,bx,4.9,bz,.16,.12,hz*2+.7,[70,44,36]);
  mat(5);box(o,bx,0,bz+hz+.03,1.8,2.3,.1,[232,222,200]);mat(0);
  box(o,bx-.95,0,bz+hz+.07,.1,2.4,.08,[250,246,238]);box(o,bx+.95,0,bz+hz+.07,.1,2.4,.08,[250,246,238]);box(o,bx,2.3,bz+hz+.07,2,.1,.08,[250,246,238]);
  box(o,bx,3.25,bz+hz+.04,.8,.8,.08,[44,34,32]);box(o,bx,3.62,bz+hz+.07,.96,.08,.08,[250,246,238]);box(o,bx,2.88,bz+hz+.07,.96,.08,.08,[250,246,238]);
  // cerca e feno
  mat(5);for(let i=0;i<9;i++){const fx=-15+i*1.3;box(o,fx,0,15.5,.16,1.1,.16,[124,90,58]);if(i<8){box(o,fx+.65,.35,15.5,1.3,.09,.07,[154,116,78]);box(o,fx+.65,.75,15.5,1.3,.09,.07,[154,116,78])}}mat(0);
  cyl(o,-12.5,0,7.2,.7,.95,10,[226,194,96]);cyl(o,-14,0,6.6,.7,.95,10,[216,184,88]);cyl(o,-13.2,.95,6.9,.6,.85,10,[226,194,96]);
  // árvores
  const placed=[];
  for(let k=0;k<3000&&placed.length<190;k++){
   const x=-80+R()*160,z=-130+R()*170;
   if(dPath(x,z)<3.8||Math.hypot(x-bx,z-bz)<8.5||Math.hypot(x-16,z+6)<8||(x>10&&x<29&&z>6&&z<20)||(z>14&&z<17&&x>-17&&x<-3))continue;
   if(placed.some(q=>Math.hypot(q.x-x,q.z-z)<3.2))continue;
   placed.push({x,z,sc:.85+R()*.65,kind:R()<.55?0:1,apple:R()<.4,tone:R()});
  }
  for(const t of placed){
   const {x,z,sc}=t,gv=t.tone*24;
   quad(SHS,[x+.9*sc,.03,z-.5*sc],[1,0,0],[0,0,1],2.1*sc,1.8*sc,[0,0,0],11,.36);
   const far=dPath(x,z)>24;
   mat(5);cyl(o,x,0,z,.25*sc,1.7*sc,far?5:7,[112,78,50]);mat(0);
   if(far){const c=t.kind?[48+gv,124+gv*.6,70]:[62+gv,146+gv*.6,66];if(t.kind)cone(o,x,1.3*sc,z,1.6*sc,4.6*sc,6,c);else sph(o,x,2.7*sc,z,1.6*sc,c,7,4)}
   else if(t.kind===0){
    const cy=2.7*sc,r=1.55*sc,c=[62+gv,146+gv*.6,66];
    sph(o,x,cy,z,r,c,9,5);sph(o,x+r*.55,cy-r*.25,z+r*.2,r*.7,[c[0]+8,c[1]+8,c[2]],8,4);sph(o,x-r*.5,cy-r*.15,z-r*.3,r*.65,[c[0]-6,c[1]+4,c[2]],8,4);
    if(t.apple){mat(8);for(let a=0;a<6;a++){const th=R()*6.2832,el=R()*.8-.3,d=[Math.cos(th)*Math.cos(el),Math.sin(el),Math.sin(th)*Math.cos(el)];sph(o,x+d[0]*r*1.04,cy+d[1]*r*1.04,z+d[2]*r*1.04,.2,[216,50,50],6,3)}mat(0)}
   }else{
    cone(o,x,1.3*sc,z,1.65*sc,2.5*sc,9,[44+gv,118+gv*.6,66]);cone(o,x,2.7*sc,z,1.2*sc,2.2*sc,9,[52+gv,132+gv*.6,72]);cone(o,x,3.9*sc,z,.78*sc,1.7*sc,9,[62+gv,146+gv*.6,80]);
   }
  }
  // pedras
  for(let i=0;i<50;i++){const x=-60+R()*120,z=-120+R()*150;if(dPath(x,z)<2.5||Math.hypot(x-16,z+6)<6)continue;const r=.35+R()*.6;sph(o,x,r*.35,z,r,[138,136,144],6,3);quad(SHS,[x+.3,.03,z-.2],[1,0,0],[0,0,1],r*1.5,r*1.2,[0,0,0],11,.3)}
  // grama
  mat(2);
  for(let i=0;i<5200;i++){
   const gp=at(R()*END),x=gp.x+(R()-.5)*56,z=gp.z+(R()-.5)*56;
   if(dPath(x,z)<1.7||Math.hypot(x-16,z+6)<5.6||(x>11&&x<28&&z>7&&z<18.5)||Math.hypot(x-bx,z-bz)<4.2)continue;
   const gc=[60+R()*16,112+R()*22,54];
   for(let b=0;b<3;b++){
    const a=R()*6.2832,ln=.07+R()*.12,hh=.3+R()*.32,wd=.075,px=-Math.sin(a)*wd,pz=Math.cos(a)*wd,bxp=x+(R()-.5)*.14,bzp=z+(R()-.5)*.14;
    poly(o,[[bxp+px,0,bzp+pz],[bxp-px,0,bzp-pz],[bxp+Math.cos(a)*ln,hh,bzp+Math.sin(a)*ln]],gc,null,[0,0,1]);
   }
  }
  mat(0);
  for(let i=0;i<260;i++){
   const fp=at(R()*END),x=fp.x+(R()-.5)*50,z=fp.z+(R()-.5)*50;if(dPath(x,z)<1.8||Math.hypot(x-16,z+6)<6||(x>11&&x<28&&z>7&&z<18.5)||Math.hypot(x-bx,z-bz)<4.5)continue;
   const fc=[[250,250,246],[250,214,90],[246,150,190],[170,150,246]][(R()*4)|0];
   box(o,x,0,z,.025,.3,.025,[70,130,60]);sph(o,x,.34,z,.09,fc,5,2);
  }
  // colinas e montanhas
  JIT=.05;
  for(let i=0;i<34;i++){const a=i/34*6.2832+R()*.12,d=105+R()*30,r=22+R()*20,h=8+R()*12,hx0=Math.cos(a)*d,hz0=Math.sin(a)*d;
   TF=p=>[p[0],p[1]*(h/r),p[2]];sph(o,hx0,0,hz0,r,[66+R()*18,122+R()*16,70],10,4);TF=null}
  for(let i=0;i<30;i++){const a=i/30*6.2832+R()*.18,d=160+R()*36,r=32+R()*26,h=42+R()*46,mx0=Math.cos(a)*d,mz0=Math.sin(a)*d,mc=[92+R()*20,88+R()*16,146+R()*18];
   cone(o,mx0,0,mz0,r,h,7,mc);cone(o,mx0,h*.62,mz0,r*.4,h*.38,7,[244,242,250])}
  JIT=0;nOP=o.length/11;nSH=SHS.length/11;
 }
 // ---------- Newton
 const nw={s:0,ts:0,yaw:0,ph:0,moving:false,tgt:0};
 function addNewton(o,pos,yaw,walk,ph,tm2){
  const sc=1.25,sw=walk?Math.sin(ph)*.75:0,bob=walk?Math.abs(Math.sin(ph))*.07:Math.sin(tm2*2)*.015;
  const mk=(piv,rx)=>p=>{let x=p[0],y=p[1]-piv[1],z=p[2]-piv[2];const c=Math.cos(rx),s=Math.sin(rx),y2=y*c-z*s,z2=y*s+z*c;y=y2+piv[1]+bob;z=z2+piv[2];const cy=Math.cos(yaw),sy=Math.sin(yaw);return[pos.x+(x*cy+z*sy)*sc,pos.y+y*sc,pos.z+(-x*sy+z*cy)*sc]};
  const coat=[39,64,112],skin=[240,200,160],wig=[238,232,220],dark=[46,34,28];
  TF=mk([0,.55,0],sw);box(o,-.15,0,0,.22,.55,.26,dark);box(o,-.15,0,.08,.24,.1,.38,[24,20,18]);
  TF=mk([0,.55,0],-sw);box(o,.15,0,0,.22,.55,.26,dark);box(o,.15,0,.08,.24,.1,.38,[24,20,18]);
  TF=mk([0,0,0],0);box(o,0,.5,0,.66,.62,.38,coat);box(o,0,.28,0,.72,.3,.44,coat);box(o,0,.96,.2,.22,.15,.07,[246,242,232]);
  TF=mk([.42,1.1,0],-sw);box(o,.42,.6,0,.17,.52,.19,coat);box(o,.42,.5,0,.15,.12,.17,skin);
  TF=mk([-.42,1.1,0],sw);box(o,-.42,.6,0,.17,.52,.19,coat);box(o,-.42,.5,0,.15,.12,.17,skin);
  TF=mk([0,0,0],0);sph(o,0,1.36,.04,.27,skin,8,5);
  box(o,-.09,1.37,.3,.06,.08,.06,[30,24,24]);box(o,.09,1.37,.3,.06,.08,.06,[30,24,24]);
  sph(o,0,1.43,-.1,.37,wig,9,5);sph(o,-.34,1.2,-.04,.17,wig,6,3);sph(o,.34,1.2,-.04,.17,wig,6,3);sph(o,0,1.12,-.3,.21,wig,6,3);
  TF=null;
 }
 // ---------- maçãs soltas
 const AP=[];(function(){const R=rng(23);let n=0;while(AP.length<30&&n++<3000){const ap=at(R()*END),x=ap.x+(R()-.5)*36,z=ap.z+(R()-.5)*36;if(dPath(x,z)<3.2||AP.some(a=>Math.hypot(a.x-x,a.z-z)<10)||Math.hypot(x+18,z-9)<5)continue;AP.push({x,z,h:2.6+R()*2.4,ph:R()*6.28,dir:R()*6.28,amp:1.2+R()*1.8,per:10+R()*9,bob:.25+R()*.2,spin:.25+R()*.35})}})();
 // ---------- câmera
 const cam={yaw:0,user:0,pitch:.46,dist:20},T={x:0,z:0},FOV=.95;
 let C=[0,0,0],fw=[0,0,-1],rt=[1,0,0],up=[0,1,0],VP=new Float32Array(16),F=500;
 function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
 function setCam(){
  const yaw=cam.yaw+cam.user,cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  fw=[Math.sin(yaw)*cp,-sp,-Math.cos(yaw)*cp];rt=[Math.cos(yaw),0,Math.sin(yaw)];
  up=[rt[1]*fw[2]-rt[2]*fw[1],rt[2]*fw[0]-rt[0]*fw[2],rt[0]*fw[1]-rt[1]*fw[0]];
  C=[T.x-fw[0]*cam.dist,1.2-fw[1]*cam.dist,T.z-fw[2]*cam.dist];
  const f=1/Math.tan(FOV/2),a=W/H,n=.5,fa=500;
  const P=new Float32Array([f/a,0,0,0,0,f,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);
  const V=new Float32Array([rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,-(rt[0]*C[0]+rt[1]*C[1]+rt[2]*C[2]),-(up[0]*C[0]+up[1]*C[1]+up[2]*C[2]),fw[0]*C[0]+fw[1]*C[1]+fw[2]*C[2],1]);
  VP=mul(P,V);F=(H*.5)/Math.tan(FOV/2);
 }
 function projp(x,y,z){const cx=VP[0]*x+VP[4]*y+VP[8]*z+VP[12],cy=VP[1]*x+VP[5]*y+VP[9]*z+VP[13],cw=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];if(cw<.3)return null;return[(cx/cw*.5+.5)*W,(1-(cy/cw*.5+.5))*H,cw]}
 // ---------- brilho (explosões de luz ao pisar nas fases)
 const bursts=[],passed=nodes.map(()=>false);
 function burst(i,kind){
  const n=nodes[i],big=kind!=='pass',parts=[];
  for(let k=0;k<(big?22:7);k++){const a=Math.random()*6.2832,sp=.6+Math.random()*1.9;parts.push({vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,vy:2.6+Math.random()*3.4,s:.26+Math.random()*.26})}
  bursts.push({x:n.x,z:n.z,t:0,big,col:kind==='done'?[.62,1,.74]:[1,.84,.42],parts});
 }
 // ---------- cena dinâmica
 function dynamic(){
  const op=[],sh=[],ad=[];JIT=0;TF=null;mat(0);
  nodes.forEach((n,i)=>{
   const lock=i>Prog.unlocked,done=!!Prog.done[i],front=!lock&&!done,cur=i===nw.tgt&&!nw.moving;
   const base=lock?[128,128,142]:done?[92,184,118]:[238,192,84],pul=.5+.5*Math.sin(tm*3+i);
   cyl(op,n.x,0,n.z,1.35,.3,14,base);
   mat(10,lock?0:front?.45+.35*pul:.22);cyl(op,n.x,.3,n.z,.98,.05,14,lock?[150,150,164]:done?[132,216,152]:[255,226,140]);mat(5);
   box(op,n.x+1.6,0,n.z-.2,.13,1.7,.13,[116,84,54]);mat(0);
   box(op,n.x+1.95,1.25,n.z-.2,.7,.42,.05,lock?[110,110,124]:done?[70,170,100]:[214,60,60]);
   quad(sh,[n.x+.4,.04,n.z-.3],[1,0,0],[0,0,1],1.9,1.6,[0,0,0],11,.28);
   if(!lock){
    const col=done?[.45,1,.6]:[1,.84,.4],k=done?.3:1;
    quad(ad,[n.x,.4,n.z],[1,0,0],[0,0,1],done?2.3:3,done?2.3:3,col,3,(.5+.2*pul)*k);
    if(front||cur){const hh=front?5:3.4,ia=(front?.55:.35)*(.75+.25*pul);
     quad(ad,[n.x,.3+hh/2,n.z],[1,0,0],[0,1,0],.8,hh/2,col,4,ia);quad(ad,[n.x,.3+hh/2,n.z],[0,0,1],[0,1,0],.8,hh/2,col,4,ia)}
   }
  });
  for(const a of AP){
   const ph=tm*6.2832/a.per+a.ph,x=a.x+Math.cos(a.dir)*a.amp*Math.sin(ph),z=a.z+Math.sin(a.dir)*a.amp*Math.sin(ph),y=a.h+Math.sin(tm*.9+a.ph)*a.bob,sp=tm*a.spin;
   mat(8);sph(op,x,y,z,.42,[216,48,48],8,5);mat(0);
   box(op,x,y+.38,z,.05,.16,.05,[100,70,44]);
   const cs=Math.cos(sp),sn=Math.sin(sp);TF=p=>{const dx=p[0]-x,dz=p[2]-z;return[x+dx*cs+dz*sn,p[1],z-dx*sn+dz*cs]};
   box(op,x+.14,y+.46,z,.26,.04,.13,[72,164,72]);TF=null;
   quad(ad,[x,y,z],rt,up,1.1,1.1,[1,.55,.3],3,.2);
   const s=1-Math.min(.5,(y-2)*.08);quad(sh,[x,.03,z],[1,0,0],[0,0,1],.5*s,.5*s,[0,0,0],11,.3);
  }
  const p=at(nw.s);let dn=9;for(const n of nodes)dn=Math.min(dn,Math.hypot(p.x-n.x,p.z-n.z));
  const lift=.34*Math.max(0,Math.min(1,(1.5-dn)/.5));
  addNewton(op,{x:p.x,y:.06+lift,z:p.z},nw.yaw,nw.moving,nw.ph,tm);
  quad(sh,[p.x+.1,.07+lift,p.z-.05],[1,0,0],[0,0,1],.8,.7,[0,0,0],11,.4);
  for(const b of bursts){
   const k=b.t/1.5,e=1-Math.pow(1-k,3),fade=Math.pow(1-k,1.6),sc=b.big?1:.55;
   quad(ad,[b.x,.42,b.z],[1,0,0],[0,0,1],1+4.4*e*sc,1+4.4*e*sc,b.col,6,fade*sc*1.1);
   if(b.big&&b.t>.15){const k2=(b.t-.15)/1.5,e2=1-Math.pow(1-k2,3);quad(ad,[b.x,.43,b.z],[1,0,0],[0,0,1],1+3*e2,1+3*e2,b.col,6,Math.pow(Math.max(0,1-k2),1.6)*.7)}
   const pw=.7+.7*k,pi=Math.pow(1-k,2)*(b.big?1.5:.8);
   quad(ad,[b.x,.3+3.4,b.z],[1,0,0],[0,1,0],pw,3.4,b.col,4,pi);quad(ad,[b.x,.3+3.4,b.z],[0,0,1],[0,1,0],pw,3.4,b.col,4,pi);
   if(k<.6)quad(ad,[b.x,.9,b.z],rt,up,2.4*(.6+k),2.4*(.6+k),[1,.95,.8],3,Math.pow(1-k/.6,2)*1.1*sc);
   for(const q of b.parts){const y=.5+q.vy*b.t-4.6*b.t*b.t;if(y<.25)continue;quad(ad,[b.x+q.vx*b.t,y,b.z+q.vz*b.t],rt,up,q.s*(1-k*.6),q.s*(1-k*.6),[1,.95,.75],7,Math.pow(1-k,1.1)*1.4)}
  }
  return {op,sh,ad};
 }
 // ---------- WebGL
 let pMain,pSky,uM={},uS={},sBuf,hOP,hSH,dBuf;
 const SKY=`uniform vec3 uSun;
vec3 sky(vec3 d){
 float h=clamp(d.y,0.,1.);
 vec3 hor=vec3(.98,.62,.46),mid=vec3(.58,.42,.66),top=vec3(.13,.17,.42);
 vec3 c=mix(hor,mid,smoothstep(0.,.2,h));
 c=mix(c,top,smoothstep(.15,.75,h));
 float s=max(dot(d,uSun),0.);
 c+=vec3(1.,.72,.42)*pow(s,40.)*.85+vec3(1.,.55,.35)*pow(s,5.)*.22;
 c+=vec3(1.,.95,.8)*smoothstep(.9985,.9996,s);
 return c;
}`;
 const VS=`attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute vec2 aM;
uniform mat4 uVP;uniform float uT;
varying vec3 vP;varying vec3 vN;varying vec3 vC;varying vec2 vM;
void main(){
 vec3 p=aP;
 if(aM.x>1.5&&aM.x<2.5){p.x+=sin(uT*1.7+aP.x*.8+aP.z*.6)*.1*aM.y;p.z+=cos(uT*1.3+aP.z*.7+aP.x*.3)*.06*aM.y;}
 vP=p;vN=aN;vC=aC;vM=aM;
 gl_Position=uVP*vec4(p,1.);
}`;
 const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`+SKY+`
uniform vec3 uCam;uniform float uT;
varying vec3 vP;varying vec3 vN;varying vec3 vC;varying vec2 vM;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 float m=vM.x;vec2 uv=vN.xy;
 if(m>10.5){float r=length(uv);gl_FragColor=vec4(0.,0.,0.,pow(max(1.-r,0.),1.6)*vM.y);return;}
 if(m>2.5&&m<3.5){float r=length(uv);float a=pow(max(1.-r,0.),2.2);gl_FragColor=vec4(vC*(a*vM.y*1.6),1.);return;}
 if(m>3.5&&m<4.5){float v=uv.y*.5+.5;float a=pow(max(1.-abs(uv.x),0.),1.8)*pow(max(1.-v,0.),1.2)*smoothstep(0.,.08,v);gl_FragColor=vec4(vC*(a*vM.y*1.5),1.);return;}
 if(m>5.5&&m<6.5){float r=length(uv);float a=exp(-pow((r-.82)/.11,2.))*(1.-smoothstep(.9,1.,r));gl_FragColor=vec4(vC*(a*vM.y*1.8),1.);return;}
 if(m>6.5&&m<7.5){float r=length(uv);float st=exp(-abs(uv.x)*16.)*max(1.-abs(uv.y),0.)+exp(-abs(uv.y)*16.)*max(1.-abs(uv.x),0.);float a=st+pow(max(1.-r,0.),3.)*.9;gl_FragColor=vec4(vC*(a*vM.y*1.6),1.);return;}
 vec3 toC=uCam-vP;float dist=length(toC);vec3 V=toC/dist;
 vec3 N=normalize(vN);vec3 base=vC;
 float g=step(base.r*1.04,base.g);
 bool std=(m<.5)||(m>4.5&&m<5.5)||(m>7.5&&m<8.5)||(m>9.5&&m<10.5);
 if(std){float n3=noise(vec2(vP.x+vP.z*.7,vP.y*1.3)*2.4);base*=.93+.14*n3;}
 if(m<.5&&N.y>.9&&vP.y<.2){
  float n=noise(vP.xz*.35)*.55+noise(vP.xz*1.7)*.3+noise(vP.xz*6.)*.15;
  base*=.86+.3*n;
  float st=sin(vP.x*.55)*.5+.5;base*=1.+g*(st-.5)*.08;
  float f=step(.94,hash(floor(vP.xz*9.)));base*=1.+f*.12*(1.-g*.5);
 }
 if(m>4.5&&m<5.5){float k=vP.x*5.+vP.z*5.;float ln=smoothstep(.9,1.,abs(sin(k*1.7)));base*=1.-ln*.22;base*=.95+.1*noise(vec2(k*.4,vP.y*6.));}
 float dif=max(dot(N,uSun),0.);
 vec3 amb=mix(vec3(.30,.27,.38),vec3(.60,.64,.80),N.y*.5+.5);
 vec3 col;
 if(m>.5&&m<1.5){
  vec3 N2=normalize(vec3(sin(vP.x*1.6+uT*1.1)*.05,1.,cos(vP.z*1.9-uT*.9)*.05));
  vec3 R=reflect(-V,N2);float fr=pow(1.-max(dot(V,N2),0.),3.);
  col=mix(base*(.55+.4*max(dot(N2,uSun),0.)),sky(R),.25+.5*fr);
  col+=vec3(1.,.9,.7)*pow(max(dot(reflect(-uSun,N2),V),0.),60.)*.8;
 }else if(m>1.5&&m<2.5){
  col=mix(base*.55,base*1.5,vM.y)*(amb+vec3(1.,.84,.62)*dif*.9);
 }else{
  col=base*(amb+vec3(1.,.84,.62)*dif*.9);
  if(m>7.5&&m<8.5){vec3 Hh=normalize(uSun+V);col+=vec3(1.,.93,.8)*pow(max(dot(N,Hh),0.),26.)*.6+base*.12*pow(1.-max(dot(N,V),0.),2.);}
  if(m>9.5&&m<10.5)col+=base*vM.y*1.1;
 }
 vec3 fd=-V;fd.y=min(fd.y,0.)*.2;
 float f=1.-exp(-pow(max(dist-26.,0.)*.0105,1.5));
 col=mix(col,sky(normalize(fd)),clamp(f,0.,1.));
 gl_FragColor=vec4(col,1.);
}`;
 const SVS=`attribute vec2 aQ;varying vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,1.,1.);}`;
 const SFS=`precision mediump float;`+SKY+`
uniform vec3 uRt;uniform vec3 uUp;uniform vec3 uFw;uniform vec2 uTan;varying vec2 vQ;
void main(){vec3 d=normalize(uFw+uRt*vQ.x*uTan.x+uUp*vQ.y*uTan.y);gl_FragColor=vec4(sky(d),1.);}`;
 function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('shader: '+gl.getShaderInfoLog(s));return s}
 function prog(v,f,attrs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));attrs.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link: '+gl.getProgramInfoLog(p));return p}
 function setupGL(){
  pMain=prog(VS,FS,['aP','aN','aC','aM']);pSky=prog(SVS,SFS,['aQ']);
  for(const k of ['uVP','uT','uCam','uSun'])uM[k]=gl.getUniformLocation(pMain,k);
  for(const k of ['uRt','uUp','uFw','uTan','uSun'])uS[k]=gl.getUniformLocation(pSky,k);
  sBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  hOP=gl.createBuffer();hSH=gl.createBuffer();dBuf=gl.createBuffer();
  buildStatic();
  gl.bindBuffer(gl.ARRAY_BUFFER,hOP);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(OPS),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,hSH);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(SHS),gl.STATIC_DRAW);
  OPS=[];SHS=[];
 }
 function ptr(){const s=44;gl.vertexAttribPointer(0,3,gl.FLOAT,false,s,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,s,12);gl.vertexAttribPointer(2,3,gl.FLOAT,false,s,24);gl.vertexAttribPointer(3,2,gl.FLOAT,false,s,36)}
 function drawSta(b,n){gl.bindBuffer(gl.ARRAY_BUFFER,b);ptr();gl.drawArrays(gl.TRIANGLES,0,n)}
 function drawDyn(a){if(!a.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,dBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);ptr();gl.drawArrays(gl.TRIANGLES,0,a.length/11)}
 function renderGL(){
  gl.viewport(0,0,W,H);setCam();
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(pSky);
  gl.uniform3fv(uS.uRt,rt);gl.uniform3fv(uS.uUp,up);gl.uniform3fv(uS.uFw,fw);gl.uniform3fv(uS.uSun,SUN);
  gl.uniform2f(uS.uTan,Math.tan(FOV/2)*W/H,Math.tan(FOV/2));
  for(let i=1;i<4;i++)gl.disableVertexAttribArray(i);gl.enableVertexAttribArray(0);
  gl.bindBuffer(gl.ARRAY_BUFFER,sBuf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(pMain);gl.enable(gl.DEPTH_TEST);
  for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
  gl.uniformMatrix4fv(uM.uVP,false,VP);gl.uniform1f(uM.uT,tm);gl.uniform3fv(uM.uCam,C);gl.uniform3fv(uM.uSun,SUN);
  const d=dynamic();
  drawSta(hOP,nOP);drawDyn(d.op);
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  drawSta(hSH,nSH);drawDyn(d.sh);
  gl.blendFunc(gl.ONE,gl.ONE);drawDyn(d.ad);
  gl.depthMask(true);gl.disable(gl.BLEND);
  drawLabels();
 }
 // ---------- rótulos (camada 2D por cima)
 function drawLabels(){
  u.clearRect(0,0,W,H);u.textAlign='center';u.textBaseline='middle';
  nodes.forEach((n,i)=>{
   const s=projp(n.x,2.7,n.z),b=projp(n.x,.3,n.z);if(!s||!b){n.sx=-999;n.sy=-999;return}
   n.sx=b[0];n.sy=b[1];
   const lock=i>Prog.unlocked,done=!!Prog.done[i],r=Math.max(11*dpr,Math.min(22*dpr,F*.55/s[2])),near=i===nw.tgt;
   u.beginPath();u.arc(s[0],s[1],r,0,6.2832);
   u.shadowColor=lock?'transparent':done?'rgba(90,230,140,.9)':'rgba(255,210,100,.95)';u.shadowBlur=lock?0:12*dpr;
   u.fillStyle=lock?'rgba(40,44,62,.92)':done?'rgba(60,150,92,.96)':'rgba(238,192,84,.98)';u.fill();u.shadowBlur=0;
   u.lineWidth=(near?3:2)*dpr;u.strokeStyle=near?'#fff':lock?'#7d8296':'#fff3c4';u.stroke();
   u.fillStyle=lock?'#aeb2c4':'#1a1405';u.font='700 '+Math.round(r)+'px Cinzel,Georgia,serif';u.fillText(String(i+1),s[0],s[1]+1);
  });
 }
 function drawFallback(){
  u.clearRect(0,0,W,H);u.fillStyle='#4f7f48';u.fillRect(0,0,W,H);
  const k=Math.min(W/30,H/38),P=(x,z)=>[W/2+(x+2)*k,H/2+(z+5)*k];
  u.strokeStyle='#cba46a';u.lineWidth=k*1.3;u.lineJoin='round';u.beginPath();pts.forEach((p,i)=>{const q=P(p.x,p.z);i?u.lineTo(q[0],q[1]):u.moveTo(q[0],q[1])});u.stroke();
  u.textAlign='center';u.textBaseline='middle';
  nodes.forEach((n,i)=>{const q=P(n.x,n.z);n.sx=q[0];n.sy=q[1];const lock=i>Prog.unlocked,done=!!Prog.done[i];
   u.beginPath();u.arc(q[0],q[1],k*1.1,0,6.2832);u.fillStyle=lock?'#6a6f86':done?'#3c966b':'#eec054';u.fill();u.fillStyle=lock?'#d2d6e6':'#1a1405';u.font='700 '+Math.round(k*1.2)+'px Georgia,serif';u.fillText(String(i+1),q[0],q[1]+1)});
  const p=at(nw.s),q=P(p.x,p.z);u.beginPath();u.arc(q[0],q[1],k*.7,0,6.2832);u.fillStyle='#27406b';u.fill();u.strokeStyle='#fff';u.lineWidth=2;u.stroke();
 }
 // ---------- lógica
 const toast=document.getElementById('mapToast');let toastT=0;
 function say(t){toast.textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>{toast.textContent=''},1900)}
 function curNode(){for(let i=0;i<nodes.length;i++)if(Math.abs(nw.s-nodes[i].s)<.06)return i;return -1}
 const card=document.getElementById('mapcard');
 function updateCard(){
  const i=curNode();
  if(!vis||nw.moving||i<0){card.hidden=true;return}
  card.hidden=false;
  document.getElementById('mcNum').textContent='Fase '+(i+1)+' de '+levels.length+(Prog.done[i]?' · Concluída':'');
  document.getElementById('mcName').textContent=levels[i].name;
 }
 function chip(){document.getElementById('mapChip').textContent=Prog.done.filter(Boolean).length+' / '+levels.length}
 function walkTo(i){if(i<0||i>=nodes.length)return;if(i>Prog.unlocked){say('Fase bloqueada. Conclua a anterior.');Sfx.remove();return}nw.tgt=i;nw.ts=nodes[i].s;updateCard()}
 function enter(i){Prog.cur=i;saveP();Sfx.place();enterLevel(i)}
 function tap(i){if(i>Prog.unlocked){walkTo(i);return}if(curNode()===i&&!nw.moving)enter(i);else walkTo(i)}
 function update(dt){
  for(let i=bursts.length-1;i>=0;i--){bursts[i].t+=dt;if(bursts[i].t>1.5)bursts.splice(i,1)}
  const d=nw.ts-nw.s;
  if(Math.abs(d)>.001){
   const dir=Math.sign(d);nw.s+=dir*Math.min(Math.abs(d),7*dt);nw.ph+=dt*11;
   const was=nw.moving;nw.moving=true;if(!was)updateCard();
   const h=at(nw.s).h+(dir<0?Math.PI:0);let df=h-nw.yaw;while(df>Math.PI)df-=6.2832;while(df<-Math.PI)df+=6.2832;nw.yaw+=df*Math.min(1,dt*12);
   nodes.forEach((n,i)=>{const dd=Math.abs(nw.s-n.s);if(dd<.14&&!passed[i]){passed[i]=true;if(Math.abs(nw.ts-n.s)>.01){burst(i,'pass');Sfx.tick()}}else if(dd>1.3)passed[i]=false});
  }else if(nw.moving){
   nw.moving=false;nw.s=nw.ts;const i=curNode();
   if(i>=0){Prog.cur=i;saveP();burst(i,'arrive');Sfx.place();passed[i]=true}
   updateCard();
  }
  const p=at(nw.s),k=1-Math.exp(-dt*4);T.x+=(p.x-T.x)*k;T.z+=(p.z-T.z)*k;
 }
 function resize(){const r=cv.getBoundingClientRect();dpr=Math.min(1.75,window.devicePixelRatio||1)*qs;const w=Math.max(200,Math.round(r.width*dpr)),h=Math.max(200,Math.round(r.height*dpr));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}if(ui.width!==w||ui.height!==h){ui.width=w;ui.height=h}W=cv.width;H=cv.height}
 function frame(now){
  if(!vis){raf=0;return}
  const raw=(now-last)/1000||0,dt=Math.min(.05,raw);last=now;bt+=dt;if(!ST.calm)tm+=dt;
  avg+=(raw*1000-avg)*.08;if(avg>34&&qs>.5){if(++slow>12){qs=Math.max(.5,qs*.8);slow=0;avg=16}}else slow=0;
  resize();update(dt);
  try{if(gl)renderGL();else drawFallback()}catch(e){console.error(e);if(gl){gl=null}}
  raf=requestAnimationFrame(frame);
 }
 function init(){
  if(ready)return;ready=true;
  if(gl){try{setupGL()}catch(e){console.error(e);gl=null}}
 }
 function show(o){
  o=o||{};init();vis=true;chip();bursts.length=0;
  const i=o.from!==undefined?o.from:Math.min(Prog.cur||0,Prog.unlocked);
  nw.s=nw.ts=nodes[i].s;nw.tgt=i;nw.moving=false;const p=at(nw.s);T.x=p.x;T.z=p.z;nw.yaw=p.h;cam.user=0;
  nodes.forEach((n,k)=>{passed[k]=Math.abs(nw.s-n.s)<.2});
  resize();updateCard();
  if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}
  if(o.celebrate)setTimeout(()=>{if(vis)burst(i,'done')},350);
  if(o.walk!=null)setTimeout(()=>{if(vis)walkTo(o.walk)},1300);
 }
 function hide(){vis=false}
 // ---------- entrada
 let down=null;
 cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,u:cam.user,p:cam.pitch,m:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 cv.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)>6||Math.abs(dy)>6)down.m=true;if(down.m){cam.user=down.u-dx*.006;cam.pitch=Math.max(.2,Math.min(1.05,down.p+dy*.004))}});
 cv.addEventListener('pointerup',e=>{
  if(!down)return;const d=down;down=null;if(d.m)return;
  const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*W/r.width,py=(e.clientY-r.top)*H/r.height;
  let best=-1,bd=1e9;nodes.forEach((n,i)=>{const dd=Math.hypot(n.sx-px,(n.sy-py)*.8);if(dd<bd){bd=dd;best=i}});
  if(best>=0&&bd<60*dpr)tap(best);
 });
 cv.addEventListener('pointercancel',()=>{down=null});
 cv.addEventListener('wheel',e=>{e.preventDefault();cam.dist=Math.max(11,Math.min(36,cam.dist+e.deltaY*.02))},{passive:false});
 document.getElementById('mcGo').onclick=()=>{const i=curNode();if(i>=0)enter(i)};
 addEventListener('keydown',e=>{
  if(!vis||!document.getElementById('settings').hidden)return;
  if(e.key==='ArrowRight'||e.key==='d')walkTo(Math.min(nodes.length-1,nw.tgt+1));
  else if(e.key==='ArrowLeft'||e.key==='a')walkTo(Math.max(0,nw.tgt-1));
  else if((e.key==='Enter'||e.key===' ')&&!card.hidden){e.preventDefault();const i=curNode();if(i>=0)enter(i)}
 });
 return {show,hide,nodes,state:nw,cam,get gl(){return !!gl},get stats(){return [nOP,nSH,qs]}};
})();
function showMap(o){
 document.getElementById('game').hidden=true;document.getElementById('menu').hidden=true;
 document.getElementById('map').hidden=false;document.getElementById('gear').hidden=false;World.show(o||{});
}
function enterLevel(i){
 World.hide();document.getElementById('map').hidden=true;document.getElementById('game').hidden=false;load(i);draw();
}
function finishLevel(i){
 Prog.done[i]=true;if(i+1<levels.length&&Prog.unlocked<i+1)Prog.unlocked=i+1;Prog.cur=i;saveP();
 showMap({from:i,walk:i+1<levels.length?i+1:null,celebrate:true});
}
document.getElementById('mapHome').onclick=()=>{World.hide();document.getElementById('map').hidden=true;document.getElementById('menu').hidden=false;document.getElementById('gear').hidden=true};
document.getElementById('play').onclick=()=>{if(ST.music)Music.start();showMap({})};
document.getElementById('home').onclick=()=>showMap({from:Math.min(li,Prog.unlocked)});
load(0);
(function loop(){try{draw()}catch(err){console.error(err)}requestAnimationFrame(loop)})();
