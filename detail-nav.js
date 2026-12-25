'use strict';
// Lateral browsing stays inside the sequence the visitor opened. No history entry per swipe.
(() => {
  const family = document.getElementById('detail'), variant = document.getElementById('vdetail');
  const rowByKey = new Map(VROWS.map(v => [String(v.key), v]));
  const familyIds = new Set(BUILDS.map(b => String(b.index)));
  const titleById = new Map(BUILDS.map(b => [String(b.index), b.title]));
  const valid = (kind,key) => (kind==='family' ? familyIds : rowByKey).has(String(key));
  const unique = values => [...new Set(values.map(String))];
  const keysIn = (node,attr) => [...(node?.querySelectorAll('['+attr+']') || [])].map(n => n.getAttribute(attr));
  let active = {family:null, variant:null}, pending = {family:null, variant:null};
  let listOrigin = null;
  const make = (kind,source,values,key,parent=null) => {
    const keys = unique(values).filter(k => valid(kind,k));
    return {source,keys:keys.includes(String(key)) ? keys : [String(key)],key:String(key),parent};
  };
  function fromBookmarks(kind,values) {
    if ((kind!=='family' && kind!=='variant') || !Array.isArray(values)) return;
    listOrigin=null;
    pending[kind]={source:'bookmarks',values:values.slice()};
  }
  function startFamily(id,node,fromMachineList) {
    const key=String(id), launch=pending.family; pending.family=null;
    if (launch) {
      active.family=make('family',launch.source,launch.values,key);
    } else if (node) {
      // The scatter plot can have several points per family; keep the visual order once.
      const values=keysIn(node,'data-build');
      if (node!==family) {
        const selector='[data-build="'+key+'"]';
        listOrigin={node,selector,trigger:node.querySelector(selector)};
      }
      active.family=make('family',node.id,values,key);
    } else if (active.variant?.parent===key && active.family?.key===key) {
      // Returning from a child: keep the parent's filtered/ranked sequence.
    } else {
      const source=fromMachineList ? document.getElementById('vlist') : null;
      active.family=make('family',source?'vlist':'all',source?keysIn(source,'data-build'):[...familyIds],key);
      listOrigin=null;
    }
    active.variant=null;
  }
  function fromFamily(key,id) {
    // Exactly the rows displayed, including an explicit “全…型を見る” expansion.
    const values=keysIn(family.querySelector('.family-variants'),'data-open-variant');
    pending.variant={source:'family',values,parent:String(id)};
  }
  function siblingKeys(key,eligible) {
    const row=rowByKey.get(String(key)); if (!row) return [];
    const id=canonicalFamily(row);
    const pool=eligible.filter(v => canonicalFamily(v)===id);
    return groupConfigurations(pool).map(g => (g.find(v => v.key===key)||g[0]).key);
  }
  function fromPlot(key) {
    const plot=document.getElementById('vscatter'), selector='[data-vkey="'+CSS.escape(key)+'"]';
    listOrigin={node:plot,selector,trigger:plot.querySelector(selector)};
    pending.variant={source:'plot',values:siblingKeys(key,keysIn(plot,'data-vkey').map(k => rowByKey.get(k)).filter(Boolean))};
  }
  function startVariant(key) {
    const launch=pending.variant; pending.variant=null;
    if (launch) {
      active.variant=make('variant',launch.source,launch.values,key,launch.parent??null);
    } else if (!(variant.open && variant.dataset.variant===key && active.variant?.key===key)) {
      active.variant=make('variant','siblings',siblingKeys(key,VROWS),key);
      listOrigin=null;
    }
  }
  const kindOf=d=>d===family?'family':'variant';
  const labelOf=k=>k==='family'?'アセン':'構成';
  const currentKey=d=>d.dataset[kindOf(d)];
  function sequence(kind) {
    const a=active[kind]; if (!a) return [];
    // A saved-list query/order can change even while its detail is foremost (another tab).
    // The open item remains viewable if unsaved. It is a temporary gap, not a saved result.
    a.outside=false;
    if (a.source==='bookmarks') {
      const ctx=window.AssemblyBookmarks?.context?.(), live=kind==='family'?ctx?.familyIds:ctx?.variantKeys;
      if (ctx?.kind===kind && Array.isArray(live)) {
        const result=unique(live).filter(k=>valid(kind,k));
        if (!result.includes(a.key)) {
          a.outside=true;
          const i=a.keys.indexOf(a.key), after=a.keys.slice(i+1).find(k=>result.includes(k));
          const before=a.keys.slice(0,i).reverse().find(k=>result.includes(k));
          result.splice(after!=null?result.indexOf(after):before!=null?result.indexOf(before)+1:0,0,a.key);
        }
        a.keys=result;
      }
    }
    return a.keys;
  }
  function nameOf(kind,k) {
    if (kind==='family') return titleById.get(k)||'';
    const v=rowByKey.get(k); return v?vFamilyTitle(v)+'／'+vVariantName(v):'';
  }
  // Existing #guide links explicitly open the reference tab. Keep their ID truthful on reload.
  const guidePattern=/^#guide\/(\d{1,3}|v\/(?:s15-)?\d{1,3}-\d{1,2})$/;
  const isGuide=hash=>{
    const t=guidePattern.exec(hash)?.[1];
    return !!t&&(t.startsWith('v/')?rowByKey.has(t.slice(2)):familyIds.has(t));
  };
  function syncGuide() {
    if (!isGuide(location.hash) || document.querySelector('.assembly-lightbox[open]')) return;
    const hash=variant.open?'#guide/v/'+variant.dataset.variant:family.open?'#guide/'+family.dataset.family:'';
    if (hash===location.hash || (hash && !isGuide(hash))) return;
    try { const url=new URL(location.href);url.hash=hash;history.replaceState(history.state,'',url.href); } catch {}
  }
  function showStep(d,step,source) {
    const kind=kindOf(d), seq=sequence(kind), here=seq.indexOf(currentKey(d)), key=seq[here+step];
    if (!d.open || here<0 || key==null || document.querySelector('.assembly-lightbox[open]')) return false;
    const a=active[kind], oldTab=d.dataset.detailTab;
    const full=d.querySelector('[data-upper-mode="full"][aria-selected="true"]')!=null;
    const last=document.activeElement;
    const focusedId=d.contains(last)?last.id:'', focusedTab=last?.dataset?.detailTab;
    const focusStep=source==='button'||last?.matches?.('[data-detail-step]');
    pending[kind]={source:a.source,values:seq,parent:a.parent};
    if (kind==='family') {
      selectBuild(Number(key),detailScope);
    } else {
      const row=rowByKey.get(key);
      if (!row) return false;
      vSelected=key;
      renderVDetail(row);
    }
    if (full && oldTab==='rating') d.querySelector('[data-upper-mode="full"]')?.click();
    if (oldTab) setDetailTab(d,oldTab);
    d.scrollTop=0;
    let focus=null;
    if (focusStep) {
      const target=d.querySelector('[data-detail-step="'+step+'"]');
      focus=target&&!target.disabled?target:d.querySelector('[data-detail-step]:not(:disabled)');
    } else if (focusedId) {
      const old=document.getElementById(focusedId);
      if (old&&d.contains(old)&&old.getClientRects().length) focus=old;
    }
    if (!focus&&focusedTab) focus=[...d.querySelectorAll('[data-detail-tab]')].find(n=>!n.hidden&&n.dataset.detailTab===focusedTab);
    // Re-render replaces the old buttons; never strand keyboard focus on the inert background.
    const target=focus || d.querySelector('.panelhead h2');
    if(source==='touch' && target?.matches('h2')){
      target.classList.add('detail-touch-title');
      target.addEventListener('blur',()=>target.classList.remove('detail-touch-title'),{once:true});
    }
    target?.focus({preventScroll:true});
    syncGuide();
    return true;
  }
  const ns='http://www.w3.org/2000/svg';
  function chevron(step) {
    const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',step<0?'m12.5 4.5-5.5 5.5 5.5 5.5':'m7.5 4.5 5.5 5.5-5.5 5.5');
    svg.append(path);return svg;
  }
  function mount(d,kind) {
    queueMicrotask(syncGuide);
    const head=d.querySelector('.detail-header'), tabs=head?.querySelector('.detail-nav'), title=head?.querySelector('h2');
    if (!tabs||!title) return;
    title.id='current-'+kind+'-title';title.tabIndex=-1;
    d.setAttribute('aria-labelledby',title.id);
    const seq=sequence(kind), idx=seq.indexOf(currentKey(d));
    let group=head.querySelector('.detail-switcher');
    const oldStep=group?.contains(document.activeElement)?document.activeElement?.dataset.detailStep:null;
    if(seq.length<2||idx<0){
      group?.remove();if(oldStep)title.focus({preventScroll:true});return;
    }
    const label=labelOf(kind);
    if(!group){
      group=document.createElement('div');group.className='detail-switcher';group.setAttribute('role','group');
      group.setAttribute('aria-label',label+'の切り替え');
      for(const step of [-1,1]){
        const b=document.createElement('button');b.type='button';b.dataset.detailStep=String(step);
        b.setAttribute('aria-label',(step<0?'前の':'次の')+label);
        b.setAttribute('aria-describedby',title.id+' current-'+kind+'-position');
        b.append(chevron(step));b.addEventListener('click',()=>showStep(d,step,'button'));group.append(b);
        if(step<0){
          const position=document.createElement('span');position.className='detail-step-position';
          position.id='current-'+kind+'-position';group.append(position);
        }
      }
      tabs.before(group);
    }
    const outside=active[kind]?.outside;
    group.querySelector('.detail-step-position').textContent=label+' '+(outside?'–':idx+1)+' / '+(seq.length-(outside?1:0));
    for(const b of group.querySelectorAll('[data-detail-step]')){
      const step=Number(b.dataset.detailStep), key=seq[idx+step], action=b.getAttribute('aria-label');
      b.disabled=key==null;b.title=key==null?action:action+'：'+nameOf(kind,key);
    }
    if(oldStep&&group.querySelector('[data-detail-step="'+oldStep+'"]')?.disabled){
      (group.querySelector('button:not(:disabled)')||title).focus({preventScroll:true});
    }
  }
  function bookmarksChanged() {
    for (const d of [family,variant]) {
      const kind=kindOf(d);if(d.open&&active[kind]?.source==='bookmarks')mount(d,kind);
    }
  }
  const editable='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="slider"],[role="spinbutton"],[role="tablist"],[role="listbox"],[role="combobox"],[role="menu"],[role="radiogroup"]';
  const excludesSwipe=editable+',button,a,summary,label,iframe,canvas,video,audio,img,[draggable="true"],[role="button"],.assembly-photo,.large-surface,.weapon-scroll,.scroll';
  const isXScroller=(target,d)=>{
    for(let n=target;n&&n!==d;n=n.parentElement) {
      if(n.scrollWidth>n.clientWidth+2&&/^(auto|scroll)$/.test(getComputedStyle(n).overflowX))return true;
    }
    return false;
  };
  function bind(d) {
    d.addEventListener('keydown',e=>{
      e.target.classList?.remove('detail-touch-title');
      if(e.defaultPrevented||e.isComposing||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey
        ||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
      const t=e.target;
      if(t.closest?.(editable)||isXScroller(t,d)||!document.getSelection()?.isCollapsed)return;
      if(showStep(d,e.key==='ArrowLeft'?-1:1,'keyboard'))e.preventDefault();
    });
    let g=null;
    d.addEventListener('touchstart',e=>{
      g=null;
      const interactive=e.target.closest(excludesSwipe);
      // Configuration rows occupy much of this pane. A tap opens a row; a deliberate
      // horizontal drag pages the family. Other controls keep their native gestures.
      const configRow=d===family&&interactive?.matches('button.config-main[data-open-variant]')&&interactive.closest('.family-variants');
      if(e.touches.length!==1||!d.open||e.target.closest('dialog')!==d||(interactive&&!configRow)||
        isXScroller(e.target,d)||!document.getSelection()?.isCollapsed)return;
      const order=sequence(kindOf(d)),at=order.indexOf(currentKey(d));if(order.length<2||at<0)return;
      const t=e.touches[0],edge=28;
      if(t.clientX<edge||t.clientX>document.documentElement.clientWidth-edge)return;
      g={id:t.identifier,x:t.clientX,y:t.clientY,scroll:d.scrollTop,key:currentKey(d),prev:at>0,next:at<order.length-1,row:!!configRow};
    },{passive:true});
    const crossed=(x,y)=>Math.abs(x)>=48&&Math.abs(x)>=1.65*Math.abs(y);
    d.addEventListener('touchmove',e=>{
      if(!g)return;
      const t=e.touches[0];
      if(e.touches.length!==1||t.identifier!==g.id||Math.abs(g.scroll-d.scrollTop)>3){g=null;return}
      const x=t.clientX-g.x,y=t.clientY-g.y;
      if(Math.abs(y)>9 && Math.abs(x)<1.5*Math.abs(y)){g=null;return}
      // Do not cancel native vertical scroll, edge gestures or pinch-to-zoom.
      if(Math.abs(x)>14&&Math.abs(x)>1.65*Math.abs(y)&&e.cancelable){
        if(x<0?g.next:g.prev)e.preventDefault();
      }
    },{passive:false});
    d.addEventListener('touchend',e=>{
      const start=g;g=null;if(!start||e.touches.length||!d.open||currentKey(d)!==start.key||
        Math.abs(start.scroll-d.scrollTop)>3||!document.getSelection()?.isCollapsed)return;
      const t=[...e.changedTouches].find(v=>v.identifier===start.id);if(!t)return;
      const x=t.clientX-start.x,y=t.clientY-start.y;
      if(!crossed(x,y))return;
      const step=x<0?1:-1;
      // Suppress the synthetic click before replacing its target, including dead ends.
      if((start.row||(step<0?start.prev:start.next))&&e.cancelable)e.preventDefault();
      showStep(d,step,'touch');
    },{passive:false});
    d.addEventListener('touchcancel',()=>{g=null},{passive:true});
    d.addEventListener('close',()=>{
      g=null;
      if(family.open||variant.open) {syncGuide();return}
      syncGuide();
      const origin=listOrigin;listOrigin=null;
      if(origin&&!document.querySelector('dialog[open]')&&(!document.activeElement||document.activeElement===document.body)){
        const trigger=origin.trigger?.isConnected?origin.trigger:origin.node.querySelector(origin.selector);
        if(trigger?.getClientRects().length)trigger.focus({preventScroll:true});
      }
      active={family:null,variant:null};pending={family:null,variant:null};
    });
  }
  bind(family);bind(variant);
  // Back from a real reading link to the same base URL restores the underlying screen.
  window.addEventListener('hashchange',e=>{
    if(location.hash||!isGuide(new URL(e.oldURL).hash))return;
    if(variant.open)closeVariantDetail();if(family.open)closeBuildDetail();
  });
  window.AssemblyDetailNav=Object.freeze({fromBookmarks,startFamily,fromFamily,fromPlot,startVariant,mount,bookmarksChanged});
})();
