(() => {
  'use strict';
  const one = (q,scope=document) => scope.querySelector(q);
  const all = (q,scope=document) => [...scope.querySelectorAll(q)];
  const tr = text => window.JXI18n?.t(text) || text;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const api = window.JXProcurementV35;
  const mast = one('.jl-bar');
  const catalog = one('#jlCatalog');
  const form = one('.jl-search');
  const input = form ? one('input[type=search]',form) : one('.jl-cart');
  const status = one('#jlPickStatus');
  const hero = one('.jl-hero');
  const tools = one('#procurementDialogV35');
  const data = JSON.parse(one('#referenceContractsV32').textContent);
  const names = new Map(data.categories.map(c=>[c.slug,c.name]));
  const params = new URLSearchParams(location.search);
  let busy = false;
  function updateHeader(){
    mast.classList.toggle('is-past',!hero || window.scrollY>38);
    busy=false;
  }
  updateHeader();
  addEventListener('scroll',()=>{
    if(!busy){ busy=true;requestAnimationFrame(updateHeader); }
  },{passive:true});
  const menus=all('details',mast);
  function closeMenus(keep){
    for(const menu of menus) if(menu.open && menu!==keep)menu.open=false;
  }
  document.addEventListener('click',event=>{
    closeMenus(event.target.closest('summary')?.parentElement);
  });
  document.addEventListener('focusin',event=>closeMenus(event.target.closest('details')));
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const open=menus.find(menu=>menu.open);
    if(open){closeMenus();one('summary',open).focus();}
  });
  const switchFooterCode=()=>{
    const qr=one('.jx-footer-code img');if(qr)qr.src='/jx-hotel-supply-chain/go/assets/qr/mobile/preview'+(document.documentElement.lang==='en'?'-en':'')+'.png';
  };
  document.addEventListener('jx:languagechange',switchFooterCode);
  if(!hero){
    window.openSupplierDrawer=(id,trigger)=>{
      if(window.JXSupplierPreviewV32?.open(id,trigger||input))return true;
      const profile=[...data.suppliers,...data.supplementalSuppliers].find(p=>p.id===id);
      if(profile)location.assign(window.JXI18n.link(profile.href));
      return false;
    };
    const refresh=()=>{const count=api?.getRows().length||0;for(const node of all('[data-total]')){node.hidden=!count;node.textContent=count?String(count):'';}};
    for(const ev of ['storage','jx:cart-change','pageshow','jx:rfq-units-change'])window.addEventListener(ev,refresh);
    tools.addEventListener('close',refresh);refresh();return;
  }
  // Stay on the chosen scene. No timer, scroll trap or scroll-linked loading.
  const pictures=all('.jl-scenes picture');
  let index=0,revision=0,touch;
  const controls=one('.jl-slide');
  function prepare(scene){
    const img=one('img',scene);
    if(!img.getAttribute('src')&&img.dataset.src)img.src=img.dataset.src;
    return img;
  }
  // Fetch the adjacent scene only when a visitor reaches for a control.
  for(const button of all('[data-shift]')){
    const warm=()=>prepare(pictures[(index+Number(button.dataset.shift)+pictures.length)%pictures.length]);
    button.addEventListener('pointerenter',warm,{passive:true});
    button.addEventListener('focus',warm);
  }
  async function shift(step){
    const sequence=++revision;
    index=(index+step+pictures.length)%pictures.length;
    const next=pictures[index],img=prepare(next);
    controls.setAttribute('aria-busy','true');
    try{
      if(img.decode)await img.decode();
      else if(!img.complete)await new Promise((ok,no)=>{img.addEventListener('load',ok,{once:true});img.addEventListener('error',no,{once:true});});
    }catch{}
    if(revision!==sequence)return;
    controls.removeAttribute('aria-busy');
    if(!img.naturalWidth){
      if(img.dataset.src)img.removeAttribute('src');
      index=Math.max(0,pictures.findIndex(pic=>pic.classList.contains('is-current')));
      const status=document.createElement('span');
      status.setAttribute('role','status');status.setAttribute('translate','no');
      status.style.cssText='position:absolute;bottom:100%;left:0;padding:8px 14px;background:#122b40;color:white;border-radius:10px;font-size:14px;';
      status.textContent=document.documentElement.lang==='en'?'Image unavailable. Try again.':'图片暂未载入，请重试';
      controls.append(status);setTimeout(()=>status.remove(),2600);
      return;
    }
    pictures.forEach(pic=>pic.classList.toggle('is-current',pic===next));
    one('.jl-slide-no').textContent=String(index+1).padStart(2,'0');
    one('.jl-track i').style.transform='translateX('+index*100+'%)';
  }
  all('[data-shift]').forEach(b=>b.addEventListener('click',()=>shift(Number(b.dataset.shift))));
  hero.addEventListener('touchstart',event=>{
    touch=event.touches.length===1&&!event.target.closest('a,button,input,form')?event.touches[0]:null;
  },{passive:true});
  hero.addEventListener('touchend',event=>{
    if(!touch||event.touches.length)return;
    const dx=event.changedTouches[0].clientX-touch.clientX,dy=event.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.55)shift(dx<0?1:-1);
    touch=null;
  },{passive:true});
  hero.addEventListener('touchcancel',()=>touch=null,{passive:true});
  if('IntersectionObserver'in window&&!reduced.matches){
    const observer = new IntersectionObserver(records=>records.forEach(entry=>{
      if(!entry.isIntersecting)return;
      observer.unobserve(entry.target);
      if(reduced.matches||!entry.target.animate)return;
      entry.target.animate([{opacity:.45,transform:'translateY(16px)'},{opacity:1,transform:'none'}],
        {duration:560,delay:entry.target.order*65,easing:'cubic-bezier(.18,.78,.25,1)',fill:'backwards'});
    }),{rootMargin:'0px 0px 42px 0px'});
    for(const group of all('.jl-cards,.jl-sup-grid,.jl-tool-list')){
      [...group.children].forEach((el,i)=>{el.order=i; observer.observe(el);});
    }
  }
  document.addEventListener('jx:languagechange',()=>{
    const copy=one('.jl-hero-copy');
    if(!window.JXInk48&&!reduced.matches&&copy.animate)copy.animate([{opacity:.32,filter:'blur(3px)'},{opacity:1,filter:'blur(0)'}],{duration:320});
  });
  // Hand off to the same search, list and supplier detail controllers as the shop.
  window.openSupplierDrawer=(id,trigger)=>{
    if(window.JXSupplierPreviewV32?.open(id,trigger||input))return true;
    const profile=[...data.suppliers,...data.supplementalSuppliers].find(p=>p.id===id);
    if(profile)location.assign(window.JXI18n.link(profile.href));
    return false;
  };
  function openSearch(query){
    if(api){api.openSearch(query);return true;}
    return false;
  }
  form.addEventListener('submit',event=>{
    if(openSearch(input.value.trim()))event.preventDefault();
  });
  const pickers=all('[data-pick]');
  function selected(){
    try{
      const draft=JSON.parse(sessionStorage.getItem('jx-procurement-draft-v2')||'{}');
      return new Set(Array.isArray(draft.categories)?draft.categories:[]);
    }catch{return new Set();}
  }
  function updateList(){
    const picked=selected();
    const count=api?.getRows().length||0;
    all('[data-total]').forEach(el=>{
      el.textContent=count?String(count):'';
      el.hidden=count===0;
    });
    for(const btn of pickers){
      const on=picked.has(names.get(btn.dataset.pick));
      btn.setAttribute('aria-pressed',String(on));
      btn.setAttribute('aria-label',tr(names.get(btn.dataset.pick))+' · '+tr(on?'已加入清单':'加入清单'));
    }
  }
  const catQuery=one('#jxCatQuery'), catEmpty=one('#jxCatEmpty');
  const catData=new Map(data.categories.map(c=>[c.slug,[c.name,c.en,c.member,c.keywords,c.slug].join(' ').normalize('NFKC').toLowerCase()]));
  function setFilter(key){
    all('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===key)));
    const terms=catQuery.value.normalize('NFKC').toLowerCase().split(/[\s、,，]+/).filter(Boolean);
    let total=0;
    all('[data-group]').forEach(group=>{
      const show=key==='all'||group.dataset.group===key;
      const entries=all('[data-cat-row]',group);
      let visible=0;
      entries.forEach(row=>{
        row.hidden=!show||!terms.every(term=>catData.get(row.dataset.catRow).includes(term));
        if(!row.hidden)visible++;
      });
      one('h3 span',group).textContent='· '+visible;
      group.hidden=!visible;total+=visible;
    });
    catEmpty.hidden=total>0;
    if(terms.length)status.textContent=document.documentElement.lang==='en'?total+' results':'匹配 '+total+' 个品类';
    else status.textContent=tr('选择品类加入清单');
    one('.jl-cat-list').scrollTop=0;
  }
  catQuery.addEventListener('input',()=>setFilter(one('[data-filter][aria-pressed=true]',catalog)?.dataset.filter||'all'));
  one('[data-all-categories]',catalog).addEventListener('click',()=>{catQuery.value='';setFilter('all');catQuery.focus()});
  all('[data-catalog]').forEach(link=>link.addEventListener('click',event=>{
    if(!api||!catalog.showModal||event.metaKey||event.ctrlKey||event.shiftKey)return;
    event.preventDefault();updateList();
    status.textContent=tr('选择品类加入清单');
    catQuery.value='';setFilter(link.dataset.catalog);
    catalog.showModal();
    one('[data-filter][aria-pressed=true]',catalog).focus({preventScroll:true});
  }));
  catalog.addEventListener('click',event=>{
    const btn=event.target.closest('button');
    if(!btn){
      if(event.target===catalog){
        const r=catalog.getBoundingClientRect();
        if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)catalog.close();
      }
      return;
    }
    if(btn.hasAttribute('data-close'))return catalog.close();
    if(btn.hasAttribute('data-show-list')){catalog.close();return api.openRFQ();}
    if(btn.dataset.filter)return setFilter(btn.dataset.filter);
    if(btn.dataset.pick){
      const name=names.get(btn.dataset.pick);
      let saved=false;
      if(selected().has(name)){
        try{
          const key='jx-procurement-draft-v2',draft=JSON.parse(sessionStorage.getItem(key)||'{}');
          draft.categories=draft.categories.filter(item=>item!==name);
          sessionStorage.setItem(key,JSON.stringify(draft));saved=true;
          window.dispatchEvent(new CustomEvent('jx:cart-change'));
        }catch{}
      }else saved=api.addCategory(btn.dataset.pick,true);
      updateList();
      status.textContent=tr(saved?'清单已更新':'暂时无法保存清单');
    }
  });
  for(const ev of ['storage','jx:cart-change','pageshow'])window.addEventListener(ev,updateList);
  tools.addEventListener('close',updateList);
  window.addEventListener('pageshow',updateHeader);
  document.addEventListener('jx:languagechange',updateList);
  updateList();
  // Keep a single document for small-screen stage tabs and wide-screen cards.
  const compact=matchMedia('(max-width:780px)');
  const strip=one('.jx-stage-tabs');
  let scene='open';
  function showStage(id){
    scene=id;strip.hidden=!compact.matches;strip.parentElement.setAttribute('data-enhanced-scenes','');
    for(const btn of all('[data-scene-key]'))btn.setAttribute('aria-pressed',String(btn.dataset.sceneKey===scene));
    for(const group of all('[data-scene]'))group.hidden=compact.matches&&group.dataset.scene!==scene;
  }
  strip.addEventListener('click',ev=>{const b=ev.target.closest('[data-scene-key]');if(b)showStage(b.dataset.sceneKey)});
  compact.addEventListener?.('change',()=>showStage(scene));showStage(scene);
  const calculator=one('#jxEstimate'),room=one('#jxRooms'),beds=one('#jxBeds'),sets=one('#jxSets');
  function recalc(){
    const ok=room.validity.valid&&room.value!=='';
    sets.textContent=ok?(Number(room.value)*Number(beds.value)*3).toLocaleString():'—';
    one('[data-step="-1"]').disabled=ok&&room.valueAsNumber<=1;
    one('[data-step="1"]').disabled=ok&&room.valueAsNumber>=2000;
    room.setAttribute('aria-invalid',String(!ok));
  }
  calculator.addEventListener('input',recalc);
  calculator.addEventListener('click',ev=>{
    const step=ev.target.closest('button[data-step]');if(!step)return;
    let n=room.valueAsNumber;
    room.value=String(Math.min(2000,Math.max(1,Number.isFinite(n)?Math.round(n)+Number(step.dataset.step):1)));recalc();
  });
  calculator.addEventListener('submit',ev=>{
    ev.preventDefault();if(!calculator.reportValidity())return;
    api.openCalculator({rooms:room.value,beds:beds.value,par:3,generate:true});
  });
  recalc();

  function oldLinks(){
    const hash=location.hash;
    const url=new URL(location.href);
    url.pathname='/hotel';
    if(['#lead','#faq','#leadForm'].includes(hash))url.searchParams.set('view','request');
    else if(/^#(?:hotel-story|theatre-|ch[123]|suite|workflow|platform|craft)/.test(hash))url.searchParams.set('view','guide');
    else if(['#suppliers','#stages','#products','#cinema'].includes(hash)){
      url.pathname=hash==='#products'?'/mall':hash==='#cinema'?'/hotel/projector':'/hotel/suppliers';
      url.hash=hash==='#cinema'?'#budget':'';
    }else if(hash==='#services')return one('#serviceGateway').scrollIntoView();
    else return false;
    location.replace(window.JXPublicMobile?.route(url.href)||url.href);return true;
  }
  window.addEventListener('hashchange',oldLinks);
  if(oldLinks()||location.hash.startsWith('#rfq='))return;
  if(params.has('q'))input.value=params.get('q').slice(0,100);
  const tool=params.get('tool');
  if(tool==='rooms')api?.openCalculator();
  else if(tool==='samples')api?.openSample({});
  else if(tool==='categories')one('[data-catalog="all"]').click();
  else if(params.get('plan')==='1')api?.openRFQ();
  else if(input.value)openSearch(input.value);
})();
