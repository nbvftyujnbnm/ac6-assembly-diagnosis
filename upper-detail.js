'use strict';
// Individual configuration only; a family name is not evidence of the same handling.
const upperDetail = (() => {
  const rated = value => Number.isInteger(value) && value >= 1 && value <= 10;
  const record = key => {
    const all = typeof UPPER_PICK === 'undefined' ? null : UPPER_PICK.byKey;
    return all && Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
  };
  const element = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const scoreList = (pairs, cls) => {
    const dl = element('dl', cls);
    for (const [label, value] of pairs) {
      if (!rated(value)) continue;
      const cell = element('div'), score = element('dd');
      score.append(String(value), element('small', '', '/10'));
      cell.append(element('dt', '', label), score);
      dl.append(cell);
    }
    return dl;
  };
  function links(key, base) {
    const combined = [], seen = new Set();
    for (const ref of [...base, ...(record(key)?.references || [])]) {
      if (!ref || typeof ref.url !== 'string') continue;
      let parsed;
      try { parsed = new URL(ref.url); } catch { continue; }
      if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || seen.has(parsed.href)) continue;
      seen.add(parsed.href);
      combined.push({ url: parsed.href, title: ref.label || ref.title || parsed.hostname });
    }
    return combined;
  }
  function snapshot(dialog, key) {
    if (!dialog.open || dialog.dataset.variant !== key) return null;
    const focus = document.activeElement;
    return { tab:dialog.dataset.detailTab, mode: dialog.querySelector('[data-upper-mode][aria-selected="true"]')?.dataset.upperMode,
      scroll:dialog.scrollTop, focus:dialog.contains(focus) && focus.matches('[data-upper-mode],[data-detail-tab]') ?
      [focus.hasAttribute('data-upper-mode') ? 'data-upper-mode' : 'data-detail-tab',focus.dataset.upperMode || focus.dataset.detailTab] : null };
  }
  function attach(dialog, v, previous) {
    const data = record(v.key);
    const profile = RADAR_OVERVIEW.variants[v.key] || [];
    const special = rated(data?.handling) || rated(data?.coverage);
    const play = typeof data?.play === 'string' ? data.play.trim() : '';
    const nav = dialog.querySelector('.detail-nav');
    if (!nav) return;
    const statsTab = nav.querySelector('[data-detail-tab="stats"]');
    if (statsTab) statsTab.textContent = '数値';
    if (play && !special) {
      const overview = dialog.querySelector('[data-detail-page="overview"]');
      if (overview) {
        const note = element('p', 'variant-play', play);
        const numbers = overview.querySelector('.variant-atglance');
        if (numbers) numbers.before(note); else overview.append(note);
      }
    }
    if (!special && !profile.some(rated)) return;
    const page = element('section', 'detail-page pick-scores');
    page.dataset.detailPage = 'rating'; page.id = 'variant-rating-page'; page.hidden = true;
    page.setAttribute('aria-label', '評価');
    const tab = element('button', '', '評価');
    tab.type = 'button'; tab.dataset.detailTab = 'rating';
    tab.setAttribute('aria-pressed','false'); tab.setAttribute('aria-controls',page.id);
    if (statsTab) statsTab.before(tab); else nav.append(tab);
    const stats = dialog.querySelector('[data-detail-page="stats"]');
    if (stats) stats.before(page); else dialog.append(page);
    tab.onclick = () => { setDetailTab(dialog,'rating'); dialog.scrollTop = 0; };
    const common = RADAR_OVERVIEW.axes.slice(0,4).map(([n],i) => [n,profile[i]]);
    const ordinary = [['扱いやすさ',profile[5]], ['対応力',profile[4]]];
    if (special) {
      const group = element('div','pick-level');
      group.setAttribute('role','tablist'); group.setAttribute('aria-label','評価の段階');
      page.append(group);
      const modes = ['ordinary','full'], buttons = [], panels = [];
      for (const [i,mode] of modes.entries()) {
        const b = element('button','',i===0 ? '通常' : '完凸');
        b.type = 'button'; b.dataset.upperMode = mode; b.id = 'variant-level-'+mode;
        b.setAttribute('role','tab');
        const panel = element('div','pick-level-panel'); panel.id = 'variant-level-panel-'+mode;
        panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby',b.id); panel.tabIndex=0;
        b.setAttribute('aria-controls',panel.id);
        const values = i===0 ? ordinary : [['扱いやすさ',data.handling],['対応力',data.coverage]];
        panel.append(scoreList(values,'pick-level-values'));
        if (i===1 && play) panel.append(element('p','variant-play',play));
        buttons.push(b); panels.push(panel); group.append(b); page.append(panel);
      }
      function show(i, focus=false) {
        buttons.forEach((b,j) => { const selected=j===i; b.setAttribute('aria-selected',String(selected));
          b.tabIndex=selected?0:-1; panels[j].hidden=!selected; });
        if (focus) buttons[i].focus({preventScroll:true});
      }
      buttons.forEach((b,i) => {
        b.onclick=()=>show(i);
        b.onkeydown=e=>{
          const j=({ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1})[e.key];
          if (j!==undefined) { e.preventDefault(); show(j,true); }
        };
      });
      show(previous?.mode==='full'?1:0);
      if (common.some(([,value])=>rated(value))) {
        page.append(element('h3','pick-common-heading','共通'),scoreList(common,'pick-common-values'));
      }
    } else {
      const standalone=element('div','ordinary-score-block');
      standalone.setAttribute('aria-label','通常評価');
      standalone.append(scoreList([...ordinary,...common],'pick-all-values')); page.append(standalone);
    }
    if (previous?.tab==='rating') setDetailTab(dialog,'rating');
    if (previous) {
      if (previous.focus) {
        const [attr,value]=previous.focus;
        [...dialog.querySelectorAll('['+attr+']')].find(n=>n.getAttribute(attr)===value)?.focus({preventScroll:true});
      }
      dialog.scrollTop=previous.scroll;
    }
  }
  return {links, snapshot, attach};
})();
