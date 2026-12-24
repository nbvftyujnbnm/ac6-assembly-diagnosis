'use strict';
// Equipment predicates are evaluated against the same actual configuration.
function createTagIndex(builds,rows,data){
 const families=new Map(builds.map(b=>[b.index,b]));
 const defs=new Map(),rowTags=new Map(),familyTags=new Map();
 const add=(id,label,group)=>{defs.set(id,{id,label,group});return id};
 const cat=b=>b.category==='中二（中量二脚）'?'中二':b.category;
 const legIds=new Map([...new Set(builds.map(cat))].map(c=>[c,add('leg:'+c,c,'脚部')]));
 const tactics=data.tactical.map(([label],i)=>add('t:'+i,label,'戦術'));
 const binaries=['盾','近接'].map((label,i)=>[add('e:'+i+':0',label+'なし','武装'),add('e:'+i+':4',label+'あり','武装')]);
 const weapons=data.equipment.slice(2).map(([label],i)=>add('e:'+(i+2),label,'武装'));
 const seasons=[add('s:current','S16・S17','掲載'),add('s:15','S15','掲載')];
 for(const v of rows){
  const f=data.canonicalFamily?.[v.key]??v.familyIndex,b=families.get(f),r=data.families[f],eq=data.individual[v.key]?.equipment||[];
  const tags=new Set([legIds.get(cat(b)),v.sourceSeason===15?seasons[1]:seasons[0]]);
  r.tactics.forEach((value,i)=>{if(value>=3)tags.add(tactics[i])});
  binaries.forEach((ids,i)=>{if(eq[i]===0||eq[i]===4)tags.add(ids[eq[i]===4?1:0])});
  weapons.forEach((id,i)=>{if(eq[i+2]>0)tags.add(id)});
  rowTags.set(v.key,tags);
  if(!familyTags.has(f))familyTags.set(f,new Set());
  for(const id of tags)familyTags.get(f).add(id);
 }
 return {defs,rowTags,familyTags,matches:(key,ids)=>[...ids].every(id=>rowTags.get(key)?.has(id))};
}
function selectTag(selected,id){
 const binary=/^e:([01]):([04])$/.exec(id);
 if(binary)selected.delete('e:'+binary[1]+':'+(binary[2]==='0'?'4':'0'));
 selected.add(id);
}
if(typeof module!=='undefined')module.exports={createTagIndex,selectTag};
else{
 const tagIndex=createTagIndex(BUILDS,VROWS,SELECT_DATA);
 const activeTags=new Set();
 const tagButton=(id,remove=false)=>'<button type="button" class="tag-chip'+(remove?' active':'')+'" data-'+(remove?'remove':'filter')+'-tag="'+esc(id)+'"'+(remove?' aria-label="'+esc(tagIndex.defs.get(id).label)+'を解除"':'')+'>'+esc(tagIndex.defs.get(id).label)+(remove?' <span aria-hidden="true">×</span>':'')+'</button>';
 function syncTagFilters(){
  $('tag-filter-count').textContent=activeTags.size?'（'+activeTags.size+'）':'';
  $('tag-active').innerHTML=[...activeTags].map(id=>tagButton(id,true)).join('');
  $('tag-active').querySelectorAll('[data-remove-tag]').forEach(btn=>btn.onclick=()=>{activeTags.delete(btn.dataset.removeTag);syncTagFilters();$('vlist').scrollTop=0;drawVariants()});
  $('tag-clear').hidden=!activeTags.size;
  $('tag-options').querySelectorAll('[data-tag-check]').forEach(e=>{e.checked=activeTags.has(e.dataset.tagCheck)});
 }
 function applyTag(id){
  if(!tagIndex.defs.has(id))return;
  selectTag(activeTags,id);
  // Preserve the existing machine-list search; from another view start a fresh search.
  if($('variants').hidden){$('vs-search').value='';$('vs-season').value='all';$('vs-state').value='all'}
  if(id.startsWith('s:'))$('vs-season').value='all';
  selected=null;vSelected=null;vOriginFamily=null;hideDetail($('detail'));hideDetail($('vdetail'));
  syncTagFilters();
  document.querySelector('.tab[data-view="variants"]').click();
  setWorkspaceMode($('variants'),'list');$('vlist').scrollTop=0;
 }
 function tagDetails(ids,binaryOptions=null){
  const tags=[...tagIndex.defs.values()].filter(t=>ids?.has(t.id));
  const groups=[...new Set(tags.map(t=>t.group))];
  const mix=binaryOptions?.map((a,i)=>a.length>1?['盾','近接'][i]+'：混在':null).filter(Boolean).join(' / ');
  return '<details class="detail-tags"><summary>タグ</summary>'+(mix?'<p class="muted">'+esc(mix)+'</p>':'')+groups.map(g=>'<div class="tag-group"><span>'+esc(g)+'</span><div class="tag-chips">'+tags.filter(t=>t.group===g).map(t=>tagButton(t.id)).join('')+'</div></div>').join('')+'</details>';
 }
 function bindDetailTags(node){node.querySelectorAll('[data-filter-tag]').forEach(btn=>btn.onclick=()=>applyTag(btn.dataset.filterTag))}
 function tagMatches(v){return tagIndex.matches(v.key,activeTags)}
 // Function declarations inside this block are not guaranteed to be globals;
 // expose the small UI surface used by app.js/variants.js explicitly.
 Object.assign(window,{tagIndex,activeTags,tagDetails,bindDetailTags,tagMatches});
 $('tag-options').innerHTML=[...new Set([...tagIndex.defs.values()].map(t=>t.group))].map(g=>'<fieldset><legend>'+esc(g)+'</legend><div class="tag-options-grid">'+[...tagIndex.defs.values()].filter(t=>t.group===g).map(t=>'<label class="tag-option"><input type="checkbox" data-tag-check="'+esc(t.id)+'">'+esc(t.label)+'</label>').join('')+'</div></fieldset>').join('');
 $('tag-options').addEventListener('change',e=>{const id=e.target.dataset.tagCheck;if(!id)return;if(e.target.checked){selectTag(activeTags,id);if(id.startsWith('s:'))$('vs-season').value='all'}else activeTags.delete(id);syncTagFilters();$('vlist').scrollTop=0;drawVariants()});
 $('tag-clear').onclick=()=>{activeTags.clear();syncTagFilters();$('vlist').scrollTop=0;drawVariants()};
 syncTagFilters();
}
