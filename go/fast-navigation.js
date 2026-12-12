// Give native links immediate feedback. The optional cache is scoped to the
// anonymous static build. It never handles account pages, APIs or submissions.
(()=>{
 'use strict';
 if(window.__jxFast54)return;
 window.__jxFast54=true;
 // Small embedded browsers may implement <dialog> as an ordinary element.
 if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(o,k)=>Object.prototype.hasOwnProperty.call(o,k),configurable:true});
 if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(offset){const i=Math.trunc(Number(offset))||0;return this[i<0?this.length+i:i]},configurable:true});
 function dialogs(){
   if(typeof document.createElement('dialog').showModal==='function')return;
   const css=document.createElement('style');
   css.textContent='dialog:not([open]){display:none!important}dialog[data-classic-modal][open]{display:block;position:fixed!important;inset:0;margin:auto;overflow:auto;max-width:96vw;max-height:90vh;min-height:80px;height:max-content;z-index:2147482000;background:white;box-shadow:0 0 0 200vmax #0b213899}';
   document.head.append(css);
   const stack=[];
   for(const d of document.querySelectorAll('dialog')){
     if(typeof d.showModal==='function')continue;
     let prior=null;
     if(!('open'in d))Object.defineProperty(d,'open',{get:()=>d.hasAttribute('open')});
     d.showModal=function(){if(this.open)return;prior=document.activeElement;this.setAttribute('data-classic-modal','');this.setAttribute('aria-modal','true');this.setAttribute('role','dialog');this.setAttribute('open','');stack.push(this);this.style.zIndex=String(2147482000+stack.length);this.querySelector('button,input,a[href]')?.focus({preventScroll:true})};
     d.close=function(value){if(!this.open)return;this.removeAttribute('open');this.returnValue=value||'';const n=stack.indexOf(this);if(n>=0)stack.splice(n,1);this.dispatchEvent(new Event('close'));if(prior?.isConnected)prior.focus({preventScroll:true})};
     d.addEventListener('submit',event=>{if(event.target.getAttribute('method')==='dialog'){event.preventDefault();d.close(event.submitter?.value)}});
   }
   document.addEventListener('keydown',e=>{
     const d=stack[stack.length-1];if(!d)return;
     if(e.key==='Escape'&&d.dispatchEvent(new Event('cancel',{cancelable:true}))){e.preventDefault();d.close();}
     if(e.key==='Tab'){
       const current=[...d.querySelectorAll('a[href],button,input,textarea,select,[tabindex]')].filter(n=>n.tabIndex>=0&&!n.disabled&&n.getClientRects().length);
       if(current.length&&((e.shiftKey&&current[0]===document.activeElement)||(!e.shiftKey&&current[current.length-1]===document.activeElement))){e.preventDefault();current[e.shiftKey?current.length-1:0].focus()}
     }
   });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dialogs,{once:true});else dialogs();
 const site=window.JXPublicMobile,base=site?.base;
 const here=location.origin;
 const connection=navigator.connection;
 const save=()=>connection?.saveData||/2g/i.test(connection?.effectiveType||'');
 const isStatic=!!(base&&location.pathname.startsWith(base)&&location.protocol!=='file:');
 const style=document.createElement('style');
 style.textContent='html{touch-action:manipulation;-webkit-text-size-adjust:100%}a,button,summary{touch-action:manipulation;-webkit-tap-highlight-color:rgba(168,122,54,.15)}a:active,button:active,summary:active{opacity:.8}html[data-jx-next]::after{content:"";pointer-events:none;position:fixed;inset:0 0 auto;height:3px;z-index:2147483000;background:#bc8b4b;transform-origin:0 50%;animation:jxNav54 3s cubic-bezier(.08,.76,.16,.98) forwards}@keyframes jxNav54{from{transform:scaleX(.08)}to{transform:scaleX(.94)}}@media(prefers-reduced-motion:reduce){html[data-jx-next]::after{animation:none}}';
 document.head.append(style);
 let timer=0,worker=null,queued=null,attempted=false;
 const sent=new Set();
 const route=node=>{
   const a=node?.closest?.('a[href]');
   if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self'||a.getAttribute('href').startsWith('#'))return;
   let u;
   try{u=new URL(a.href,location.href)}catch{return}
   if(u.origin!==here||u.pathname===location.pathname&&u.search===location.search||
      /\/(?:api|login|account|logout|portal|company-portal)(?:\/|$)/i.test(u.pathname))return;
   if(isStatic&&!u.pathname.startsWith(base))return;
   return u;
 };
 const settle=()=>{clearTimeout(timer);document.documentElement.removeAttribute('data-jx-next')};
 addEventListener('pageshow',settle);
 addEventListener('pagehide',settle);
 addEventListener('popstate',settle);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)settle()});
 function hint(url){
   if(!isStatic||!url||save()||document.hidden)return;
   const key=url.pathname.slice(base.length)||'index.html';
   if(!/^[a-z0-9-]+\.html$/.test(key)||sent.has(key))return;
   if(worker){
     try{worker.postMessage({type:'jx-page-hint',page:key});sent.add(key);return}catch{}
   }
   if(queued){queued(key);return}
   if('serviceWorker'in navigator&&!attempted)return;
   if(url.search&&![...url.searchParams.keys()].every(k=>['lang','view'].includes(k)))return;
   if(sent.size>=5)return;
   const l=document.createElement('link');
   if(!l.relList?.supports?.('prefetch'))return;
   l.rel='prefetch';l.as='document';l.href=url.origin+url.pathname+url.search;
   l.referrerPolicy='no-referrer';l.fetchPriority='low';document.head.append(l);sent.add(key);
 }
 const intent=e=>hint(route(e.target));
 document.addEventListener('pointerdown',intent,{passive:true,capture:true});
 document.addEventListener('focusin',intent);
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')intent(e)},{passive:true});
 window.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const u=route(event.target);if(!u)return;
   hint(u);
   document.documentElement.setAttribute('data-jx-next','');
   clearTimeout(timer);timer=window.setTimeout(settle,8500);
 });
 function gentle(){
   if(save()||document.hidden)return;
   // The interactive service has authenticated routes. Load only its public
   // scripts and never fetch a customer's document speculatively.
   if(!isStatic){
     if(!document.querySelector('.jl-hero'))return;
     for(const path of ['/studio.js?v=61','/directory.js?v=51','/jx-hotel-supply-chain/go/vendor/procurement-v35/planner.js?v=50']){
       const link=document.createElement('link');
       if(!link.relList?.supports?.('prefetch'))break;
       link.rel='prefetch';link.as='script';link.href=path;link.fetchPriority='low';document.head.append(link);
     }
     return;
   }
   if(!worker)document.querySelectorAll('.quick48 a,.jl-tour').forEach(a=>hint(route(a)));
 }
 function attach(w){
   if(!w||w===worker)return;
   worker=w;
   try{
    w.postMessage({type:'jx-prime',current:location.pathname.slice(base.length)||'index.html',
      budget:save()?'minimal':/3g/.test(connection?.effectiveType||'')?'small':'normal'});
    const request=queued;queued=null;request?.flush?.();
   }catch{worker=null}
 }
 async function boot(){
   if(!isStatic||!('serviceWorker'in navigator)||!window.isSecureContext){attempted=true;return gentle()}
   if(navigator.serviceWorker.controller&&new URL(navigator.serviceWorker.controller.scriptURL).pathname===base+'desktop-sw.js')attach(navigator.serviceWorker.controller);
   const waiting=new Set();queued=key=>waiting.add(key);
   queued.flush=()=>{for(const name of waiting)hint(new URL(base+name,here));waiting.clear()};
   try{
     const reg=await navigator.serviceWorker.register(base+'desktop-sw.js',{scope:base,updateViaCache:'none'});
     navigator.serviceWorker.addEventListener('controllerchange',()=>attach(navigator.serviceWorker.controller));
     if(reg.active)attach(reg.active);
     navigator.serviceWorker.ready.then(ready=>attach(ready.active)).catch(()=>{});
   }catch{queued=null;attempted=true;gentle()}
   finally{attempted=true}
 }
 const start=()=>{
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if('requestIdleCallback' in window)requestIdleCallback(()=>boot().catch(()=>{}),{timeout:480});
     else setTimeout(()=>boot().catch(()=>{}),90);
   }));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();