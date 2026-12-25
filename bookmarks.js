'use strict';
/* Bookmarks are local to this browser and use exact catalog IDs, not labels. */
(() => {
  const STORAGE = 'aspace-bookmarks-v1';
  const families = new Map(BUILDS.map(b => ['f:' + b.index, b]));
  const variants = new Map(VROWS.map(v => ['v:' + v.key, v]));
  const valid = id => families.has(id) || variants.has(id);
  const detail = document.getElementById('detail'), vdetail = document.getElementById('vdetail');
  const element = (tag, cls, value) => {
    const n = document.createElement(tag); if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value; return n;
  };
  const button = (cls, label) => {
    const n = element('button', cls, label); n.type = 'button'; return n;
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  const flag = () => {
    const svg = document.createElementNS(svgNS, 'svg'), path = document.createElementNS(svgNS, 'path');
    svg.setAttribute('class', 'bm-icon'); svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    path.setAttribute('d', 'M6.25 3.5h11.5v17l-5.75-3.9-5.75 3.9z');
    svg.append(path); return svg;
  };
  const maxItems = families.size + variants.size;
  function parse(raw) {
    if (!raw) return [];
    let data; try { data = JSON.parse(raw); } catch { return []; }
    if (data?.version !== 1 || !Array.isArray(data.items)) return [];
    return [...new Set(data.items.filter(id => typeof id === 'string' && valid(id)))].slice(0, maxItems);
  }
  function read() { return parse(window.localStorage.getItem(STORAGE)); }
  let saved = [];
  try { saved = read(); } catch { /* A blocked store is reported only if saving is requested. */ }
  let activeEntry = null, returnIndex = 0;
  const titleOf = id => families.get(id)?.title || (variants.has(id) ? vFamilyTitle(variants.get(id)) + ' ／ ' + vVariantName(variants.get(id)) : '');
  function notice(where) {
    if (!where) return;
    let n = where.querySelector(':scope > .bm-save-error');
    if (!n) { n = element('p', 'bm-save-error'); n.setAttribute('role','alert'); where.append(n); }
    n.textContent = '保存を変更できません。このブラウザのストレージ設定を確認してください。';
  }

  const launch = button('bm-launch'); launch.id = 'bookmark-open';
  launch.append(flag(), element('span', '', 'ブックマーク'));
  launch.setAttribute('aria-haspopup', 'dialog'); launch.setAttribute('aria-controls','bookmark-list');
  launch.setAttribute('aria-expanded', 'false');
  const appHeader = document.querySelector('body > header');
  appHeader.classList.add('bm-app-header'); appHeader.append(launch);

  const list = element('dialog', 'bm-list'); list.id = 'bookmark-list';
  list.setAttribute('aria-labelledby', 'bookmark-list-title');
  const bar = element('div', 'bm-head'), title = element('h2', '', 'ブックマーク');
  title.id = 'bookmark-list-title'; title.tabIndex = -1;
  const close = button('bm-close', '閉じる'); close.setAttribute('aria-label', 'ブックマークを閉じる');
  close.autofocus = true; close.onclick = () => list.close();
  bar.append(title, close);
  const filter = element('input', 'bm-filter'); filter.id = 'bookmark-search';
  filter.type = 'search'; filter.maxLength = 240; filter.placeholder = 'ブックマーク内を検索';
  filter.setAttribute('aria-label', filter.placeholder); filter.autocomplete = 'off';
  const body = element('div', 'bm-body'); list.append(bar, filter, body); document.body.append(list);

  function matches(id) {
    const q = filter.value.trim();
    return !q || (families.has(id) ? assemblySearch.familyMatches(families.get(id), q) : assemblySearch.rowMatches(variants.get(id), q));
  }
  function visible() { return saved.filter(matches); }
  // Used by sibling navigation. Only a detail opened from this list owns this scope.
  function context() {
    if (!list.open || !activeEntry) return null;
    const ids = visible();
    return {kind: activeEntry[0] === 'f' ? 'family' : 'variant', key: activeEntry.slice(2),
      familyIds: ids.filter(id => families.has(id)).map(id => families.get(id).index),
      variantKeys: ids.filter(id => variants.has(id)).map(id => variants.get(id).key)};
  }
  function applyButtonState(n) {
    const id = n.dataset.bmToggle, active = saved.includes(id);
    n.setAttribute('aria-pressed', String(active));
    // Keep the name stable; pressed state carries the state to assistive technology.
    n.setAttribute('aria-label', families.has(id) ? '機体をブックマーク' : '構成をブックマーク');
    n.title = active ? 'ブックマークを解除' : n.getAttribute('aria-label');
  }
  function refreshButtons() {
    launch.classList.toggle('bm-has-items', !!saved.length);
    document.querySelectorAll('[data-bm-toggle]').forEach(applyButtonState);
  }
  function edit(id, wantSaved) {
    if (!valid(id)) return false;
    try {
      // Merge the latest state, including changes made in a second open tab.
      const current = read();
      const next = wantSaved ? (current.includes(id) ? current : [id, ...current]) : current.filter(k => k !== id);
      if (next.length) window.localStorage.setItem(STORAGE, JSON.stringify({version: 1, items: next}));
      else window.localStorage.removeItem(STORAGE);
      saved = next;
    } catch { return false; }
    document.querySelectorAll('.bm-save-error').forEach(n => n.remove());
    refreshButtons(); if (list.open) {renderList(); window.AssemblyDetailNav?.bookmarksChanged();} return true;
  }
  function openEntry(id) {
    if (!valid(id)) return;
    activeEntry = id; returnIndex = [...body.querySelectorAll('[data-bm-open]')].findIndex(b => b.dataset.bmOpen === id);
    const ctx = context();
    if (families.has(id)) {
      window.AssemblyDetailNav?.fromBookmarks?.('family', ctx.familyIds);
      selectBuild(families.get(id).index, false);
    } else {
      const v = variants.get(id);
      // Catalog filters stay as-is: even an S15-only saved configuration opens.
      vOriginFamily = null; vOriginScope = false; vOriginKey = null; vOriginScroll = 0;
      vOriginAllConfigs = false; vOriginTab = 'overview'; vSelected = v.key;
      window.AssemblyDetailNav?.fromBookmarks?.('variant', ctx.variantKeys);
      renderVDetail(v); openDetail(vdetail);
    }
  }
  function row(id, repeated) {
    const li = element('li', 'bm-row'), go = button('bm-entry'); go.dataset.bmOpen = id;
    if (families.has(id)) go.append(element('span', 'bm-name', families.get(id).title));
    else {
      const v = variants.get(id);
      go.append(element('span', 'bm-name', vVariantName(v)), element('small','bm-family',vFamilyTitle(v)));
      // Only otherwise identical visible labels need a publication identifier.
      if (repeated) go.append(element('small', 'bm-edition', vSource(v) + ' #' + v.variant + ' (' + v.key + ')'));
    }
    go.onclick = () => openEntry(id);
    const remove = button('bm-remove'); remove.dataset.bmRemove = id; remove.append(flag());
    remove.title = 'ブックマークを解除'; remove.setAttribute('aria-label', titleOf(id) + 'のブックマークを解除');
    remove.onclick = () => {
      const prev = [...body.querySelectorAll('[data-bm-remove]')].indexOf(remove);
      if (!edit(id, false)) { notice(list); return; }
      const rest = [...body.querySelectorAll('[data-bm-remove]')];
      (rest[Math.min(prev, rest.length - 1)] || (filter.hidden ? close : filter)).focus({preventScroll:true});
    };
    li.append(go, remove); return li;
  }
  function renderList() {
    const oldScroll = body.scrollTop, focused = document.activeElement;
    const oldId = focused?.dataset.bmOpen ?? focused?.dataset.bmRemove;
    const focusField = focused?.hasAttribute('data-bm-remove') ? 'bmRemove' : 'bmOpen';
    const ids = visible(), dup = new Map(), fragment = document.createDocumentFragment();
    for (const id of ids) if (variants.has(id)) { const name=titleOf(id); dup.set(name,(dup.get(name)||0)+1); }
    for (const [group, label] of [[families, '機体'], [variants, '構成']]) {
      const items = ids.filter(id => group.has(id)); if (!items.length) continue;
      const section = element('section', 'bm-group'), heading = element('h3', '', label), ul = element('ul', '');
      heading.append(element('small', 'bm-count', String(items.length))); section.append(heading, ul);
      for (const id of items) ul.append(row(id, (dup.get(titleOf(id)) || 0) > 1));
      fragment.append(section);
    }
    if (!ids.length) {
      const empty = element('p', 'bm-empty');
      if (saved.length) empty.textContent = '該当なし';
      else empty.append(document.createTextNode('機体・構成の詳細で '), flag(), document.createTextNode(' を押して保存'));
      fragment.append(empty);
    }
    filter.hidden = !saved.length;
    if (!saved.length) filter.value = '';
    body.replaceChildren(fragment); body.scrollTop = oldScroll;
    if (oldId && !detail.open && !vdetail.open) {
      const nextFocus = [...body.querySelectorAll('[data-bm-open],[data-bm-remove]')].find(n=>n.dataset[focusField]===oldId);
      (nextFocus || (filter.hidden ? close : filter)).focus({preventScroll:true});
    }
  }
  filter.addEventListener('input', () => { renderList(); body.scrollTop = 0; });
  launch.onclick = () => {
    if (list.open) return;
    try { saved = read(); refreshButtons(); } catch { /* read-only / unavailable */ }
    filter.value = ''; activeEntry = null; renderList(); list.showModal();
    body.scrollTop = 0; launch.setAttribute('aria-expanded','true');
  };
  list.addEventListener('close', () => {
    if (list.open) return;
    activeEntry = null; launch.setAttribute('aria-expanded','false'); list.querySelector('.bm-save-error')?.remove();
  });
  // "Filter by tag" leaves details for the catalog. Do not leave the shelf covering it.
  document.addEventListener('click', e => {
    if (!list.open || !(e.target instanceof Element)) return;
    if (e.target.closest('.detail [data-filter-tag], main > nav > .tab')) list.close();
  }, true);
  function mountToggle(dialog, family) {
    const key = family ? dialog.dataset.family : dialog.dataset.variant;
    const id = (family ? 'f:' : 'v:') + key;
    if (!valid(id)) return;
    const head = dialog.querySelector('.detail-header > .panelhead');
    if (!head) return;
    let n = head.querySelector('.bm-toggle');
    if (!n) {
      n = button('bm-toggle'); n.append(flag());
      const closeBtn = head.querySelector(family ? '#closeDetail' : '#close-vdetail');
      head.insertBefore(n, closeBtn);
    }
    n.dataset.bmToggle = id; applyButtonState(n);
    n.onclick = () => { if (!edit(id, n.getAttribute('aria-pressed') !== 'true')) notice(head.parentElement); };
  }
  for (const [dlg, family] of [[detail,true],[vdetail,false]]) {
    // Both detail renderers replace their direct children. Avoid observing unrelated UI.
    const observer = new MutationObserver(() => mountToggle(dlg, family));
    observer.observe(dlg, {childList:true,attributes:true,attributeFilter:[family?'data-family':'data-variant']});
    mountToggle(dlg,family);
    dlg.addEventListener('close', () => {
      if (!list.open || !activeEntry || detail.open || vdetail.open) return;
      const buttons=[...body.querySelectorAll('[data-bm-open]')];
      const target=buttons.find(n=>n.dataset.bmOpen===activeEntry)||buttons[Math.max(0,Math.min(returnIndex,buttons.length-1))]||(filter.hidden?close:filter);
      target.focus({preventScroll:true}); activeEntry=null;
    });
  }
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE && e.key !== null) return;
    try { saved = read(); } catch { return; }
    refreshButtons(); if (list.open) {renderList(); window.AssemblyDetailNav?.bookmarksChanged();}
  });
  Object.defineProperty(window, 'AssemblyBookmarks', {value:Object.freeze({context}), configurable:true});
  refreshButtons();
})();
