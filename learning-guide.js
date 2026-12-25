'use strict';
// Editorial references are opt-in outbound links. Nothing is requested from a media host on opening the dialogue.
const LearningGuide=(()=>{
 const stages=[['intro','入門'],['applied','応用'],['practice','実戦']];
 const element=(tag,cl,text)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(text)n.textContent=text;return n};
 const external=(raw,medium)=>{
  let u;try{u=new URL(raw)}catch{return ''}
  if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
  if(medium==='video')return AssemblyMedia.valid(raw,'video');
  if(u.href==='https://x.com/tesis333/status/2103870228988121530')return u.href;
  if(u.hostname==='acsembly.com'&&/^\/a\/[a-z0-9]{12}\/?$/.test(u.pathname)&&(!u.search||u.search==='?lang=ja'))return u.href;
  if(u.hostname==='note.com'&&/^\/[\w-]+\/n\/n[\da-z]+\/?$/i.test(u.pathname))return u.href;
  return '';
 };
 function addLink(href,label){
  const a=element('a','',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
 }
 function familyView(id){
  const current=document.getElementById('vdetail');
  if(current.open)closeVariantDetail();
  const dlg=document.getElementById('detail');
  if(!dlg.open||dlg.dataset.family!==String(id))selectBuild(id,false);
  setDetailTab(dlg,'references');dlg.scrollTop=0;
  dlg.querySelector('[data-detail-tab="references"]')?.focus({preventScroll:true});
 }
 function addOrigins(container,v,kind,used){
  const fid=canonicalFamily(v),family=BUILDS.find(b=>b.index===fid);
  const same=kind==='family'?[]:[v,...VROWS.filter(x=>x.key!==v.key&&canonicalFamily(x)===fid&&JSON.stringify(x.slots.map(s=>s.choices))===JSON.stringify(v.slots.map(s=>s.choices)))];
  const records=kind==='family'?(family?.sources||[]).map(url=>({url,label:'td155 · '+(url.includes('/n/n656d02dc6dc5')?'S15':'S16/17')})):
    same.flatMap(row=>{const id=LEARNING_FIGURES[row.key];if(!id)return [];const u=new URL(row.article);u.hash=id;return [{url:u.href,label:'td155 · '+vSource(row)+' #'+row.variant}]});
  const seen=new Set([...used]),d=element('details','guide-origin'),summary=element('summary','','掲載元');
  d.append(summary);
  for(const row of records){
   const href=AssemblyMedia.valid(row.url,'article');if(!href||seen.has(href))continue;seen.add(href);
   d.append(addLink(href,row.label));
  }
  if(d.children.length>1)container.append(d);
 }
 function assessmentSources(dlg,key){
  const panel=dlg.querySelector('#variant-level-panel-full'),play=dlg.querySelector('[data-detail-page="overview"] .variant-play');if(!panel&&!play)return;
  const sources=typeof UPPER_PICK!=='undefined'?UPPER_PICK.byKey?.[key]?.references||[]:[];
  const allow=new Set(typeof LEARNING_RATING_ORIGINS==='undefined'?[]:LEARNING_RATING_ORIGINS);
  const list=element('ul','assessment-sources'),seen=new Set();
  for(const x of sources){
   if(!x.url||!x.label||!allow.has(x.url)||seen.has(x.url))continue;
   const u=new URL(x.url);
   if(u.protocol!=='https:'||u.username||u.password||u.port||!['note.com','acsembly.com'].includes(u.hostname))continue;
   seen.add(x.url);const li=element('li');li.append(addLink(u.href,x.label));list.append(li);
  }
  if(list.children.length){const d=element('details','guide-origin');d.append(element('summary','',panel?'評価の参考資料':'立ち回りの参考資料'),list);if(panel)panel.append(d);else play.after(d)}
 }
 function attach(dlg,v,kind){
  if(kind==='variant')assessmentSources(dlg,v.key);
  const pane=dlg.querySelector('[data-detail-page="references"]');if(!pane)return;
  const fid=canonicalFamily(v),all=LEARNING_DATA[String(fid)]||[];
  const selected=kind==='family'?all:all.filter(x=>x.keys?.includes(v.key));
  const wrap=element('div','learning-path');wrap.dataset.guideFamily=fid;wrap.dataset.guideKey=kind==='variant'?v.key:'';
  const seen=new Set();
  for(const [value,label] of stages){
   const section=element('section','guide-stage'),ul=element('ul','guide-list');
   for(const x of selected){
    if(x.stage!==value)continue;
    const url=external(x.url,x.medium);if(!url||seen.has(url))continue;seen.add(url);
    const li=element('li'),a=addLink(url,'');a.className='guide-link';a.dataset.guideStage=value;a.dataset.guideMedium=x.medium;
    if(x.medium==='video')a.append(element('span','guide-type guide-video-type',x.instructional?'解説動画':'動画'));
    if(x.videoDate)a.append(element('span','guide-type guide-video-type',x.videoDate));
    a.append(element('span','guide-name',x.title));
    if(kind==='family'&&x.scope==='variant'&&x.variantLabel)a.append(element('span','guide-type',x.variantLabel));
    if(kind==='variant'&&x.verifiedAcrossSeasons?.[v.key])a.append(element('span','guide-type','同構成 · '+x.verifiedAcrossSeasons[v.key]));
    else if(x.topic==='technique')a.append(element('span','guide-type','共通技術'));
    else if(kind==='variant'&&x.scope==='family')a.append(element('span','guide-type','同系統'));
    a.append(element('span','guide-learn',x.learn));li.append(a);ul.append(li);
   }
   if(ul.children.length){section.dataset.stage=value;section.append(element('h3','',label),ul);wrap.append(section)}
  }
  if(kind==='variant'&&all.some(x=>!selected.includes(x))){
   const b=element('button','guide-family','系統の参考資料');b.type='button';b.onclick=()=>familyView(fid);wrap.append(b);
  }
  const chronology=LEARNING_ARCHIVE[String(fid)]||[], recs=kind==='family'?chronology:chronology.filter(r=>r.keys?.includes(v.key));
  if(recs.length){
   const outer=element('details','guide-records'),sum=element('summary','','試合記録'),ul=element('ul','guide-list');
   for(const row of recs){
    const url=external(row.url,'video');if(!url||seen.has(url))continue;seen.add(url);
    const li=element('li'),a=addLink(url,'');a.className='guide-link guide-record';a.append(element('span','guide-name',row.title),element('span','guide-learn',row.context));li.append(a);ul.append(li);
   }
   if(ul.children.length){outer.append(sum,ul);wrap.append(outer)}
  }
  addOrigins(wrap,v,kind,seen);
  // Keep the bibliographic panel usable on a configuration with no pedagogically suitable link.
  pane.replaceChildren(wrap);
  const tab=dlg.querySelector('[data-detail-tab="references"]');if(tab)tab.hidden=wrap.children.length===0;
 }
 return {attach,external};
})();
// Optional permalinks for sharing a particular reading path, not a new navigation screen.
function openLearningPermalink(){
 const match=/^#guide\/(\d{1,3}|v\/(?:s15-)?\d{1,3}-\d{1,2})$/.exec(window.location.hash);if(!match)return;
 const token=match[1],variant=token.startsWith('v/'),id=variant?token.slice(2):Number(token);
 if(variant?!VROWS.some(v=>v.key===id):!BUILDS.some(b=>b.index===id))return;
 if(document.querySelector('dialog.assembly-lightbox[open]'))return;
 if($('vdetail').open)closeVariantDetail();if($('detail').open)closeBuildDetail();
 document.querySelector('nav .tab[data-view="variants"]')?.click();
 if(variant){
  const row=VROWS.find(v=>v.key===id);
  vOriginFamily=null;vOriginScope=false;vOriginKey=null;vOriginAllConfigs=false;vSelected=id;
  renderVDetail(row);openDetail($('vdetail'));
 }else selectBuild(id,false);
 const dlg=$(variant?'vdetail':'detail');setDetailTab(dlg,'references');dlg.scrollTop=0;
 dlg.querySelector('[data-detail-tab="references"]')?.focus({preventScroll:true});
}
document.addEventListener('DOMContentLoaded',openLearningPermalink);
window.addEventListener('hashchange',openLearningPermalink);
