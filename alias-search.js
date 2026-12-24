'use strict';
function buildAssemblySearch(rows, builds, names, selection, aliases){
 const normal=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[‐‑‒–—―−]/g,'-').trim();
 const flat=v=>normal(v).replace(/[\s._:／/・()（）,、\-]/g,'');
 const rowKeyIndex=new Map(), partRows=new Map(), termRows=new Map(), partTerms=new Map(), familyTitles=new Map(), cfgRows=new Map();
 const canon=v=>selection.canonicalFamily?.[v.key]??v.familyIndex;
 const familyMap=new Map(builds.map(b=>[b.index,b]));
 const add=(m,k,value)=>{if(!k)return;if(!m.has(k))m.set(k,new Set());m.get(k).add(value)};
 const union=(m,key,values)=>{for(const v of values)add(m,key,v)};
 const fields=[], inputs=[];
 for(const [i,row] of rows.entries()){
  const f=canon(row), b=familyMap.get(f), slots=row.slots.map(x=>x.choices?.[0]||''), vname=names.names[row.key],cat=b?.category==='中二（中量二脚）'?'中二':b?.category||'';
  rowKeyIndex.set(normal(row.key),i);add(familyTitles,flat(b?.title),i);
  add(cfgRows,flat(vname?.name),i);
  for(const n of new Set(slots)){if(n&&n!=='NOT EQUIPPED')add(partRows,n,i)}
  const heading=b?.title||row.familyTitle||'', mainHeading=heading.split(/[（(]/)[0];
  const fallbackHeading=[0,1,11,20,35,41,44,46,52,61,63,69,70,78,107].includes(f)?mainHeading:heading;
  fields[i]=[flat(fallbackHeading),flat(cat),flat(vname?.name),flat(row.key),...slots.map(flat),...(vname?.weapons||[]).map(flat)];
  inputs[i]={i,key:row.key,f,slots,cat,representative:vname?.representative};
 }
 function registerPart(term,p){
  const t=flat(term);if(!t||!partRows.has(p))return;
  add(partTerms,t,p);union(termRows,t,partRows.get(p));
 }
 for(const p of partRows.keys()){
  registerPart(p,p);const split=p.split(/\s+/);
  if(split.length>1){registerPart(split.slice(1).join(' '),p);registerPart(split[0].replace(/:$/,''),p)}
  if(p.includes('/')&&!p.includes(' '))registerPart(p.split('/')[0],p);
  if(names.weaponAliases[p])registerPart(names.weaponAliases[p],p);
  for(const t of aliases.parts[p]||[])registerPart(t,p);
 }
 for(const [t,ps] of Object.entries(aliases.classes)){if(!termRows.has(flat(t)))termRows.set(flat(t),new Set());for(const p of ps)registerPart(t,p)}
 for(const [category,terms] of Object.entries(aliases.legs))for(const input of inputs)if(input.cat===category)for(const t of terms)add(termRows,flat(t),input.i);
 for(const rule of aliases.builds)for(const x of inputs){
  if(rule.families&&!rule.families.includes(x.f))continue;
  if(rule.representatives&&!rule.representatives.includes(x.representative))continue;
  if(rule.has&&!rule.has.every(p=>x.slots.includes(p)))continue;
  if(rule.count&&x.slots.slice(0,4).filter(p=>p===rule.count[0]).length<rule.count[1])continue;
  for(const t of rule.names)add(termRows,flat(t),x.i);
 }
 // A question-mark caption is findable verbatim, not a synonym of the unqualified machine.
 for(const {family,printed} of aliases.literalHeading||[]){
  if(!familyMap.get(family)?.title.includes(printed))continue;
  for(const x of inputs)if(x.f===family){add(termRows,flat(printed),x.i);add(termRows,flat(printed).replace(/[?？]$/,''),x.i)}
 }
 // Ranked figures can share a title but not a particular pair of weapons.
 // The WLT short name also names an FCS/blade: WWLT here means the two firearms.
 const counted=new Map();
 function doubled(key){
  if(counted.has(key))return counted.get(key);
  const m=/^(w|ダブル|両手)(.+)$/.exec(key);if(!m)return null;
  const pset=m[2]==='wlt'?new Set(['IB-C03W1: WLT 011']):partTerms.get(m[2]);
  if(!pset)return null;
  const set=new Set();for(const x of inputs)if(x.slots.slice(0,m[1]==='両手'?2:4).filter(p=>pset.has(p)).length>=2)set.add(x.i);
  counted.set(key,set);return set;
 }
 const exact=key=>termRows.get(key)||doubled(key)||cfgRows.get(key)||familyTitles.get(key)||null;
 function semantic(key){
  let found=exact(key);if(found)return found;
  for(const suffix of ['タイプ','型'])if(key.endsWith(suffix)&&key.length>suffix.length){found=exact(key.slice(0,-suffix.length));if(found)return found}
  return null;
 }
 // Known adjacent parts may be typed without spaces. Do not guess a reading for unknown text.
 const segmentTerms=[...termRows.keys()].filter(t=>t.length>=2).sort((a,b)=>b.length-a.length);
 const begin=new Map();for(const t of segmentTerms){const ch=t[0];if(!begin.has(ch))begin.set(ch,[]);begin.get(ch).push(t)}
 function compound(key){
  if(key.length<4||key.length>64)return null;
  const found=new Map([[key.length,[]]]);
  for(let i=key.length-1;i>=0;i--){
   const terms=begin.get(key[i])||[];
   for(const t of terms){const next=i+t.length;if(key.startsWith(t,i)&&found.has(next)){found.set(i,[termRows.get(t),...found.get(next)]);break}}
  }
  const parts=found.get(0);return parts?.length>1?parts:null;
 }
 const empty=new Set();let previous=null,last=null;
 function query(input){
  const q=normal(input);if(q===previous)return last;
  if(!q){last={all:true};previous=q;return last}
  const exactRow=rowKeyIndex.get(q);
  if(exactRow!==undefined){last={ids:new Set([exactRow]),families:new Set([inputs[exactRow].f]),openText:false};previous=q;return last}
  if(/^(?:s\d+-)?\d+-\d+$/.test(q)&&!termRows.has(flat(q))){last={ids:empty,families:empty,openText:false};previous=q;return last}
  const words=q.split(/\s+/).filter(Boolean), groups=[], unknown=[];
  if(q.length>240){last={ids:empty,families:empty,openText:false};previous=q;return last}
  for(let i=0;i<words.length;){
   const rowToken=rowKeyIndex.get(words[i]);if(rowToken!==undefined){groups.push(new Set([rowToken]));i++;continue}
   let found=null,used=1;
   for(let j=Math.min(words.length,i+6);j>i;j--){found=semantic(flat(words.slice(i,j).join(' ')));if(found){used=j-i;break}}
   if(found){groups.push(found);i+=used;continue}
   const a=flat(words[i++]);if(!a){groups.push(empty);continue}
   const subs=compound(a);if(subs){groups.push(...subs);continue}
   if(/^\d+$/.test(a)){groups.push(empty);continue}
   unknown.push(a);
  }
  const ids=new Set(),families=new Set(),source=groups.length?[...groups].sort((a,b)=>a.size-b.size)[0]:inputs.map(x=>x.i);
  for(const i of source){if(!groups.every(g=>g.has(i))||!unknown.every(u=>fields[i].some(x=>x.includes(u))))continue;ids.add(i);families.add(inputs[i].f)}
  last={ids,families,openText:!groups.length&&unknown.length>0,unknown};previous=q;return last;
 }
 function rowMatches(v,input){const hit=query(input);return !!(hit.all||hit.ids.has(rowKeyIndex.get(normal(v.key))))}
 function familyMatches(b,input){const hit=query(input);if(hit.all||hit.families.has(b.index))return true;
  return !!(hit.openText&&hit.unknown.every(w=>flat([b.title,b.category,b.rationale].join(' ')).includes(w)));
 }
 return {rowMatches,familyMatches,matchingKeys(input){return rows.filter(v=>rowMatches(v,input)).map(v=>v.key)}};
}
if(typeof module!=='undefined')module.exports={buildAssemblySearch};
const assemblySearch=(typeof ASSEMBLY_ALIASES!=='undefined'&&typeof VARIANT_DATA!=='undefined')?buildAssemblySearch(VARIANT_DATA.variants,BUILDS,VARIANT_NAMES,SELECT_DATA,ASSEMBLY_ALIASES):null;
