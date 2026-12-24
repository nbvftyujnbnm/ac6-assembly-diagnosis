'use strict';
function numericModel(data,rows){
 const extra=[
  {key:'AP',label:'AP',unit:'AP',group:'耐久',get:v=>v.observed?.AP},
  {key:'AntiKineticDefense',label:'耐弾防御',unit:'',group:'耐久',get:v=>v.physical?.AntiKineticDefense},
  {key:'AntiEnergyDefense',label:'耐EN防御',unit:'',group:'耐久',get:v=>v.physical?.AntiEnergyDefense},
  {key:'AntiExplosiveDefense',label:'耐爆防御',unit:'',group:'耐久',get:v=>v.physical?.AntiExplosiveDefense},
  {key:'Weight',label:'総重量',unit:'',group:'組立',get:v=>v.physical?.Weight}
 ];
 const metrics=[extra[0],...data.performanceMetrics.slice(0,3),...extra.slice(1,4),...data.performanceMetrics.slice(3).map(m=>m.key==='Stability'?{...m,label:'姿勢安定'}:m),extra[4]];
 const byKey=new Map(rows.map(v=>[v.key,v]));
 const get=(key,metric)=>{
  const v=byKey.get(key),m=metrics.find(x=>x.key===metric);
  if(!v||!m)return null;
  return m.get?m.get(v):data.individual[key]?.raw[data.performanceMetrics.findIndex(x=>x.key===metric)];
 };
 const ranges=new Map(metrics.map(m=>{const vals=rows.map(v=>get(v.key,m.key)).filter(Number.isFinite);return [m.key,[Math.min(...vals),Math.max(...vals)]]}));
 const gradeIntervals=data.performanceMetrics.map((m,i)=>Array.from({length:5},(_,grade)=>{const vals=Object.values(data.individual).filter(v=>v.performance[i]===grade&&Number.isFinite(v.raw[i])).map(v=>v.raw[i]);return vals.length?[Math.min(...vals),Math.max(...vals)]:null}));
 return {metrics,byKey,get,ranges,gradeIntervals,matches:(key,conditions)=>Object.entries(conditions).every(([metric,range])=>{
  const [lo,hi]=range;if(lo===null&&hi===null)return true;
  const val=get(key,metric);return Number.isFinite(val)&&(lo===null||val>=lo)&&(hi===null||val<=hi);
 })};
}
function hasNumeric(conditions){return Object.values(conditions).some(([a,b])=>a!==null||b!==null)}
if(typeof module!=='undefined')module.exports={numericModel,hasNumeric};
const numeric=typeof module==='undefined'?numericModel(SELECT_DATA,VARIANT_DATA.variants):null;
const diagnoseRanges={},machineRanges={};
function readRanges(){
 try{const stored=JSON.parse(localStorage.getItem('aspace-numeric-v18')||'{}');for(const [target,src] of [[diagnoseRanges,stored.diagnose],[machineRanges,stored.machine]])for(const [k,r] of Object.entries(src||{}))if(numeric.ranges.has(k)&&Array.isArray(r)&&r.length===2&&r.every(x=>x===null||Number.isFinite(x)))target[k]=r}catch{}
}
if(numeric)readRanges();
function saveRanges(){try{localStorage.setItem('aspace-numeric-v18',JSON.stringify({diagnose:diagnoseRanges,machine:machineRanges}))}catch{}}
function formatRange(a){return Number.isFinite(a)?a.toLocaleString('ja-JP',{maximumFractionDigits:3}):'—'}
function gradeHint(i,v){
 if(!Number.isInteger(v)||v===0)return '';
 const r=numeric.gradeIntervals[i]?.[v],m=SELECT_DATA.performanceMetrics[i];
 return r?formatRange(r[0])+'〜'+formatRange(r[1])+(m.unit?' '+m.unit:''):'';
}
function numericFitBuild(b){
 if(!hasNumeric(diagnoseRanges))return b;
 return {...b,research:{...b.research,variants:b.research.variants.filter(v=>numeric.matches(v.key,diagnoseRanges))}};
}
function eligibleNumericVariants(b){return b.research.variants.filter(v=>(b.includeHistorical||!b.research.activeKeys.length||b.research.activeKeys.includes(v.key))&&numeric.matches(v.key,diagnoseRanges))}
function resetNumeric(conditions,root){Object.keys(conditions).forEach(k=>delete conditions[k]);saveRanges();if(root)drawNumeric(root,conditions)}
function drawNumeric(root,conditions){
 root.querySelector('.numeric-total').textContent=hasNumeric(conditions)?'（'+Object.values(conditions).filter(([a,b])=>a!==null||b!==null).length+'）':'';
 const selector=root.querySelector('.numeric-select');
 const groups=[...new Set(numeric.metrics.map(m=>m.group))];
 selector.innerHTML='<option value="">項目を追加</option>'+groups.map(g=>'<optgroup label="'+esc(g)+'">'+numeric.metrics.filter(m=>m.group===g&&!Object.hasOwn(conditions,m.key)).map(m=>'<option value="'+m.key+'">'+esc(m.label)+'</option>').join('')+'</optgroup>').join('');
 root.querySelector('.numeric-rows').innerHTML=Object.entries(conditions).map(([key,range])=>{
  const m=numeric.metrics.find(x=>x.key===key),limits=numeric.ranges.get(key);if(!m)return '';
  return '<div class="numeric-row"><div class="numeric-label"><b>'+esc(m.label)+'</b> <span class="muted">'+esc(formatRange(limits[0])+'〜'+formatRange(limits[1])+(m.unit?' '+m.unit:''))+'</span><button class="numeric-remove" data-remove-range="'+key+'" type="button" aria-label="'+esc(m.label)+'の条件を解除">×</button></div><div class="numeric-inputs'+(m.unit?'':' unitless')+'"><input type="number" step="any" inputmode="decimal" data-range="'+key+'" data-bound="0" aria-label="'+esc(m.label)+' 下限" placeholder="下限" value="'+(range[0]??'')+'"><span>〜</span><input type="number" step="any" inputmode="decimal" data-range="'+key+'" data-bound="1" aria-label="'+esc(m.label)+' 上限" placeholder="上限" value="'+(range[1]??'')+'"><span>'+esc(m.unit)+'</span></div><small class="range-error"'+(range[0]!==null&&range[1]!==null&&range[0]>range[1]?'':' hidden')+'>下限が上限を超えています</small></div>';
 }).join('');
 if(root.id==='diagnose-numeric')root.querySelectorAll('.numeric-row').forEach(row=>{
  const error=row.querySelector('.range-error'),field=row.querySelector('[data-range]');error.id='diag-range-error-'+field.dataset.range;
  row.querySelectorAll('input').forEach(input=>{input.setAttribute('aria-invalid',String(!error.hidden));if(!error.hidden)input.setAttribute('aria-describedby',error.id)});
 });
 root.querySelector('.numeric-reset').hidden=root.id==='diagnose-numeric'?Object.keys(conditions).length<2:!Object.keys(conditions).length;
 if(root.id==='diagnose-numeric')root.querySelectorAll('[data-quick-range]').forEach(b=>{b.hidden=Object.hasOwn(conditions,b.dataset.quickRange)});
}
function initNumericPanel(id,conditions,onChange){
 const root=$(id),diagnosis=id==='diagnose-numeric';
 const head=diagnosis?'<h3>数値<span class="numeric-total"></span></h3>':'<summary>実数で絞り込み<span class="numeric-total"></span></summary>';
 const quick=diagnosis?'<div class="diag-numeric-quick">'+['AP','Stability','QBCount'].map(k=>'<button type="button" data-quick-range="'+k+'" aria-label="'+esc(numeric.metrics.find(m=>m.key===k).label)+'の範囲を追加">'+esc(numeric.metrics.find(m=>m.key===k).label)+'</button>').join('')+'</div>':'';
 root.innerHTML=head+'<div class="numeric-body"><div class="numeric-rows"></div>'+quick+'<div class="numeric-add"><select class="numeric-select" aria-label="数値条件を追加"></select><button class="numeric-reset" type="button" hidden'+(diagnosis?' aria-label="すべての数値条件を解除"':'')+'>'+(diagnosis?'数値を解除':'解除')+'</button></div></div>';
 const redraw=()=>{drawNumeric(root,conditions);saveRanges();onChange()};
 const add=k=>{if(!numeric.ranges.has(k)||Object.hasOwn(conditions,k))return;conditions[k]=[null,null];redraw();if(diagnosis)root.querySelector('[data-range="'+k+'"][data-bound="0"]')?.focus()};
 drawNumeric(root,conditions);if(!diagnosis)root.open=Object.keys(conditions).length>0;
 root.addEventListener('change',e=>{if(e.target.matches('.numeric-select')&&e.target.value)add(e.target.value)});
 root.addEventListener('input',e=>{
  const key=e.target.dataset.range;if(!key)return;
  const r=conditions[key];r[+e.target.dataset.bound]=e.target.value===''?null:Number(e.target.value);
  const row=e.target.closest('.numeric-row'),error=row.querySelector('.range-error');error.hidden=!(r[0]!==null&&r[1]!==null&&r[0]>r[1]);
  if(diagnosis)row.querySelectorAll('input').forEach(input=>{input.setAttribute('aria-invalid',String(!error.hidden));if(error.hidden)input.removeAttribute('aria-describedby');else input.setAttribute('aria-describedby',error.id)});
  root.querySelector('.numeric-total').textContent=hasNumeric(conditions)?'（'+Object.values(conditions).filter(([a,b])=>a!==null||b!==null).length+'）':'';
  saveRanges();onChange();
 });
 root.addEventListener('click',e=>{
  const k=e.target.dataset.removeRange,shortcut=e.target.dataset.quickRange;
  if(diagnosis&&shortcut){add(shortcut);return}
  if(k){delete conditions[k];redraw();if(diagnosis)(root.querySelector('[data-quick-range="'+k+'"]')||root.querySelector('.numeric-select')).focus({preventScroll:true})}
  else if(e.target.matches('.numeric-reset')){resetNumeric(conditions);redraw();if(diagnosis)root.querySelector('.numeric-select').focus({preventScroll:true})}
 });
}
