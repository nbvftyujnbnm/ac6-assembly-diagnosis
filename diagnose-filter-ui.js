'use strict';
(()=>{
 const dialog=$('diagnose-filter-dialog'),opener=$('diag-filter-open'),close=$('diag-filter-close'),show=$('diag-show-candidates');
 const scroll=dialog.querySelector('.diag-filter-scroll'),tabs=[...dialog.querySelectorAll('[data-filter-tab]')],pages=[...dialog.querySelectorAll('[data-filter-page]')];
 let page='machine';const positions={machine:0,preferences:0};
 function setPage(mode,focus=false){
  if(!pages.some(p=>p.dataset.filterPage===mode))return;
  if(mode!==page){positions[page]=scroll.scrollTop;page=mode}
  for(const p of pages)p.hidden=p.dataset.filterPage!==mode;
  for(const b of tabs){const on=b.dataset.filterTab===mode;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;b.classList.toggle('active',on);if(on&&focus)b.focus({preventScroll:true})}
  scroll.scrollTop=positions[mode];
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>{if(tab.dataset.filterTab!==page)setPage(tab.dataset.filterTab,true)});
  tab.addEventListener('keydown',e=>{
   const target=e.key==='Home'?0:e.key==='End'?tabs.length-1:e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:-1;
   if(target>=0){e.preventDefault();setPage(tabs[target].dataset.filterTab,true)}
  });
 });
 function renderCount(){
  // One family can be represented by more than one matching loadout. Read the ranked
  // player-facing list, not the pre-ranking pool or the number of database records.
  const n=new Set([...$('results').querySelectorAll('[data-build]')].map(el=>el.dataset.build)).size;
  const foot=$('diag-foot-count'),mobile=$('mobile-candidate-count'),total=$('shortlist');
  if(foot.textContent!==String(n))foot.textContent=String(n);
  if(mobile.textContent!=='('+n+')')mobile.textContent='('+n+')';
  if(total.textContent!==n+' 系統'){const strong=document.createElement('strong');strong.textContent=String(n);total.replaceChildren(strong,' 系統')}
 }
 new MutationObserver(renderCount).observe($('results'),{childList:true});
 renderCount();
 const historyKey='aspaceDiagnoseFilter44';let backPending=false,fromPreview=false;
 function openSheet(addEntry){
  if(dialog.open||$('diagnose').hidden)return;
  if(addEntry&&!history.state?.[historyKey]){
   try{history.pushState({...history.state,[historyKey]:true},'')}catch{} // The file: offline build may forbid history changes.
  }
  dialog.showModal();opener.setAttribute('aria-expanded','true');
  renderCount();scroll.scrollTop=positions[page];close.focus({preventScroll:true});
 }
 function dismiss(toResults=false,consume=true){
  if(!dialog.open)return;
  positions[page]=scroll.scrollTop;dialog.close();opener.setAttribute('aria-expanded','false');
  if(toResults){setDiagnoseMode('results');$('diag-result-title').focus({preventScroll:true})}
  else (fromPreview&&$('diag-active-preview').querySelector('button')||opener).focus({preventScroll:true});
  if(consume&&history.state?.[historyKey]){
   backPending=true;
   try{history.back()}catch{backPending=false}
  }
 }
 opener.addEventListener('click',()=>{fromPreview=false;openSheet(true)});
 function openNumeric(key){
  if(!numeric.ranges.has(key)||!Object.hasOwn(diagnoseRanges,key))return false;
  fromPreview=true;openSheet(true);if(!dialog.open)return false;
  if(page!=='machine')setPage('machine');
  const row=$('diagnose-numeric').querySelector('[data-range="'+key+'"][data-bound="1"]');
  if(!row)return false;row.focus({preventScroll:true});row.closest('.numeric-row').scrollIntoView({block:'nearest'});return true;
 }
 window.DiagnoseFilterUI={openNumeric,openSelected(){
  const invalid=Object.entries(diagnoseRanges).find(([,r])=>r[0]!==null&&r[1]!==null&&r[0]>r[1]);
  if(invalid&&openNumeric(invalid[0]))return;
  fromPreview=true;openSheet(true);const selected=$('diagnose-conditions');
  if(dialog.open&&!selected.hidden){selected.open=true;scroll.scrollTop=0;selected.querySelector('summary').focus({preventScroll:true})}
 }};
 close.addEventListener('click',()=>dismiss());
 show.addEventListener('click',()=>dismiss(true));
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 const outside=e=>{const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
 let beganOutside=false;
 dialog.addEventListener('pointerdown',e=>{beganOutside=outside(e)});
 dialog.addEventListener('pointercancel',()=>{beganOutside=false});
 dialog.addEventListener('click',e=>{if(beganOutside&&outside(e))dismiss();beganOutside=false});
 window.addEventListener('popstate',e=>{
  if(backPending){backPending=false;
   // A rapid reopen can precede the browser finishing the previous dismissal.
   if(dialog.open&&!e.state?.[historyKey]){try{history.pushState({...e.state,[historyKey]:true},'')}catch{}}
   return;
  }
  if(e.state?.[historyKey])openSheet(false);else dismiss(false,false);
 });
 if(history.state?.[historyKey])openSheet(false);
})();
