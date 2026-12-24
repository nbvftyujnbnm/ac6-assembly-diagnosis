'use strict';
// Viewer-requested external images; a family guide is never silently inherited by a variant.
const AssemblyMedia = (() => {
  const el=(tag,cls,text)=>{const n=document.createElement(tag); if(cls)n.className=cls; if(text)n.textContent=text;return n;};
  const valid=(raw,kind)=>{
    if(typeof raw!=='string')return '';
    let u;try{u=new URL(raw)}catch{return '';}
    if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
    if(kind==='image')return u.hostname==='assets.st-note.com'&&/^\/img\/[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)?u.href:'';
    if(kind==='article')return u.hostname==='note.com'&&/^\/td155\/n\/[a-zA-Z0-9]+$/.test(u.pathname)&&u.hash?u.href:'';
    if(kind==='video'){
      if(['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)){
        if((u.pathname==='/watch'&&/^[a-zA-Z0-9_-]{11}$/.test(u.searchParams.get('v')||''))||/^\/(?:live|shorts)\/[\w-]{11}\/?$/.test(u.pathname)||/^\/clip\/[\w-]+\/?$/.test(u.pathname))return u.href;
      }
      if(u.hostname==='youtu.be'&&/^\/[\w-]{11}\/?$/.test(u.pathname))return u.href;
      if(['www.nicovideo.jp','nicovideo.jp'].includes(u.hostname)&&/^\/watch\/(?:sm|so|nm)[0-9]+\/?$/.test(u.pathname))return u.href;
    }
    return '';
  };
  const link=(url,label)=>{const a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
  function showLarge(opener,src,article,title){
    const box=el('dialog','assembly-lightbox');box.setAttribute('aria-label',title+'の機体画像');
    const toolbar=el('div','large-toolbar'),name=el('strong','',title),close=el('button','','閉じる');
    close.type='button';close.autofocus=true;close.onclick=()=>box.close();
    const extras=el('div','large-controls'),zoom=el('button','','等倍');zoom.type='button';zoom.hidden=true;zoom.setAttribute('aria-pressed','false');extras.append(zoom,close);toolbar.append(name,extras);
    const surface=el('div','large-surface'),img=el('img','large-photo');img.alt=title+'のガレージ画面';img.referrerPolicy='no-referrer';surface.append(img);
    function available(){if(!box.open||!img.naturalWidth)return;const full=surface.dataset.native==='true';
      zoom.hidden=!full&&img.naturalWidth<=img.getBoundingClientRect().width+1&&img.naturalHeight<=img.getBoundingClientRect().height+1;}
    function toggle(){const full=surface.dataset.native!=='true';surface.dataset.native=String(full);
      zoom.textContent=full?'全体':'等倍';zoom.setAttribute('aria-pressed',String(full));
      surface.tabIndex=full?0:-1;surface.setAttribute('aria-label',full?'等倍の画像':'画像');
      if(full){surface.scrollLeft=(surface.scrollWidth-surface.clientWidth)/2;surface.scrollTop=(surface.scrollHeight-surface.clientHeight)/2;}
      else{surface.scrollTo(0,0);}available();}
    zoom.onclick=toggle;img.ondblclick=()=>{if(!zoom.hidden)toggle()};img.addEventListener('load',available);
    const foot=el('p','large-links');foot.append(link(src,'原寸で開く'),link(article,'掲載元：td155'));
    img.addEventListener('error',()=>{img.hidden=true;toolbar.after(el('p','photo-status','画像を読み込めませんでした。'));},{once:true});
    box.append(toolbar,surface,foot);document.body.append(box);
    box.addEventListener('close',()=>{box.remove();if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
    box.addEventListener('click',e=>{if(e.target!==box)return;const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)box.close()});
    box.showModal();img.src=src;
  }
  function photo(v,kind){
    const src=valid(v.image,'image'),article=valid(v.article,'article');
    if(!src||!article)return null;
    const title=vFamilyTitle(v)+'／'+vVariantName(v),d=el('details','assembly-photo'),summary=el('summary','','機体画像');
    if(kind==='family')summary.append(el('span','media-type',vVariantName(v)));
    d.dataset.photoKey=v.key;d.append(summary);
    d.addEventListener('toggle',()=>{
      if(!d.open||d.querySelector('figure'))return;
      const fig=el('figure'),img=el('img','assembly-thumb'),button=el('button','photo-expand'),caption=el('figcaption','photo-caption'),status=el('span','photo-status','読み込み中…');
      status.setAttribute('role','status');button.type='button';button.disabled=true;button.hidden=true;button.setAttribute('aria-label',title+'の画像を拡大');
      img.alt=title+'のガレージ画面';img.decoding='async';img.referrerPolicy='no-referrer';
      img.addEventListener('load',()=>{button.disabled=false;button.hidden=false;status.remove();},{once:true});
      img.addEventListener('error',()=>{button.remove();status.textContent='画像を読み込めませんでした。';},{once:true});
      const zoom=el('span','photo-zoom-mark','⤢');zoom.setAttribute('aria-hidden','true');button.append(img,zoom);button.onclick=()=>showLarge(button,src,article,title);
      caption.append(link(article,'掲載元：td155'),link(src,'原寸で開く'));
      fig.append(status,button,caption);d.append(fig);img.src=src;
    });
    return d;
  }
  function videos(items,kind){
    const seen=new Set(),keep=[];
    for(const item of items||[]){const u=valid(item?.url,'video');if(!u||!item?.title||seen.has(u))continue;seen.add(u); keep.push([item,u]);}
    if(!keep.length)return null;
    const d=el('details','assembly-video'),s=el('summary','',kind==='family'?'系統の参考動画':'参考動画'),ul=el('ul','video-links');
    for(const [item,u] of keep){const li=el('li'),a=link(u,item.title);li.append(a);
      // Explicit related entries are curated per key; no fallback to the family list here.
      if(item.scope==='related')li.append(el('span','video-qualification','同系統'));
      ul.append(li);
    }d.append(s,ul);return d;
  }
  function attach(dialog,v,kind){
    if(!v)return;
    const p=dialog.querySelector('[data-detail-page="overview"]');if(!p)return;
    p.querySelector(':scope > .assembly-media')?.remove();
    const wrap=el('section','assembly-media');wrap.setAttribute('aria-label','機体画像・参考動画');wrap.dataset.mediaVariant=v.key;
    const m=typeof VARIANT_MEDIA==='undefined'?{}:VARIANT_MEDIA;
    const pics=photo(v,kind),movie=videos(kind==='family'?m.byFamily?.[String(canonicalFamily(v))]:m.byKey?.[v.key],kind);
    if(pics)wrap.append(pics);if(movie)wrap.append(movie);if(!wrap.children.length)return;
    const anchor=kind==='family'?p.querySelector(':scope > .overview-brief'):p.querySelector(':scope > .variant-atglance');
    if(anchor)anchor.after(wrap);else p.prepend(wrap);
  }
  return {attach,valid};
})();
