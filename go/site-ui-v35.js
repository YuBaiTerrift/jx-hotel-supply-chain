(function () {
  'use strict';
  if (window.JXSiteUIV35) return;
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  var narrow = matchMedia('(max-width:1100px)');
  var reduced = matchMedia('(prefers-reduced-motion:reduce)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var lastY = Math.max(0, window.scrollY), distance = 0, direction = 0, scheduled = 0, layoutWidth = window.innerWidth;
  var suspended = false, destroyed = false, hidden = false;
  var observers = [], listeners = [], prefetched = new Set(), rules = null;
  var publicRoutes = new Set(['/hotel','/hotel/suppliers','/mall','/hotel/opportunities','/hotel/talent','/jx','/zc','/share']);
  var nativeRules = !!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'));
  var targetRules = [];
  root.setAttribute('data-ui-v35','');

  function on(target, name, fn, options) { target.addEventListener(name,fn,options); listeners.push(function(){target.removeEventListener(name,fn,options);}); }
  function modalOpen() {
    return !!document.querySelector('dialog[open],.site-app-menu[open],.site-more-menu[open],.site-contact-menu-v35[open],.site-more[open],.sheet.show,[data-custom-modal][aria-hidden=false]') || root.hasAttribute('data-experience-modal');
  }
  function storyActive() { return root.getAttribute('data-story-active') === 'true'; }
  function setHidden(value) {
    value = !!value && narrow.matches && !modalOpen() && !storyActive();
    if (hidden === value) return;
    hidden = value;
    root.setAttribute('data-header-hidden',String(value));
  }
  function showHeader() { distance=0; direction=0; lastY=Math.max(0,window.scrollY); setHidden(false); }
  function updateHeader() {
    scheduled=0;
    if(destroyed || suspended) return;
    var y=Math.max(0,window.scrollY), delta=y-lastY; lastY=y;
    var keyboardInHeader = header && header.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    if(!narrow.matches || y<60 || modalOpen() || storyActive() || keyboardInHeader) { setHidden(false); distance=0; direction=0; return; }
    if(Math.abs(delta)<.5) return;
    var nextDirection=delta>0?1:-1;
    if(nextDirection!==direction){direction=nextDirection;distance=0;}
    distance+=Math.abs(delta);
    if(distance>=12){setHidden(direction>0);distance=0;}
  }
  function scheduleHeader() { if(!scheduled&&!suspended) scheduled=requestAnimationFrame(updateHeader); }
  on(window,'scroll',scheduleHeader,{passive:true});
  on(window,'resize',function(){
    // Mobile browser chrome changes height during a swipe. Keep its header
    // decision until an actual width/layout change or a fresh scroll intent.
    if(Math.abs(window.innerWidth-layoutWidth)>3){layoutWidth=window.innerWidth;showHeader();}
    measureBottom();
  },{passive:true});
  on(window,'orientationchange',function(){layoutWidth=window.innerWidth;showHeader();measureBottom();},{passive:true});
  on(document,'focusin',function(event){if(header&&header.contains(event.target))showHeader();});
  on(document,'toggle',function(event){if(event.target.matches&&event.target.matches('dialog,details'))showHeader();},true);
  on(document,'close',showHeader,true);
  on(document,'click',function(event){
    document.querySelectorAll('.site-contact-menu-v35[open]').forEach(function(menu){
      if(!menu.contains(event.target)||event.target.closest('a,button'))menu.removeAttribute('open');
    });
  });
  on(document,'keydown',function(event){
    if(event.key!=='Escape')return;
    document.querySelectorAll('.site-contact-menu-v35[open]').forEach(function(menu){menu.removeAttribute('open');menu.querySelector('summary').focus({preventScroll:true});});
  });
  if(narrow.addEventListener) on(narrow,'change',showHeader);
  var modalObserver = new MutationObserver(function(){if(modalOpen()||storyActive())showHeader();});
  modalObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','aria-modal']});
  modalObserver.observe(root,{attributes:true,attributeFilter:['data-experience-modal','data-story-active']});
  observers.push(modalObserver);

  var cart = document.getElementById('cartBar');
  var bottom = document.querySelector('.site-mobile-nav');
  function measureBottom() {
    var cartHeight=cart&&cart.classList.contains('show')?Math.ceil(cart.getBoundingClientRect().height):0;
    var bottomHeight=bottom&&getComputedStyle(bottom).display!=='none'?Math.ceil(bottom.getBoundingClientRect().height):0;
    root.style.setProperty('--v35-cart-height',cartHeight+'px');
    root.style.setProperty('--v35-bottom-height',bottomHeight+'px');
  }
  if(window.ResizeObserver) {
    var sizes=new ResizeObserver(measureBottom);
    if(cart)sizes.observe(cart); if(bottom)sizes.observe(bottom);
    observers.push(sizes);
  }
  if(cart) {var cartState=new MutationObserver(measureBottom);cartState.observe(cart,{attributes:true,attributeFilter:['class']});observers.push(cartState);}
  measureBottom();

  function canWarm() { return !document.hidden && !suspended && !(connection&&(connection.saveData||/^(slow-)?2g$/.test(connection.effectiveType||''))); }
  function publicTarget(anchor) {
    if(!anchor||anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')return null;
    try {
      var url=new URL(anchor.href,location.href);
      if(url.origin!==location.origin||url.username||url.password||!publicRoutes.has(url.pathname.replace(/\/$/,'')))return null;
      if(url.pathname===location.pathname&&url.search===location.search)return null;
      // Warm public navigation only; never transport a private brief or a form.
      if(Array.from(url.searchParams.keys()).some(function(key){return key!=='lang';}))return null;
      url.hash='';return url.href;
    }catch(_){return null;}
  }
  function warm(anchor) {
    if(!canWarm())return;
    var url=publicTarget(anchor);
    if(!url||prefetched.has(url)||prefetched.size>=6)return;
    prefetched.add(url);
    if(nativeRules) {
      targetRules.push(url); if(targetRules.length>2)targetRules.shift();
      if(rules)rules.remove();
      rules=document.createElement('script'); rules.type='speculationrules';
      rules.textContent=JSON.stringify({prerender:[{source:'list',urls:targetRules,eagerness:'immediate'}]});
      document.head.appendChild(rules);
    } else {
      var link=document.createElement('link');link.rel='prefetch';link.as='document';link.href=url;document.head.appendChild(link);
    }
  }
  on(document,'pointerover',function(event){if(event.pointerType==='mouse'&&event.target.closest)warm(event.target.closest('a[href]'));},{passive:true});
  on(document,'touchstart',function(event){if(event.target.closest)warm(event.target.closest('a[href]'));},{passive:true});
  on(document,'focusin',function(event){if(event.target.closest)warm(event.target.closest('a[href]'));});
  // Replacing a route's document remains the browser's responsibility. Every
  // destination therefore runs its own authenticated server and clean lifecycle.
  on(window,'pagehide',function(event){suspended=true;if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;if(!event.persisted)destroy();});
  on(window,'pageshow',function(){suspended=false;showHeader();measureBottom();});
  on(document,'visibilitychange',function(){if(document.hidden){suspended=true;if(scheduled)cancelAnimationFrame(scheduled);scheduled=0;}else{suspended=false;lastY=Math.max(0,window.scrollY);measureBottom();}});

  function jumpToTool(event) {
    var anchor=event.target.closest&&event.target.closest('a[href]');
    if(!anchor || event.defaultPrevented || event.button>0 || event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var target;
    try{target=new URL(anchor.href,location.href);}catch(_){return;}
    if(target.origin!==location.origin||target.pathname!==location.pathname||target.hash!=='#procurementTools')return;
    var section=document.getElementById('procurementTools');if(!section)return;
    event.preventDefault();showHeader();
    var previousURL=location.href;
    target.search=location.search;
    if(previousURL!==target.href){
      history.pushState(history.state,'',target.pathname+target.search+target.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:previousURL,newURL:target.href}));
    }
    if(window.JXMotionV32)window.JXMotionV32.scrollTo(section,{offset:-(header?header.getBoundingClientRect().height:80)-20,immediate:reduced.matches});
    else section.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
  }
  on(document,'click',jumpToTool);
  function destroy() {
    if(destroyed)return;destroyed=true;
    listeners.splice(0).forEach(function(remove){remove();});observers.splice(0).forEach(function(observer){observer.disconnect();});
    if(scheduled)cancelAnimationFrame(scheduled);if(rules)rules.remove();
    root.removeAttribute('data-header-hidden');
  }
  window.JXSiteUIV35={showHeader:showHeader,refresh:measureBottom,destroy:destroy};
})();
