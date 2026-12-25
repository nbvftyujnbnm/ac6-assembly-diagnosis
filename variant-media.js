'use strict';
// Only the visible, selected detail loads its image; never fetch an image for the list.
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
  const displayed=new WeakMap();
  function photo(v,kind,dialog){

    const src=valid(v.image,'image'),article=valid(v.article,'article');
    if(!src||!article)return null;
    const title=vFamilyTitle(v)+'／'+vVariantName(v),d=el('details','assembly-photo'),summary=el('summary','','機体画像');
    if(kind==='family')summary.append(el('span','media-type',vVariantName(v)));
    d.dataset.photoKey=v.key;d.append(summary);
    let observer=null,failed=false;
    const stop=()=>{observer?.disconnect();observer=null;};
    function visible(){
      const page=d.closest('[data-detail-page="overview"]');
      if(!d.isConnected||!dialog.open||dialog.hidden||!page||page.hidden||!d.open)return false;
      const r=summary.getBoundingClientRect(),bounds=dialog.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.bottom>Math.max(0,bounds.top)&&r.top<Math.min(innerHeight,bounds.bottom)&&r.right>Math.max(0,bounds.left)&&r.left<Math.min(innerWidth,bounds.right);
    }
    function load(){
      if(!visible()||d.querySelector('figure'))return;
      stop();failed=false;
      const fig=el('figure'),img=el('img','assembly-thumb'),button=el('button','photo-expand'),caption=el('figcaption','photo-caption'),status=el('span','photo-status','読み込み中…');
      status.setAttribute('role','status');button.type='button';button.disabled=true;button.hidden=true;button.setAttribute('aria-label',title+'の画像を拡大');
      img.alt=title+'のガレージ画面';img.decoding='async';img.referrerPolicy='no-referrer';
      img.addEventListener('load',()=>{button.disabled=false;button.hidden=false;status.remove();},{once:true});
      img.addEventListener('error',()=>{failed=true;button.remove();status.textContent='画像を読み込めませんでした。';},{once:true});
      const zoom=el('span','photo-zoom-mark','⤢');zoom.setAttribute('aria-hidden','true');button.append(img,zoom);button.onclick=()=>showLarge(button,src,article,title);
      caption.append(link(article,'掲載元：td155'),link(src,'原寸で開く'));
      fig.append(status,button,caption);d.append(fig);img.src=src;
    }
    function watch(){
      if(observer||d.querySelector('figure'))return;
      // A guide link may open directly on references; load only when its overview is visible.
      if(typeof IntersectionObserver==='function'){
        observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))load();},{threshold:0});
        observer.observe(summary);
      }else{
        observer=new MutationObserver(load);
        observer.observe(dialog,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
      }
    }
    d.addEventListener('toggle',()=>{
      if(!d.open&&failed){d.querySelector('figure')?.remove();failed=false;watch();}
      if(d.open){watch();load();}
    });
    d.open=true;
    return {d,stop,watch};
  }
  function attach(dialog,v,kind){
    const old=displayed.get(dialog);
    const release=()=>{old?.pics.stop();displayed.delete(dialog);};
    if(!v){release();return;}
    LearningGuide.attach(dialog,v,kind);
    const p=dialog.querySelector('[data-detail-page="overview"]');if(!p){release();return;}
    p.querySelector(':scope > .assembly-media')?.remove();
    // Preserve a manually collapsed or already loaded photo during same-detail re-renders.
    if(old&&dialog.open&&old.key===v.key&&old.kind===kind){p.prepend(old.wrap);old.pics.watch();return;}
    release();
    const pics=photo(v,kind,dialog);if(!pics)return;
    const wrap=el('section','assembly-media');wrap.setAttribute('aria-label','機体画像');wrap.dataset.mediaVariant=v.key;
    wrap.append(pics.d);p.prepend(wrap);
    displayed.set(dialog,{key:v.key,kind,wrap,pics});
    pics.watch();
  }
  return {attach,valid};
})();
