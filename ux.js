'use strict';
function setButtonGroup(container,selector,value,key){
 container.querySelectorAll(selector).forEach(b=>{const active=b.dataset[key]===value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
}
function setDiagnoseMode(mode){
 const view=$('diagnose');view.dataset.mobile=mode;
 setButtonGroup(view,'[data-diagnose-mode]',mode,'diagnoseMode');
 if(matchMedia('(max-width: 800px)').matches)window.scrollTo({top:0});
}
function setWorkspaceMode(view,mode){
 view.dataset.mobile=mode;
 setButtonGroup(view,'[data-mobile-view]',mode,'mobileView');
 if(matchMedia('(max-width: 800px)').matches)window.scrollTo({top:0});
}
function openDetail(dialog){
 dialog.hidden=false;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function hideDetail(dialog){
 if(dialog.open)dialog.close();
 dialog.hidden=true;
}
function closeBuildDetail(){selected=null;delete $('detail').dataset.family;hideDetail($('detail'));if(!$('explore').hidden)drawPlots()}
function closeVariantDetail(){
 const origin=vOriginFamily,scope=vOriginScope,tab=vOriginTab,scroll=vOriginScroll,key=vOriginKey,allConfigs=vOriginAllConfigs;
 vOriginFamily=null;vOriginScope=false;vOriginKey=null;vOriginAllConfigs=false;vSelected=null;
 hideDetail($('vdetail'));
 if(origin!==null){
  selectBuild(origin,scope);setDetailTab($('detail'),tab);if(allConfigs)$('detail').querySelector('[data-show-all-configs]')?.click();
  const dialog=$('detail'),trigger=key==='best-variant'?$('best-variant'):[...dialog.querySelectorAll('[data-open-variant]')].find(x=>x.dataset.openVariant===key&&x.classList.contains('config-main'));
  trigger?.focus({preventScroll:true});dialog.scrollTop=scroll;
 }else drawVariants();
}
$('detail').addEventListener('cancel',e=>{e.preventDefault();closeBuildDetail()});
$('vdetail').addEventListener('cancel',e=>{e.preventDefault();closeVariantDetail()});
document.querySelectorAll('[data-diagnose-mode]').forEach(b=>b.onclick=()=>setDiagnoseMode(b.dataset.diagnoseMode));
document.querySelectorAll('.workspace').forEach(view=>{
 view.querySelectorAll('[data-mobile-view]').forEach(b=>b.onclick=()=>setWorkspaceMode(view,b.dataset.mobileView));
 view.querySelectorAll('[data-plot-mode]').forEach(b=>b.onclick=()=>{
  view.dataset.plot=b.dataset.plotMode;
  setButtonGroup(view,'[data-plot-mode]',b.dataset.plotMode,'plotMode');
 });
});
document.querySelectorAll('.tab').forEach(b=>{b.setAttribute('aria-pressed',String(b.classList.contains('active')));b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));window.scrollTo({top:0})})});
function setDetailTab(dialog,tab){
 const nav=dialog.querySelector('.detail-nav');
 if(!nav)return;
 const pages=[...dialog.querySelectorAll('.detail-page')];
 const current=pages.find(x=>x.dataset.detailPage===tab&&x.children.length)||pages.find(x=>x.children.length)||pages[0];if(!current)return;
 dialog.dataset.detailTab=current.dataset.detailPage;
 pages.forEach(p=>p.hidden=p!==current);
 setButtonGroup(nav,'[data-detail-tab]',current.dataset.detailPage,'detailTab');
}
function organizeDetail(dialog,kind,preferred){
 const head=dialog.querySelector(':scope > .panelhead');if(!head)return;
 const children=[...dialog.children].filter(x=>x!==head);
 const layout=kind==='family'?
  [['overview','概要'],['configs','構成'],['references','参考資料']]:
  [['overview','構成'],['stats','性能'],['references','参考資料']];
 const nav=document.createElement('div');nav.className='detail-nav subnav';
 nav.setAttribute('aria-label','詳細表示');
 nav.innerHTML=layout.map(([id,label])=>'<button type="button" data-detail-tab="'+id+'" aria-pressed="false">'+label+'</button>').join('');
 const sticky=document.createElement('div');sticky.className='detail-header';head.before(sticky);sticky.append(head,nav);
 const pages=new Map(layout.map(([id])=>{const e=document.createElement('section');e.className='detail-page';e.dataset.detailPage=id;dialog.append(e);return [id,e]}));
 for(const child of children){
  let page='overview';
  if(kind==='family'){
   if(child.classList.contains('family-variants'))page='configs';
   else if(child.matches('details')&&['参考資料','掲載順位'].includes(child.querySelector(':scope > summary')?.textContent.trim()))page='references';
  }else{
   if(child.classList.contains('combat-group')||child.tagName==='H3'||child.classList.contains('weapon-detail')||child.classList.contains('assembly-values'))page='stats';
   else if(child.matches('.part-detail,.movement-detail,.detail-tags'))page='overview';
   else if(child.matches('details,.variant-links'))page='references';
  }
  if(page==='references'&&child.matches('details')&&child.querySelector(':scope > summary')?.textContent.trim()==='参考資料'){const section=document.createElement('section');for(const node of [...child.childNodes])if(node!==child.querySelector(':scope > summary'))section.append(node);child.remove();pages.get(page).append(section)}else pages.get(page).append(child);
 }
 for(const [id,page] of pages)if(!page.children.length){const button=nav.querySelector('[data-detail-tab="'+id+'"]');if(button)button.hidden=true;}
 nav.querySelectorAll('[data-detail-tab]').forEach(b=>b.onclick=()=>{setDetailTab(dialog,b.dataset.detailTab);dialog.scrollTop=0});
 setDetailTab(dialog,preferred||'overview');
}

// A finished quiz remains on its result pane after reload on small screens.
if(quizFinished&&diagnoseHasResultInput())setDiagnoseMode('results');
