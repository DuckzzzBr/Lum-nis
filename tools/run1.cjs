const {makeLevel,randomSearch}=require('./gen.cjs');
const idx=+process.argv[2],sp=JSON.parse(process.argv[3]),capMs=+process.argv[4]||120000,dir=process.argv[5]||'.';
const t0=Date.now();let L=null,seed=50000*(idx+1),n=0;
while(!L&&Date.now()-t0<capMs){n++;L=makeLevel(sp,seed+n)}
if(!L){console.log('FALHOU',idx,n);process.exit(0)}
const rs=randomSearch(L,20000,7);
console.log('L'+idx,'tentativas',n,'ms',Date.now()-t0,'pre',L.stats.pre,'inv',L.stats.invN,'aleatoria',rs);
require('fs').writeFileSync(dir+'/lv_'+idx+'.json',JSON.stringify({...L,seed:seed+n}));
