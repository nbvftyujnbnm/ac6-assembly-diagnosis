'use strict';
// Equipment requirements and a player's preferred use are intentionally separate.
const MeleeIntent=(()=>{
 const roles=new Map();
 for(const [kind,keys] of [
  ['initiate','14-1 69-1 69-2'],['finisher','5-1 5-2 5-3 9-1 9-2 9-3 9-4 9-5 10-1 10-2 28-1'],
  ['wave','5-4 22-1 22-2'],['intercept','39-1 39-2 42-1 42-2 42-3 44-1 44-3'],
  ['reserve','50-1'],['movement','80-1'],['unclear','13-1 18-1']
 ]) for(const key of keys.split(' ')) roles.set(key,kind);
 const jp={initiate:'二刀で仕掛ける',finisher:'近接で追撃',wave:'赤月光で追撃',intercept:'ヨーヨーで迎撃',reserve:'近接は切り札'};
 function read(history){
  let shield=null,melee=null;
  for(const h of history) if(!h.skipped){
   if(h.i===8&&typeof h.shieldWish==='boolean') shield=h.shieldWish;
   if(h.i===9&&['attack','guard','none'].includes(h.meleeUse)) melee=h.meleeUse;
  }
  return {shield,melee,active:shield!==null||melee!==null};
 }
 function item(i,choice){return i===8?{shieldWish:choice===0}:i===9?{meleeUse:['attack','guard','none'][choice]}:{}}
 function isolated(item){return typeof item.shieldWish==='boolean'||['attack','guard','none'].includes(item.meleeUse)}
 function buckets(b,st,sp,w,many,p,score){
  if(!p.active)return {main:score(b,st,sp,w,many)};
  const all=b.research.variants,keys=b.research.activeKeys||[],best={};
  const ordinary=p.melee!=='attack'&&p.melee!=='guard';
  const ps=st.slice();
  if(ordinary){if(ps[14]==null&&p.shield!==null)ps[14]=p.shield?4:0;if(ps[15]==null&&p.melee==='none')ps[15]=0}
  const bare=!ps.some((a,i)=>Number.isInteger(a)&&!(i===14&&a===2)&&!(i===15&&a===2))&&!sp.some(a=>Number.isInteger(a)&&a>0);
  for(const v of all){
   if(!b.includeHistorical&&keys.length&&!keys.includes(v.key))continue;
   const sh=v.equipment[0]===4,ml=v.equipment[1]===4;
   if(st[14]===0&&sh||st[14]===4&&!sh||st[15]===0&&ml||st[15]===4&&!ml)continue;
   // Avoiding shield operation is a requirement, not a fallback.
   if(p.shield===false&&sh||p.melee==='none'&&ml)continue;
   let group='main',label='',partial=false;
   if(ordinary){if(p.shield===true&&!sh)continue}
   else {
    const kind=roles.get(v.key);
    if(!ml||!kind)continue;
    if(p.melee==='attack'){
     if(kind==='initiate'||kind==='finisher'){if(p.shield===true&&!sh)group='noShield'}
     else if(kind==='wave')group='wave';
     else if(kind==='reserve'&&sh&&(p.shield===true||st[14]===4))group='reserve';
     else continue;
    }else{
     if(kind!=='intercept'&&kind!=='reserve')continue;
     if(p.shield===true&&!sh)group='noShield';
    }
    const missed=p.shield===true&&!sh;
    partial=missed||group==='reserve';
    label=[missed?'盾なし':sh&&kind==='reserve'?'盾あり':'',jp[kind]].filter(Boolean).join(' · ');
   }
   const m=bare?{score:100,upper:100,exact:100,style:null,performance:null,coverage:0,compared:0,variant:v}
     :score({...b,includeHistorical:true,research:{...b.research,variants:[v]}},ps,sp,w,many);
   if(!m)continue;
   if(!best[group]||m.exact>best[group].exact+1e-8||Math.abs(m.exact-best[group].exact)<=1e-8&&m.coverage>best[group].coverage)
    best[group]={...m,intent:{group,label,partial,hideScore:partial||bare}};
  }
  return best;
 }
 const order=['main','noShield','wave','reserve'];
 const compare=(a,b)=>b.m.score-a.m.score||(b.m.upper??b.m.score)-(a.m.upper??a.m.score)||b.m.coverage-a.m.coverage||a.b.index-b.b.index;
 function rankings(builds,get,preference,tol=8){
  const grouped=Object.fromEntries(order.map(k=>[k,[]]));
  for(const b of builds)for(const [tier,m] of Object.entries(get(b)))if(m)grouped[tier].push({b,m});
  const chosen=new Set(),sections=[];
  for(const tier of order){
   // A guarded reserve is a real answer to "have something for defense"; if available, don't pretend
   // that a shieldless interceptor satisfied both. If filtered out, disclose the missing shield.
   if(tier==='noShield'&&preference.melee==='guard'&&grouped.main.length)continue;
   const rows=grouped[tier].filter(x=>!chosen.has(x.b.index)).sort(compare);if(!rows.length)continue;
   const limit=rows[0].m.score-tol,items=rows.filter(x=>x.m.upper>=limit);
   for(const x of items)chosen.add(x.b.index);
   sections.push({tier,items});
  }
  return sections;
 }
 return {roles,read,item,isolated,buckets,rankings,order};
})();
if(typeof module!=='undefined')module.exports=MeleeIntent;
