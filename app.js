'use strict';
const TACTIC=SELECT_DATA.tactical,EQUIP=SELECT_DATA.equipment,ST=[...TACTIC,...EQUIP],SK=SELECT_DATA.performance;
const PM=SELECT_DATA.performanceMetrics;const ALL=[...ST,...SK], colors=['#51d9cf','#ffbf73','#83a3ff','#f29cce','#bab0ff','#eab86f','#8ce28c','#d2a382','#b0c9d8','#f19278','#70b6ef'];
BUILDS.forEach(b=>{
 const p=SELECT_DATA.families[String(b.index)]; b.research=p;
 b.style=[...p.tactics,...p.equipment];b.spec=p.performance;b.rationale=p.summary||'';
});
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const category=x=>x.category==='中二（中量二脚）'||x.category==='中二'?'中二':x.category;
const cats=[...new Set(BUILDS.map(category))], color=x=>colors[cats.indexOf(category(x))%colors.length];
const era={latest:'現行欄',historical:'S15のみ',tournament:'大会例',uncertain:'未確定例'};
const valid=v=>Number.isInteger(v)&&v>=0&&v<=4;
const binaryAxis=i=>i===TACTICAL_N||i===TACTICAL_N+1;
const normalizePref=(v,i)=>!valid(v)?null:binaryAxis(i)?(i===TACTICAL_N+1?(v>0?4:0):v===2?null:v<2?0:4):v;
const binaryLabel=v=>v===0?'なし':v===4?'あり':'混在';
$('diagnoseLeg').innerHTML='<option value="all">全脚部</option>'+cats.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
let style=Array(STYLE_N).fill(null),skills=Array(PERF_N).fill(null), selected=null,detailScope=false;let migrate13=false;
try {const now=localStorage.getItem('aspace-v15');migrate13=!now&&!!localStorage.getItem('aspace-v13');const o=JSON.parse(now||localStorage.getItem('aspace-v13')||'null');if(o){if(o.style?.length===STYLE_N)style=o.style.map(normalizePref);if(!migrate13&&o.spec?.length===PERF_N)skills=o.spec.map(v=>valid(v)?v:null);$('skillWeight').value=o.weight??20;$('legacyCheck').checked=!!o.legacy;if(o.leg)$('diagnoseLeg').value=o.leg}}catch{}
let quizHistory=[],quizFinished=false,legacyEquipmentEdit=null;
try{const q34=localStorage.getItem('aspace-quiz-v34'),q=JSON.parse(q34||localStorage.getItem('aspace-quiz-v15')||(migrate13?localStorage.getItem('aspace-quiz-v13'):null)||'null');if(q){const history=q34?(q.history||[]):migrateBeginnerHistory(q.history,style);quizHistory=history.filter((x,i)=>x.i===i&&i<BEGINNER.length&&(!migrate13||i<BEGINNER.length-1)&&Array.isArray(x.old)&&x.old.length===BEGINNER[i].axes.length);quizFinished=!!q.finished&&(!migrate13||q.history.length<BEGINNER.length-1)}}catch{}
const allvec=b=>[...b.style,...b.spec];
const intentNow=()=>MeleeIntent.read(quizHistory);
const shownIntentMatches=new Map();
function matchBuckets(b,st,sp,w,p){return MeleeIntent.buckets($('diagnose').hidden?b:numericFitBuild(b),st,sp,w,usesManyMissiles(quizHistory,st),p,selectionFit)}
function fit(b,st,sp,w){
 const matches=matchBuckets(b,st,sp,w,intentNow()),shown=shownIntentMatches.get(b.index);
 return (shown&&matches[shown])||MeleeIntent.order.map(k=>matches[k]).find(Boolean)||null;
}
function intentAnswerCount(){const p=intentNow();return Number(p.shield!==null)+Number(p.melee!==null)}
const interval=(lo,hi)=>lo===hi?String(lo):lo+'〜'+hi;
const fblock=v=>v?interval(v[0],v[1]):'—';
function diagnoseHasResultInput(){return !!(current().ans||hasNumeric(diagnoseRanges)||$('legacyCheck').checked||($('diagnoseLeg').value&&$('diagnoseLeg').value!=='all'))}
function store(){try{localStorage.setItem('aspace-v15',JSON.stringify({style,spec:skills,weight:+$('skillWeight').value,legacy:$('legacyCheck').checked,leg:$('diagnoseLeg').value}))}catch{}}
function drawSliders(container,defs,arr,prefix,offset=0,first=0,end=defs.length){
 const root=$(container),axis=i=>(prefix==='sp'?STYLE_N:0)+i+offset,binary=i=>prefix==='eq'&&i<2;
 const indices=Array.from({length:end-first},(_,n)=>first+n);
 root.innerHTML=indices.map(i=>{
  const [name,ex]=defs[i],v=arr[i+offset],id=prefix+i;
  if(binary(i))return '<div class="binary-row"><span title="'+esc(ex)+'">'+esc(name)+'</span><div role="group" aria-label="'+esc(name)+'" class="binary-options">'+[[null,'指定なし'],[0,'なし'],[4,'あり']].map(([k,label])=>'<button type="button" data-binary-index="'+i+'" data-binary-value="'+k+'" aria-pressed="'+(v===k)+'" class="'+(v===k?'active':'')+'">'+label+'</button>').join('')+'</div></div>';
  return '<div class="slider"><label class="label" for="'+id+'" title="'+esc(ex)+'">'+esc(name)+(prefix==='sp'?'<small class="grade-hint" id="sp-hint'+i+'">'+esc(gradeHint(i,v))+'</small>':'')+'</label><input aria-label="'+esc(name)+'" aria-keyshortcuts="Enter Space" aria-valuetext="'+(v??'指定なし')+'" type="range" min="0" max="4" step="1" id="'+id+'" value="'+(v??2)+'"><button type="button" class="'+(v===null?'unset':'active')+'" id="'+prefix+'v'+i+'" aria-label="'+esc(name)+(v===null?'：指定なし':'：'+v+'、指定を解除')+'" aria-disabled="'+(v===null)+'" title="指定を解除">'+(v??'指定なし')+'</button></div>';
 }).join('');
 root.querySelectorAll('[data-binary-index]').forEach(btn=>btn.onclick=()=>{
  const i=Number(btn.dataset.binaryIndex),v=btn.dataset.binaryValue==='null'?null:Number(btn.dataset.binaryValue);
  if(arr[offset+i]===v)return;
  DiagnoseConditions.manual(axis(i));arr[offset+i]=v;saveQuiz();drawSliders(container,defs,arr,prefix,offset,first,end);update();
  root.querySelector('[data-binary-index="'+i+'"][data-binary-value="'+v+'"]')?.focus({preventScroll:true});
 });
 for(const i of indices){
  if(binary(i))continue;
  const range=$(prefix+i),clear=$(prefix+'v'+i),name=defs[i][0];
  const write=v=>{
   // Selecting the same missile count deliberately replaces Q11's broad choice.
   if(arr[offset+i]===v&&!(v!==null&&axis(i)===16&&usesManyMissiles(quizHistory,style)))return;
   DiagnoseConditions.manual(axis(i));arr[offset+i]=v;saveQuiz();
   range.value=v??2;range.setAttribute('aria-valuetext',v??'指定なし');
   clear.textContent=v??'指定なし';clear.className=v===null?'unset':'active';
   clear.setAttribute('aria-disabled',String(v===null));clear.setAttribute('aria-label',v===null?name+'：指定なし':name+'：'+v+'、指定を解除');
   if(prefix==='sp')$('sp-hint'+i).textContent=gradeHint(i,v);
   update();
  };
  const commit=()=>write(Number(range.value));
  range.addEventListener('input',commit);range.addEventListener('change',commit);
  // A native range emits neither input nor change when its still-unset midpoint is tapped.
  range.addEventListener('click',commit);
  // Mobile native thumbs may suppress click entirely. A stationary primary finger
  // released on the current thumb is still a selection, but not a scrolling gesture.
  let start=null;
  range.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)start=[e.pointerId,e.clientX,e.clientY]});
  range.addEventListener('pointercancel',()=>{start=null});
  range.addEventListener('pointerup',e=>{
   const p=start;start=null;if(!p||p[0]!==e.pointerId||Math.hypot(e.clientX-p[1],e.clientY-p[2])>8)return;
   const r=range.getBoundingClientRect(),t=Number(range.value)/4;
   if(Math.abs(e.clientX-(r.left+r.width*t))<=Math.max(10,r.width/8))commit();
  });
  range.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();commit()}});
  clear.onclick=()=>write(null);
 }
}
function resetSliders(){
 drawSliders('style-sliders',TACTIC,style,'st');
 drawSliders('diag-equipment-hard',EQUIP,style,'eq',TACTICAL_N,0,2);
 drawSliders('equipment-sliders',EQUIP,style,'eq',TACTICAL_N,2,6);
 drawSliders('skill-sliders',SK,skills,'sp');
}
function current(){return {w:+$('skillWeight').value/100,ans:style.filter((v,i)=>valid(v)&&!(binaryAxis(i)&&v===2)).length+skills.filter(v=>valid(v)&&v>0).length+intentAnswerCount()}}
function results(){
 shownIntentMatches.clear();const {w,ans}=current();$('answer-count').textContent=ans+'/'+AXIS_N;$('weightLabel').textContent=$('skillWeight').value+'%';
 const eligible=eligibleBuilds(),numericOnly=hasNumeric(diagnoseRanges)&&!ans;
 if(!ans){
  $('shortlist').innerHTML='<strong>'+eligible.length+'</strong> 系統';$('mobile-candidate-count').textContent='('+eligible.length+')';
  $('results').innerHTML=eligible.map(b=>'<article class="card" role="button" tabindex="0" data-build="'+b.index+'"><div><h3>'+esc(b.title)+'</h3><small>'+esc(category(b))+(numericOnly?' · '+new Set(eligibleNumericVariants(b).map(v=>JSON.stringify(numeric.byKey.get(v.key).slots.map(s=>s.choices)))).size+'種':'')+'</small></div></article>').join('')||'<p class="muted">条件に合う機体がありません。</p>';
  bindBuilds($('results'));return;
 }
 const p=intentNow();
 if(p.active){
  const tolerance=quizHistory.length&&!quizFinished?Math.max(8,26-3*Math.max(0,quizHistory.filter(x=>!x.skipped).length-1)):8;
  const sections=MeleeIntent.rankings(eligible,b=>matchBuckets(b,style,skills,w,p),p,tolerance);
  const count=sections.reduce((n,s)=>n+s.items.length,0);
  $('shortlist').innerHTML=count?'<strong>'+count+'</strong> / '+eligible.length:'— / '+eligible.length;
  $('mobile-candidate-count').textContent=count?'('+count+')':'';
  const groupName={main:'近接で攻める',noShield:'近接で攻める',wave:'斬撃波',reserve:'盾を優先'};
  $('results').innerHTML=sections.map(({tier,items})=>((sections.length>1||tier==='reserve')?'<h3 class="intent-heading">'+esc(groupName[tier])+'</h3>':'')+items.map(({b,m})=>{
   shownIntentMatches.set(b.index,tier);
   const label=m.intent?.label,copy=label||shapeInfo(b.research.tactics).name;
   return '<article class="card" role="button" tabindex="0" data-build="'+b.index+'"><div><h3>'+esc(b.title)+'</h3><small>'+esc(category(b))+' · '+esc(copy)+'</small></div>'+(m.intent?.hideScore?'':'<div class="score">'+interval(m.score,m.upper)+'</div>')+'</article>';
  }).join('')).join('')||'<p class="muted">条件に合う機体がありません。</p>';
  bindBuilds($('results'));return;
 }
 const q=quizCandidates(eligible,[...style],skills,w,fit,quizHistory.length&&!quizFinished?Math.max(8,26-3*Math.max(0,quizHistory.filter(x=>!x.skipped).length-1)):8);$('shortlist').innerHTML=ans&&q.ranked.length?'<strong>'+q.pool.length+'</strong> / '+eligible.length:'— / '+eligible.length;
 $('mobile-candidate-count').textContent=ans&&q.ranked.length?'('+q.pool.length+')':'';if(!ans||!q.ranked.length){$('results').innerHTML=ans&&!q.ranked.length?'<p class="muted">'+(skills[12]>0&&skills[13]>0?'四脚ホバーとタンク地走は、どちらか一方を指定してください。':'条件に合う機体がありません。')+'</p>':'';return;}
 const poolIds=new Set(q.pool.map(b=>b.index));const r=q.ranked.filter(({b})=>poolIds.has(b.index));
 $('results').innerHTML=r.map(({b,m})=>{const shape=shapeInfo(b.research.tactics);
 return '<article class="card" role="button" tabindex="0" data-build="'+b.index+'"><div><h3>'+esc(b.title)+'</h3><small>'+esc(category(b))+' · '+esc(shape.name)+'</small></div><div class="score">'+interval(m.score,m.upper)+'</div></article>';
 }).join('');bindBuilds($('results'));
}
function bindBuilds(node){node.querySelectorAll('[data-build]').forEach(el=>{
 const open=()=>selectBuild(+el.dataset.build,node.id==='vlist');
 el.addEventListener('click',open);
 el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
})}
function update(){store();results();DiagnoseConditions.render();$('results').scrollTop=0;renderQuiz();if(!$('explore').hidden)drawPlots();if(selected!==null)renderDetail(false)}
$('clear').onclick=()=>{DiagnoseConditions.clearManual();($('diagnose-conditions')&&!$('diagnose-conditions').hidden?$('diagnose-conditions').querySelector('summary'):($('diag-filter-close')||$('diagnoseLeg')))?.focus({preventScroll:true})};
function setManualPreset(values){for(let i=0;i<STYLE_N;i++)DiagnoseConditions.manual(i);style=[...values,...Array(EQUIPMENT_N).fill(null)];saveQuiz();resetSliders();update()}
$('profile-pull').onclick=()=>setManualPreset([1,4,4,0,4,3,3,2,3,2,4,2,4,1]);
$('profile-push').onclick=()=>setManualPreset([4,2,0,4,1,3,1,2,2,4,1,4,3,3]);
$('profile-hybrid').onclick=()=>setManualPreset([3,4,3,3,3,3,2,3,3,3,3,3,3,3]);
$('skillWeight').oninput=update;$('legacyCheck').onchange=update;$('diagnoseLeg').onchange=update;
document.querySelectorAll('.tab').forEach(el=>el.onclick=()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===el));document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==el.dataset.view);if(el.dataset.view==='explore')drawPlots();if(el.dataset.view==='variants'&&typeof drawVariants==='function')drawVariants();});
function initExplore(){
 const opts=ALL.map((a,i)=>'<option value="'+i+'">'+(i>=STYLE_N?'性能：':i>=TACTICAL_N?'武装：':'')+esc(a[0])+'</option>').join('');
 $('axisX').innerHTML=opts;$('axisY').innerHTML=opts;$('axisX').value=3;$('axisY').value=4;
 $('cat').innerHTML='<option value="all">全脚部</option>'+cats.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
 ['axisX','axisY','cat','era','search','shapeFilter'].forEach(i=>$(i).addEventListener(i==='search'?'input':'change',()=>{if(!['axisX','axisY'].includes(i))$('table').scrollTop=0;drawPlots()}));
}
function filtered(){const q=$('search').value;return BUILDS.filter(b=>($('cat').value==='all'||category(b)===$('cat').value)&&($('era').value==='all'||b.era===$('era').value)&&($('shapeFilter').value==='all'||shapeInfo(b.research.tactics).name===$('shapeFilter').value)&&assemblySearch.familyMatches(b,q))}
function drawPlots(){
 const rows=filtered(),x=+$('axisX').value,y=+$('axisY').value,w=760,h=460,L=86,T=40,R=29,B=75,X=v=>L+(w-L-R)*v/4,Y=v=>h-B-(h-B-T)*v/4;
 let svg='';
 for(let i=0;i<=4;i++){
  if(!binaryAxis(x)||i===0||i===4)svg+='<line x1="'+X(i)+'" y1="'+T+'" x2="'+X(i)+'" y2="'+Y(0)+'" stroke="#333333"/><text x="'+X(i)+'" y="'+(Y(0)+24)+'" fill="#ababab" font-size="15" text-anchor="middle">'+(binaryAxis(x)?binaryLabel(i):i)+'</text>';
  if(!binaryAxis(y)||i===0||i===4)svg+='<line x1="'+L+'" y1="'+Y(i)+'" x2="'+X(4)+'" y2="'+Y(i)+'" stroke="#333333"/><text x="'+(L-17)+'" y="'+(Y(i)+5)+'" fill="#ababab" font-size="15" text-anchor="end">'+(binaryAxis(y)?binaryLabel(i):i)+'</text>';
 }
 svg+='<text x="'+X(2)+'" y="440" fill="#dedede" font-size="18" text-anchor="middle">'+esc(ALL[x][0])+'</text><text x="22" y="'+Y(2)+'" transform="rotate(-90 22 '+Y(2)+')" fill="#dedede" font-size="18" text-anchor="middle">'+esc(ALL[y][0])+'</text>';
 let plotted=0;
 rows.forEach(b=>{
  const useVariant=binaryAxis(x)||binaryAxis(y);
  const vecs=useVariant?b.research.variants.filter(v=>b.research.activeKeys.includes(v.key)).map(v=>[...b.research.tactics,...v.equipment,...v.performance]):[allvec(b)];
  const pairs=new Map();vecs.forEach(v=>{if(valid(v[x])&&valid(v[y]))pairs.set(v[x]+','+v[y],[v[x],v[y]])});
  for(const [vx,vy] of pairs.values()){plotted++;
  const jx=Math.sin((b.index+1)*19.1)*(binaryAxis(x)?20:10),jy=Math.cos((b.index+1)*12.7)*(binaryAxis(y)?20:10);
  svg+='<circle aria-label="'+esc(b.title+(useVariant?' ('+(binaryAxis(x)?binaryLabel(vx):vx)+', '+(binaryAxis(y)?binaryLabel(vy):vy)+')':''))+'" tabindex="0" class="dot" data-build="'+b.index+'" cx="'+(X(vx)+jx)+'" cy="'+(Y(vy)+jy)+'" r="'+(selected===b.index?9:5.8)+'" fill="'+color(b)+'" opacity="'+(selected!==null&&selected!==b.index?0.7:1)+'"><title>'+esc(b.title)+' ('+(binaryAxis(x)?binaryLabel(vx):vx)+', '+(binaryAxis(y)?binaryLabel(vy):vy)+')</title></circle>';
  }
 });
 const u=[...style.map(normalizePref),...skills.map(v=>v===0?null:v)];if(valid(u[x])&&valid(u[y]))svg+='<circle cx="'+X(u[x])+'" cy="'+Y(u[y])+'" r="13" fill="none" stroke="#fff" stroke-width="3"/><text x="'+X(u[x])+'" y="'+(Y(u[y])-17)+'" fill="white" font-size="15" text-anchor="middle">あなた</text>';
 $('scatter').innerHTML=svg;
 $('legend').innerHTML=cats.map((c,i)=>'<span><i style="background:'+colors[i]+'"></i>'+esc(c)+'</span>').join('');
 const PX=i=>45+i*(2150/(AXIS_N-1)),PY=v=>257-v*48;
 let pa='';
 for(let i=0;i<AXIS_N;i++){pa+='<line x1="'+PX(i)+'" y1="65" x2="'+PX(i)+'" y2="257" stroke="#333333"/><text transform="translate('+PX(i)+' 57) rotate(-45)" font-size="12" fill="#bcbcbc">'+esc(ALL[i][0])+'</text>'+(binaryAxis(i)?'<text x="'+PX(i)+'" y="68" text-anchor="middle" fill="#eee" font-size="11">あり</text><text x="'+PX(i)+'" y="270" text-anchor="middle" fill="#eee" font-size="11">なし</text>':'');}
 for(let j=0;j<=4;j++)pa+='<text x="20" y="'+(PY(j)+4)+'" fill="#ababab" font-size="13">'+j+'</text>';
 function path(vec,stroke,op,sw){let cmd='',started=false;vec.forEach((v,i)=>{if(!valid(v)){started=false;return}cmd+=(started?'L':'M')+PX(i)+' '+PY(v)+' ';started=true});return '<path d="'+cmd+'" stroke="'+stroke+'" fill="none" stroke-width="'+sw+'" opacity="'+op+'"/>'}
 rows.filter(b=>b.index!==selected).forEach(b=>pa+=path(allvec(b),color(b),.13,1));
 if(selected!==null){const b=rows.find(b=>b.index===selected);if(b){const vv=b.research.binaryOptions.some(x=>x.length>1)?b.research.variants.filter(v=>b.research.activeKeys.includes(v.key)).map(v=>[...b.research.tactics,...v.equipment,...v.performance]):[allvec(b)];const seen=new Set();vv.forEach(v=>{const k=JSON.stringify(v);if(!seen.has(k)){seen.add(k);pa+=path(v,color(b),.95,3)}})}}
 pa+=path(u,'#ffffff',.95,3);
 $('parallel').innerHTML=pa;$('plotcount').textContent=rows.length+'系統';
 $('table').innerHTML=rows.map(b=>'<button class="listrow" data-build="'+b.index+'"><span><i style="color:'+color(b)+'">●</i> '+esc(b.title)+'</span><span>'+esc(category(b))+' / '+esc(shapeInfo(b.research.tactics).name)+' / '+era[b.era]+'</span></button>').join('')||'<p class="muted">該当なし</p>';
 bindBuilds($('scatter'));bindBuilds($('table'));
}
function selectBuild(id,fromMachineList=false){selected=id;detailScope=fromMachineList;renderDetail(true);if(!$('explore').hidden)drawPlots()}
// Tactical profile shape is independent of equipment and performance.
function shapeInfo(vec){const v=vec.filter(valid);if(v.length<10)return {name:'未評価',mean:null,sd:null};const mean=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length);return {name:sd>=1.35?'尖った形':sd>=.85?'やや特化':mean>=2.5?'広い均衡型':'偏り小',mean,sd}}
function radar(defs,vec){
 const w=400,h=302,cx=200,cy=142,r=96,n=defs.length;
 const max=RADAR_OVERVIEW.maxScore,known=v=>Number.isInteger(v)&&v>=1&&v<=max;
 const xy=(i,v)=>[cx+Math.sin(i*2*Math.PI/n)*r*v/max,cy-Math.cos(i*2*Math.PI/n)*r*v/max];
 const points=v=>v.map((a,i)=>xy(i,a).map(x=>x.toFixed(2)).join(',')).join(' ');
 let svg='';
 for(let j=2;j<=max;j+=2)svg+='<polygon points="'+points(Array(n).fill(j))+'" fill="none" stroke="'+(j===max?'#777777':'#333333')+'"/>';
 defs.forEach(([name,description],i)=>{const [x,y]=xy(i,max),[lx,ly]=xy(i,max*1.30);
 svg+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="#333333"/><text x="'+lx+'" y="'+(ly-3)+'" fill="#eee" font-size="16" text-anchor="middle"><title>'+esc(description)+'</title>'+esc(name)+'<tspan x="'+lx+'" dy="18" font-weight="650">'+(known(vec[i])?vec[i]:'—')+'</tspan></text>'});
 if(vec.every(known))svg+='<polygon points="'+points(vec)+'" fill="#eeeeee30" stroke="#eeeeee" stroke-width="2.6"/>';
 else vec.forEach((a,i)=>{if(!known(a))return;const [x,y]=xy(i,a),j=(i+1)%n;if(known(vec[j])){const [xx,yy]=xy(j,vec[j]);svg+='<line x1="'+x+'" y1="'+y+'" x2="'+xx+'" y2="'+yy+'" stroke="#eee" stroke-width="2.6"/>'}svg+='<circle cx="'+x+'" cy="'+y+'" r="3.7" fill="#eee"/>'});
 const spoken=defs.map(([name],i)=>name+' '+(known(vec[i])?vec[i]+'/'+max:'未評価')).join('、');
 return '<svg class="radar" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(spoken)+'">'+svg+'</svg>';
}
function barRows(labels,arr){return labels.map((d,i)=>'<div class="dimrow"><span title="'+esc(d[1])+'">'+esc(d[0])+'</span><span class="bar"><i style="width:'+(valid(arr[i])?arr[i]*25:0)+'%"></i></span><b>'+(arr[i]??'?')+'</b></div>').join('')}
function neighbors(b){return BUILDS.filter(x=>x.index!==b.index).map(x=>{let sum=0,n=0;allvec(b).forEach((v,i)=>{let t=allvec(x)[i];if(valid(v)&&valid(t)){sum+=(v-t)**2;n++}});return {x,dist:n?Math.sqrt(sum/n):Infinity,n}}).filter(x=>x.n>=14).sort((a,b)=>a.dist-b.dist||b.n-a.n).slice(0,5)}
function renderDetail(scroll){
 const b=BUILDS.find(x=>x.index===selected);if(!b)return;
 const detail=$('detail'),previousTab=detail.dataset.family===String(b.index)?detail.dataset.detailTab:null;detail.dataset.family=String(b.index);
 const r=b.research,tagBrowsing=!$('variants').hidden&&detailScope;
 const queryInPlot=!$('explore').hidden&&$('search').value.trim();
 const plotMatches=queryInPlot?VARIANT_DATA.variants.filter(v=>canonicalFamily(v)===b.index&&assemblySearch.rowMatches(v,queryInPlot)):null;
 const matching=tagBrowsing?VARIANT_DATA.variants.filter(v=>canonicalFamily(v)===b.index&&vrelevant(v)):plotMatches?.length?plotMatches:null;
 const matchKeys=matching?new Set(matching.map(v=>v.key)):null;
 const m=$('diagnose').hidden?null:fit(matchKeys?{...b,includeHistorical:true,research:{...r,variants:r.variants.filter(v=>matchKeys.has(v.key))}}:b,style,skills,current().w),individualFit=intentNow().active||style.slice(TACTICAL_N).some((v,i)=>valid(v)&&!(i===0&&v===2))||skills.some(v=>valid(v)&&v>0);
 const sourceList=[...b.sources.map(url=>({url,title:'td155 掲載アセン',type:'まとめ'})),...(r.sources||[]).map(x=>typeof x==='string'?{url:x,title:'参考資料'}:x)];
 const uniqueSources=[...new Map(sourceList.filter(x=>x.url&&/^https?:\/\//.test(x.url)).map(x=>[x.url,x])).values()];
 const sortedSources=uniqueSources.sort((a,b)=>Number(!!a.type?.includes('掲載'))-Number(!!b.type?.includes('掲載')));
 const sourceLink=x=>'<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.title||x.url)+'</a></li>';
 const sourceHtml=sortedSources.slice(0,8).map(sourceLink).join('');
 const moreSources=sortedSources.length>8?'<details><summary>その他の資料</summary><ul>'+sortedSources.slice(8).map(sourceLink).join('')+'</ul></details>':'';
 const pilots=(r.userResearch?.pilots||[]).filter(p=>p.name&&/^https?:\/\//.test(p.url||'')).map(p=>'<li><a href="'+esc(p.url)+'" target="_blank" rel="noopener">'+esc(p.name)+'</a></li>').join('');
 const formatMetric=(m,v)=>Number.isFinite(v)?v.toLocaleString('ja-JP',{maximumFractionDigits:3})+(m.unit?' '+m.unit:''):'—';
 const rangeRows=PM.filter((x,i)=>r.bounds[i]!==null).map(x=>{const i=PM.indexOf(x),bounds=r.bounds[i],lo=formatMetric(x,bounds[0]),hi=formatMetric(x,bounds[1]),val=m?.variant.raw[i];
 return '<div class="metric-range"><span title="'+esc(x.desc)+'">'+esc(x.label)+'</span><b>'+(Number.isFinite(val)?esc(formatMetric(x,val))+(lo!==hi?' <small class="muted">'+esc('範囲 '+lo+'〜'+hi)+'</small>':''):esc(lo===hi?lo:lo+'〜'+hi))+'</b></div>'}).join('');
 const overview=RADAR_OVERVIEW.families[b.index],pickProfile=m?RADAR_OVERVIEW.variants[m.variant.key]:overview.profile;

 const dims=(defs,vec)=>barRows(defs,vec);
 const variantDifferences=(r.variantDifferences||[]).map(x=>PLAYER_COPY[x.id]).filter(Boolean);
 const variantDifferenceHtml=variantDifferences.length?'<details><summary>運用の違い</summary>'+variantDifferences.map(x=>'<section class="variant-difference"><h4>'+esc(x.title)+'</h4><p>'+esc(x.play)+'</p></section>').join('')+'</details>':'';
 const brief=r.overview;
 const briefHtml=brief?'<dl class="overview-brief"><div><dt>コンセプト</dt><dd class="concept">'+esc(brief.concept)+'</dd></div>'+(brief.play?'<div><dt>基本の立ち回り</dt><dd>'+esc(brief.play)+'</dd></div>':'')+'</dl>':'<p>'+esc(r.summary)+'</p>';
 $('detail').hidden=false;
 $('detail').innerHTML='<div class="panelhead"><h2>'+esc(b.title)+'</h2><button id="closeDetail">閉じる</button></div>'+briefHtml+
 (m?'<div class="fit-summary"><b>'+(m.intent?.hideScore?esc(m.intent.label):'適合度 '+interval(m.score,m.upper))+'</b> <button id="best-variant">'+(m.intent?.hideScore?'この型を見る':individualFit?'適合個体':'代表個体')+'</button></div>':'')+
 '<div class="pick-radar">'+radar(RADAR_OVERVIEW.axes,pickProfile)+'</div>'+
 '<details class="evaluation-detail"><summary>評価</summary><div class="split-metrics">'+dims(TACTIC,r.tactics)+'</div><details><summary>簡易評価の基準</summary><dl>'+RADAR_OVERVIEW.axes.map(([label,desc])=>'<dt>'+esc(label)+'</dt><dd>'+esc(desc)+'</dd>').join('')+'</dl></details></details>'+
 '<details class="number-detail"><summary>数値</summary><div class="split-metrics">'+rangeRows+'</div></details>'+
 variantDifferenceHtml+
 '<details><summary>類似アセン</summary>'+neighbors(b).map(({x})=>'<button class="listrow" data-build="'+x.index+'"><span>'+esc(x.title)+'</span></button>').join('')+'</details>'+
 tagDetails(tagIndex.familyTags.get(b.index),r.allBinaryOptions||r.binaryOptions)+
 '<details><summary>参考資料</summary><ul>'+sourceHtml+'</ul>'+moreSources+(pilots?'<details><summary>使用記録</summary><ul>'+pilots+'</ul></details>':'')+'</details>';
 const variants=matching||VARIANT_DATA.variants.filter(v=>canonicalFamily(v)===b.index&&($('diagnose').hidden||!hasNumeric(diagnoseRanges)||eligibleNumericVariants(b).some(x=>x.key===v.key)));
 if(variants.length){
  const visible=groupConfigurations(variants),visibleKeys=new Set(variants.map(v=>v.key));
  const every=groupConfigurations(VARIANT_DATA.variants.filter(v=>canonicalFamily(v)===b.index&&(!tagBrowsing||vseason(v))));
  const el=document.createElement('section');el.className='family-variants';
  function showConfigs(expanded,focusNew=false){
   const groups=expanded?every:visible, previous=new Set([...el.querySelectorAll('[data-open-variant]')].map(x=>x.dataset.openVariant));
   el.dataset.allConfigs=String(expanded);
   el.innerHTML=groups.map(group=>{
    const v=group.find(x=>x.key===m?.variant.key)||group.find(x=>visibleKeys.has(x.key))||group[0];
    return '<div class="config-row"><button class="config-main" data-open-variant="'+esc(v.key)+'">'+esc(vVariantName(v))+'</button></div>';
   }).join('');
   if(!expanded&&every.length>visible.length){
    const more=document.createElement('button');more.type='button';more.className='config-all';more.dataset.showAllConfigs='';more.textContent='全'+every.length+'型を見る';
    more.onclick=()=>showConfigs(true,true);el.append(more);
   }
   const buttons=[...el.querySelectorAll('[data-open-variant]')];
   buttons.forEach(btn=>btn.onclick=()=>openFamilyVariant(btn.dataset.openVariant,b.index,btn));
   if(focusNew)(buttons.find(x=>!previous.has(x.dataset.openVariant))||buttons[0])?.focus({preventScroll:true});
  }
  showConfigs(false);$('detail').append(el);
 }
 if(m&&$('best-variant'))$('best-variant').onclick=()=>openFamilyVariant(m.variant.key,b.index,$('best-variant'));
 $('closeDetail').onclick=closeBuildDetail;bindBuilds($('detail'));bindDetailTags($('detail'));organizeDetail($('detail'),'family',previousTab);AssemblyMedia.attach(detail,variants.find(v=>v.key===m?.variant?.key)||variants[0],'family');if(scroll)openDetail($('detail'));
}
$('dimensions').innerHTML='<div class="dimgrid">'+ALL.map((a,i)=>'<div><b>'+(i+1)+' '+esc(a[0])+'</b><div class="muted">'+esc(a[1])+'</div></div>').join('')+'</div>';

function eligibleBuilds(){const include=$('legacyCheck').checked,leg=$('diagnoseLeg').value;BUILDS.forEach(b=>b.includeHistorical=include);return BUILDS.filter(b=>(include||b.era==='latest')&&(!leg||leg==='all'||category(b)===leg)&&(!hasNumeric(diagnoseRanges)||eligibleNumericVariants(b).length))}
function saveQuiz(){try{localStorage.setItem('aspace-quiz-v34',JSON.stringify({history:quizHistory,finished:quizFinished}))}catch{}}
function setAxis(i,v){if(i<STYLE_N)style[i]=normalizePref(v,i);else skills[i-STYLE_N]=v}
function syncEquipmentReview(){
 const old=quizHistory.find(h=>h.i===9&&!h.skipped&&!MeleeIntent.isolated(h));
 const needed=!!old&&quizFinished&&!legacyEquipmentEdit;
 let button=$('review-old-equipment');
 if(!needed){if(button)button.remove();return}
 if(!button){button=document.createElement('button');button.type='button';button.id='review-old-equipment';button.textContent='盾・近接を選び直す';$('results').before(button)}
 button.onclick=()=>{legacyEquipmentEdit={step:8,answers:{}};setDiagnoseMode('question');renderQuiz()};
}
function reviseEquipment(question,value){
 const editing=legacyEquipmentEdit;editing.answers[question]=value;
 if(question===8){editing.step=9;renderQuiz();return}
 // Commit the two new answers together. Cancel/reload before this point leaves the old quiz intact.
 for(const i of [8,9]){
  const h=quizHistory[i],axis=BEGINNER[i].axes[0],choice=editing.answers[i],skipped=choice==='skip';
  DiagnoseConditions.undo(h);
  quizHistory[i]={i,old:[style[axis]],skipped,...(skipped?{}:MeleeIntent.item(i,+choice))};
 }
 legacyEquipmentEdit=null;saveQuiz();resetSliders();update();setDiagnoseMode('results');
}
function renderQuiz(){
 syncEquipmentReview();
 const ans=[...style,...skills],answered=diagnoseHasResultInput(),next=legacyEquipmentEdit?.step??quizHistory.length;

 $('quiz-progress').textContent=Math.min(next+((legacyEquipmentEdit||!quizFinished)&&next<BEGINNER.length?1:0),BEGINNER.length)+'/'+BEGINNER.length;
 $('quiz-bar').style.width=next/BEGINNER.length*100+'%';
 $('quiz-back').disabled=!next;
 $('quiz-finish').disabled=!answered||!!legacyEquipmentEdit;
 const area=$('question-area');
 if(!legacyEquipmentEdit&&(quizFinished||next>=BEGINNER.length)){
  area.innerHTML='<div class="quiz-done"><h3>'+ (answered?'診断結果':'回答なし')+'</h3>'+ (next<BEGINNER.length?'<button id="quiz-resume" class="active">続ける</button>':answered?'':'<p class="muted">答えられる質問だけ選んでください。</p>')+'</div>';
  if($('quiz-resume'))$('quiz-resume').onclick=()=>{quizFinished=false;saveQuiz();results();renderQuiz()};
  return;
 }
 const q=BEGINNER[next];
 area.innerHTML='<h3 class="qtitle">'+esc(q.title)+'</h3><div class="qchoices">'+q.choices.map(([label],j)=>'<button class="qchoice" data-v="'+j+'">'+esc(label)+'</button>').join('')+'<button class="qchoice skip" data-v="skip">わからない・おまかせ</button></div>';
 area.querySelectorAll('[data-v]').forEach(btn=>btn.onclick=()=>{
  if(legacyEquipmentEdit){reviseEquipment(next,btn.dataset.v);return}
  const isSkip=btn.dataset.v==='skip';quizHistory.push({i:next,old:q.axes.map(i=>ans[i]),skipped:isSkip,...(isSkip?{}:{choiceV44:+btn.dataset.v,...MeleeIntent.item(next,+btn.dataset.v)}),...(next===10&&btn.dataset.v==='0'?{manyMissiles:true}:{})});
  if(!isSkip&&next!==8&&next!==9)q.axes.forEach((i,j)=>setAxis(i,q.choices[+btn.dataset.v][1][j]));
  if(quizHistory.length>=BEGINNER.length)quizFinished=true;
  saveQuiz();resetSliders();update();
  if(quizFinished&&diagnoseHasResultInput())setDiagnoseMode('results');
 });
}
function resetQuiz(){legacyEquipmentEdit=null;resetNumeric(diagnoseRanges,$('diagnose-numeric'));$('diagnoseLeg').value='all';$('legacyCheck').checked=false;$('skillWeight').value=20;style.fill(null);skills.fill(null);quizHistory=[];quizFinished=false;saveQuiz();resetSliders();update();if(typeof setDiagnoseMode==='function')setDiagnoseMode('question')}
$('quiz-reset').onclick=resetQuiz;
$('quiz-back').onclick=()=>{if(legacyEquipmentEdit){if(legacyEquipmentEdit.step===9)legacyEquipmentEdit.step=8;else{legacyEquipmentEdit=null;setDiagnoseMode('results')}renderQuiz();return}const prev=quizHistory.pop();if(!prev)return;DiagnoseConditions.undo(prev);quizFinished=false;saveQuiz();resetSliders();update()};
$('quiz-finish').onclick=()=>{quizFinished=true;saveQuiz();results();renderQuiz();setDiagnoseMode('results');$('results').scrollTop=0};
$('total').textContent=BUILDS.length;initExplore();resetSliders();saveQuiz();update();
$('theory-sources').innerHTML=SELECT_DATA.theorySources.map(x=>'<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.title)+'</a></li>').join('');
$('performance-sources').innerHTML=PM.map(x=>'<li><b>'+esc(x.label)+'</b> '+esc(x.desc)+' '+x.source.map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener">根拠'+(i+1)+'</a>').join(' / ')+'</li>').join('');


$('performance-methods').innerHTML=PM.map(x=>'<li><b>'+esc(x.label)+'</b> '+esc(x.method||x.desc)+'</li>').join('');
