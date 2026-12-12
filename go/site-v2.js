(function(){
'use strict';
var root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
function currentLanguage(){return window.JXI18n&&window.JXI18n.language==='en'?'en':'zh';}
function sourceText(value){return window.JXI18n?window.JXI18n.source(value):value;}
function text(value){return window.JXI18n?window.JXI18n.t(value):value;}
function languageText(value,language){return language==='en'&&window.JXI18n?window.JXI18n.toEnglish(value):sourceText(value);}
function resolvePublicURL(language){
  // Published public entry approved by the owner; never share localhost or arbitrary metadata.
  return 'https://yubaiterrift.github.io/jx-hotel-supply-chain/go/'+(language==='en'?'?lang=en':'');
}
var shareLanguage=currentLanguage(),shareRevision=0,SITE_URL=resolvePublicURL(shareLanguage);
function shareSnapshot(){return {url:SITE_URL,language:shareLanguage,key:shareLanguage+'|'+SITE_URL,revision:shareRevision};}
function snapshotCurrent(snapshot){return snapshot.revision===shareRevision&&snapshot.url===SITE_URL&&snapshot.language===shareLanguage;}
var scriptURL=document.currentScript&&document.currentScript.src;
var assetBase=new URL(window.JXPublicMobile.base,location.origin);
var runtimePromise=null,qrCache=new Map(),qrDialog,qrInvoker,qrBackdropPress=null;
var shareActions=new WeakMap(),pendingShareActions=new Set(),qrRetries=new Map(),nativeSharePending=false,shareIntent=0,shareAttentionRevision=0;
function noteShareIntent(event){
  if(event.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key))return;
  if(event.type==='focusin'&&(event.target===document.body||event.target===root))return;
  shareIntent++;
}
['pointerdown','touchmove','wheel','input','keydown','focusin'].forEach(function(type){document.addEventListener(type,noteShareIntent,{capture:true,passive:true});});
function sharePageActive(){return !document.hidden&&(typeof document.hasFocus!=='function'||document.hasFocus());}
function leaveShareAttention(){shareIntent++;shareAttentionRevision++;}
// A permission prompt or another app can take attention without a page event.
// Keep completion text, but do not move focus or copy again after that handoff.
window.addEventListener('blur',leaveShareAttention);
document.addEventListener('visibilitychange',function(){if(document.hidden)leaveShareAttention();});
function shareResultCurrent(scope,ticket,task){
  if(ticket.shareRevision!==shareRevision)return false;
  if(task&&(task.cancelled||shareActions.get(scope)!==task))return false;
  if(scope!==document&&(!scope.isConnected||scope.closest('[hidden],[inert],dialog:not([open])')))return false;
  return !ticket.field||ticket.field.isConnected&&(ticket.field.dataset.statusRevision||'0')===ticket.revision;
}
function finishShareAction(task){
  pendingShareActions.delete(task);if(shareActions.get(task.scope)!==task)return;
  task.prior.forEach(function(item){item.control.disabled=item.disabled;});
  task.button.removeAttribute('aria-busy');task.button.textContent=text(task.label);shareActions.delete(task.scope);
}
function cancelShareAction(scope){
  var task=shareActions.get(scope);if(!task)return;
  task.cancelled=true;statusFor(scope,'');finishShareAction(task);
}
document.addEventListener('close',function(event){if(event.target.tagName==='DIALOG'&&!event.target.open)cancelShareAction(event.target);},true);
window.addEventListener('pagehide',function(){shareIntent++;Array.from(pendingShareActions).forEach(function(task){cancelShareAction(task.scope);});});
function nodes(scope,selector){
  var found=Array.prototype.slice.call((scope||document).querySelectorAll(selector));
  if(scope&&scope.matches&&scope.matches(selector))found.unshift(scope);
  return found;
}
function statusFor(scope,message,tone){
  var field=(scope||document).querySelector('[data-site-share-status],.site-qr-status');
  if(field){field.textContent=text(message);field.dataset.tone=tone||'info';field.dataset.statusRevision=String((Number(field.dataset.statusRevision)||0)+1);}
}
function qrStatusTicket(scope){
  var field=scope.querySelector('[data-site-share-status],.site-qr-status');
  return {field:field,revision:field?field.dataset.statusRevision||'0':'0',shareRevision:shareRevision};
}
function reportQR(ticket,message,tone){
  var field=ticket.field;
  if(ticket.shareRevision===shareRevision&&field&&(field.dataset.statusRevision||'0')===ticket.revision){field.textContent=text(message);field.dataset.tone=tone||'info';}
}
function withDeadline(promise,ms,message){
  return new Promise(function(resolve,reject){
    var done=false,timer=setTimeout(function(){if(!done){done=true;reject(new Error(message));}},ms);
    Promise.resolve(promise).then(function(value){if(!done){done=true;clearTimeout(timer);resolve(value);}},function(error){if(!done){done=true;clearTimeout(timer);reject(error);}});
  });
}
function visibleElement(el){
  return !!el&&el.isConnected&&!el.disabled&&!!el.getClientRects().length&&!el.closest('[hidden],[inert],dialog:not([open])');
}
function publicLinks(scope){
  nodes(scope,'[data-site-public-url]').forEach(function(el){
    if(el.tagName==='A')el.href=SITE_URL;
    else if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')el.value=SITE_URL;
    else el.textContent=SITE_URL;
  });
}
function loadRuntime(){
  if(window.JXLocalQR)return Promise.resolve(window.JXLocalQR);
  if(runtimePromise)return runtimePromise;
  var attempt=new Promise(function(resolve,reject){
    var script=document.createElement('script'),settled=false;
    var timer=setTimeout(function(){finish(new Error('二维码加载时间较长'));},12000);
    function finish(error){
      if(settled)return;settled=true;clearTimeout(timer);script.onload=script.onerror=null;
      if(error){script.remove();reject(error);}else resolve(window.JXLocalQR);
    }
    script.src=new URL('qr-runtime.js?v=20261206-v28',assetBase).href;
    script.async=true;
    script.onload=function(){finish(window.JXLocalQR?null:new Error('二维码组件未就绪'));};
    script.onerror=function(){finish(new Error('二维码暂时无法加载'));};
    document.head.appendChild(script);
  });
  runtimePromise=attempt;
  attempt.catch(function(){if(runtimePromise===attempt)runtimePromise=null;});
  return attempt;
}
function downloadURL(data){
  if(typeof Blob==='undefined'||!URL.createObjectURL)return data;
  try{
    var comma=data.indexOf(','),head=data.slice(0,comma),content=data.slice(comma+1);
    var mime=head.slice(5).split(';')[0],bytes;
    if(head.indexOf(';base64')!==-1){var decoded=atob(content);bytes=new Uint8Array(decoded.length);for(var i=0;i<decoded.length;i++)bytes[i]=decoded.charCodeAt(i);}
    else bytes=decodeURIComponent(content);
    return URL.createObjectURL(new Blob([bytes],{type:mime}));
  }catch(_){return data;}
}
function bindDownload(link,href,name){
  link.hidden=false;link.href=href;link.download=name;link.removeAttribute('aria-disabled');
}
function waitDownload(link,snapshot){
  snapshot=snapshot||shareSnapshot();
  if(link.dataset.qrKey!==snapshot.key){
    link.dataset.qrKey=snapshot.key;link.hidden=false;link.setAttribute('aria-disabled','true');link.href=snapshot.url;link.removeAttribute('download');
    link.textContent=text(link.hasAttribute('data-site-poster-download')?'准备扫码海报…':link.hasAttribute('data-site-qr-svg-download')?'下载 SVG 二维码':'保存二维码');
  }
  if(link.dataset.qrDownloadBound)return;
  link.dataset.qrDownloadBound='1';
  link.addEventListener('click',function(e){
    if(link.getAttribute('aria-disabled')==='true'){e.preventDefault();statusFor(link.closest('dialog,main')||document,link.hasAttribute('data-site-poster-download')?'海报正在准备，二维码与网站链接可以先用。':'二维码正在准备，稍后再试。');}
  });
}
function logoURL(){
  var source=document.querySelector('img[src*="/jx-hotel-supply-chain/go/assets/sourcing/brand.webp"]');
  var url=source?new URL(source.getAttribute('src'),location.href):new URL('assets/sourcing/brand.webp',assetBase);
  if(source&&source.complete&&source.naturalWidth>0&&url.origin===location.origin)return source;
  return url.origin===location.origin?url.href:new URL('assets/sourcing/brand.webp',assetBase).href;
}
function imageState(img,state){
  img.hidden=state!=='ready';
  var container=img.closest('[data-site-qr-frame]')||img.parentElement;
  if(!container)return;
  container.dataset.qrReady=state;
  container.setAttribute('aria-busy',String(state==='loading'));
  var hint=container.querySelector('[data-site-qr-loading]');
  if(hint){hint.hidden=state==='ready';hint.textContent=text(state==='error'?'二维码暂时无法显示':'正在准备二维码…');}
}
function prepareQR(scope){
  scope=scope||document;publicLinks(scope);
  var snapshot=shareSnapshot();
  var attentionRevision=shareAttentionRevision;
  var statusTicket=qrStatusTicket(scope),retryButtons=nodes(scope,'[data-site-qr-retry]');
  var retrying=retryButtons.some(function(button){return !button.hidden;});
  var images=nodes(scope,'img[data-site-qr],img[src*="/jx-hotel-supply-chain/go/assets/qr/mobile/site-qr."]');
  var pngLinks=nodes(scope,'[data-site-qr-download],a[href*="/jx-hotel-supply-chain/go/assets/qr/mobile/site-qr.png"]');
  var svgLinks=nodes(scope,'[data-site-qr-svg-download],a[href*="/jx-hotel-supply-chain/go/assets/qr/mobile/site-qr.svg"]');
  var posterLinks=nodes(scope,'[data-site-poster-download]');
  if(!images.length&&!pngLinks.length&&!svgLinks.length&&!posterLinks.length)return Promise.resolve();
  images.forEach(function(img){
    img.dataset.siteQr='';
    if(img.dataset.qrFor!==snapshot.url||img.dataset.qrLanguage!==snapshot.language){
      img.dataset.qrRevision=String(snapshot.revision);imageState(img,'loading');img.removeAttribute('src');img.removeAttribute('data-qr-error');
    }
  });
  pngLinks.concat(svgLinks,posterLinks).forEach(function(link){waitDownload(link,snapshot);});
  function retryState(show,label){retryButtons.forEach(function(button){button.hidden=!show;if(label)button.textContent=text(label);});}
  function hideDownloads(links){
    var focused=links.find(function(link){return document.activeElement===link&&visibleElement(link);});
    links.forEach(function(link){link.hidden=true;});return focused;
  }
  function recoverDownloadFocus(previous){
    if(!previous||attentionRevision!==shareAttentionRevision||!sharePageActive())return;
    var active=document.activeElement;if(active!==previous&&active!==document.body&&active!==root)return;
    var targets=retryButtons.concat(pngLinks,svgLinks,[scope.querySelector('input[data-site-public-url]')]);
    var target=targets.find(function(control){return visibleElement(control)&&control.getAttribute('aria-disabled')!=='true';});
    if(target)target.focus({preventScroll:true});
  }
  return loadRuntime().then(function(runtime){
    if(!snapshotCurrent(snapshot))return;
    var assets=qrCache.get(snapshot.key);
    if(!assets){
      var source=runtime.svgDataURL(snapshot.url,snapshot.language);
      assets={svg:source,svgDownload:downloadURL(source),png:null,pngAttempted:false,posterPromise:null};
      qrCache.set(snapshot.key,assets);
    }
    var qrName=snapshot.language==='en'?'jiangxi-hotel-supply-chain-qr':'江西酒店供应链-网站二维码';
    images.forEach(function(img){img.dataset.qrFor=snapshot.url;img.dataset.qrLanguage=snapshot.language;img.dataset.qrRevision=String(snapshot.revision);img.src=assets.svg;imageState(img,'ready');img.removeAttribute('data-qr-error');});
    svgLinks.forEach(function(link){bindDownload(link,assets.svgDownload,qrName+'.svg');});
    if(pngLinks.length&&!assets.pngAttempted){
      assets.pngAttempted=true;var png=null;try{png=runtime.pngDataURL(snapshot.url);}catch(_){}assets.png=png?downloadURL(png):null;
    }
    pngLinks.forEach(function(link){
      bindDownload(link,assets.png||assets.svgDownload,qrName+'.'+(assets.png?'png':'svg'));
      link.textContent=text(assets.png?'保存二维码':'保存 SVG 二维码');
    });
    if(posterLinks.length){
      if(!assets.posterPromise){
        var attempt=withDeadline(Promise.resolve().then(function(){return runtime.posterDataURL(snapshot.url,logoURL(),snapshot.language);}),6000,'海报生成时间较长').then(function(data){return data?downloadURL(data):null;},function(){return null;});
        assets.posterPromise=attempt;
        attempt.then(function(poster){if(!poster&&assets.posterPromise===attempt)assets.posterPromise=null;});
      }
      return assets.posterPromise.then(function(poster){
        if(!snapshotCurrent(snapshot))return;
        var hiddenFocus=!poster&&hideDownloads(posterLinks);
        if(poster)posterLinks.forEach(function(link){bindDownload(link,poster,snapshot.language==='en'?'jiangxi-hotel-supply-chain-poster.png':'江西酒店供应链-扫码海报.png');link.textContent=text('保存扫码海报');});
        // Poster completion does not make a failed QR image usable again.
        var imageFailed=images.some(function(img){return img.dataset.qrError==='1';});
        retryState(imageFailed||!poster,imageFailed?'重新生成二维码':poster?'':'重新生成海报');
        if(!imageFailed){
          if(!poster)reportQR(statusTicket,'二维码已准备好，海报暂未生成。可以先保存二维码，或重新生成海报。','error');
          else if(retrying)reportQR(statusTicket,'二维码与海报已准备好。','success');
        }
        recoverDownloadFocus(hiddenFocus);
      });
    }
    retryState(false);
    if(retrying)reportQR(statusTicket,'二维码已准备好。','success');
  }).catch(function(){
    if(!snapshotCurrent(snapshot))return;
    images.forEach(function(img){imageState(img,'error');img.dataset.qrError='1';img.removeAttribute('src');});
    var hiddenFocus=hideDownloads(pngLinks.concat(svgLinks,posterLinks));
    retryState(true,'重新生成二维码');
    reportQR(statusTicket,'二维码暂时无法生成，可以重试，也可以复制下方链接。','error');
    recoverDownloadFocus(hiddenFocus);
  });
}
async function copyLink(scope,task,successMessage){
  var previous=document.activeElement,intent=shareIntent,ticket=qrStatusTicket(scope||document),snapshot=task?task.snapshot:shareSnapshot();
  function current(){return shareResultCurrent(scope||document,ticket,task);}
  if(!current())return false;
  try{
    if(!navigator.clipboard||!navigator.clipboard.writeText)throw new Error('clipboard unavailable');
    await withDeadline(navigator.clipboard.writeText(snapshot.url),8000,'复制尚未完成');if(current())statusFor(scope,successMessage||'链接已复制','success');return true;
  }catch(_){
    if(!current())return false;
    var field=(scope||document).querySelector('input[data-site-public-url]');
    var selectFallback=shareIntent===intent&&sharePageActive()&&visibleElement(field)&&document.activeElement===previous;
    if(selectFallback){field.focus({preventScroll:true});field.select();if(field.setSelectionRange)field.setSelectionRange(0,field.value.length);}
    try{if(selectFallback&&document.activeElement===field&&document.execCommand&&document.execCommand('copy')){
      if(document.activeElement===field&&visibleElement(previous))previous.focus({preventScroll:true});
      statusFor(scope,successMessage||'链接已复制','success');return true;
    }}catch(__){}
    statusFor(scope,'请长按下方链接复制。','info');return false;
  }
}
async function shareLink(scope,task){
  if(!navigator.share){await copyLink(scope,task);return;}
  if(nativeSharePending){statusFor(scope,'系统分享仍在进行，请先完成或关闭分享窗口。');return;}
  nativeSharePending=true;statusFor(scope,'请选择分享方式。');
  var ticket=qrStatusTicket(scope||document),intent=shareIntent,snapshot=task?task.snapshot:shareSnapshot();
  try{await navigator.share({title:languageText('江西酒店供应链服务中心',snapshot.language),text:languageText('酒店采购 · 经营合作 · 招聘人才',snapshot.language),url:snapshot.url});if(shareResultCurrent(scope||document,ticket,task))statusFor(scope,'已调起系统分享。','success');}
  catch(error){
    if(!shareResultCurrent(scope||document,ticket,task))return;
    if(error&&error.name==='AbortError'){statusFor(scope,'已取消分享。');return;}
    if(shareIntent!==intent||!sharePageActive()){statusFor(scope,'未能打开系统分享，可以复制下方链接。');return;}
    await copyLink(scope,task,'未能打开系统分享，链接已复制。');
  }
  finally{nativeSharePending=false;}
}
async function runShareAction(scope,button,kind){
  if(shareActions.has(scope))return;
  var controls=nodes(scope,'[data-site-copy-link],[data-site-native-share]');
  var prior=controls.map(function(control){return {control:control,disabled:control.disabled};});
  var task={scope:scope,button:button,label:sourceText(button.textContent),prior:prior,cancelled:false,snapshot:shareSnapshot()};shareActions.set(scope,task);pendingShareActions.add(task);
  controls.forEach(function(control){control.disabled=true;});
  button.setAttribute('aria-busy','true');button.textContent=text(kind==='copy'?'正在复制…':'正在分享…');
  try{if(kind==='copy'){statusFor(scope,'正在复制链接…');await copyLink(scope,task);}else await shareLink(scope,task);}
  finally{finishShareAction(task);}
}
function bindShareActions(scope){
  nodes(scope,'[data-site-copy-link]').forEach(function(button){if(button.dataset.shareBound)return;button.dataset.shareBound='1';button.addEventListener('click',function(){runShareAction(button.closest('dialog,main')||document,button,'copy');});});
  nodes(scope,'[data-site-native-share]').forEach(function(button){if(button.dataset.shareBound)return;button.dataset.shareBound='1';if(!navigator.share)button.hidden=true;button.addEventListener('click',function(){runShareAction(button.closest('dialog,main')||document,button,'share');});});
  nodes(scope,'[data-site-qr-retry]').forEach(function(button){if(button.dataset.shareBound)return;button.dataset.shareBound='1';button.addEventListener('click',async function(){
    if(button.disabled)return;var host=button.closest('dialog,main')||document,intent=shareIntent,task={};qrRetries.set(button,task);button.disabled=true;button.setAttribute('aria-busy','true');statusFor(host,'正在重新准备…');var ticket=qrStatusTicket(host);
    try{await prepareQR(host);}finally{if(qrRetries.get(button)===task){qrRetries.delete(button);button.disabled=false;button.removeAttribute('aria-busy');if(button.hidden&&shareIntent===intent&&sharePageActive()&&shareResultCurrent(host,ticket)&&(document.activeElement===button||document.activeElement===document.body)){var target=host.querySelector('[data-site-qr-download]');if(visibleElement(target))target.focus({preventScroll:true});}}}
  });});
}
function ensureQR(){
  if(qrDialog)return;
  qrDialog=document.createElement('dialog');qrDialog.className='site-qr-dialog';qrDialog.setAttribute('aria-labelledby','siteQRTitle');
  qrDialog.innerHTML='<div class="site-qr-heading"><h2 id="siteQRTitle">扫码访问网站</h2><button class="site-qr-close" type="button" aria-label="关闭二维码">×</button></div><p class="site-qr-caption">用微信或手机相机扫描，查看供应商和产品。长按二维码也可保存。</p><div class="site-qr-frame" data-site-qr-frame aria-busy="true"><span class="site-qr-loading" data-site-qr-loading role="status">正在准备二维码…</span><img class="site-qr-image" data-site-qr hidden width="300" height="300" alt="江西酒店供应链服务中心网站二维码"></div><div class="site-qr-actions"><a class="primary" data-site-qr-download aria-disabled="true">保存二维码</a><a data-site-poster-download aria-disabled="true">准备扫码海报…</a><button type="button" data-site-copy-link>复制链接</button><button type="button" data-site-native-share>分享网站</button></div><details class="site-official-poster"><summary>网站扫码海报</summary><a href="/jx-hotel-supply-chain/go/assets/qr/mobile/public-website-poster.png?v=34" download="Jiangxi-Hotel-Supply-Chain-Public-QR.png" aria-label="保存网站扫码海报"><img src="/jx-hotel-supply-chain/go/assets/qr/mobile/public-website-poster.png?v=34" alt="江西酒店供应链服务中心网站扫码海报" width="560" height="784" loading="lazy" decoding="async"></a></details><button class="site-qr-retry" type="button" data-site-qr-retry data-motion-press hidden>重新生成二维码</button><label for="siteShareURL" style="display:block;font-size:14px;color:#68758b;margin-top:18px">网站链接</label><input id="siteShareURL" data-site-public-url readonly aria-label="网站链接，可长按复制" style="width:100%;min-height:44px;min-width:0;border:1px solid #dae2eb;border-radius:10px;background:#f5f7fa;color:#526174;padding:10px;margin-top:6px;font-size:16px"><p class="site-qr-status" data-site-share-status role="status" aria-live="polite" aria-atomic="true"></p><a class="site-qr-link" data-site-qr-svg-download>下载 SVG 二维码</a><a class="site-qr-link" href="'+new URL('share',assetBase).pathname+'">打开分享页</a>';
  document.body.appendChild(qrDialog);
  qrDialog.querySelector('.site-qr-close').addEventListener('click',function(){qrDialog.close();});
  function outsideDialog(e){var r=qrDialog.getBoundingClientRect();return e.target===qrDialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
  qrDialog.addEventListener('pointerdown',function(e){qrBackdropPress=null;if(e.isPrimary!==false&&e.button===0&&outsideDialog(e))qrBackdropPress={pointerId:e.pointerId};});
  qrDialog.addEventListener('pointercancel',function(){qrBackdropPress=null;});
  qrDialog.addEventListener('click',function(e){
    var press=qrBackdropPress;qrBackdropPress=null;
    if(!press||e.detail===0||e.button>0||!outsideDialog(e))return;
    if(e.pointerId!==undefined&&press.pointerId!==undefined&&e.pointerId!==press.pointerId)return;
    qrDialog.close();
  });
  qrDialog.addEventListener('close',function(){
    if(qrDialog.open)return;
    clearLegacyRingsWithin(qrDialog);
    qrBackdropPress=null;
    root.classList.remove('site-qr-open');
    if(document.querySelector('dialog[open]'))return;
    var active=document.activeElement;
    if(active&&active!==document.body&&active!==root&&!qrDialog.contains(active))return;
    var target=visibleElement(qrInvoker)?qrInvoker:nodes(document,'[data-share-site]').find(visibleElement);
    if(target)target.focus({preventScroll:true});
  });
  bindShareActions(qrDialog);publicLinks(qrDialog);if(window.JXI18n)window.JXI18n.refresh(qrDialog);
}
document.addEventListener('click',function(e){
  var opener=e.target.closest('[data-share-site]');if(!opener)return;e.preventDefault();ensureQR();qrInvoker=opener;
  if(typeof qrDialog.showModal!=='function'){var sharePage=new URL('share',assetBase);sharePage.searchParams.set('lang',shareLanguage);location.href=window.JXPublicMobile?.route('/share?lang='+shareLanguage)||sharePage.href;return;}
  if(!qrDialog.open){cancelShareAction(qrDialog);clearLegacyRingsWithin(qrDialog);}
  statusFor(qrDialog,'');
  if(!qrDialog.open){qrBackdropPress=null;qrDialog.showModal();}root.classList.add('site-qr-open');prepareQR(qrDialog);
});
bindShareActions(document);prepareQR(document);
document.addEventListener('jx:languagechange',function(event){
  var next=event.detail&&event.detail.language;
  if(next!=='zh'&&next!=='en')next=currentLanguage();
  if(next===shareLanguage)return;
  shareLanguage=next;shareRevision++;SITE_URL=resolvePublicURL(shareLanguage);leaveShareAttention();
  // Release application controls; the native sheet remains locked until its
  // real promise settles. Old-language completions cannot start a fallback.
  Array.from(pendingShareActions).forEach(function(task){cancelShareAction(task.scope);});
  qrRetries.forEach(function(task,button){button.disabled=false;button.removeAttribute('aria-busy');});qrRetries.clear();
  publicLinks(document);
  var scopes=new Set();
  nodes(document,'[data-site-share-status],.site-qr-status').forEach(function(field){
    field.textContent='';field.dataset.statusRevision=String((Number(field.dataset.statusRevision)||0)+1);
  });
  nodes(document,'img[data-site-qr],[data-site-qr-download],[data-site-qr-svg-download],[data-site-poster-download]').forEach(function(node){scopes.add(node.closest('dialog,main')||document);});
  scopes.forEach(function(scope){prepareQR(scope);});
});
window.JXSiteShare=Object.freeze({get url(){return SITE_URL;},refresh:function(scope){bindShareActions(scope||document);return prepareQR(scope||document);}});
var vv=window.visualViewport,restingHeight=window.innerHeight,lastLayoutWidth=window.innerWidth,viewportFrame=0;
function updateViewport(){
  var layoutHeight=window.innerHeight,h=vv?vv.height:layoutHeight,top=vv?Math.max(0,vv.offsetTop||0):0;
  root.style.setProperty('--visual-height',Math.round(h)+'px');
  root.style.setProperty('--visual-offset-top',Math.round(top)+'px');
  root.style.setProperty('--visual-inset-bottom',Math.max(0,Math.round(layoutHeight-top-h))+'px');
  var active=document.activeElement;
  var editing=!!active&&!active.readOnly&&!active.disabled&&(active.tagName==='TEXTAREA'||active.tagName==='INPUT'&&/^(?:text|search|url|tel|email|password|number)$/.test(active.type||'text'));
  if(Math.abs(window.innerWidth-lastLayoutWidth)>40){restingHeight=layoutHeight;lastLayoutWidth=window.innerWidth;}
  var zoomed=vv&&Number(vv.scale)>1.03;
  var contentResized=matchMedia('(pointer: coarse)').matches&&restingHeight-h>140;
  var keyboard=editing&&!zoomed&&(layoutHeight-h>140||contentResized);
  if(!editing||layoutHeight>restingHeight)restingHeight=layoutHeight;
  root.dataset.keyboardOpen=String(!!keyboard);
}
function scheduleViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(function(){viewportFrame=0;updateViewport();});}
window.addEventListener('resize',scheduleViewport,{passive:true});
window.addEventListener('orientationchange',scheduleViewport,{passive:true});
document.addEventListener('focusin',updateViewport);document.addEventListener('focusout',function(){setTimeout(updateViewport,0);});
if(vv){vv.addEventListener('resize',scheduleViewport,{passive:true});vv.addEventListener('scroll',scheduleViewport,{passive:true});}updateViewport();
var legacyRings=new Map(),dataConnection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
function clearLegacyRings(){legacyRings.forEach(function(cleanup){cleanup();});}
function clearLegacyRingsWithin(scope){legacyRings.forEach(function(cleanup,control){if(scope.contains(control))cleanup();});}
document.addEventListener('pointerdown',function(e){
  if(reduce.matches||document.hidden||dataConnection&&dataConnection.saveData||e.isPrimary===false||e.button!==0)return;
  var b=e.target.closest('.h-button,.h-search-submit,.h-icon-button,.h-tabs button,.h-lead-cats button,.wp-button,.site-qr-actions button,.auth-submit');
  if(!b||b.disabled||b.getAttribute('aria-disabled')==='true'||b.getAttribute('aria-busy')==='true')return;
  if(legacyRings.has(b))legacyRings.get(b)();
  var rect=b.getBoundingClientRect(),size=Math.max(rect.width,rect.height)*2;
  b.classList.add('site-tap-target');var ring=document.createElement('span');ring.className='site-feedback-ring';ring.style.width=ring.style.height=size+'px';ring.style.left=e.clientX-rect.left-size/2+'px';ring.style.top=e.clientY-rect.top-size/2+'px';ring.setAttribute('aria-hidden','true');b.appendChild(ring);
  var timer=setTimeout(cleanup,700);
  function cleanup(){clearTimeout(timer);ring.remove();if(legacyRings.get(b)===cleanup)legacyRings.delete(b);}
  legacyRings.set(b,cleanup);ring.addEventListener('animationend',cleanup,{once:true});ring.addEventListener('animationcancel',cleanup,{once:true});
},{passive:true});
document.addEventListener('pointercancel',clearLegacyRings,{passive:true});
document.addEventListener('visibilitychange',function(){if(document.hidden)clearLegacyRings();});
window.addEventListener('pagehide',function(){clearLegacyRings();if(viewportFrame){cancelAnimationFrame(viewportFrame);viewportFrame=0;}});
window.addEventListener('pageshow',scheduleViewport);
document.addEventListener('visibilitychange',function(){if(!document.hidden)scheduleViewport();});
if(reduce.addEventListener)reduce.addEventListener('change',function(){if(reduce.matches)clearLegacyRings();});
if(dataConnection&&dataConnection.addEventListener)dataConnection.addEventListener('change',function(){if(dataConnection.saveData)clearLegacyRings();});
if('IntersectionObserver' in window&&!reduce.matches){var observer=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){entry.target.dataset.reveal='';observer.unobserve(entry.target);}});},{threshold:.12});document.querySelectorAll('.h-service-card,.h-lead-intro,.h-scenario').forEach(function(e){observer.observe(e);});}
document.addEventListener('error',function(e){
  var img=e.target;if(!(img instanceof HTMLImageElement))return;
  if(img.hasAttribute('data-site-qr')){
    if(img.dataset.qrRevision!==undefined&&(Number(img.dataset.qrRevision)!==shareRevision||!img.getAttribute('src')))return;
    imageState(img,'error');img.dataset.qrError='1';var scope=img.closest('dialog,main')||document;nodes(scope,'[data-site-qr-retry]').forEach(function(button){button.hidden=false;button.textContent=text('重新生成二维码');});statusFor(scope,'二维码暂时无法显示，可以重试或复制网站链接。','error');return;
  }
  if(img.dataset.fallbackUsed||!img.getAttribute('src'))return;img.dataset.fallbackUsed='1';img.src=new URL('assets/brand/states/image_missing.svg',assetBase).href;
},true);
document.querySelectorAll('a[href^="http"]').forEach(function(a){if(a.target==='_blank')a.rel='noopener noreferrer';});
})();
