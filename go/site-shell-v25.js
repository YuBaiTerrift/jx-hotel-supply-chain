(function () {
  'use strict';
  var header=document.querySelector('.site-header');
  if(!header)return;
  var root=document.documentElement, frame=0, headerObserver=null;
  function measure(){frame=0;root.style.setProperty('--site-header-height',Math.ceil(header.getBoundingClientRect().height)+'px');if(window.JXSiteMotionV25)window.JXSiteMotionV25.refresh();}
  function queue(){if(!frame)frame=requestAnimationFrame(measure);}
  measure();
  if('ResizeObserver' in window){headerObserver=new ResizeObserver(queue);headerObserver.observe(header);}
  else window.addEventListener('resize',queue,{passive:true});
  function count(event){
    if(window.JXProcurementV35?.refreshCount){window.JXProcurementV35.refreshCount();return;}
    if(window.JXPublicMobile.physical(location.href).replace(/\/$/,'')==='/hotel')return;
    var total=0;
    try{
      var cart=JSON.parse(localStorage.getItem('jx_mall_cart_v1')||'[]');
      if(Array.isArray(cart))total=new Set(cart.filter(function(row){return row&&typeof row.id==='string'&&Number(row.qty)>0;}).map(function(row){return row.id;})).size;
      if(event&&event.type==='jx:cart-change'&&event.detail&&Number.isSafeInteger(event.detail.lines)&&event.detail.lines>=0)total=event.detail.lines;
      var draft=JSON.parse(sessionStorage.getItem('jx-procurement-draft-v2')||'null');
      if(draft&&Array.isArray(draft.categories))total+=new Set(draft.categories.filter(function(name){return typeof name==='string'&&name.trim();})).size;
      document.querySelectorAll('[data-site-cart-count]').forEach(function(el){el.textContent=String(total);el.hidden=total===0;});
    }catch(_){document.querySelectorAll('[data-site-cart-count]').forEach(function(el){el.hidden=true;});}
  }
  function navigation(key){
    var route=window.JXPublicMobile.physical(location.href).replace(/\/$/,'')||'/hotel';
    if(!key)key=route==='/hotel'?(location.hash==='#procurementTools'?'tools':'home'):route==='/mall'?'mall':route==='/hotel/suppliers'||route.startsWith('/hotel/gys/')||route==='/zc'||route==='/login.html'?'suppliers':route==='/hotel/projector'?'tools':null;
    document.querySelectorAll('.site-nav-link[data-site-key],.site-mobile-link[data-site-key]').forEach(function(link){if(link.dataset.siteKey===key)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
    queue();
  }
  count();navigation();window.addEventListener('storage',count);window.addEventListener('jx:cart-change',count);window.addEventListener('pageshow',function(){if(headerObserver)headerObserver.observe(header);count();navigation();});
  document.addEventListener('visibilitychange',function(){if(!document.hidden){count();queue();}});
  document.addEventListener('jx:languagechange',queue);
  window.addEventListener('popstate',function(){navigation();});
  window.addEventListener('hashchange',function(){navigation();});
  document.addEventListener('click',function(event){
    var selected=event.target.closest('a[data-site-key]');
    if(selected&&!event.defaultPrevented&&!(event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)&&!selected.hasAttribute('download')&&(!selected.target||selected.target==='_self')){try{var url=new URL(selected.href,location.href);if(url.origin===location.origin&&url.pathname===location.pathname)navigation(selected.dataset.siteKey);}catch(_){}}
    document.querySelectorAll('.site-more-menu[open],.site-app-menu[open]').forEach(function(menu){if(!menu.contains(event.target)||event.target.closest('a,button'))menu.removeAttribute('open');});
  });
  document.addEventListener('keydown',function(event){if(event.key!=='Escape')return;document.querySelectorAll('.site-more-menu[open],.site-app-menu[open]').forEach(function(menu){menu.removeAttribute('open');var summary=menu.querySelector('summary');if(summary)summary.focus({preventScroll:true});});});
  // The homepage's legacy anchor remains a stable inbound link to the directory.
  function followLegacyAnchor(){
   if(window.JXPublicMobile.physical(location.href).replace(/\/$/,'')==='/hotel'&&['#stages','#suppliers','#products','#cinema','#services'].includes(location.hash)){
    var target=location.hash==='#products'?'/mall':location.hash==='#cinema'?'/hotel/projector#budget':location.hash==='#services'?'#serviceGateway':'/hotel/suppliers';
    if(target[0]==='#'){var gateway=document.getElementById('serviceGateway');if(gateway)gateway.scrollIntoView({block:'start',behavior:'instant'});}
    else {var url=new URL(target,location.origin);var query=new URLSearchParams(location.search);['q','stage','category','lang'].forEach(function(key){if(query.has(key))url.searchParams.set(key,query.get(key));});location.replace(url.pathname+url.search+url.hash);}
   }
  }
  followLegacyAnchor();window.addEventListener('hashchange',followLegacyAnchor);
  window.addEventListener('pagehide',function(){if(frame){cancelAnimationFrame(frame);frame=0;}if(headerObserver)headerObserver.disconnect();});
})();
