'use strict';
// 14 tactical questions, 6 equipment preferences, 14 performance requirements.
const QUESTIONS=[
['近距離','130m未満での戦闘は？',['避ける','状況次第','主戦場にする']],
['中距離','130〜260mの射撃戦は？',['避ける','状況次第','主戦場にする']],
['遠距離','260m超での戦闘は？',['避ける','状況次第','主戦場にする']],
['詰め','相手が距離を取ったら？',['追わずに待つ','状況次第で追う','積極的に詰める']],
['継続引き','距離を保ちながら撃ち続けたい？',['接近戦を選ぶ','使い分ける','引き射撃を主軸にする']],
['離脱リセット','一度攻めた後は？',['攻撃を続ける','状況次第','離脱して再攻撃']],
['高度維持','戦う高さは？',['地上付近','空中も使う','高高度を維持する']],
['上下機動','上下の移動は？',['水平機動が中心','時々使う','頻繁に上下を変える']],
['地形利用','障害物が多いMAPでは？',['直接撃ち合う','使える時に使う','遮蔽を主軸にする']],
['スタッガー','スタッガーの優先度は？',['AP削りが中心','両方を狙う','スタッガーが主軸']],
['APリード維持','APリード後は？',['攻撃を継続','相手次第','リードを守る']],
['瞬間火力','攻撃の機会に火力を集中する？',['小さく刻む','両方使う','一度に大きく削る']],
['継続圧力','相手への圧力は？',['好機を待つ','攻防を切替','常に撃ち続ける']],
['ダメージ交換','被弾と火力の交換は？',['被弾を避ける','有利なら交換','装甲を生かし受ける']],
['盾','盾を積みたい？',['積まない','どちらでも','盾が欲しい']],
['近接の有無','近接武装は？',['なし','指定なし','あり']],
['ミサイル','ミサイルを何枠積みたい？',['なし','1〜2枠','3〜4枠']],
['自律射撃','オービットやドローンは？',['使わない','少し使う','多く使う']],
['直射爆風','爆風のある直射武装は？',['好まない','選択肢に入れる','多く使う']],
['チャージ','チャージ射撃対応武装は？',['積まない','1〜2枠','3〜4枠']],
['耐弾実効AP','耐弾実効APを重視する？',['不問','中程度以上','重視']],
['耐EN実効AP','耐EN実効APを重視する？',['不問','中程度以上','重視']],
['耐爆実効AP','耐爆実効APを重視する？',['不問','中程度以上','重視']],
['姿勢安定','姿勢安定を重視する？',['不問','中程度以上','重視']],
['通常B表示速度','通常B表示速度を重視する？',['不問','中程度以上','重視']],
['AB終端速度','AB終端速度を重視する？',['不問','中程度以上','重視']],
['QB表示速度','QB表示速度を重視する？',['不問','中程度以上','重視']],
['QB再使用間隔','QB再使用間隔を重視する？',['不問','中程度以上','重視']],
['垂直上昇速度','垂直上昇速度を重視する？',['不問','中程度以上','重視']],
['満タンQB回数','満タンQB回数を重視する？',['不問','中程度以上','重視']],
['地上半回復時間','地上半回復時間を重視する？',['不問','中程度以上','重視']],
['復帰直後QB回数','復帰直後QB回数を重視する？',['不問','中程度以上','重視']],
['四脚ホバー速度','四脚ホバー速度を重視する？',['不問','中程度以上','重視']],
['タンク地走速度','タンク地走速度を重視する？',['不問','中程度以上','重視']]
];
const TACTICAL_N=14,EQUIPMENT_N=6,STYLE_N=20,PERF_N=14,AXIS_N=34;
function quizCandidates(builds,st,sk,w,scorer,tolerance=8){
 const ranked=builds.map(b=>({b,m:scorer(b,st,sk,w)})).filter(x=>x.m).sort((a,b)=>b.m.score-a.m.score||(b.m.upper??b.m.score)-(a.m.upper??a.m.score)||b.m.coverage-a.m.coverage||a.b.index-b.b.index);
 if(!ranked.length)return {ranked,pool:builds};
 return {ranked,pool:ranked.filter(x=>(x.m.upper??x.m.score)>=ranked[0].m.score-tolerance).map(x=>x.b)};
}
function quizNext(builds,answers,skipped,w,scorer){
 const remaining=QUESTIONS.map((_,i)=>i).filter(i=>answers[i]===null&&!skipped.includes(i));
 if(!remaining.length)return null;
 if(answers.every(v=>v===null)&&remaining.includes(3))return 3;
 const {pool,ranked}=quizCandidates(builds,answers.slice(0,STYLE_N),answers.slice(STYLE_N),w,scorer);
 const rows=pool.length>=6?pool:ranked.slice(0,10).map(x=>x.b);
 const counts=[answers.slice(0,TACTICAL_N).filter(v=>v!==null).length,answers.slice(TACTICAL_N,STYLE_N).filter(v=>v!==null).length,answers.slice(STYLE_N).filter(v=>v!==null).length];
 const group=i=>i<TACTICAL_N?0:i<STYLE_N?1:2;
 let choices=remaining;
 if(counts[0]<3&&remaining.some(i=>group(i)===0))choices=remaining.filter(i=>group(i)===0);
 else if(counts[0]>=3 && counts[1]<Math.floor(counts[0]/3)&&remaining.some(i=>group(i)===1))choices=remaining.filter(i=>group(i)===1);
 else if(counts[0]>=4 && counts[2]<Math.floor(counts[0]/3)&&remaining.some(i=>group(i)===2))choices=remaining.filter(i=>group(i)===2);
 function spread(i){const v=rows.map(b=>i<STYLE_N?b.style[i]:b.spec[i-STYLE_N]).filter(n=>Number.isInteger(n)&&n>=0&&n<=4);if(!v.length)return -1;const mean=v.reduce((a,b)=>a+b,0)/v.length;return v.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,rows.length)*(i>=STYLE_N?Math.max(.25,w):Math.max(.25,1-w))}
 return choices.sort((a,b)=>spread(b)-spread(a)||a-b)[0];
}
if(typeof module!=='undefined')module.exports={QUESTIONS,quizCandidates,quizNext,TACTICAL_N,EQUIPMENT_N,STYLE_N,PERF_N,AXIS_N};

// Compare preferences against a single actual configuration; keep a family's best matching variant.
// 0 on a performance question means no minimum, not a preference for low performance.
// Only a recorded beginner choice treats 3 and 4 missile units alike.
// A detailed slider remains an exact target, including after editing saved answers.
function usesManyMissiles(history,st){return st[16]===4&&history.some(item=>item.i===10&&item.manyMissiles===true&&!item.skipped)}
function clearManyMissiles(history){const item=history.find(item=>item.i===10&&item.manyMissiles===true);if(!item)return false;delete item.manyMissiles;return true}
function selectionFit(b,st,sp,w,manyMissiles=false){
 const all=b.research?.variants||[];const active=b.research?.activeKeys||[];const alternatives=b.includeHistorical||!active.length?all:all.filter(v=>active.includes(v.key));
 let best=null;
 for(const v of alternatives){
  if([0,1].some(j=>[0,4].includes(st[TACTICAL_N+j])&&v.equipment[j]!==st[TACTICAL_N+j]))continue;
  // A specific mobility mode requested by the advanced user must exist; not-applicable is not low performance.
  if(sp.some((a,i)=>Number.isInteger(a)&&a>0&&i>=12&&v.performance[i]===null))continue;
  let sd=0,nd=0,pd=0,np=0;
  const values=[...b.research.tactics,...v.equipment];
  const styleAnswer=(a,i)=>Number.isInteger(a)&&!((i===TACTICAL_N||i===TACTICAL_N+1)&&a===2);
  st.forEach((a,i)=>{if(styleAnswer(a,i)&&Number.isInteger(values[i])){sd+=(manyMissiles&&i===16&&a===4&&values[i]===3?0:Math.abs(a-values[i]))/4;nd++}});
  sp.forEach((a,i)=>{if(Number.isInteger(a)&&a>0&&Number.isInteger(v.performance[i])){pd+=Math.max(0,a-v.performance[i])/4;np++}});
  if(!nd&&!np)continue;
  const ad=st.filter(styleAnswer).length,ap=sp.filter(x=>Number.isInteger(x)&&x>0).length;
  const sw=ad?(ap?1-w:1):0,pw=ap?(ad?w:1):0;
  // Unknown tactics have an explicit range, rather than silently receiving a perfect match or zero.
  const slo=ad?100*(nd-sd)/ad:0,shi=ad?100*(ad-sd)/ad:0,plo=ap?100*(np-pd)/ap:0,phi=ap?100*(ap-pd)/ap:0;
  const val=slo*sw+plo*pw,hi=shi*sw+phi*pw;
  const m={score:Math.round(val),upper:Math.round(hi),exact:val,style:ad?[Math.round(slo),Math.round(shi)]:null,performance:ap?[Math.round(plo),Math.round(phi)]:null,coverage:nd+np,compared:ad+ap,variant:v};
  if(m.compared>=3 && m.coverage/m.compared<.6)continue;
  if(!best||m.exact>best.exact+1e-8||Math.abs(m.exact-best.exact)<=1e-8&&m.coverage>best.coverage)best=m;
 }
 return best;
}
if(typeof module!=='undefined')Object.assign(module.exports,{selectionFit,usesManyMissiles,clearManyMissiles});

// Beginner choices are concrete situations; no knowledge of parts or stat values is required.
// Each choice projects onto existing classification axes; skipped questions add no preferences.
const BEGINNER=[
 {title:'どんな距離で戦いたい？',axes:[0,1,2],choices:[
  ['すぐ近くで戦う',[4,2,0]],['少し離れて撃ち合う',[2,4,1]],['遠くから攻撃する',[0,2,4]]]},
 {title:'相手が距離を取ったら？',axes:[3],choices:[
  ['自分から追いかける',[4]],['追えそうなら追う',[2]],['追わずに距離を保つ',[0]]]},
 {title:'相手がこちらに迫ってきたら？',axes:[4,5],choices:[
  ['その場で迎え撃つ',[0,1]],['距離を取りながら撃ち続ける',[4,2]],['いったん離れて仕切り直す',[2,4]]]},
 {title:'どんな動きが好き？',axes:[6,7],choices:[
  ['地面の近くを走り回る',[0,1]],['飛んだり降りたりを繰り返す',[2,4]],['空中に長く浮かんで戦う',[4,2]]]},
 {title:'ダメージの稼ぎ方は？',axes:[9],choices:[
  ['相手をよろけさせて追撃する',[4]],['よろけも直接のダメージも狙う',[2]],['よろけに頼らずダメージを稼ぐ',[0]]]},
 {title:'相手より体力が多くなったら？',axes:[10],choices:[
  ['さらに攻めて押し切る',[0]],['相手に合わせて攻守を変える',[2]],['距離を取って体力差を守る',[4]]]},
 {title:'武器の攻撃スタイルは？',axes:[11,12],choices:[
  ['タイミングを狙って強い一撃を当てる',[4,1]],['強い一撃と連射を使い分ける',[3,3]],['連射や手数で攻め続ける',[1,4]]]},
 {title:'撃ち合いになったら？',axes:[13],choices:[
  ['当たらないように立ち回りたい',[0]],['有利な撃ち合いなら受けて立つ',[2]],['多少の被弾は気にせず押し切る',[4]]]},
 {title:'盾で攻撃を防ぎながら戦いたい？',axes:[14],choices:[
  ['盾を使いたい',[4]],['盾なしで戦いたい',[0]]]},
 {title:'近接武器はどう使いたい？',axes:[15],choices:[
  ['攻めや追撃に使う',[4]],['迎撃に備える',[4]],['使わない',[0]]]},
 {title:'ミサイルはどれくらい使いたい？',axes:[16],choices:[
  ['たくさん飛ばしたい',[4]],['射撃の補助に使いたい',[2]],['ミサイルより直接撃ちたい',[0]]]},
  {title:'速さと頑丈さ、どちらを重視する？',axes:[20,21,22,23,24,25,26],choices:[
  ['速さ・回避力',[null,null,null,null,3,3,3]],['速さと頑丈さのバランス',[2,2,2,2,2,2,2]],['頑丈さ',[3,3,3,3,null,null,null]]]}
];
if(typeof module!=='undefined')module.exports.BEGINNER=BEGINNER;

// v34: terrain question moved to advanced settings; previous combined answer becomes two independent answers.
function migrateBeginnerHistory(history,style){
 const h=Array.isArray(history)?history:[];
 if(h.length<5)return h;
 const terrain=h[4],combined=h[5];
 if(terrain?.i!==4||!Array.isArray(terrain.old))return [];
 if(!terrain.skipped)style[8]=terrain.old[0]??null;
 if(!combined)return h.slice(0,4);
 if(combined.i!==5||!Array.isArray(combined.old)||combined.old.length!==2)return h.slice(0,4);
 return [...h.slice(0,4),{i:4,old:[combined.old[0]],skipped:combined.skipped},{i:5,old:[combined.old[1]],skipped:combined.skipped},...h.slice(6)];
}
if(typeof module!=='undefined')module.exports.migrateBeginnerHistory=migrateBeginnerHistory;
