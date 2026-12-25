'use strict';
const VAX=SELECT_DATA.performanceMetrics.map(m=>[m.key,m.label,m.unit,m.short]);
const rawAxes=[['AP','AP'],['Weight','総重量'],['AntiKineticDefense','耐弾防御'],['AntiEnergyDefense','耐EN防御'],['AntiExplosiveDefense','耐爆防御'],['AttitudeStability','姿勢安定'],['ENLoad','EN負荷'],['ENOutput','補正後EN出力'],['ENSurplus','EN余剰'],['LegSpare','脚積載余剰'],['ArmSpare','腕積載余剰'],['ENCapacity','EN容量']];
const metricIndex=new Map(VAX.map(([k],i)=>[k,i]));
const vf=n=>Number.isFinite(n)?n.toLocaleString('ja-JP',{maximumFractionDigits:3}):'—';
const vticks=(x,k)=>x.toLocaleString('ja-JP',{maximumFractionDigits:vunit(k)==='秒'?2:0});
const vunit=k=>k==='Weight'?'重量':VAX[metricIndex.get(k)]?.[2]||'';
const vlabel=k=>k==='Weight'?'総重量（構築値）':VAX[metricIndex.get(k)]?.[1]||k;
const vaxisLabel=k=>vlabel(k)+(vunit(k)?' ('+vunit(k)+')':'');
const VSTATE={visual:'確認済み',conditional:'読取候補',ocr_partial:'未確定',unavailable:'取得不可',unprocessed:'未処理'};
const SS={visual:'目視確認',ocr_exact:'文字一致',ocr_candidate:'補正候補',ambiguous:'複数候補',missing:'空欄',unresolved:'未同定'};
const VSL=['右腕','左腕','右背','左背','頭','コア','腕','脚','ブースター','FCS','ジェネレータ','拡張'];
const VROWS=VARIANT_DATA.variants;let vSelected=null,vOriginFamily=null,vOriginScroll=0,vOriginTab='overview',vOriginScope=false,vOriginKey=null,vOriginAllConfigs=false;
const Vcolor=x=>x.state==='visual'?'#f0f0f0':'#777777';
const vSource=v=>v.sourceSeason===15?'S15':'S16/17';
function vseason(v){const f=$('vs-season').value;return f==='all'||String(v.sourceSeason)===f}
function vVariantName(v){return VARIANT_NAMES.names[v.key]?.name||'掲載型'}
function vWeaponNames(v){return VARIANT_NAMES.names[v.key]?.weapons||v.slots.slice(0,4).map(x=>x.choices[0])}
function vFamilyTitle(v){return BUILDS.find(b=>b.index===canonicalFamily(v))?.title||v.familyTitle}
function vrelevant(v){const f=$('vs-state').value;return vseason(v)&&tagMatches(v)&&numeric.matches(v.key,machineRanges)&&(f==='all'||f==='physical'&&v.physical||f===v.state)&&assemblySearch.rowMatches(v,$('vs-search').value)}
function onVRows(el){el.querySelectorAll('[data-vkey]').forEach(n=>{n.onclick=()=>vSelect(n.dataset.vkey);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vSelect(n.dataset.vkey)}}})}
function groupConfigurations(rows){const grouped=new Map();for(const v of rows){const k=JSON.stringify(v.slots.map(x=>x.choices));if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(v)}return [...grouped.values()]}
function canonicalFamily(v){return SELECT_DATA.canonicalFamily?.[v.key]??v.familyIndex}
function groupFamilies(rows){const grouped=new Map();for(const v of rows){const k=canonicalFamily(v);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(v)}return [...grouped.values()]}
function openFamilyVariant(key,origin,trigger){const v=VROWS.find(x=>x.key===key);if(!v)return;window.AssemblyDetailNav?.fromFamily(key,origin);vOriginAllConfigs=$('detail').querySelector('.family-variants')?.dataset.allConfigs==='true';vOriginScroll=$('detail').scrollTop;vOriginTab=$('detail').dataset.detailTab||'overview';vOriginScope=detailScope;vOriginKey=trigger?.id==='best-variant'?'best-variant':key;closeBuildDetail();vOriginFamily=origin;vSelected=key;renderVDetail(v);openDetail($('vdetail'))}
function vSelect(k){window.AssemblyDetailNav?.fromPlot(k);vOriginFamily=null;vOriginScope=false;vOriginKey=null;vSelected=k;drawVariants();openDetail($('vdetail'))}
const vvalue=(v,key)=>key==='Weight'?v.physical?.Weight:SELECT_DATA.individual[v.key]?.raw[metricIndex.get(key)];
function vrange(key){const vals=VROWS.filter(v=>v.physical).map(v=>vvalue(v,key)).filter(Number.isFinite);return vals.length?[Math.min(...vals),Math.max(...vals)]:[0,1]}
function drawVariants(){
 const rows=VROWS.filter(vrelevant),phys=rows.filter(v=>v.physical),kx=$('vx').value,ky=$('vy').value;
 const rx=vrange(kx),ry=vrange(ky),scatterRows=phys.filter(v=>Number.isFinite(vvalue(v,kx))&&Number.isFinite(vvalue(v,ky))),X=v=>85+640*(v-rx[0])/Math.max(1e-9,rx[1]-rx[0]),Y=v=>340-300*(v-ry[0])/Math.max(1e-9,ry[1]-ry[0]);
 let ss='';
 for(let t=0;t<=4;t++){const xp=rx[0]+(rx[1]-rx[0])*t/4,yp=ry[0]+(ry[1]-ry[0])*t/4;ss+='<line x1="'+X(xp)+'" x2="'+X(xp)+'" y1="40" y2="340" stroke="#333333"/><line x1="85" x2="725" y1="'+Y(yp)+'" y2="'+Y(yp)+'" stroke="#333333"/><text x="'+X(xp)+'" y="362" font-size="13" fill="#ababab" text-anchor="middle">'+vticks(xp,kx)+'</text><text x="77" y="'+(Y(yp)+4)+'" font-size="13" fill="#ababab" text-anchor="end">'+vticks(yp,ky)+'</text>'}
 ss+='<text x="405" y="396" fill="#dedede" text-anchor="middle">'+esc(vaxisLabel(kx))+'</text><text transform="translate(18 190) rotate(-90)" fill="#dedede" text-anchor="middle">'+esc(vaxisLabel(ky))+'</text>';
 for(const v of scatterRows){ss+='<circle class="dot" tabindex="0" data-vkey="'+esc(v.key)+'" cx="'+X(vvalue(v,kx))+'" cy="'+Y(vvalue(v,ky))+'" r="'+(vSelected===v.key?9:5.5)+'" opacity="'+(v.state==='visual'?1:.68)+'" fill="'+(v.state==='visual'?Vcolor(v):'transparent')+'" stroke="'+Vcolor(v)+'" style="stroke:'+Vcolor(v)+'"><title>'+esc(vFamilyTitle(v)+' · '+vVariantName(v))+'</title></circle>'}
 $('vscatter').innerHTML=ss;onVRows($('vscatter'));$('vscatter-count').textContent=scatterRows.length!==phys.length?scatterRows.length+' / '+phys.length+'点（対象脚部のみ）':'';
 const plotRanges=new Map(VAX.map(([k])=>[k,vrange(k)]));
 const xx=i=>50+i*(960/(VAX.length-1)),yy=(v,k)=>{const r=plotRanges.get(k);return 252-((SELECT_DATA.performanceMetrics[metricIndex.get(k)].direction==='low'?r[1]-v:v-r[0]))*185/Math.max(1e-9,r[1]-r[0])};
 let ps='';VAX.forEach(([k,n,u,short],i)=>{const r=plotRanges.get(k),low=SELECT_DATA.performanceMetrics[i].direction==='low';ps+='<line x1="'+xx(i)+'" x2="'+xx(i)+'" y1="67" y2="252" stroke="#333333"/><text x="'+xx(i)+'" y="51" fill="#dedede" text-anchor="middle" font-size="12">'+esc(short)+'</text><text x="'+xx(i)+'" y="64" fill="#ababab" text-anchor="middle" font-size="11">'+vticks(r[low?0:1],k)+'</text><text x="'+xx(i)+'" y="270" fill="#ababab" text-anchor="middle" font-size="11">'+vticks(r[low?1:0],k)+'</text>'});
 function line(v,opacity,width){let d='',started=false;VAX.forEach(([k],i)=>{const v0=vvalue(v,k);if(!Number.isFinite(v0)){started=false;return}d+=(started?'L':'M')+xx(i)+' '+yy(v0,k)+' ';started=true});return '<path d="'+d+'" stroke="'+Vcolor(v)+'" fill="none" stroke-width="'+width+'" opacity="'+opacity+'"/>'}
 for(const v of phys.filter(v=>v.key!==vSelected))ps+=line(v,v.state==='visual'?.8:.10,v.state==='visual'?2:1);
 const cur=phys.find(v=>v.key===vSelected);if(cur)ps+=line(cur,1,4);
 $('vparallel').innerHTML=ps;$('vpcount').textContent=phys.length+'点';
 const families=groupFamilies(rows);
 $('vlist-count').textContent=families.length+'系統';$('mobile-machine-count').textContent='('+families.length+')';
 $('vlist').innerHTML=families.map(group=>{const v=group[0],k=canonicalFamily(v),b=BUILDS.find(x=>x.index===k),n=groupConfigurations(group).length;
  return '<button class="listrow family-row" data-build="'+k+'"><span>'+esc(b.title)+'</span><span>'+n+'種'+'</span></button>'
 }).join('')||'<p class="muted">該当なし</p>';bindBuilds($('vlist'));
 if(vSelected){const v=rows.find(v=>v.key===vSelected);if(v)renderVDetail(v);else{vSelected=null;hideDetail($('vdetail'))}}
}
function renderVDetail(v){
 window.AssemblyDetailNav?.startVariant(v.key);
 const dialog=$('vdetail'),upperPrevious=upperDetail.snapshot(dialog,v.key),oldTab=upperPrevious?.tab||null;dialog.dataset.variant=v.key;
 const physical=v.physical,observed=v.observed,screen=v.observedOCR;
 const movementRecords=(SELECT_DATA.families[canonicalFamily(v)]?.variantDifferences||[]).filter(x=>x.variantKeys.includes(v.key));
 const movementNotes=movementRecords.map(x=>PLAYER_COPY[x.id]).filter(Boolean);
 if(VARIANT_PLAY[v.key])movementNotes.push({play:VARIANT_PLAY[v.key]});
 const pickProfile=RADAR_OVERVIEW.variants[v.key];
 const pickChart=Array.isArray(pickProfile)&&pickProfile.some(n=>Number.isInteger(n)&&n>=1&&n<=RADAR_OVERVIEW.maxScore)?'<div class="pick-radar">'+radar(RADAR_OVERVIEW.axes,pickProfile)+'</div>':'';
 const movementHtml=movementNotes.length?'<details class="movement-detail"><summary>立ち回り</summary>'+movementNotes.map(x=>'<p>'+esc(x.play)+'</p>').join('')+'</details>':'';
 const keys={AP:'AP',displayDefense:'総合防御',AttitudeStability:'姿勢安定',boostSpeed:'速度'};
 const ocrDiffs=Object.entries(v.observedOCRCheck||{}).filter(([k,x])=>x.ocr!==x.calculated);
 $('vdetail').hidden=false;
 const slots=v.slots.map((s,i)=>'<div class="vslot"><span>'+VSL[i]+'</span><div><b>'+esc(s.choices.join(' / ')||'未同定')+'</b>'+(s.status==='visual'&&v.state==='visual'?'':'<small>'+esc(SS[s.status])+'</small>')+'</div></div>').join('');
 const diffs=v.observedCheck?Object.entries(v.observedCheck).filter(([k,o])=>o.observed!==o.calculated):[];
 const combat=SELECT_DATA.performanceMetrics,groups=[...new Set(combat.map(m=>m.group))];
 const stats=groups.map(g=>{const metrics=combat.filter(m=>m.group===g&&Number.isFinite(vvalue(v,m.key)));if(!metrics.length)return '';
  return '<section class="combat-group"><h4>'+esc(g)+'</h4><div class="vmetrics">'+metrics.map(m=>'<div title="'+esc(m.desc)+'"><small>'+esc(m.label)+'</small><b>'+esc(vf(vvalue(v,m.key)))+(m.unit?' <small>'+esc(m.unit)+'</small>':'')+'</b></div>').join('')+'</div></section>'}).join('');
 const raw=' <details class="assembly-values"><summary>組立性能</summary><div class="vmetrics">'+rawAxes.filter(([k])=>Number.isFinite(physical?.[k])).map(([k,n])=>'<div><small>'+esc(n)+'</small><b>'+vf(physical[k])+'</b></div>').join('')+'</div><p class="muted">EN復帰時間（計算）：'+SELECT_DATA.individual[v.key].support.redDelayModels.map(vf).join(' / ')+' 秒</p>'+ (diffs.length?'<p class="low">画像表示との差：'+diffs.map(([k,o])=>esc(k+' '+o.observed+' / 計算 '+o.calculated)).join('、')+'</p>':'')+'</details>';
 $('vdetail').innerHTML='<div class="panelhead"><h2>'+esc(vFamilyTitle(v))+'<small class="variant-heading">'+esc(vVariantName(v))+'</small></h2><button id="close-vdetail">'+(vOriginFamily===null?'閉じる':'系統に戻る')+'</button></div>'+pickChart+movementHtml+'<div class="variant-atglance">'+[['AP',observed?.AP,''],['姿勢安定',observed?.AttitudeStability,''],['通常B',observed?.boostSpeed,''],['満タンQB',vvalue(v,'QBCount'),'回'],...(Number.isFinite(vvalue(v,'Hover'))?[['ホバー',vvalue(v,'Hover'),'']]:Number.isFinite(vvalue(v,'TankGround'))?[['地走',vvalue(v,'TankGround'),'']]:[])].map(([label,value,unit])=>'<div><small>'+esc(label)+'</small><b>'+vf(value)+(unit?' <small>'+esc(unit)+'</small>':'')+'</b></div>').join('')+'</div><div class="vslots">'+slots+'</div>'+'<h3>戦闘性能</h3>'+stats+
 raw+tagDetails(tagIndex.rowTags.get(v.key))+
 '<section class="variant-links"></section>';

 const weaponView=document.createElement('details');weaponView.className='weapon-detail';
 const fmt=(val)=>val===undefined||val===null?'—':Array.isArray(val)?val.map(x=>vf(x)).join(' × '):vf(val);
 weaponView.innerHTML='<summary>武装性能</summary><div class="weapon-scroll"><table class="weapon-metrics"><thead><tr><th>武装</th><th>攻撃</th><th>衝撃</th><th>残留</th><th>保証 / 有効射程</th><th>CS 攻撃 / 衝撃</th><th>直撃補正</th><th>リロード / 連射</th></tr></thead><tbody>'+v.slots.slice(0,4).map((slot,i)=>{const w=SELECT_DATA.partCatalog[slot.choices[0]]||{};return '<tr><th>'+esc(VSL[i]+' '+slot.choices[0])+'</th><td>'+esc(fmt(w.AttackPower))+'</td><td>'+esc(fmt(w.Impact))+'</td><td>'+esc(fmt(w.AccumulativeImpact))+'</td><td>'+esc(fmt(w.IdealRange)+' / '+fmt(w.EffectiveRange))+'</td><td>'+esc(fmt(w.ChgAttackPower)+' / '+fmt(w.ChgImpact))+'</td><td>'+esc(fmt(w.DirectHitAdjustment))+'</td><td>'+esc(fmt(w.ReloadTime)+' / '+fmt(w.RapidFire))+'</td></tr>'}).join('')+'</tbody></table></div>';
 $('vdetail').append(weaponView);
 const partLabels={AttackType:'攻撃属性',WeaponType:'武装種別',AttackPower:'攻撃力',Impact:'衝撃',AccumulativeImpact:'残留衝撃',IdealRange:'保証射程',EffectiveRange:'有効射程',BlastRadius:'爆発範囲',ReloadTime:'リロード',RapidFire:'連射性能',ChargeTime:'チャージ時間',ChgAttackPower:'CS攻撃力',ChgImpact:'CS衝撃',ChgBlastRadius:'CS爆発範囲',HomingLockTime:'誘導ロック時間',Guidance:'誘導性能',DirectHitAdjustment:'直撃補正',DamageMitigation:'軽減',ImpactDampening:'衝撃軽減',IGDamageMitigation:'IG軽減',IGImpactDampening:'IG衝撃軽減',IGDuration:'IG時間',Weight:'重量',ENLoad:'EN負荷',Thrust:'推力',UpwardThrust:'上昇推力',UpwardENConsumption:'上昇EN消費',QBThrust:'QB推力',QBJetDuration:'QB噴射時間',QBENConsumption:'QB消費EN',QBReloadTime:'QBリロード',QBReloadIdealWeight:'QB保証重量',ABThrust:'AB推力',ABENConsumption:'AB消費EN',ENCapacity:'EN容量',ENRecharge:'EN補充性能',SupplyRecovery:'供給復元性能',PostRecoveryENSupply:'復元時EN',EnergyFirearmSpec:'EN射撃武器適性',ENOutput:'EN出力',BoosterEfficiencyAdj:'ブースタ効率補正',GeneratorOutputAdj:'ジェネ出力補正',GeneratorSupplyAdj:'ジェネ供給補正',BaseHoverSpeed:'ホバー基準速度',BaseHoverQBSpeed:'ホバーQB基準速度',JumpHeight:'跳躍高さ',JumpDistance:'跳躍距離',SystemRecovery:'システム復元',ScanDistance:'スキャン距離',ScanEffectDuration:'スキャン持続',ScanStandbyTime:'スキャン待機',CloseRangeAssist:'近距離アシスト',MediumRangeAssist:'中距離アシスト',LongRangeAssist:'遠距離アシスト',FirearmSpec:'射撃適性',MeleeSpec:'近接適性',RecoilControl:'反動制御'};
 const rawFormat=x=>Array.isArray(x)?x.join(' / '):typeof x==='number'?x.toLocaleString('ja-JP'):String(x);
 const more=document.createElement('details');more.className='part-detail';more.innerHTML='<summary>パーツ性能</summary>'+v.slots.map((slot,i)=>{
 const name=slot.choices[0], p=SELECT_DATA.partCatalog[name];if(!p)return '';
 return '<section class="part-spec"><h4>'+esc(VSL[i])+'　'+esc(name)+'</h4><div class="part-grid">'+Object.entries(p).filter(([k])=>partLabels[k]).map(([k,value])=>'<div><small>'+esc(partLabels[k])+'</small><b>'+esc(rawFormat(value))+'</b></div>').join('')+'</div></section>'
 }).join('');$('vdetail').append(more);
 bindDetailTags($('vdetail'));$('close-vdetail').onclick=closeVariantDetail;organizeDetail($('vdetail'),'variant',oldTab);upperDetail.attach(dialog,v,upperPrevious);AssemblyMedia.attach(dialog,v,'variant');window.AssemblyDetailNav?.mount(dialog,'variant');
}
function initVariants(){
 const opts=VAX.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'<optgroup label="構築値"><option value="Weight">総重量</option></optgroup>';$('vx').innerHTML=opts;$('vy').innerHTML=opts;$('vx').value='Boost';$('vy').value='EHPK';
 ['vs-search','vs-state','vs-season','vx','vy'].forEach(k=>$(k).addEventListener(k==='vs-search'?'input':'change',()=>{if(k.startsWith('vs-'))$('vlist').scrollTop=0;drawVariants()}));
}
initVariants();

// A shared nickname search opens the same catalogue and filtering path as typing.
// Existing per-machine guide links take precedence. Never change saved answers.
document.addEventListener('DOMContentLoaded',()=>{
 if(location.hash)return;
 const query=new URLSearchParams(location.search);
 const text=(query.get('q')||'').trim().slice(0,240);
 if(!text)return;
 const season=query.get('season');
 if(season==='all'||season==='15'||season==='S16/17')$('vs-season').value=season;
 $('vs-search').value=text;
 document.querySelector('nav [data-view="variants"]').click();
});
