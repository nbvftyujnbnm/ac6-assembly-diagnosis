'use strict';
// Ranking consumes the same effective axes as before. Provenance belongs to the
// answer which last wrote an axis; independent shield/melee wishes never own it.
const DiagnoseConditions=(()=>{
 const headings={strict:'機体の条件',answer:'質問の回答',manual:'手動の希望',saved:'保存済みの条件'};
 const choiceLabels=[
  ['近距離で戦う','中距離で撃ち合う','遠くから攻撃する'],
  ['自分から追う','追えそうなら追う','追わずに距離を保つ'],
  ['その場で迎え撃つ','引きながら撃つ','離れて仕切り直す'],
  ['地面の近くを走る','飛んだり降りたり','空中に長く浮かぶ'],
  ['よろけさせて追撃','よろけも直接攻撃も','よろけに頼らず削る'],
  ['リードしても攻める','相手に合わせて攻守を変える','距離を取ってリードを守る'],
  ['強い一撃を狙う','一撃と連射を使い分ける','連射や手数で攻める'],
  ['被弾を避ける','有利な撃ち合いを受ける','被弾を許して押す'],
  ['盾を使いたい','盾なしで戦いたい'],
  ['近接で攻める・追撃する','近接で迎撃する','近接は使わない'],
  ['ミサイルをたくさん','ミサイルは射撃の補助','ミサイルより直接射撃'],
  ['速さ・回避力','速さと頑丈さのバランス','頑丈さ']
 ];
 const vector=()=>[...style,...skills];
 const effective=(i,v)=>valid(v)&&(i<STYLE_N||v>0)&&!(binaryAxis(i)&&v===2);
 const same=(a,b)=>a===b||(a==null&&b==null);
 function owner(i){return quizHistory.find(h=>!h.skipped&&!MeleeIntent.isolated(h)&&BEGINNER[h.i].axes.includes(i))}
 function choice(h){
  if(!h||h.skipped)return null;
  if(h.i===8&&typeof h.shieldWish==='boolean')return h.shieldWish?0:1;
  if(h.i===9&&['attack','guard','none'].includes(h.meleeUse))return ['attack','guard','none'].indexOf(h.meleeUse);
  if(h.i===10&&h.manyMissiles===true)return 0;
  return Number.isInteger(h.choiceV44)&&BEGINNER[h.i]?.choices[h.choiceV44]?h.choiceV44:null;
 }
 const overridden=(h,i)=>!!h?.editsV44&&Object.hasOwn(h.editsV44,String(i));
 function manual(i){
  const h=owner(i);if(!h)return;
  if(!overridden(h,i)){
   if(!h.editsV44||Array.isArray(h.editsV44)||typeof h.editsV44!=='object')h.editsV44={};
   // Old saves do not record the selected answer. Remember the actual value prior
   // to this edit so clearing hand-set conditions need not guess a choice.
   if(h.i===10&&h.manyMissiles===true)h.choiceV44=0;
   h.editsV44[i]=vector()[i]??null;
  }
  if(i===16)clearManyMissiles(quizHistory);
 }
 function undo(h){
  if(!h||h.skipped||MeleeIntent.isolated(h))return;
  BEGINNER[h.i].axes.forEach((i,j)=>{if(!overridden(h,i))setAxis(i,valid(h.old[j])?h.old[j]:null)});
 }
 function removeQuestion(i){
  const h=quizHistory.find(x=>x.i===i);if(!h||h.skipped)return;
  // The questionnaire cursor and every later answer remain in place.
  undo(h);h.skipped=true;delete h.manyMissiles;delete h.shieldWish;delete h.meleeUse;delete h.choiceV44;delete h.editsV44;
 }
 function axisLabel(i,v){
  if(i===14||i===15)return (i===14?'盾':'近接')+(v===4?'あり':'なし');
  const n=ALL[i][0];if(i>=14&&i<STYLE_N)return n+' '+v+'枠';
  return n+' '+v+'/4';
 }
 function pretty(v){
  const s=v.toLocaleString('ja-JP',{maximumFractionDigits:20});
  return v!==0&&Number(s.replace(/,/g,''))===0?String(v):s;
 }
 function rangeLabel(m,r){
  const [a,b]=r,u=m.unit&&m.unit!==m.label?m.unit:'';
  const num=v=>pretty(v)+u;
  return m.label+' '+(a===null?num(b)+'以下':b===null?num(a)+'以上':a===b?num(a):pretty(a)+'〜'+num(b));
 }
 function collect(){
  const v=vector(),byGroup={strict:[],answer:[],manual:[],saved:[]};
  const add=(group,key,label,source=group,title='')=>byGroup[group].push({group,key,label,source,title});
  const leg=$('diagnoseLeg').value;
  if(leg&&leg!=='all')add('strict','leg',leg,'manual');
  if($('legacyCheck').checked)add('strict','legacy','過去掲載も含む','manual');
  for(const [k,r] of Object.entries(diagnoseRanges)){
   const m=numeric.metrics.find(x=>x.key===k);if(m&&(r[0]!==null||r[1]!==null))add('strict','n:'+k,rangeLabel(m,r),'manual');
  }
  const grouped=new Map();
  v.forEach((val,i)=>{
   const h=owner(i);
   if(!effective(i,val)){
    // A slider explicitly cleared *after* an answer is a reversible override,
    // unlike an untouched slider with no condition. Keep that difference visible.
    if(overridden(h,i)&&effective(i,h.editsV44[i]))add('manual','a:'+i,ALL[i][0]+' 指定なし','manual');
    return;
   }
   const pick=choice(h),j=h?BEGINNER[h.i].axes.indexOf(i):-1;
   if(h&&!overridden(h,i)){
    if(pick!==null&&same(BEGINNER[h.i].choices[pick][1][j],val)){
     (grouped.get(h.i)||grouped.set(h.i,[]).get(h.i)).push(i);return;
    }
    add('saved','a:'+i,axisLabel(i,val),'saved');return;
   }
   add(binaryAxis(i)?'strict':'manual','a:'+i,axisLabel(i,val),'manual');
  });
  for(const h of quizHistory){
   const pick=choice(h);if(pick===null)continue;
   const axes=grouped.get(h.i)||[],isolated=MeleeIntent.isolated(h);
   if(!isolated&&!axes.length)continue;
   const q=BEGINNER[h.i],expected=q.axes.filter((i,j)=>effective(i,q.choices[pick][1][j]));
   const partial=!isolated&&expected.some(i=>!axes.includes(i));
   const label=choiceLabels[h.i][pick]+(partial?'（一部）':'');
   add('answer','q:'+h.i,label,'answer',partial?'回答が残っている項目：'+axes.map(i=>ALL[i][0]).join('、'):q.title+' '+q.choices[pick][0]);
  }
  if(+$('skillWeight').value!==20)add('manual','weight','性能の重み '+$('skillWeight').value+'%','manual');
  return Object.values(byGroup).flat();
 }
 function refresh(){saveQuiz();resetSliders();update()}
 function clearRange(k){delete diagnoseRanges[k];saveRanges();const root=$('diagnose-numeric');if(root?.querySelector('.numeric-select'))drawNumeric(root,diagnoseRanges)}
 function remove(key){
  if(key.startsWith('q:'))removeQuestion(+key.slice(2));
  else if(key.startsWith('a:')){
   const i=+key.slice(2),h=owner(i);
   if(h&&overridden(h,i))releaseOverride(h,i);
   else{
    // Deleting an unknown legacy value is not a new guessed answer. Keep a cleared
    // baseline so a later hand edit/Back cannot resurrect the deleted value.
    if(h){manual(i);h.editsV44[i]=null}
    setAxis(i,null);
   }
  }
  else if(key.startsWith('n:'))clearRange(key.slice(2));
  else if(key==='leg')$('diagnoseLeg').value='all';
  else if(key==='legacy')$('legacyCheck').checked=false;
  else if(key==='weight')$('skillWeight').value=20;
  else return;
  refresh();
 }
 function releaseOverride(h,i){
  const pick=choice(h),j=BEGINNER[h.i].axes.indexOf(i),before=h.editsV44[i];
  // A hand override is an independent layer: restore the actual answer (including
  // Q11's 3/4 range), or exactly the old raw value if its original author is unknown.
  const raw=pick!==null?BEGINNER[h.i].choices[pick][1][j]:before;setAxis(i,valid(raw)?raw:null);
  delete h.editsV44[i];if(!Object.keys(h.editsV44).length)delete h.editsV44;
  if(i===16&&pick===0)h.manyMissiles=true;
 }
 function clearManual(){
  const vals=vector();
  vals.forEach((v,i)=>{
   const h=owner(i);
   if(!h){if(v!=null)setAxis(i,null);return}
   if(overridden(h,i))releaseOverride(h,i);
  });
  for(const h of quizHistory){
   // These are snapshots from before the question; its axes are not shared by
   // another question. Don't let a deliberately cleared former hand setting return.
   if(choice(h)!==null)h.old=h.old.map(()=>null);
  }
  if(Object.keys(diagnoseRanges).length){
   const root=$('diagnose-numeric');resetNumeric(diagnoseRanges,root?.querySelector('.numeric-select')?root:null);
  }
  $('diagnoseLeg').value='all';$('legacyCheck').checked=false;$('skillWeight').value=20;refresh();
 }
 function render(){
  const rows=collect(),panel=$('diagnose-conditions'),preview=$('diag-active-preview'),count=$('diag-filter-count'),clear=$('clear');
  if(count)count.textContent=rows.length?String(rows.length):'';
  if(preview){
   const inverse=rows.find(r=>{
    if(!r.key.startsWith('n:'))return false;
    const [lo,hi]=diagnoseRanges[r.key.slice(2)];return lo!==null&&hi!==null&&lo>hi;
   });
   const first=inverse?[inverse,...rows.filter(r=>r!==inverse)]:rows;
   const terseLeg={'重量二脚':'重二','中量四脚':'中四','軽量二脚':'軽二'};
   const badMetric=inverse?numeric.metrics.find(m=>m.key===inverse.key.slice(2)).label:'';
   const previewCount=inverse?1:2;
   const parts=first.slice(0,previewCount).map(r=>{
    const span=document.createElement('span');span.className='diag-preview-chip'+(r===inverse?' diag-preview-inverse':'');
    if(r===inverse){const label=document.createElement('span'),flag=document.createElement('span');label.className='diag-inverse-metric';label.textContent=badMetric;flag.className='diag-inverse-label';flag.textContent=' 下限＞上限';span.append(label,flag)}
    else span.textContent=r.key==='leg'?(terseLeg[r.label]||r.label):r.label;
    return span;
   });
   if(rows.length>previewCount){const n=document.createElement('span');n.className='diag-preview-more';n.textContent='+'+(rows.length-previewCount);parts.push(n)}
   if(parts.length){
    const b=document.createElement('button');b.type='button';b.className='diag-preview-open';b.setAttribute('aria-label',inverse?badMetric+'の下限と上限を確認':'選択中の条件 '+rows.length+'件を表示');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','diagnose-filter-dialog');
    b.append(...parts);b.onclick=()=>inverse&&window.DiagnoseFilterUI?.openNumeric?window.DiagnoseFilterUI.openNumeric(inverse.key.slice(2)):window.DiagnoseFilterUI?.openSelected();preview.replaceChildren(b);
   }else preview.replaceChildren();
  }
  if(clear)clear.hidden=!rows.some(r=>r.source==='manual');
  if(!panel)return;
  const body=panel.querySelector('[data-condition-body]'),total=panel.querySelector('[data-condition-count]');if(!body)return;
  if(total)total.textContent=String(rows.length);
  panel.hidden=!rows.length;
  const sections=[];
  for(const [group,name] of Object.entries(headings)){
   const picks=rows.filter(r=>r.group===group);if(!picks.length)continue;
   const container=document.createElement('section'),label=document.createElement('div'),list=document.createElement('div');
   container.className='condition-group';container.dataset.conditionGroup=group;label.className='condition-label';label.textContent=name;list.className='condition-chips';
   for(const r of picks){
    const b=document.createElement('button'),text=document.createElement('span'),mark=document.createElement('span');
    b.type='button';b.className='diag-chip condition-chip';b.dataset.conditionRemove=r.key;
    b.setAttribute('aria-label',name+'：'+r.label+'を解除');if(r.title){b.title=r.title;b.setAttribute('aria-description',r.title)}
    text.textContent=r.label;mark.className='condition-x';mark.textContent='×';mark.setAttribute('aria-hidden','true');b.append(text,mark);list.append(b);
   }
   container.append(label,list);sections.push(container);
  }
  body.replaceChildren(...sections);
  body.onclick=e=>{const b=e.target.closest('[data-condition-remove]');if(!b||!body.contains(b))return;const ix=[...body.querySelectorAll('[data-condition-remove]')].indexOf(b);
   remove(b.dataset.conditionRemove);
   const next=[...body.querySelectorAll('[data-condition-remove]')],target=next[Math.min(ix,next.length-1)]||(!panel.hidden?panel.querySelector('summary'):null)||$('diag-filter-close')||$('diagnose-filter-dialog')?.querySelector('button:not([hidden])');
   target?.focus({preventScroll:true});
  };
 }
 return {manual,undo,remove,clearManual,render,collect};
})();
