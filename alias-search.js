'use strict';
function buildAssemblySearch(rows,builds,names,selection,aliases,extraBuilds=[],extraParts={}){
 // Search on physical, published configurations, not on opponents mentioned in guide text.
 const normal=v=>String(v??'').normalize('NFKC').toLowerCase()
  .replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))
  .replace(/[‐‑‒–—―−]/g,'-').replace(/([a-z\d])ー(?=[a-z\d])/g,'$1-').trim();
 // Dr.X and DrX denote the same label; 1.6秒盾 must NOT become 16秒盾.
 const flat=v=>normal(v).replace(/\./g,(s,i,x)=>/\d/.test(x[i-1]||'')&&/\d/.test(x[i+1]||'')?'.':'')
  .replace(/[\s_:／/・()（）,、\-]/g,'');
 const canon=v=>selection.canonicalFamily?.[v.key]??v.familyIndex;
 const familiesById=new Map(builds.map(b=>[b.index,b]));
 const partRows=new Map(),partTerms=new Map(),terms=new Map(),titles=new Map(),configs=new Map(),rowKeys=new Map();
 const fields=[],inputs=[],spacedNames=new Set(),legWords=new Set(),machineWords=new Set(),weapons=new Set(),empty=new Set();
 function setAt(map,key){if(!map.has(key))map.set(key,new Set());return map.get(key)}
 function add(map,key,value){if(key)setAt(map,key).add(value)}
 function lex(label){const k=flat(label);if(k&&/\s/.test(normal(label)))spacedNames.add(k);return k}
 for(const [i,row] of rows.entries()){
  const f=canon(row),b=familiesById.get(f),slots=row.slots.map(s=>s.choices?.[0]||'');
  const cfg=names.names[row.key],cat=b?.category==='中二（中量二脚）'?'中二':b?.category||'';
  rowKeys.set(normal(row.key),i);add(titles,lex(b?.title),i);add(configs,lex(cfg?.name),i);
  for(const p of new Set(slots))if(p&&p!=='NOT EQUIPPED')add(partRows,p,i);
  for(const p of slots.slice(0,4))if(p&&p!=='NOT EQUIPPED')weapons.add(p);
  const heading=b?.title||row.familyTitle||'';
  // Parenthetical "…など／…含む" examples describe only some sibling configurations.
  // They are available via their source-checked rules rather than broad text matching.
  const name=[0,1,11,20,35,41,44,46,52,61,63,69,70,78,107].includes(f)?heading.split(/[（(]/)[0]:heading;
  fields[i]=[flat(name),flat(cat),flat(cfg?.name),...slots.map(flat),...(cfg?.weapons||[]).map(flat)].filter(Boolean);
  inputs[i]={i,f,key:row.key,slots,cat,representative:cfg?.representative};
 }
 function register(label,p){
  const k=lex(label);if(!k)return;
  const rs=setAt(terms,k);
  if(!partRows.has(p))return;
  add(partTerms,k,p);
  for(const i of partRows.get(p))rs.add(i);
 }
 for(const p of partRows.keys()){
  register(p,p);const bits=p.split(/\s+/);
  if(bits.length>1){register(bits.slice(1).join(' '),p);register(bits[0].replace(/:$/,''),p)}
  if(p.includes('/')&&!p.includes(' '))register(p.split('/')[0],p);
  if(names.weaponAliases[p])register(names.weaponAliases[p],p);
  const removed=new Set((extraParts.remove?.[p]||[]).map(flat));
  for(const a of aliases.parts[p]||[])if(!removed.has(flat(a)))register(a,p);
 }
 for(const [p,labels] of Object.entries(extraParts.parts||{}))for(const a of labels)register(a,p);
 for(const dict of [aliases.classes||{},extraParts.classes||{}])for(const [label,ps] of Object.entries(dict)){
  setAt(terms,lex(label)); // Recognized but absent is not unrecognized.
  for(const p of ps)register(label,p);
 }
 for(const [cat,labels] of Object.entries(aliases.legs||{}))for(const label of labels){
  const written=new Set([label]);
  // Only rewrite numbers in known leg-class words, not arbitrary parts or machine names.
  for(const [jp,n] of [['二','2'],['四','4']])if(label.includes(jp))written.add(label.replace(jp,n));
  for(const word of written){const key=lex(word),rs=setAt(terms,key);legWords.add(key);for(const x of inputs)if(x.cat===cat)rs.add(x.i)}
 }
 // Generic leg names are exact unions of the catalog categories, never stray fragments of a title.
 for(const [labels,categories] of [
  [['タンク','タンク脚'],['軽タン','ガチタン','ホバタン']],
  [['四脚','4脚','四足','4足'],['軽四','中量四脚','重四']],
  [['二脚','2脚'],['軽量二脚','中二','重量二脚']],
  [['逆関節','逆脚','逆足'],['軽逆','中逆','重逆']]
 ])for(const label of labels){
  const k=lex(label),rs=setAt(terms,k);legWords.add(k);for(const x of inputs)if(categories.includes(x.cat))rs.add(x.i);
 }
 // An attested build name may itself have a leg qualifier: 「カニ タンク」 is the named
 // tank, not a request for a tank that also belongs to the lightweight 「カニ」 nickname.
 const buildSpellings=n=>[...new Set([n,n.replace(/([軽中重])([二四])/g,(_,x,d)=>x+(d==='二'?'2':'4')),n.replace(/([軽中重])([24])/g,(_,x,d)=>x+(d==='2'?'二':'四'))])];
 const replacements=new Set(extraBuilds.flatMap(r=>r.names.flatMap(buildSpellings).map(flat)));
 function apply(rule,old){
  const keys=[...new Set(rule.names.flatMap(buildSpellings).map(lex))].filter(k=>k&&!(old&&replacements.has(k)));
  for(const k of keys)machineWords.add(k);
  if(!keys.length)return;
  const hits=keys.map(k=>setAt(terms,k));
  for(const x of inputs){
   if(rule.families&&!rule.families.includes(x.f))continue;
   if(rule.representatives&&!rule.representatives.includes(x.representative))continue;
   if(rule.keys&&!rule.keys.includes(x.key))continue;
   if(rule.has&&!rule.has.every(p=>x.slots.includes(p)))continue;
   if(rule.count&&x.slots.slice(0,4).filter(p=>p===rule.count[0]).length<rule.count[1])continue;
   for(const rs of hits)rs.add(x.i);
  }
 }
 for(const r of aliases.builds||[])apply(r,true);
 for(const r of extraBuilds)apply(r,false);
 for(const {family,printed} of aliases.literalHeading||[]){
  if(!familiesById.get(family)?.title.includes(printed))continue;
  for(const x of inputs)if(x.f===family){add(terms,lex(printed),x.i);add(terms,flat(printed).replace(/[?？]$/,''),x.i)}
 }
 // Joined terms (including counted, possibly long product names) use a trie. Only add
 // doubled forms of known names of weapon-slot parts; their memberships are filled lazily.
 // Japanese single-character equipment terms such as 盾 / 帯 can be real compound tokens.
 const prefixes=['w','ダブル','両手','両肩'];
 const counted=new Map(),spec=new Map(),trie=new Map(),terminal=Symbol();
 for(const [alias,ps] of partTerms){
  if(![...ps].some(p=>weapons.has(p)))continue;
  for(const prefix of prefixes){
   const key=prefix+alias;
   if(!terms.has(key))spec.set(key,{prefix,ps:alias==='wlt'?new Set(['IB-C03W1: WLT 011']):ps});
  }
 }
 function doubled(k){
  if(!spec.has(k))return null;
  if(counted.has(k))return counted.get(k);
  const {prefix,ps}=spec.get(k),a=prefix==='両肩'?2:0,b=prefix==='両手'?2:4;
  const hits=new Set();
  for(const x of inputs)if(x.slots.slice(a,b).filter(p=>ps.has(p)).length>=2)hits.add(x.i);
  counted.set(k,hits);return hits;
 }
 function core(k){return terms.get(k)||doubled(k)||null}
 for(const t of [...terms.keys(),...spec.keys()]){
  if(t.length<2&&(!t||/^[a-z\d.]$/.test(t)))continue;
  let node=trie;for(let i=0;i<t.length;i++){if(!node.has(t[i]))node.set(t[i],new Map());node=node.get(t[i])}node.set(terminal,t);
 }
 function compound(key){
  if(key.length<2||key.length>128)return null;
  // Longest fully recognized prefix, not arbitrary substrings. Do not split an unknown
  // suffix or concatenate matches across different rows in one family.
  const solution=new Array(key.length+1);solution[key.length]=[];
  for(let i=key.length-1;i>=0;i--){
   let node=trie;
   for(let j=i;j<key.length&&(node=node.get(key[j]));j++){
    const t=node.get(terminal);if(t&&solution[j+1])solution[i]=[t,...solution[j+1]];
   }
  }
  return solution[0]?.length>1?solution[0].map(core):null;
 }
 const idPattern=/^(?:s\d+-)?\d+-\d+$/;
 function atom(raw){
  const exactRow=rowKeys.get(raw);
  if(exactRow!==undefined)return [new Set([exactRow])];
  const k=flat(raw);if(!k)return [empty];
  let hit=core(k);if(hit)return [hit];
  if(idPattern.test(raw))return [empty];
  // Named, published labels remain reachable verbatim, including historical type names.
  hit=configs.get(k)||titles.get(k);if(hit)return [hit];
  let bits=compound(k);if(bits)return bits;
  for(const suf of ['タイプ','型'])if(k.endsWith(suf)&&k.length>suf.length){
   const stem=k.slice(0,-suf.length);
   hit=core(stem)||configs.get(stem)||titles.get(stem);
   if(hit)return [hit];bits=compound(stem);if(bits)return bits;
  }
  // Numbers match only registered aliases, never arbitrary pieces of a part number/row ID.
  if(/^[\d.]+$/.test(k))return [empty];
  // A longer, mistyped numeric model ID / timer cannot silently match a shorter one.
  // Named local subfields still support ordinary incremental (partial-word) typing.
  return null;
 }
 let previous=null,last=null;
 function query(input){
  const q=normal(input).replace(/(^|\s)#(s\d+-\d+-\d+|\d+-\d+)(?=$|\s)/g,'$1$2')
   .replace(/(^|\s)(s\d+)\s+(\d+-\d+)(?=$|\s)/g,'$1$2-$3');
  if(q===previous)return last;
  const done=v=>(previous=q,last=v);
  if(!q)return done({all:true});
  if(q.length>240)return done({ids:empty,families:empty});
  const groups=[],unknown=[];
  // Spaces/plus signs separate requirements. Join spaces only in actual multi-word
  // product names, or immediately after an explicit W/ダブル/両手/両肩 modifier.
  // Never join two independent words into an unrelated illustrative family caption.
  for(const section of q.split(/[+＋&,、，]+/)){
   const words=section.trim().split(/\s+/).filter(Boolean);
   for(let i=0;i<words.length;){
    let resolved=false;
    for(let j=Math.min(words.length,i+7);j>i+1;j--){
     const joined=words.slice(i,j).join(' '),k=flat(joined);
     const qualified=machineWords.has(k)&&(legWords.has(flat(words[i]))||legWords.has(flat(words[j-1])));
     const prefix=prefixes.includes(words[i])&&(j===i+2||spacedNames.has(flat(words.slice(i+1,j).join(' '))));
     if(!spacedNames.has(k)&&!qualified&&!prefix)continue;
     const hit=atom(joined);
     if(hit){groups.push(...hit);i=j;resolved=true;break}
    }
    if(resolved)continue;
    const w=words[i++],hit=atom(w);
    if(hit)groups.push(...hit);else unknown.push(flat(w));
   }
  }
  if(!groups.length&&!unknown.length)return done({ids:empty,families:empty});
  const ids=new Set(),families=new Set();
  let source=inputs.keys();if(groups.length)source=groups.reduce((a,b)=>a.size<=b.size?a:b);
  for(const i of source){
   if(!groups.every(g=>g.has(i))||!unknown.every(u=>fields[i].some(t=>t.includes(u))))continue;
   ids.add(i);families.add(inputs[i].f);
  }
  return done({ids,families});
 }
 function rowMatches(row,text){const r=query(text);return !!(r.all||r.ids.has(rowKeys.get(normal(row.key))))}
 function familyMatches(b,text){const r=query(text);return !!(r.all||r.families.has(b.index))}
 return {rowMatches,familyMatches,matchingKeys(text){const r=query(text);return rows.filter((_,i)=>r.all||r.ids.has(i)).map(v=>v.key)}};
}
if(typeof module!=='undefined')module.exports={buildAssemblySearch};
const assemblySearch=(typeof ASSEMBLY_ALIASES!=='undefined'&&typeof VARIANT_DATA!=='undefined')
 ?buildAssemblySearch(VARIANT_DATA.variants,BUILDS,VARIANT_NAMES,SELECT_DATA,ASSEMBLY_ALIASES,
  typeof BUILD_ALIAS_RULES_V050==='undefined'?[]:BUILD_ALIAS_RULES_V050,
  typeof PART_ALIAS_RULES_V050==='undefined'?{}:PART_ALIAS_RULES_V050):null;
