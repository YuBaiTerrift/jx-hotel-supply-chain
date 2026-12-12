(function () {
'use strict';
var tr = function(value){return window.JXI18n ? window.JXI18n.t(value) : value;};
var $ = function (id) { return document.getElementById(id); };
var data;
try { data = JSON.parse($('homeCatalog').textContent); } catch (_) { return; }
var categories = data.categories || [], products = data.products || [], suppliers = data.suppliers || [];
var productMap = new Map(products.map(function (p) { return [p.id, p]; }));
var categoryNames = new Set(categories.map(function (c) { return c.name; }));
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
var dataConnection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
var money = function (v) { return '¥' + Number(v).toLocaleString('zh-CN'); };
var scrollTo = function (el) { if (!el)return; var immediate=reduce.matches||dataConnection&&dataConnection.saveData; if(window.JXMotionV32){var header=document.querySelector('.site-header');window.JXMotionV32.scrollTo(el,{offset:-(header?header.getBoundingClientRect().height:80)-24,immediate:!!immediate,duration:.85});}else el.scrollIntoView({behavior:immediate?'instant':'smooth',block:'start'}); };
var params = new URLSearchParams(location.search);
var initialHomeLocation = readHomeLocation(location.search);
var stage = initialHomeLocation.stage, expanded = initialHomeLocation.expanded, query = initialHomeLocation.query;
var categoryRenderedStage = null;
var picked = new Set(), pickedStorageBase = [], leadExpanded = false, cart = [];
var draftKey = 'jx-procurement-draft-v2', cartKey = 'jx_mall_cart_v1';
var toastTimer, searchAnnounceTimer, searchAnnounceSuggestions = false, suggestionIndex = -1, composing = false;
var searchSuggestionFrame = 0, searchRenderedQuery = null;
var sharedSearchLauncher = document.querySelector('.v35-search-launcher'), pendingSharedSearch = null;
var cartBase = [], cartPending = [], cartUnloadGuard = false, planStructure = '', planQuantityDrafts = new Map();
var lastPlanCount = null, draftState = '', leadState = 'idle', submitting = false;
var motionByElement = new WeakMap(), activeMotions = new Set(), buttonConfirmations = new WeakMap();
var dialogReturn = new WeakMap(), dialogCloseIntent = new WeakMap(), dialogBackdropPress = new WeakMap();
var homeCopyTasks = new WeakMap();
var faqMotions = new Map();
var homeNavFrame = 0;
var homeDialogHistory = window.JXHomeDialogs ? window.JXHomeDialogs.create(restoreHomeDialog) : null;
function toast(message, options) {
  options = options || {};
  if (window.JXUI && window.JXUI.notify) return window.JXUI.notify(message, options);
  var host = $('toast'); if (!host) return;
  clearTimeout(toastTimer);
  var parent = document.querySelector('.v3-dialog[open]') || document.body;
  if (host.parentNode !== parent) parent.appendChild(host);
  host.textContent = message;
  host.dataset.tone = options.tone || 'info';
  var hasAction = options.actionLabel && typeof options.onAction === 'function';
  host.classList.toggle('has-action',!!hasAction);
  if (hasAction) {
    var action = document.createElement('button'); action.type = 'button'; action.textContent = options.actionLabel;
    action.onclick = function () { clearTimeout(toastTimer); host.classList.remove('is-visible'); options.onAction(); };
    host.appendChild(action);
  }
  host.classList.add('is-visible');
  function hide() {
    if (host.contains(document.activeElement)) { toastTimer = setTimeout(hide,1000); return; }
    host.classList.remove('is-visible');
  }
  toastTimer = setTimeout(hide,options.duration || (hasAction ? 8000 : 4200));
}
function animateState(element, keyframes, duration) {
  if (!element) return;
  var previous = motionByElement.get(element);
  if (previous && typeof getComputedStyle === 'function') {
    var current = getComputedStyle(element), start = Object.assign({},keyframes[0]);
    ['opacity','transform'].forEach(function(property){if(property in start)start[property]=current[property];});
    keyframes = [start].concat(keyframes.slice(1));
  }
  if (previous) previous.cancel();
  if (reduce.matches || dataConnection && dataConnection.saveData || document.hidden || !element.animate) return;
  try {
    var animation = element.animate(keyframes,{duration:duration || 180,easing:'cubic-bezier(.2,.75,.3,1)'});
    motionByElement.set(element,animation); activeMotions.add(animation);
    animation.onfinish = animation.oncancel = function () {
      activeMotions.delete(animation);
      if (motionByElement.get(element) === animation) motionByElement.delete(element);
    };
  } catch (_) {}
}
function revealState(element) {
  if (window.JXExperienceV3 && window.JXExperienceV3.animateIn) {
    var previous = element && motionByElement.get(element); if (previous) previous.cancel();
    return window.JXExperienceV3.animateIn(element,{duration:180,distance:5,stagger:0});
  }
  return animateState(element,[{opacity:.7,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],180);
}
function pulse(element) {
  if (reduce.matches || dataConnection && dataConnection.saveData || document.hidden) return;
  if (window.JXUI && window.JXUI.pulse) window.JXUI.pulse(element);
  else animateState(element,[{opacity:.6},{opacity:1}],200);
}
function pulsePlan() { document.querySelectorAll('[data-plan-count]').forEach(pulse); }
function confirmButton(button, label, saved) {
  if (!button) return;
  var previous = buttonConfirmations.get(button);
  if (previous) clearTimeout(previous.timer);
  var original = previous ? previous.original : button.textContent;
  button.textContent = label; button.dataset.confirmed = saved === false ? 'local' : 'true'; pulse(button);
  var timer = setTimeout(function () {
    if (button.isConnected) { button.textContent = original; delete button.dataset.confirmed; }
    buttonConfirmations.delete(button);
  },1600);
  buttonConfirmations.set(button,{original:original,timer:timer});
}
function setBusy(button, busy, label) {
  if (window.JXUI && window.JXUI.setBusy) { window.JXUI.setBusy(button,busy,label); return; }
  button.disabled = busy;
  if (busy) button.setAttribute('aria-busy','true'); else button.removeAttribute('aria-busy');
  if (label) button.textContent = label;
}
async function requestHome(url, options) {
  if (window.JXUI && window.JXUI.request) return window.JXUI.request(url,options);
  var init = Object.assign({},options), writing = !!init.method && !/^(GET|HEAD)$/i.test(init.method);
  if (navigator.onLine === false) { var offline = new Error('设备已离线，请连接网络后重试。'); offline.uncertain = false; throw offline; }
  var controller = typeof AbortController === 'function' ? new AbortController() : null, timer, timedOut = false;
  if (controller) init.signal = controller.signal;
  try {
    return await Promise.race([
      window.JXPublicMobile.mobileFetch(url,init).then(async function (response) {
        var bytes = [204,205,304].includes(response.status) ? null : await response.arrayBuffer();
        return new Response(bytes,{status:response.status,statusText:response.statusText,headers:response.headers});
      }),
      new Promise(function (_,reject) { timer = setTimeout(function () { timedOut = true; if (controller) controller.abort(); reject(new Error('timeout')); },writing ? 20000 : 12000); })
    ]);
  } catch (_) {
    var error = new Error(writing ? '暂未确认是否提交成功，请保留当前内容，避免连续重复提交。' : '暂时无法读取信息，请稍后重试。');
    error.uncertain = writing; error.timedOut = timedOut; throw error;
  } finally { clearTimeout(timer); }
}
function trackLeadFeedback(button) {
  var initial=document.activeElement,moved=false,stopped=false;
  var intents=['pointerdown','touchstart','wheel','input','change','keydown'];
  function stop(){
    if(stopped)return;stopped=true;
    intents.forEach(function(type){document.removeEventListener(type,intent,true);});
    document.removeEventListener('focusin',focus,true);document.removeEventListener('visibilitychange',visibility);
    ['pagehide','popstate','hashchange','blur'].forEach(function(type){window.removeEventListener(type,abandon);});
  }
  function abandon(){moved=true;stop();}
  function intent(event){if(event.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key))return;abandon();}
  function focus(event){if(event.target!==initial&&event.target!==button&&event.target!==document.body&&event.target!==document.documentElement)abandon();}
  function visibility(){if(document.hidden)abandon();}
  intents.forEach(function(type){document.addEventListener(type,intent,{capture:true,passive:true});});
  document.addEventListener('focusin',focus,true);document.addEventListener('visibilitychange',visibility);
  ['pagehide','popstate','hashchange','blur'].forEach(function(type){window.addEventListener(type,abandon);});
  return {stop:stop,current:function(){
    var active=document.activeElement;
    return !moved&&!document.hidden&&!document.querySelector('dialog[open]')&&(active===initial||active===button||active===document.body||active===document.documentElement);
  }};
}
function leadCartSnapshot(){
  return JSON.stringify(cart.map(function(line){return {id:line.id,qty:line.qty};}).sort(function(a,b){return a.id<b.id?-1:a.id>b.id?1:0;}));
}
function cancelActiveMotions() {
  activeMotions.forEach(function (animation) { animation.cancel(); });
  faqMotions.forEach(finishFAQMotion);
}
function motionPreferenceChanged() { if (reduce.matches || dataConnection && dataConnection.saveData || document.hidden) cancelActiveMotions(); }
if (reduce.addEventListener) reduce.addEventListener('change',motionPreferenceChanged); else if (reduce.addListener) reduce.addListener(motionPreferenceChanged);
if (dataConnection && dataConnection.addEventListener) dataConnection.addEventListener('change',motionPreferenceChanged);
document.addEventListener('visibilitychange',motionPreferenceChanged);
window.addEventListener('pagehide',cancelActiveMotions);
window.addEventListener('pagehide',cancelHomeNavigation);
window.addEventListener('pageshow',queueHomeNavigation);
document.addEventListener('visibilitychange',function(){if(document.hidden)cancelHomeNavigation();else queueHomeNavigation();});
function openDialog(dialog, trigger) {
  if (!dialog || dialog.open) return;
  if (dialog.id === 'planDialog') cancelHomeCopy($('copyPlan'));
  if (dialog.id === 'productDialog' && $('quickProductQty')) delete $('quickProductQty').dataset.composing;
  dialogReturn.set(dialog, trigger || document.activeElement);
  dialogCloseIntent.delete(dialog);
  dialogBackdropPress.delete(dialog);
  dialog.showModal();
  dialog.scrollTop=0;
  focusHomeDestination(dialog.querySelector('h2'));
  syncDialogState();
  if(homeDialogHistory)homeDialogHistory.open({id:dialog.id,product:dialog.dataset.productId});
}
function syncDialogState() {
  document.documentElement.classList.toggle('v3-dialog-open',!!document.querySelector('.v3-dialog[open]'));
  if($('menuOpen')&&$('mobileMenu'))$('menuOpen').setAttribute('aria-expanded',String($('mobileMenu').open));
  document.querySelectorAll('[data-open-plan]').forEach(function(button){button.setAttribute('aria-expanded',String($('planDialog').open));});
}
function closeDialog(dialog, options) {
  if (!dialog || !dialog.open) return;
  if (dialog.id === 'planDialog') cancelHomeCopy($('copyPlan'));
  dialogCloseIntent.set(dialog,!(options && options.restore === false));
  dialogBackdropPress.delete(dialog);
  dialog.close();
  syncDialogState();
  if(homeDialogHistory&&!(options&&options.history===false))homeDialogHistory.close(dialog.id);
}
function canFocusHome(element) {
  return !!(element && element.isConnected && !element.disabled && element.getClientRects().length && !element.closest('[hidden],[inert],dialog:not([open])'));
}
function focusHomeDestination(element) {
  if (!canFocusHome(element)) return;
  if (!element.matches('a[href],button,input,select,textarea,[tabindex]')) element.setAttribute('tabindex','-1');
  element.focus({preventScroll:true});
}
function finishDialogClose(dialog) {
  // A queued close event may belong to a dialog that has already opened again.
  if (dialog.open) return;
  if(homeDialogHistory&&!dialogCloseIntent.has(dialog))homeDialogHistory.close(dialog.id);
  if (dialog.id === 'planDialog') cancelHomeCopy($('copyPlan'));
  dialogBackdropPress.delete(dialog);
  syncDialogState();
  var restore = dialogCloseIntent.get(dialog) !== false;
  dialogCloseIntent.delete(dialog);
  if (!restore || document.querySelector('dialog[open]')) return;
  var back = dialogReturn.get(dialog), active = document.activeElement;
  // Respect a new destination selected after close(), including form fields.
  if (active && active !== document.body && active !== document.documentElement && active !== back && !dialog.contains(active)) return;
  if (!canFocusHome(back)) {
    var candidates = dialog.id === 'productDialog' ? [sharedSearchLauncher||$('searchInput')] : dialog.id === 'planDialog' ? Array.from(document.querySelectorAll('[data-open-plan]')) : [$('menuOpen')];
    back = candidates.find(canFocusHome) || document.querySelector('.v3-brand');
  }
  focusHomeDestination(back);
}
function navigateHomeSection(section, target) {
  function move(){
    document.querySelectorAll('.v3-dialog[open]').forEach(function(dialog){closeDialog(dialog,{restore:false,history:false});});
    focusHomeDestination(target || section && section.querySelector('h1,h2') || section);
    scrollTo(section);
  }
  if(homeDialogHistory&&section&&section.id){var url=new URL(location.href);url.hash=section.id;if(homeDialogHistory.navigate(url.href,move))return;}
  move();
}
function outsideHomeDialog(dialog, event) {
  var rect=dialog.getBoundingClientRect();
  return event.target===dialog&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom);
}
function beginHomeBackdrop(dialog, event) {
  dialogBackdropPress.delete(dialog);
  if(event.isPrimary!==false&&event.button===0&&outsideHomeDialog(dialog,event))dialogBackdropPress.set(dialog,{pointerId:event.pointerId});
}
function finishHomeBackdrop(dialog, event) {
  var press=dialogBackdropPress.get(dialog);dialogBackdropPress.delete(dialog);
  if(!press||event.detail===0||event.button>0||!outsideHomeDialog(dialog,event))return;
  if(typeof press.pointerId==='number'&&typeof event.pointerId==='number'&&event.pointerId>=0&&press.pointerId!==event.pointerId)return;
  closeDialog(dialog);
}
document.querySelectorAll('.v3-dialog').forEach(function (dialog) {
  dialog.addEventListener('pointerdown', function (event) { beginHomeBackdrop(dialog,event); });
  dialog.addEventListener('pointercancel', function () { dialogBackdropPress.delete(dialog); });
  dialog.addEventListener('click', function (event) { finishHomeBackdrop(dialog,event); });
  dialog.addEventListener('close', function () { finishDialogClose(dialog); });
});
if($('menuOpen')) $('menuOpen').addEventListener('click', function () {
  openDialog($('mobileMenu'), this);
  this.setAttribute('aria-expanded','true');
});
function handleMobileMenuClick(event) {
  if(event.defaultPrevented||event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!(event.target instanceof Element))return;
  var target=event.target.closest('a,[data-share-site]');
  if(!target||target.hasAttribute('download')||target.target&&target.target!=='_self')return;
  // Native links keep their history entry until navigation; in-page anchors
  // replace it in focusHomeAnchor, while returning from another page restores it.
  closeDialog($('mobileMenu'),{restore:false,history:!target.href});
}
$('mobileMenu').addEventListener('click',handleMobileMenuClick);
var desktopNavigation = window.matchMedia('(min-width:1025px)');
function syncNavigationLayout() {
  if (desktopNavigation.matches && $('mobileMenu').open) {
    closeDialog($('mobileMenu'),{restore:false});
    if (!document.querySelector('dialog[open]')) focusHomeDestination(document.querySelector('.v3-nav a'));
  } else if (!desktopNavigation.matches && homeDialogHistory && homeDialogHistory.restoreView && !document.querySelector('dialog[open]')) {
    homeDialogHistory.restoreView('mobileMenu');
  }
}
if (desktopNavigation.addEventListener) desktopNavigation.addEventListener('change',syncNavigationLayout);
else if (desktopNavigation.addListener) desktopNavigation.addListener(syncNavigationLayout);
function focusHomeAnchor(event) {
  if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
  var link = event.target.closest('a[href]');
  if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return;
  var url; try { url = new URL(link.href,location.href); } catch (_) { return; }
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
  var id; try { id = decodeURIComponent(url.hash.slice(1)); } catch (_) { return; }
  var section = $(id); if (!section) return;
  if(homeDialogHistory&&homeDialogHistory.navigate(url.href,function(){
    document.querySelectorAll('.v3-dialog[open]').forEach(function(dialog){closeDialog(dialog,{restore:false,history:false});});
    focusHomeDestination(section);scrollTo(section);
  })){event.preventDefault();return;}
  document.querySelectorAll('.v3-dialog[open]').forEach(function(dialog){closeDialog(dialog,{restore:false});});
  focusHomeDestination(section);
}
document.addEventListener('click',focusHomeAnchor);
function readHomeLocation(search) {
  var p = new URLSearchParams(search), value = p.get('stage');
  var nextStage = ['fit','open','run'].includes(value) ? value : 'all';
  return {stage:nextStage,expanded:p.get('view')==='all'||(nextStage!=='all'&&p.get('view')!=='compact'),query:(p.get('q')||'').trim().slice(0,100)};
}
function updateURL(push) {
  var url = new URL(location.href);
  if (stage === 'all') url.searchParams.delete('stage'); else url.searchParams.set('stage',stage);
  if (query && !document.body?.hasAttribute?.('data-standalone-request')) url.searchParams.set('q',query); else url.searchParams.delete('q');
  // The guide and request form are separate routes, including after reload.
  var currentView = url.searchParams.get('view');
  if (currentView === 'guide' || currentView === 'request') url.searchParams.set('view',currentView);
  else if (expanded && stage === 'all') url.searchParams.set('view','all');
  else if (!expanded && stage !== 'all') url.searchParams.set('view','compact');
  else url.searchParams.delete('view');
  var next = url.pathname + url.search + url.hash;
  if(homeDialogHistory&&homeDialogHistory.replacePendingNavigation&&homeDialogHistory.replacePendingNavigation(url.href))return;
  if (next !== location.pathname + location.search + location.hash) {
    // A confirmed search becomes a return destination. If an overlay is still
    // closing, let its controller consume that entry before recording the query.
    if(push&&homeDialogHistory&&homeDialogHistory.navigate(url.href,function(){}))return;
    history[push?'pushState':'replaceState'](history.state,'',next);
    if(homeDialogHistory)homeDialogHistory.locationChanged();
  }
}
function restoreHomeDialog(view) {
  var target=view&&$(view.id);
  document.querySelectorAll('.v3-dialog[open]').forEach(function(dialog){if(dialog!==target)closeDialog(dialog,{history:false});});
  if(!target)return;
  if(view.id==='mobileMenu'&&desktopNavigation.matches){
    if(target.open)closeDialog(target,{history:false});
    return;
  }
  if(target.open&&(view.id!=='productDialog'||target.dataset.productId===view.product))return;
  var back=dialogReturn.get(target);
  if(view.id==='productDialog'){
    if(productMap.has(view.product)){
      if(target.dataset.productId===view.product)openDialog(target,back||sharedSearchLauncher||$('searchInput'));
      else quickProduct(view.product,back||sharedSearchLauncher||$('searchInput'));
    }
  }else{
    if(view.id==='planDialog')renderPlan();
    openDialog(target,back||(view.id==='mobileMenu'?$('menuOpen'):document.querySelector('[data-open-plan]')));
  }
}
function restoreHomeLocation() {
  var next=readHomeLocation(location.search), categoriesChanged=next.stage!==stage||next.expanded!==expanded, searchChanged=next.query!==query;
  var focusedResults=searchChanged && $('searchResultsSection').contains(document.activeElement);
  stage=next.stage;expanded=next.expanded;query=next.query;
  // Hash traversal must not rebuild unchanged lists or erase unfinished input.
  if(categoriesChanged)renderCategories(false);
  if(searchChanged){renderSearch(false,true);if(focusedResults&&!sharedSearchLauncher)focusHomeDestination(query?$('searchResultTitle'):$('searchInput'));}
}
function categoryCard(c) {
  var href = c.url || '/hotel?category=' + encodeURIComponent(c.name) + '#lead';
  var selected = picked.has(c.name);
  return '<article class="v3-category-card'+(c.extra?' v3-category-compact':'')+'" data-category-card="'+esc(c.slug)+'">' +
    '<a href="'+esc(href)+'" class="v3-category-link"'+(c.url.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':'')+(!c.url?' data-category-request="'+esc(c.name)+'"':'')+'>' +
    (c.image ? '<div class="v3-category-image"><img src="'+esc(c.image)+'" width="480" height="320" alt="" loading="lazy" decoding="async">'+(c.member?'<span>查看供应商</span>':'')+'</div>' : '<span class="v3-category-symbol" aria-hidden="true">＋</span>') +
    '<div class="v3-category-copy"><h3>'+esc(c.name)+'</h3><p>'+esc(c.member||'登记具体采购需求')+'</p></div></a>' +
    '<button type="button" data-plan-category="'+esc(c.name)+'" aria-pressed="'+selected+'" aria-label="'+esc((selected?'从采购清单移除':'将')+c.name+(selected?'':'加入采购清单'))+'">'+(selected?'已加入 ✓':'加入清单')+'</button></article>';
}
function renderCategories(animate) {
  if(!$('categoryGrid'))return;
  var list = categories.filter(function (c) { return stage === 'all' || c.stage === stage; });
  var grid=$('categoryGrid'), rebuilt=categoryRenderedStage!==stage, wasExpanded=grid.classList.contains('is-expanded');
  var active=document.activeElement, wasFocused=grid.contains(active), previousCard=wasFocused&&active.closest('[data-category-card]');
  var previousSlug=previousCard&&previousCard.dataset.categoryCard, previousButton=wasFocused&&active.matches('button');
  if(rebuilt){grid.innerHTML=list.map(categoryCard).join('');categoryRenderedStage=stage;}
  grid.classList.toggle('is-expanded',expanded);
  $('expandCategories').hidden = list.length <= 8;
  $('expandCategories').textContent = expanded ? '收起品类' : '查看全部 '+list.length+' 个品类';
  $('expandCategories').setAttribute('aria-expanded',String(expanded));
  var stageName = {all:'全部品类',fit:'筹建装修',open:'开业筹备',run:'日常运营'}[stage];
  $('categorySummary').textContent = stageName+' · 显示 '+(expanded ? list.length : Math.min(8,list.length))+' / '+list.length+' 个品类';
  document.querySelectorAll('[data-stage]').forEach(function (button) {
    var active = button.dataset.stage === stage;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  document.querySelectorAll('[data-stage-pick]').forEach(function (button) { button.setAttribute('aria-pressed',String(button.dataset.stagePick === stage)); });
  if(wasFocused&&(rebuilt||!canFocusHome(active))){
    var card=Array.from(grid.querySelectorAll('[data-category-card]')).find(function(item){return item.dataset.categoryCard===previousSlug;});
    var replacement=card&&card.querySelector(previousButton?'button':'a');
    focusHomeDestination(canFocusHome(replacement)?replacement:document.querySelector('[data-stage="'+stage+'"]')||$('categoryTitle'));
  }
  if (animate) {
    if(rebuilt&&window.JXExperienceV3&&window.JXExperienceV3.animateIn){
      // Let the first rows settle in individually; keep a restored keyboard
      // target still, and never animate cards hidden by the compact view.
      var entering=Array.from(grid.children).slice(0,expanded?12:8).filter(function(card){return !card.contains(document.activeElement);});
      window.JXExperienceV3.animateIn(entering,{duration:300,distance:10,stagger:24});
    }
    else if(!rebuilt&&!wasExpanded&&expanded&&window.JXExperienceV3&&window.JXExperienceV3.animateIn)window.JXExperienceV3.animateIn(Array.from(grid.children).slice(8,20),{duration:220,distance:6,stagger:15});
    else revealState(grid);
  }
}
function chooseStage(next, shouldScroll) {
  if (!['all','fit','open','run'].includes(next)) return;
  var changed = stage !== next || expanded !== (next !== 'all');
  stage = next; expanded = next !== 'all';
  if (changed) { renderCategories(true); updateURL(); }
  if (shouldScroll) navigateHomeSection($('stages'));
}
function toggleCategoryExpansion() {
  expanded=!expanded;renderCategories(true);updateURL();
  var firstNew=expanded&&$('categoryGrid').children[8];
  if(firstNew){focusHomeDestination(firstNew.querySelector('a'));scrollTo(firstNew);}
  else {focusHomeDestination($('categoryTitle'));scrollTo($('stages'));}
}
if($('expandCategories')) $('expandCategories').addEventListener('click',function (e) {e.preventDefault();toggleCategoryExpansion();});
if($('expandCategories')) $('expandCategories').addEventListener('keydown',function (e) { if (e.key === ' ') { e.preventDefault(); this.click(); } });
function normalize(s) { return String(s || '').toLowerCase().replace(/[\s·/—_-]+/g,''); }
function searchHaystack(text) {
  var parts=Array.isArray(text)?text:[text];
  text=parts.join(' ');
  var aliases = '';
  if (/布草|床品/.test(text)) aliases += ' 酒店布草 床单被套枕套';
  if (/投影|影音/.test(text)) aliases += ' 影音房 投影仪 臻影';
  if (/智能|弱电/.test(text)) aliases += ' 智能化';
  if (/热水|节能/.test(text)) aliases += ' 节能热水';
  if (/装修/.test(text)) aliases += ' 装修工程';
  return normalize(parts.concat(aliases).map(function(part){return typeof window!=='undefined'&&window.JXI18n ? window.JXI18n.searchText(part) : part;}).join(' '));
}
var searchIndex = []
  .concat(categories.map(function (c) { return {kind:'品类',name:c.name,description:c.member||'可登记采购需求',href:c.url||'/hotel?category='+encodeURIComponent(c.name)+'#lead',image:c.image,category:!c.url?c.name:'',hay:searchHaystack([c.name,c.member,c.keywords])}; }))
  .concat(products.map(function (p) { return {kind:'产品',name:p.name,description:p.spec,href:'/mall?product='+encodeURIComponent(p.id),image:p.image,product:p.id,hay:searchHaystack([p.name,p.spec,p.kw,p.supplierMember])}; }))
  .concat(suppliers.map(function (s) { return {kind:'供应商',name:s.name,description:s.title,href:s.url,image:s.image,hay:searchHaystack([s.name,s.title])}; }));
function searchItems(q) {
  var terms = String(q).trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return [];
  return searchIndex.filter(function (item) { return terms.every(function (term) { return item.hay.includes(term); }); })
    .sort(function (a,b) { return Number(normalize(b.name).includes(normalize(q))) - Number(normalize(a.name).includes(normalize(q))); });
}
function resultLink(item, isSuggestion, i) {
  return '<a class="'+(isSuggestion?'v3-suggestion':'v3-search-result')+'" href="'+esc(item.href)+'"'+(item.product?' data-quick-product="'+esc(item.product)+'"':'')+(item.category?' data-category-request="'+esc(item.category)+'"':'')+(item.href.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':'')+(isSuggestion?' id="searchSuggestion'+i+'" role="option" aria-selected="false" tabindex="-1"':'')+'>' +
    (isSuggestion?'':item.image?'<img src="'+esc(item.image)+'" alt="" width="120" height="100" loading="lazy">':'<span class="v3-result-icon" aria-hidden="true">＋</span>')+
    '<span><small>'+esc(item.kind)+'</small><strong>'+esc(item.name)+'</strong>'+(!isSuggestion?'<em>'+esc(item.description)+'</em>':'')+'</span><b aria-hidden="true">↗</b></a>';
}
function searchNotice(message, fromSuggestions, originalQuery) {
  clearTimeout(searchAnnounceTimer);
  searchAnnounceSuggestions = !!fromSuggestions;
  searchAnnounceTimer = setTimeout(function () {
    var feedback=$('searchFeedback');
    feedback.textContent='';
    if(typeof originalQuery!=='string'){feedback.textContent=message;return;}
    var label=document.createElement('span'),queryText=document.createElement('span');
    label.textContent=message;
    queryText.setAttribute('translate','no');queryText.textContent='“'+originalQuery+'”';
    feedback.appendChild(label);
    feedback.appendChild(document.createTextNode(message==='没有找到相关资料：'?' ':' · '));
    feedback.appendChild(queryText);
  },160);
}
function cancelSearchSuggestionLayout() {
  if(searchSuggestionFrame)cancelAnimationFrame(searchSuggestionFrame);
  searchSuggestionFrame=0;
}
function positionSearchSuggestions() {
  searchSuggestionFrame=0;
  var list=$('searchSuggestions');if(list.hidden||document.hidden)return;
  var anchor=list.parentElement||$('searchForm'),viewport=window.visualViewport;
  var height=viewport&&viewport.height||window.innerHeight||document.documentElement.clientHeight;
  if(!height||!anchor)return;
  var rect=anchor.getBoundingClientRect(),top=viewport&&viewport.offsetTop||0,bottom=top+height;
  var header=document.querySelector('.v3-header'),dock=document.querySelector('.v3-mobile-dock');
  if(header){var headerRect=header.getBoundingClientRect();if(headerRect.height>0&&headerRect.bottom>top&&headerRect.top<bottom)top=Math.max(top,headerRect.bottom);}
  if(dock){var dockRect=dock.getBoundingClientRect();if(dockRect.height>0&&dockRect.top<bottom&&dockRect.bottom>top)bottom=Math.min(bottom,dockRect.top);}
  var below=Math.max(0,bottom-8-rect.bottom-10),above=Math.max(0,rect.top-10-top-8);
  var side=below<180&&above>below+32?'above':'below';
  var room=Math.floor(Math.min(370,side==='above'?above:below))+'px';
  if(list.getAttribute('data-suggestions-side')!==side)list.setAttribute('data-suggestions-side',side);
  if(list.style.getPropertyValue('--v3-suggestions-room')!==room)list.style.setProperty('--v3-suggestions-room',room);
}
function queueSearchSuggestions() {
  if(!$('searchSuggestions').hidden&&!document.hidden&&!searchSuggestionFrame)searchSuggestionFrame=requestAnimationFrame(positionSearchSuggestions);
}
function hideSuggestions() {
  cancelSearchSuggestionLayout();
  if (searchAnnounceSuggestions) {
    clearTimeout(searchAnnounceTimer); searchAnnounceTimer = null; searchAnnounceSuggestions = false;
    $('searchFeedback').textContent = '';
  }
  $('searchSuggestions').hidden = true;
  $('searchSuggestions').removeAttribute('data-suggestions-side');
  $('searchSuggestions').style.removeProperty('--v3-suggestions-room');
  $('searchInput').setAttribute('aria-expanded','false');
  $('searchInput').removeAttribute('aria-activedescendant');
  suggestionIndex = -1;
}
function selectSuggestion(index) {
  var list = $('searchSuggestions'), options = Array.from(list.querySelectorAll('[role="option"]'));
  if (!options.length) return;
  suggestionIndex = (index + options.length) % options.length;
  options.forEach(function (option,i) { option.setAttribute('aria-selected',String(i === suggestionIndex)); });
  $('searchInput').setAttribute('aria-activedescendant',options[suggestionIndex].id);
  // Only the suggestion list moves; the input and page retain their position.
  var selected = options[suggestionIndex], optionRect = selected.getBoundingClientRect(), listRect = list.getBoundingClientRect();
  var top = listRect.top + list.clientTop, bottom = top + list.clientHeight;
  if (optionRect.top < top) list.scrollTop += optionRect.top-top;
  else if (optionRect.bottom > bottom) list.scrollTop += optionRect.bottom-bottom;
}
function renderSuggestions(event) {
  if (composing || event && event.isComposing) return;
  var value = $('searchInput').value.trim().slice(0,100);
  $('searchClear').hidden = !value;
  if (!value) { hideSuggestions(); if (query) commitSearch('',false); return; }
  // Native search/composition events may arrive after submission moved focus
  // to the results. Only active editing can reopen the suggestion surface.
  if(document.activeElement!==$('searchInput')){hideSuggestions();return;}
  var all = searchItems(value), matches = all.slice(0,6), wasHidden = $('searchSuggestions').hidden;
  $('searchSuggestions').innerHTML = matches.length ?
    '<p class="v3-suggestion-caption" role="presentation">'+all.length+' 个相关结果 · 先看这 '+matches.length+' 项</p>'+matches.map(function (item,i) { return resultLink(item,true,i); }).join('')+
    '<button type="button" class="v3-suggestion-all" id="searchSuggestionAll" role="option" aria-selected="false" tabindex="-1" data-search-all>查看全部 '+all.length+' 个结果</button>' :
    '<p class="v3-suggestion-empty" role="presentation">没有找到相关资料： <b translate="no">“'+esc(value)+'”</b><span>可换一个关键词，或直接登记需求。</span></p><button type="button" class="v3-suggestion-all" id="searchSuggestionLead" role="option" aria-selected="false" tabindex="-1" data-search-to-lead>登记采购需求</button><button type="button" class="v3-suggestion-all" id="searchSuggestionClear" role="option" aria-selected="false" tabindex="-1" data-clear-search>清除关键词</button>';
  $('searchSuggestions').hidden = false;
  $('searchSuggestions').scrollTop = 0;
  $('searchInput').setAttribute('aria-expanded','true');
  $('searchInput').removeAttribute('aria-activedescendant');
  suggestionIndex = -1;
  queueSearchSuggestions();
  if (wasHidden) animateState($('searchSuggestions'),[{opacity:.7},{opacity:1}],140);
  searchNotice(matches.length ? '找到 '+all.length+' 个结果。可用上下方向键选择建议，按回车打开。' : '没有找到相关结果。可以清除关键词或登记采购需求。',true);
}
function flushSharedSearch() {
  if(pendingSharedSearch===null||document.hidden||document.prerendering||!window.JXProcurementV35)return;
  var requested=pendingSharedSearch;pendingSharedSearch=null;
  window.JXProcurementV35.openSearch(requested,{stage:stage});
}
function requestSharedSearch(value) {pendingSharedSearch=String(value||'').slice(0,100);flushSharedSearch();}
function syncSharedSearch(event){
  if(!sharedSearchLauncher)return;var detail=event.detail||{};
  if(detail.action==='ready'){flushSharedSearch();return;}
  if(detail.action!=='change')return;
  pendingSharedSearch=null;query=String(detail.query||'').trim().slice(0,100);searchRenderedQuery=query;
  $('searchInput').value=query;$('searchClear').hidden=!query;$('searchResultsSection').hidden=true;
  updateURL(false);
}
document.addEventListener('jx:procurement-search',syncSharedSearch);
document.addEventListener('visibilitychange',function(){if(!document.hidden)flushSharedSearch();});
document.addEventListener('prerenderingchange',flushSharedSearch);
function renderSearch(scroll, skipURL, push) {
  hideSuggestions();
  var changed=searchRenderedQuery!==query;
  $('searchInput').value = query; $('searchClear').hidden = !query;
  if(sharedSearchLauncher){
    $('searchResultsSection').hidden=true;$('searchResults').textContent='';$('searchResultCount').textContent='';$('searchFeedback').textContent='';
    searchRenderedQuery=query;if(!skipURL)updateURL(push);
    var sharedDialog=$('procurementDialogV35');
    if(scroll||changed&&(query||sharedDialog&&sharedDialog.open&&sharedDialog.dataset.mode==='search'))requestSharedSearch(query);
    return;
  }
  $('searchResultsSection').hidden = !query;
  if (query) {
    var matches = searchItems(query);
    if(changed){
      $('searchResultTitle').setAttribute('translate','no');
      $('searchResultTitle').textContent = '“'+query+'”';
      $('searchResultCount').textContent = matches.length ? '找到 '+matches.length+' 个相关结果' : '没有匹配的品类、产品或供应商。';
      $('searchResults').innerHTML = matches.length ? matches.map(function (item,i) { return resultLink(item,false,i); }).join('') :
        '<div class="v3-empty"><h3>暂时没有找到相关资料</h3><p>试试更短的品类名，或把具体需求告诉我们。</p><div class="v3-empty-actions"><button class="v3-button" type="button" data-search-to-lead>登记采购需求</button><button class="v3-text-button" type="button" data-clear-search>换一个关键词</button></div></div>';
    }
    searchNotice(matches.length ? '找到 '+matches.length+' 个相关结果' : '没有找到相关资料：',false,query);
    if (scroll) {
      $('searchResultTitle').focus({preventScroll:true});scrollTo($('searchResultsSection'));
      if(changed){
        var entering=Array.from($('searchResults').children).slice(0,6).filter(function(card){return !card.contains(document.activeElement);});
        if(window.JXExperienceV3&&window.JXExperienceV3.animateIn)window.JXExperienceV3.animateIn(entering,{duration:240,distance:6,stagger:16});
        else animateState($('searchResults'),[{opacity:.7},{opacity:1}],160);
      }
    }
  } else {
    clearTimeout(searchAnnounceTimer);searchAnnounceTimer=null;searchAnnounceSuggestions=false;
    $('searchResults').textContent = ''; $('searchResultCount').textContent = ''; $('searchFeedback').textContent = '';
  }
  searchRenderedQuery=query;
  if(!skipURL)updateURL(push);
}
function commitSearch(value,scroll) { var next=String(value).trim().slice(0,100),changed=next!==query;query=next;renderSearch(scroll,false,!!scroll&&changed); }
function clearSearch() {if(sharedSearchLauncher){commitSearch('',true);return;}commitSearch('',false); $('searchInput').focus({preventScroll:true}); searchNotice('已清除搜索，可以输入新的关键词。'); }
$('searchInput').addEventListener('input',renderSuggestions);
$('searchInput').addEventListener('compositionstart',function () { composing = true; hideSuggestions(); });
$('searchInput').addEventListener('compositionend',function () { composing = false; renderSuggestions(); });
$('searchInput').addEventListener('search',renderSuggestions);
$('searchInput').addEventListener('focus',function () { if (this.value.trim()) renderSuggestions(); });
$('searchInput').addEventListener('keydown',function (e) {
  if (e.isComposing || composing || e.keyCode === 229) return;
  if (e.key === 'Escape') { if (!$('searchSuggestions').hidden) { e.preventDefault(); hideSuggestions(); searchNotice('已收起搜索建议。'); } return; }
  if (e.key === 'Tab') { hideSuggestions(); return; }
  if (e.key === 'Enter' && suggestionIndex >= 0 && !$('searchSuggestions').hidden) {
    var selected = $('searchSuggestions').querySelector('[aria-selected="true"]');
    if (selected) { e.preventDefault(); selected.click(); } return;
  }
  if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
  if (e.key === 'Home' || e.key === 'End') { if (suggestionIndex < 0 || $('searchSuggestions').hidden) return; }
  if ($('searchSuggestions').hidden && this.value.trim()) renderSuggestions();
  if ($('searchSuggestions').hidden) return;
  e.preventDefault();
  var length = $('searchSuggestions').querySelectorAll('[role="option"]').length;
  selectSuggestion(e.key === 'Home' ? 0 : e.key === 'End' ? length-1 : suggestionIndex < 0 ? (e.key === 'ArrowDown' ? 0 : length-1) : suggestionIndex + (e.key === 'ArrowDown' ? 1 : -1));
});
$('searchSuggestions').addEventListener('keydown',function (e) {
  if (e.key === 'Escape') { hideSuggestions(); $('searchInput').focus({preventScroll:true}); hideSuggestions(); return; }
  if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  var links = Array.from(this.querySelectorAll('[role="option"]'));
  var i = links.indexOf(document.activeElement), next = i + (e.key === 'ArrowDown'?1:-1);
  if (next < 0) { $('searchInput').focus({preventScroll:true}); return; }
  links[next % links.length].focus();
});
$('searchForm').addEventListener('submit',function (e) { e.preventDefault(); if (!composing) commitSearch($('searchInput').value,true); });
$('searchClear').addEventListener('click',clearSearch);
$('resetSearch').addEventListener('click',function () { clearSearch(); if(!sharedSearchLauncher)scrollTo($('searchForm')); });
document.addEventListener('focusin',function (e) { if (!e.target.closest('.v3-search-wrap')) hideSuggestions(); });
window.addEventListener('resize',queueSearchSuggestions,{passive:true});
window.addEventListener('scroll',queueSearchSuggestions,{passive:true});
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',queueSearchSuggestions,{passive:true});
  window.visualViewport.addEventListener('scroll',queueSearchSuggestions,{passive:true});
}
window.addEventListener('pagehide',hideSuggestions);
document.addEventListener('visibilitychange',function(){if(document.hidden)hideSuggestions();});
function readCart() {
  var raw;try{raw=localStorage.getItem(cartKey)||'[]';}catch(_){return null;}
  try {
    var saved = JSON.parse(raw), found = new Map();
    if (Array.isArray(saved)) saved.forEach(function (line) {
      var p = productMap.get(line && line.id), raw = Number(line && line.qty);
      if (p && Number.isFinite(raw) && raw > 0) found.set(p.id,{id:p.id,qty:Math.min(9999,Math.max(p.minQty||1,Math.floor(raw)))});
    });
    return Array.from(found.values());
  } catch (_) { return []; }
}
function applyCartOperations(base, operations) {
  var rows = new Map(base.map(function(line){return [line.id,{id:line.id,qty:line.qty}];}));
  operations.forEach(function(op){
    var p=productMap.get(op.id),line=rows.get(op.id);if(!p)return;
    if(op.type==='remove'){rows.delete(op.id);return;}
    if(op.type==='restore'){
      if(!line)rows.set(op.id,{id:op.id,qty:Math.min(9999,Math.max(p.minQty||1,Math.floor(op.qty)))});
      return;
    }
    if(op.type!=='add'&&!line)return;
    var qty=op.type==='add'?(line?line.qty:0)+op.qty:op.type==='step'?line.qty+op.qty:op.qty;
    rows.set(op.id,{id:op.id,qty:Math.min(9999,Math.max(p.minQty||1,Math.floor(qty)))});
  });
  return Array.from(rows.values());
}
function loadCart() {
  var latest=readCart();if(latest!==null)cartBase=latest;
  cart=applyCartOperations(cartBase,cartPending);
  return latest!==null;
}
function beforeCartUnload(e){if(cartPending.length){e.preventDefault();e.returnValue='';}}
function updateCartGuard(){
  if(cartPending.length&&!cartUnloadGuard){window.addEventListener('beforeunload',beforeCartUnload);cartUnloadGuard=true;}
  else if(!cartPending.length&&cartUnloadGuard){window.removeEventListener('beforeunload',beforeCartUnload);cartUnloadGuard=false;}
}
function saveCart(operation) {
  var readable=loadCart();
  if(operation){cartPending.push.apply(cartPending,Array.isArray(operation)?operation:[operation]);cart=applyCartOperations(cartBase,cartPending);}
  if(!cartPending.length)return true;
  if(JSON.stringify(cart)===JSON.stringify(cartBase)){cartPending=[];updateCartGuard();return true;}
  try {
    if(!readable)throw new Error('storage');
    localStorage.setItem(cartKey,JSON.stringify(cart));
    cartBase=cart.map(function(line){return {id:line.id,qty:line.qty};});cartPending=[];updateCartGuard();return true;
  } catch (_) {updateCartGuard();return false;}
}
function cartStorageMessage(){return '采购清单暂未保存到浏览器。请先在本页提交需求或复制清单，恢复保存后再进入商城。';}
function productUnit(product){
  if(product&&product.unit)return product.unit;
  try{
    var draft=JSON.parse(localStorage.getItem('jx_procurement_rfq_v35')||'null');
    var planned=draft&&Array.isArray(draft.rows)&&draft.rows.find(function(row){
      return row&&product&&row.product===product.id&&['件','套','台','间','条','项'].includes(row.unit);
    });
    if(planned)return planned.unit;
  }catch(_){}
  return '件';
}
function cartWarning(){return cartPending.length?'<p class="v3-form-message error" role="status">'+cartStorageMessage()+' <button type="button" class="v3-text-button" data-retry-cart>重新保存</button></p>':'';}
function canLeaveWithCart(){
  if(!cartPending.length)return true;
  var saved=saveCart();updatePlan();
  if(!saved)toast(cartStorageMessage());
  return saved;
}
function addProduct(id, amount, button) {
  var p = productMap.get(id); if (!p) return;
  loadCart();
  var before = cart.find(function (line) { return line.id === id; });
  var previousQuantity = before ? before.qty : 0;
  var qty = Math.min(9999,Math.max(p.minQty||1,Math.floor(Number(amount)||1)));
  var saved=saveCart({type:'add',id:id,qty:qty});
  var current = cart.find(function (line) { return line.id === id; }), added = current ? current.qty - previousQuantity : 0;
  updatePlan();
  confirmButton(button,added > 0 ? (saved ? '已加入 +' : '本页已加入 +')+added : '已达数量上限',saved);
  toast(saved ? added > 0 ? '已加入清单：'+p.name+'，共 '+current.qty+' '+productUnit(p)+'。' : '这款商品已达到数量上限。' : cartStorageMessage(),{tone:saved?'success':'error',source:button});
  if (added > 0) pulsePlan();
}
function removeProduct(id, trigger) {
  loadCart();
  var line = cart.find(function (item) { return item.id === id; });
  if (!line) { updatePlan(); toast('这款商品已不在采购清单中。'); return; }
  var removed = {id:id,qty:line.qty}, done = false, product = productMap.get(id);
  planQuantityDrafts.delete(id);
  var saved = saveCart({type:'remove',id:id}); updatePlan();
  toast('已移除 '+product.name+(saved ? '。' : '，当前修改仅保留在本页。'),{
    tone:saved?'info':'error',actionLabel:'撤销',duration:8000,source:document.activeElement || trigger,
    onAction:function () {
      if (done) return; done = true;
      loadCart();
      var alreadyPresent = cart.some(function (item) { return item.id === removed.id; });
      var restored = saveCart({type:'restore',id:removed.id,qty:removed.qty}); updatePlan();
      toast(restored ? alreadyPresent ? '这款商品已有新的数量，已保留当前清单。' : '已恢复 '+product.name+'。' : '商品已恢复到本页。'+cartStorageMessage(),{tone:restored?'success':'error'});
      if (!alreadyPresent) pulsePlan();
    }
  });
}
function draftValues() {
  return {company:$('lfHotel').value,name:$('lfName').value,phone:$('lfPhone').value,note:$('lfNote').value,city:$('lfCity').value,stage:$('lfStage').value,categories:Array.from(picked)};
}
function hasDraftValues(draft) { return draft.categories.length > 0 || ['company','name','phone','note','city','stage'].some(function (key) { return draft[key].trim(); }); }
function setDraftStatus(state, message) {
  if (draftState === state) return;
  draftState = state;
  $('draftStatus').textContent = message || ''; $('draftStatus').hidden = !message;
  $('draftStatus').classList.toggle('is-unavailable',state === 'unavailable');
}
function draftCategoryNames(draft) {return Array.from(new Set((draft&&Array.isArray(draft.categories)?draft.categories:[]).slice(0,60).filter(function(name){return typeof name==='string'&&name.trim()&&name.trim().length<=40;}).map(function(name){return name.trim();})));}
function syncExternalCategories() {
  var latest;try{latest=draftCategoryNames(JSON.parse(sessionStorage.getItem(draftKey)||'null'));}catch(_){return false;}
  if(JSON.stringify(latest)===JSON.stringify(pickedStorageBase))return false;
  var before=new Set(pickedStorageBase),removed=new Set(pickedStorageBase.filter(function(name){return !picked.has(name);}));
  var added=Array.from(picked).filter(function(name){return !before.has(name);});
  var next=Array.from(new Set(latest.filter(function(name){return !removed.has(name);}).concat(added)));
  pickedStorageBase=latest;
  if(JSON.stringify(next)===JSON.stringify(Array.from(picked)))return false;
  picked=new Set(next);renderLeadCats();syncSelections();updatePlan();return true;
}
function saveDraft() {
  if (leadState === 'success' && !submitting) {
    cancelHomeCopy($('copyLeadReceipt'));
    leadState = 'idle'; $('leadForm').dataset.state = 'idle';
    $('leadMsg').textContent = ''; $('leadMsg').className = 'v3-form-message'; $('leadReceipt').hidden = true;
    $('leadSubmit').textContent = '提交采购需求';
  }
  syncExternalCategories();var draft = draftValues();
  try {
    if (hasDraftValues(draft)) {
      sessionStorage.setItem(draftKey,JSON.stringify(draft));
      setDraftStatus('saved','已在本标签页暂存，刷新后可继续填写。');
    } else {
      sessionStorage.removeItem(draftKey); setDraftStatus('empty','');
    }
    pickedStorageBase=draft.categories.slice();return true;
  } catch (_) { setDraftStatus('unavailable','浏览器暂时无法保存草稿，请保留本页。'); return false; }
}
// Only a matching, fresh ticket from this tab can supply a free-text search.
function takeSearchEnquiry() {
  var token=params.get('need');
  if(!token || !/^(?:s48-[a-f0-9]{24}|unavailable)$/.test(token))return null;
  try {
    var url=new URL(location.href);
    url.searchParams.delete('need');
    if(!url.searchParams.has('view'))url.searchParams.set('view','request');
    history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }catch(_){}
  try {
    var key='jx-search-handoff-v48', item=JSON.parse(sessionStorage.getItem(key)||'null');
    if(!item || item.token!==token || token==='unavailable')return '';
    sessionStorage.removeItem(key);
    return Number.isFinite(item.expires) && item.expires>=Date.now() && typeof item.term==='string' ? item.term.trim().slice(0,100) : '';
  } catch(_) {return '';}
}
function loadDraft() {
  var restored = false;
  try {
    var draft = JSON.parse(sessionStorage.getItem(draftKey)||'null');
    pickedStorageBase=draftCategoryNames(draft);
    if (draft && typeof draft === 'object' && !Array.isArray(draft)) {
      [['lfHotel','company',80],['lfName','name',40],['lfPhone','phone',22],['lfNote','note',1500],['lfCity','city',40],['lfStage','stage',20]].forEach(function (entry) {
        var control=$(entry[0]);
        // Browser autofill and real edits may arrive before deferred scripts.
        if(control.hasAttribute?.('data-edited-early')||control.value!=='')return;
        if (typeof draft[entry[1]] === 'string') { control.value = draft[entry[1]].slice(0,entry[2]); if (control.value.trim()) restored = true; }
      });
      if (Array.isArray(draft.categories)) draft.categories.slice(0,60).forEach(function (name) {
        if (typeof name === 'string' && name.trim().length<=40 && name.trim()) { picked.add(name.trim()); restored = true; }
      });
    }
    if (restored) setDraftStatus('restored','已恢复本标签页上次填写的草稿，内容尚未提交。');
  } catch (_) { setDraftStatus('unavailable','浏览器暂时无法读取草稿。可以继续填写，请保留本页。'); }
  var before=JSON.stringify(draftValues()), english=window.JXI18n?.language==='en';
  var messages=[], field=$('lfNote'), locationField=$('lfCity');
  function includeLine(line, known) {
    if(!line || known.some(function(value){return value && field.value.includes(value);}))return;
    // Keep the generated RFQ tail intact for the next list-to-form transfer.
    var combined=line+(field.value?'\n'+field.value:'');
    if(combined.length<=1500)field.value=combined;
    else messages.push(english?'No room in the notes. Please add this separately: '+line:'备注空间不足，请精简后补充「'+line+'」。');
  }
  var vendor=params.get('vendor');
  if(vendor){
    try {
      var profiles=JSON.parse($('referenceContractsV32').textContent);
      var supplier=profiles.suppliers.concat(profiles.supplementalSuppliers||[]).find(function(s){return s.id===vendor;});
      if(supplier){
        var label=english && supplier.brand?.en || supplier.name;
        includeLine((english?'Supplier: ':'意向供应商　')+label,[supplier.name,supplier.brand?.en]);
      }
    } catch(_){}
  }
  var city = params.get('projectCity'), alternate='';
  if(city && ['南昌市','九江市','景德镇市','上饶市','鹰潭市','抚州市','宜春市','新余市','萍乡市','吉安市','赣州市'].includes(city)){
    if(!locationField.value.trim())locationField.value=city;
    else if(locationField.value.trim()!==city){
      alternate=city;
      messages.push(english?'Your saved project location was kept.':'已保留草稿中的项目所在地。');
    }
  }
  var term=takeSearchEnquiry();
  if(term)includeLine((english?'Looking for: ':'采购内容：')+term,[term]);
  else if(term==='')messages.push(english?'The search could not be restored. Enter it in the notes.':'未能恢复搜索内容，请在具体需求中填写。');
  var fromURL = (params.get('category')||'').trim().slice(0,40);
  if (fromURL) picked.add(fromURL);
  if (params.get('quoteMode') === 'project' && !field.value) field.value = ['计划数量：','需要的配置：','预计到货时间：'].map(tr).join('\n');
  var qp = productMap.get(params.get('quoteProduct'));
  if(qp)includeLine(tr(qp.name),[qp.name,window.JXI18n ? window.JXI18n.toEnglish(qp.name) : qp.name]);
  if(before!==JSON.stringify(draftValues()) && !saveDraft())messages.push(english?'This tab cannot save the draft. Keep it open.':'草稿暂时无法保存，请保留本页。');
  if(messages.length)setDraftStatus('handoff',messages.join(' '));
  if(alternate){
    var switchCity=document.createElement('button');
    switchCity.type='button';switchCity.className='v3-button v3-button-outline';
    switchCity.textContent=(english?'Use ':'改用')+tr(alternate);
    switchCity.addEventListener('click',function(){
      locationField.value=alternate;
      saveDraft();
      locationField.focus();
    });
    $('draftStatus').append(' ',switchCity);
  }
}
var preferred = ['linen','wash','kitchen','deco','furniture','smart','energy','projection'].map(function (id) { return categories.find(function (c) { return c.slug === id; }); }).filter(Boolean).map(function(c){return c.name;});
while (preferred.length<8 && preferred.length<categories.length) {
  var next = categories.find(function (c) { return !preferred.includes(c.name); }); if (!next) break; preferred.push(next.name);
}
function renderLeadCats() {
  var list=$('leadCats'),active=document.activeElement,focusedName=list.contains(active)?active.dataset.leadCat:null;
  var names = Array.from(new Set((leadExpanded?categories.map(function(c){return c.name;}):preferred).concat(Array.from(picked))));
  var buttons=new Map(Array.from(list.children).map(function(button){return [button.dataset.leadCat,button];}));
  buttons.forEach(function(button,name){if(!names.includes(name))button.remove();});
  names.forEach(function(name,index){
    var button=buttons.get(name);
    if(!button){button=document.createElement('button');button.type='button';button.dataset.leadCat=name;button.textContent=name;buttons.set(name,button);}
    // Keep the pressed control and its feedback layer connected on selection.
    if(list.children[index]!==button)list.insertBefore(button,list.children[index]||null);
    var selected=String(picked.has(name));if(button.getAttribute('aria-pressed')!==selected)button.setAttribute('aria-pressed',selected);
  });
  $('moreLeadCats').textContent = leadExpanded ? '收起品类' : '查看全部 '+categories.length+' 个品类';
  $('moreLeadCats').setAttribute('aria-expanded',String(leadExpanded));
  if(focusedName&&(!active.isConnected||document.activeElement!==active)){var replacement=buttons.get(focusedName);if(replacement&&list.contains(replacement))replacement.focus({preventScroll:true});else $('moreLeadCats').focus({preventScroll:true});}
}
function syncSelections() {
  document.querySelectorAll('[data-plan-category]').forEach(function (button) {
    var selected = picked.has(button.dataset.planCategory);
    button.setAttribute('aria-pressed',String(selected));
    button.setAttribute('aria-label',(selected?'从采购清单移除':'将')+button.dataset.planCategory+(selected?'':'加入采购清单'));
    button.textContent = selected ? '已加入 ✓' : '加入清单';
  });
  document.querySelectorAll('[data-lead-cat]').forEach(function (button) { var selected=String(picked.has(button.dataset.leadCat));if(button.getAttribute('aria-pressed')!==selected)button.setAttribute('aria-pressed',selected); });
}
document.addEventListener('jx:add-procurement-category',function(event){
  var detail=event.detail;if(!detail||!categories.some(function(c){return c.name===detail.category;}))return;
  syncExternalCategories();
  if(!picked.has(detail.category)){picked.add(detail.category);renderLeadCats();syncSelections();updatePlan();}
  detail.saved=saveDraft();detail.handled=true;
});

function toggleCategory(name, trigger) {
  if (!name || name.length>40) return;
  if (picked.has(name)) picked.delete(name); else picked.add(name);
  $('leadCatsError').textContent = '';
  renderLeadCats(); syncSelections(); updatePlan(); var saved = saveDraft();
  var selected = picked.has(name);
  toast(name+(selected?'已加入清单':'已从清单移除')+(saved?'。':'，当前内容仅保留在本页。'),{tone:saved?'success':'info',source:trigger});
  if (selected) pulsePlan();
  if (trigger && trigger.isConnected) pulse(trigger);
}
function requestCategory(name) {
  if (name && name.length<=40) picked.add(name);
  renderLeadCats(); syncSelections(); updatePlan(); var saved = saveDraft(); hideSuggestions();
  navigateHomeSection($('lead'),$('lfHotel'));
  toast('已带入采购品类：'+name+(saved?'。':'。当前内容仅保留在本页。'),{tone:'info'}); pulsePlan();
}
function cartTotals() {
  return cart.reduce(function (total,line) {
    var p=productMap.get(line.id);
    if (p.marketPrice == null) total.pending++; else total.amount += Number(p.marketPrice)*line.qty;
    total.quantity += line.qty; return total;
  },{amount:0,pending:0,quantity:0});
}
function renderPlan() {
  var total=cartTotals(), html='', body=$('planBody');
  planQuantityDrafts.forEach(function(_raw,id){if(!cart.some(function(line){return line.id===id;}))planQuantityDrafts.delete(id);});
  var structure=JSON.stringify([Array.from(picked),cart.map(function(line){return line.id;}),!!cartPending.length]);
  if(structure===planStructure){
    body.querySelectorAll('[data-cart-qty]').forEach(function(input){
      var line=cart.find(function(item){return item.id===input.dataset.cartQty;});if(!line)return;
      if(planQuantityDrafts.has(line.id))input.value=planQuantityDrafts.get(line.id);
      else if (document.activeElement !== input || input.dataset.quantityEditing !== 'true' || input.value === input.dataset.savedQty) input.value=line.qty;
      input.dataset.savedQty=String(line.qty);
      var row=input.closest('.v3-plan-line'),p=productMap.get(line.id);
      showPlanQuantityError(input,planQuantityDrafts.has(line.id)?planQuantityMessage(input.value,p):'',false);
      if(row.contains(document.activeElement)&&document.activeElement.disabled)input.focus({preventScroll:true});
    });
    var count=body.querySelector('[data-plan-products-count]'),amount=body.querySelector('[data-plan-amount]');
    if(count)count.textContent=cart.length+' 款 / 数量合计 '+total.quantity;
    if(amount)amount.textContent=money(total.amount);
    return;
  }
  var active=document.activeElement,focusKey=null,focusValue=null,quantityDraft=null;
  if(body.contains(active))['cartQty','cartMinus','cartPlus','removeProduct','removeCategory'].some(function(key){if(active.dataset[key]!==undefined){focusKey=key;focusValue=active.dataset[key];return true;}return false;});
  if(focusKey==='cartQty'&&active.dataset.quantityEditing==='true'&&active.value!==active.dataset.savedQty)quantityDraft={id:focusValue,value:active.value};
  if (!picked.size && !cart.length) html='<div class="v3-empty"><h3>先选几样需要的</h3><p>采购品类和具体产品，都可以放进这份清单。</p><button class="v3-button" type="button" data-plan-browse>去选品类</button></div>';
  if (picked.size) html+='<section class="v3-plan-section"><h3>采购品类 <small>'+picked.size+' 项</small></h3><div class="v3-plan-tags">'+Array.from(picked).map(function (name) { return '<button type="button" data-remove-category="'+esc(name)+'" aria-label="移除'+esc(name)+'">'+esc(name)+' <span aria-hidden="true">×</span></button>'; }).join('')+'</div></section>';
  if (cart.length) html+='<section class="v3-plan-section"><h3>产品清单 <small data-plan-products-count>'+cart.length+' 款 / 数量合计 '+total.quantity+'</small></h3><div class="v3-plan-lines">'+cart.map(function (line) {
    var p=productMap.get(line.id);
    var draft=planQuantityDrafts.has(line.id)?planQuantityDrafts.get(line.id):line.qty,errorId='planQtyError-'+p.id;
    return '<article class="v3-plan-line"><img src="'+esc(p.image)+'" width="72" height="72" alt=""><div class="v3-plan-line-copy"><h4>'+esc(p.name)+'</h4><p>'+(p.marketPrice==null?'按规格与数量报价':money(p.marketPrice)+' / '+esc(productUnit(p)))+'</p><div class="v3-stepper"><button type="button" data-cart-minus="'+esc(p.id)+'" aria-label="减少'+esc(p.name)+'数量"'+(line.qty<=Math.max(1,p.minQty||1)?' disabled':'')+'>−</button><input type="text" inputmode="numeric" enterkeyhint="done" value="'+esc(draft)+'" data-saved-qty="'+line.qty+'" data-cart-qty="'+esc(p.id)+'" aria-label="'+esc(p.name)+'数量" aria-invalid="false" aria-describedby="'+esc(errorId)+'"><button type="button" data-cart-plus="'+esc(p.id)+'" aria-label="增加'+esc(p.name)+'数量"'+(line.qty>=9999?' disabled':'')+'>＋</button></div><p class="v3-plan-quantity-error" id="'+esc(errorId)+'" data-plan-quantity-error role="alert" hidden></p></div><button class="v3-remove" type="button" data-remove-product="'+esc(p.id)+'" aria-label="移除'+esc(p.name)+'">移除</button></article>';
  }).join('')+'</div><div class="v3-plan-total"><span>已标价产品小计</span><strong data-plan-amount>'+money(total.amount)+'</strong></div>'+(total.pending?'<p class="v3-plan-note">另有 '+total.pending+' 款产品需要按规格与数量报价。</p>':'')+'<p class="v3-plan-note">价格与交付条件以最终确认的报价为准，加入清单不会扣款。</p></section>';
  body.innerHTML=cartWarning()+html;planStructure=structure;
  $('planActions').hidden=!picked.size&&!cart.length;
  $('planToMall').hidden=!cart.length;
  if(focusKey){
    var replacement=Array.from(body.querySelectorAll('button,input')).find(function(el){return el.dataset[focusKey]===focusValue&&!el.disabled;});
    if(!replacement)replacement=Array.from(body.querySelectorAll('[data-cart-qty]')).find(function(el){return el.dataset.cartQty===focusValue;})||body.querySelector('button:not(:disabled),input')||$('planDialog').querySelector('[data-close-dialog]');
    if(replacement){
      // A list or save-status refresh must not erase the quantity being typed.
      // The rebuilt input keeps the latest saved quantity as its merge baseline.
      if(quantityDraft&&replacement.dataset.cartQty===quantityDraft.id){replacement.value=quantityDraft.value;replacement.dataset.quantityEditing='true';if(planQuantityMessage(quantityDraft.value,productMap.get(quantityDraft.id)))planQuantityDrafts.set(quantityDraft.id,quantityDraft.value);}
      replacement.focus({preventScroll:true});
    }
  }
  body.querySelectorAll('[data-cart-qty]').forEach(function(input){var p=productMap.get(input.dataset.cartQty);showPlanQuantityError(input,planQuantityDrafts.has(p.id)?planQuantityMessage(input.value,p):'',false);});
}
function updatePlan() {
  var count=picked.size+cart.length;
  if(count)$('leadCatsError').textContent='';
  document.querySelectorAll('[data-plan-count]').forEach(function(el){el.textContent=count;el.hidden=!count;});
  if(window.JXProcurementV35?.refreshCount)window.JXProcurementV35.refreshCount();
  if (lastPlanCount !== null && lastPlanCount !== count) $('planStatus').textContent='采购清单：'+picked.size+' 个品类，'+cart.length+' 款产品。';
  lastPlanCount = count;
  renderLeadProductSummary();
  if ($('planDialog').open) renderPlan();
  syncSelections();
}
function renderLeadProductSummary() {
  var summary=$('leadProductSummary'),active=document.activeElement,hadFocus=summary.contains(active);
  // Keep this opener connected while quantities change inside its modal.
  if(!summary.querySelector('[data-lead-plan-lines]'))summary.innerHTML='<div data-lead-plan-warning></div><strong data-lead-plan-count></strong><p data-lead-plan-lines></p><button class="v3-text-button" type="button" data-open-plan aria-haspopup="dialog" aria-controls="planDialog" aria-expanded="false">修改产品与数量</button>';
  var warning=summary.querySelector('[data-lead-plan-warning]'),count=summary.querySelector('[data-lead-plan-count]'),lines=summary.querySelector('[data-lead-plan-lines]'),opener=summary.querySelector('[data-open-plan]');
  var message=cartWarning();if(warning.innerHTML!==message)warning.innerHTML=message;
  summary.hidden=!cart.length&&!cartPending.length;
  count.hidden=lines.hidden=opener.hidden=!cart.length;
  count.textContent='同时登记 '+cart.length+' 款产品';
  lines.innerHTML=cart.map(function(line){return '<span>'+esc(productMap.get(line.id).name)+'</span> × '+line.qty;}).join(' · ');
  opener.setAttribute('aria-expanded',String($('planDialog').open));
  if(hadFocus&&!canFocusHome(active))focusHomeDestination(canFocusHome(opener)?opener:$('lfHotel'));
}
function setCartQuantity(id, value, step) {
  var p=productMap.get(id);if(!p)return;
  var qty=step?value:Math.min(9999,Math.max(p.minQty||1,Math.floor(Number(value)||1)));
  var saved=saveCart({type:step?'step':'set',id:id,qty:qty});updatePlan();
  if(!saved)toast(cartStorageMessage());
}
function planQuantityMessage(value, product) {
  var raw=String(value).trim(),quantity=Number(raw),minimum=Math.max(1,Number(product.minQty)||1);
  if(!/^\d+$/.test(raw)||!Number.isFinite(quantity)||!Number.isInteger(quantity))return '请填写整数数量。';
  if(quantity<minimum)return '这款产品至少需要 '+minimum+' '+productUnit(product)+'。';
  if(quantity>9999)return '单次最多加入 9999 '+productUnit(product)+'。';
  return '';
}
function showPlanQuantityError(input, message, animate) {
  var row=input.closest('.v3-plan-line'),error=row&&row.querySelector('[data-plan-quantity-error]'),p=productMap.get(input.dataset.cartQty),line=cart.find(function(item){return item.id===input.dataset.cartQty;});
  if(!row||!p||!line)return;
  var text=message+(message?' 当前仍按 '+line.qty+' '+productUnit(p)+'计算。':''),changed=error&&(error.textContent!==text||error.hidden);
  input.setCustomValidity(tr(message));input.setAttribute('aria-invalid',String(!!message));
  if(error){error.textContent=text;error.hidden=!message;if(message&&changed&&animate)revealState(error);}
  var value=Number(input.value),valid=!message&&!planQuantityMessage(input.value,p);
  row.querySelector('[data-cart-minus]').disabled=valid&&value<=Math.max(1,Number(p.minQty)||1);
  row.querySelector('[data-cart-plus]').disabled=valid&&value>=9999;
}
function focusPlanQuantity(input) {
  if(!input)return;
  input.focus({preventScroll:true});
  var container=$('planBody'),row=input.closest('.v3-plan-line');
  if(!container||!row)return;
  var error=row.querySelector('[data-plan-quantity-error]'),viewport=container.getBoundingClientRect(),field=input.getBoundingClientRect(),message=error&&!error.hidden?error.getBoundingClientRect():field;
  var top=Math.min(field.top,message.top),bottom=Math.max(field.bottom,message.bottom);
  if(top<viewport.top+12||bottom>viewport.bottom-12)container.scrollTo({top:Math.max(0,container.scrollTop+top-viewport.top-12),behavior:'instant'});
}
function commitPlanQuantity(input, final) {
  if (!input) return null;
  var p=productMap.get(input.dataset.cartQty), line=cart.find(function(row){return row.id===input.dataset.cartQty;});
  if (!p || !line) {planQuantityDrafts.delete(input.dataset.cartQty);return null;}
  var raw=input.value,quantity=Number(raw.trim()),composing=input.dataset.composing==='true';
  var message=composing?'请先完成数量输入。':planQuantityMessage(raw,p);
  if(message){
    planQuantityDrafts.set(p.id,raw);
    if(!composing||final)showPlanQuantityError(input,message,!!final);
    return null;
  }
  planQuantityDrafts.delete(p.id);showPlanQuantityError(input,'',false);
  if(final)delete input.dataset.quantityEditing;
  if (line.qty !== quantity) setCartQuantity(p.id,quantity);
  return quantity;
}
function stepPlanQuantity(button) {
  if(!button||button.disabled)return false;
  var id=button.dataset.cartMinus||button.dataset.cartPlus, p=productMap.get(id);
  if (!p) return false;
  var row=button.closest('.v3-plan-line'), input=row && row.querySelector('[data-cart-qty]'), line=cart.find(function(item){return item.id===id;});
  if (!line||!input) return false;
  var quantity=Number(input.value.trim()),message=input.dataset.composing==='true'?'请先完成数量输入。':planQuantityMessage(input.value,p);
  if(message){planQuantityDrafts.set(id,input.value);showPlanQuantityError(input,message,true);focusPlanQuantity(input);return false;}
  var amount=button.dataset.cartPlus?1:-1;
  if(quantity+amount<Math.max(1,Number(p.minQty)||1)||quantity+amount>9999)return false;
  planQuantityDrafts.delete(id);delete input.dataset.quantityEditing;showPlanQuantityError(input,'',false);
  var savedQuantity=input && input.dataset.savedQty!==undefined?input.dataset.savedQty:String(line.qty);
  var operations=[];
  if(input && input.value!==savedQuantity)operations.push({type:'set',id:id,qty:quantity});
  operations.push({type:'step',id:id,qty:amount});
  var saved=saveCart(operations);updatePlan();
  if(!saved)toast(cartStorageMessage());
  return saved;
}
function validatePlanQuantities() {
  var active=document.activeElement;
  if(active&&active.dataset&&active.dataset.cartQty!==undefined)commitPlanQuantity(active,true);
  loadCart();
  planQuantityDrafts.forEach(function(_raw,id){if(!cart.some(function(line){return line.id===id;}))planQuantityDrafts.delete(id);});
  if(!planQuantityDrafts.size)return true;
  renderPlan();openDialog($('planDialog'),active);
  var first=Array.from($('planBody').querySelectorAll('[data-cart-qty]')).find(function(input){return planQuantityDrafts.has(input.dataset.cartQty);});
  if(first){commitPlanQuantity(first,true);focusPlanQuantity(first);}
  return false;
}
function planText() {
  var lines=[tr('酒店采购清单')], english=window.JXI18n&&window.JXI18n.language==='en',quantityUnit=window.JXI18n&&window.JXI18n.quantityUnit;
  if(picked.size)lines.push(tr('采购品类：')+Array.from(picked).map(tr).join(english?', ':'、'));
  cart.forEach(function(line){var p=productMap.get(line.id),unit=productUnit(p);lines.push(tr(p.name)+' × '+line.qty+' '+(quantityUnit?quantityUnit(unit,line.qty):unit)+' · '+(p.marketPrice==null?tr('按需报价'):money(p.marketPrice)+'/'+(quantityUnit?quantityUnit(unit,1):unit)));});
  var total=cartTotals();
  if(cart.length)lines.push(tr('已标价产品小计：').trimEnd()+(english?' ':'')+money(total.amount)+(total.pending?tr('；另有 '+total.pending+' 款待报价'):''));
  if($('lfCity').value.trim())lines.push(tr('项目所在地：')+$('lfCity').value.trim());
  if($('lfStage').value)lines.push(tr('当前阶段：')+tr($('lfStage').value));
  if($('lfNote').value.trim())lines.push(tr('具体需求：')+$('lfNote').value.trim());
  lines.push(tr('税运、交期及交付条件另行确认。'));
  return lines.join('\n');
}
function cancelHomeCopy(button) {
  var task = button && homeCopyTasks.get(button);
  if (task) task.cancel();
}
async function copyHomeText(button, text, options) {
  if (!button || button.disabled || homeCopyTasks.has(button)) return false;
  var confirmed = buttonConfirmations.get(button);
  if (confirmed) { clearTimeout(confirmed.timer); button.textContent=confirmed.original; delete button.dataset.confirmed; buttonConfirmations.delete(button); }
  var original = button.textContent, focused = document.activeElement, timer, rejectCancelled, moved=false;
  var intents=['pointerdown','keydown','wheel','touchmove'];
  function intent(event){if(event.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key))return;moved=true;}
  function focus(event){if(event.target!==focused&&event.target!==button&&event.target!==document.body&&event.target!==document.documentElement)moved=true;}
  var task = {cancelled:false,finished:false,cancel:function(){
    task.cancelled=true;finish();if(rejectCancelled)rejectCancelled(new Error('cancelled'));
  }};
  function finish() {
    if(task.finished)return;task.finished=true;clearTimeout(timer);
    intents.forEach(function(type){document.removeEventListener(type,intent,true);});
    document.removeEventListener('focusin',focus,true);
    if(homeCopyTasks.get(button)===task){homeCopyTasks.delete(button);setBusy(button,false,original);}
  }
  homeCopyTasks.set(button,task);setBusy(button,true,'正在复制…');
  intents.forEach(function(type){document.addEventListener(type,intent,{capture:true,passive:true});});
  document.addEventListener('focusin',focus,true);
  if(options.pending)options.pending();
  var copied=false;
  try {
    if(!navigator.clipboard || !navigator.clipboard.writeText)throw new Error('clipboard');
    await Promise.race([
      navigator.clipboard.writeText(text),
      new Promise(function(_,reject){timer=setTimeout(function(){reject(new Error('timeout'));},8000);}),
      new Promise(function(_,reject){rejectCancelled=reject;})
    ]);
    copied=true;
  } catch (_) {} finally { finish(); }
  if(task.cancelled || !options.current())return false;
  if(copied)options.success();
  else options.fallback(!moved&&!document.hidden&&(document.activeElement===focused || document.activeElement===button));
  return copied;
}
$('copyPlan').addEventListener('click',function() {
  if(!validatePlanQuantities())return;
  var text=planText(), button=this;
  copyHomeText(button,text,{
    current:function(){return $('planDialog').open;},
    pending:function(){$('planCopyStatus').textContent='正在复制清单…';},
    success:function(){$('planCopyStatus').textContent='清单已复制，可粘贴发给采购同事。';},
    fallback:function(focus){
      $('planCopyStatus').innerHTML='<label for="planCopyText">未能自动复制，可长按或全选下方清单</label><textarea id="planCopyText" readonly rows="6"></textarea>';
      $('planCopyText').value=text;
      if(focus && canFocusHome($('planCopyText'))){$('planCopyText').focus({preventScroll:true});$('planCopyText').select();}
    }
  });
});
$('planToLead').addEventListener('click',function(){if(validatePlanQuantities())navigateHomeSection($('lead'),$('lfHotel'));});
$('planToMall').addEventListener('click',function(event){if(!event.defaultPrevented&&!validatePlanQuantities())event.preventDefault();});
$('moreLeadCats').addEventListener('click',function(){leadExpanded=!leadExpanded;renderLeadCats();revealState($('leadCats'));});
function quickProduct(id, trigger) {
  var p=productMap.get(id);if(!p)return;
  $('productDialog').dataset.productId=id;
  $('quickProductTitle').textContent=p.name;
  var description=p.detail||p.spec;
  $('quickProductBody').innerHTML='<div class="v3-quick-image"><img src="'+esc(p.image)+'" alt="'+esc(p.name)+'" width="600" height="440"></div>'+
    '<p class="v3-quick-brand">'+esc(p.supplierMember||p.from||'酒店产品')+'</p><p class="v3-quick-spec">'+esc(p.spec)+'</p>'+
    '<div class="v3-quick-price"><strong>'+(p.marketPrice==null?'按需报价':money(p.marketPrice))+'</strong><span>'+(p.marketPrice==null?'按数量、规格和交付条件确认':' / '+esc(productUnit(p)))+'</span></div>'+
    '<div class="v3-quick-details">'+description.split(/\n\n/).filter(Boolean).map(function(para){return '<p>'+esc(para).replace(/\n/g,'<br>')+'</p>';}).join('')+'</div>'+
    '<div class="v3-quick-actions"><label for="quickProductQty">数量</label><input id="quickProductQty" type="number" inputmode="numeric" enterkeyhint="done" min="'+(p.minQty||1)+'" max="9999" step="1" value="'+(p.minQty||1)+'" aria-describedby="quickProductQtyError" aria-invalid="false"><button type="button" class="v3-button" data-quick-add="'+esc(p.id)+'">加入清单</button><p id="quickProductQtyError" class="v3-quick-error" role="alert" hidden></p><a class="v3-text-link" href="/mall?product='+encodeURIComponent(p.id)+'">到商城查看完整详情</a></div>';
  var returnFocus=trigger&&$('searchSuggestions').contains(trigger)?$('searchInput'):trigger;
  hideSuggestions();openDialog($('productDialog'),returnFocus);
}
function validateQuickQuantity(focus) {
  var input=$('quickProductQty'),feedback=$('quickProductQtyError'),product=productMap.get($('productDialog').dataset.productId);
  if(!input||!feedback||!product)return null;
  var raw=input.value.trim(),value=Number(raw),message=planQuantityMessage(raw,product);
  var changed=feedback.textContent!==message||feedback.hidden;
  input.setCustomValidity(tr(message));input.setAttribute('aria-invalid',String(!!message));feedback.textContent=message;feedback.hidden=!message;
  if(message){
    if(changed)revealState(feedback);
    if(focus){input.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest',behavior:'auto'});}
    return null;
  }
  return value;
}
function addQuickProduct(button) {
  var dialog=$('productDialog'),input=$('quickProductQty');
  if(!button||button.disabled||!button.isConnected||!dialog.open||!input||input.dataset.composing==='true'||dialog.dataset.productId!==button.dataset.quickAdd)return;
  var quantity=validateQuickQuantity(true);if(quantity===null)return;
  addProduct(button.dataset.quickAdd,quantity,button);
}
function handleQuickQuantityKey(event) {
  if(event.defaultPrevented||event.target.id!=='quickProductQty'||event.key!=='Enter'||event.repeat||event.isComposing||event.keyCode===229||event.target.dataset.composing==='true')return;
  event.preventDefault();addQuickProduct($('quickProductBody').querySelector('[data-quick-add]'));
}
$('quickProductBody').addEventListener('keydown',handleQuickQuantityKey);
$('quickProductBody').addEventListener('compositionstart',function(event){if(event.target.id==='quickProductQty')event.target.dataset.composing='true';});
$('quickProductBody').addEventListener('compositionend',function(event){if(event.target.id==='quickProductQty'){delete event.target.dataset.composing;if(event.target.getAttribute('aria-invalid')==='true')validateQuickQuantity(false);}});
$('quickProductBody').addEventListener('input',function(event){if(event.target.id==='quickProductQty'&&!event.isComposing&&event.target.dataset.composing!=='true'&&event.target.getAttribute('aria-invalid')==='true')validateQuickQuantity(false);});
var cinemaId='FP_zhengying_y5_lite', rooms=12, cinemaFrame=0, cinemaPendingRooms=null;
function renderCinema(feedback) {
  if(!$('roomCount'))return;
  var p=productMap.get(cinemaId);if(!p)return;
  $('roomCount').value=rooms; $('roomRange').value=rooms;
  $('roomMinus').disabled=rooms<=1; $('roomPlus').disabled=rooms>=80;
  var total=money(p.marketPrice*rooms), totalChanged=$('cinemaTotal').textContent!==total;
  $('cinemaTotal').textContent=total; $('cinemaFormula').textContent=money(p.marketPrice)+' × '+rooms+' 间';
  var image=$('cinemaImage'), imageChanged=image.getAttribute('src')!==p.image;
  if(imageChanged)image.src=p.image;
  image.alt=p.name+' 投影仪';
  $('roomRange').style.setProperty('--range-progress',((rooms-1)/79*100)+'%');
  $('roomRange').setAttribute('aria-valuetext',rooms+' 间，预估 '+total);
  if(feedback && totalChanged)revealState($('cinemaTotal'));
  if(feedback && imageChanged)revealState(image);
  if((document.activeElement===$('roomMinus') && $('roomMinus').disabled) || (document.activeElement===$('roomPlus') && $('roomPlus').disabled))$('roomCount').focus({preventScroll:true});
}
function cancelCinemaFrame(){if(cinemaFrame)cancelAnimationFrame(cinemaFrame);cinemaFrame=0;cinemaPendingRooms=null;}
function setRooms(value,feedback){cancelCinemaFrame();rooms=Math.max(1,Math.min(80,Math.round(Number(value)||1)));renderCinema(feedback);}
function queueCinemaRooms(value){
  cinemaPendingRooms=value;
  if(!cinemaFrame)cinemaFrame=requestAnimationFrame(function(){var next=cinemaPendingRooms;cinemaFrame=0;cinemaPendingRooms=null;setRooms(next,false);});
}
function stepRooms(delta){setRooms(Math.max(1,Math.min(80,Math.round(Number($('roomCount').value)||1)))+delta,true);}
if($('roomCount')) $('roomCount').addEventListener('input',function(){if(/^\d+$/.test(this.value) && Number(this.value)>=1 && Number(this.value)<=80)setRooms(this.value,true);});
if($('roomCount')) $('roomCount').addEventListener('change',function(){setRooms(this.value,true);});
if($('roomCount')) $('roomCount').addEventListener('blur',function(){setRooms(this.value,true);});
if($('roomRange')) $('roomRange').addEventListener('input',function(){queueCinemaRooms(this.value);});
if($('roomRange')) $('roomRange').addEventListener('change',function(){setRooms(this.value,true);});
if($('roomMinus')) $('roomMinus').addEventListener('click',function(){stepRooms(-1);});
if($('roomPlus')) $('roomPlus').addEventListener('click',function(){stepRooms(1);});
document.querySelectorAll('[name=cinemaModel]').forEach(function(input){input.addEventListener('change',function(){cinemaId=this.value;setRooms($('roomCount').value,true);});});
if($('addCinemaToCart')) $('addCinemaToCart').addEventListener('click',function(){setRooms($('roomCount').value);addProduct(cinemaId,rooms,this);});
window.addEventListener('pagehide',function(){
  if(cinemaPendingRooms!==null)setRooms(cinemaPendingRooms,false);else cancelCinemaFrame();
  cancelHomeCopy($('copyPlan'));cancelHomeCopy($('copyLeadReceipt'));
});
var supplierDestination=null, supplierReadingIndex=0, supplierFrame=0;
function supplierGeometry() {
  var track=$('supplierTrack'), cards=Array.from(track.querySelectorAll('.v3-supplier-card'));
  var origin=cards.length?cards[0].offsetLeft:0;
  return {track:track,cards:cards,positions:cards.map(function(card){return card.offsetLeft-origin;}),maximum:Math.max(0,track.scrollWidth-track.clientWidth)};
}
function nearestSupplier(positions, left) {
  var nearest=0;
  positions.forEach(function(position,index){if(Math.abs(position-left)<Math.abs(positions[nearest]-left))nearest=index;});
  return nearest;
}
function moveSuppliers(left, smooth) {
  var geometry=supplierGeometry();
  if (geometry.track.classList.contains('is-list')) return;
  supplierDestination=Math.max(0,Math.min(geometry.maximum,left));
  geometry.track.scrollTo({left:supplierDestination,behavior:smooth && !reduce.matches && !(dataConnection && dataConnection.saveData)?'smooth':'auto'});
  queueSupplierUpdate();
}
function supplierScroll(direction) {
  var geometry=supplierGeometry(), positions=geometry.positions;
  if (!positions.length || geometry.track.classList.contains('is-list')) return;
  var current=supplierDestination===null?geometry.track.scrollLeft:supplierDestination;
  var stride=positions.length>1?positions[1]-positions[0]:geometry.cards[0].offsetWidth;
  var gap=Math.max(0,stride-geometry.cards[0].offsetWidth);
  // offsetLeft/offsetWidth round subpixel grid tracks independently.
  var count=Math.max(1,Math.floor((geometry.track.clientWidth+gap+2)/Math.max(1,stride)));
  var index=nearestSupplier(positions,current), next=Math.max(0,Math.min(positions.length-1,index+direction*count));
  moveSuppliers(positions[next],true);
}
function supplierButtons() {
  if(!$('supplierTrack'))return;
  var geometry=supplierGeometry(),track=geometry.track,isList=track.classList.contains('is-list');
  var left=track.scrollLeft, right=left+track.clientWidth;
  var visible=geometry.cards.map(function(card,index){return {index:index,start:geometry.positions[index],end:geometry.positions[index]+card.offsetWidth};}).filter(function(card){return card.end>left+16&&card.start<right-16;});
  $('supplierPrev').hidden=isList; $('supplierNext').hidden=isList;
  $('supplierPrev').disabled=left<=2;
  $('supplierNext').disabled=left>=geometry.maximum-2;
  if (supplierDestination!==null && Math.abs(left-supplierDestination)<2) supplierDestination=null;
  var total=geometry.cards.length, status=$('supplierPosition');
  var message=isList?'已显示全部 '+total+' 家供应商':visible.length?'当前第 '+(visible[0].index+1)+'–'+(visible[visible.length-1].index+1)+' 家，共 '+total+' 家':'共 '+total+' 家供应商';
  if(status && status.textContent!==message)status.textContent=message;
  track.setAttribute('aria-label',isList?'供应商列表':'供应商列表，可横向滑动或用左右方向键浏览');
  if (!isList && ((document.activeElement===$('supplierPrev') && $('supplierPrev').disabled) || (document.activeElement===$('supplierNext') && $('supplierNext').disabled))) track.focus({preventScroll:true});
}
function queueSupplierUpdate(){if(!$('supplierTrack'))return;if(!supplierFrame)supplierFrame=requestAnimationFrame(function(){supplierFrame=0;supplierButtons();});}
function stopSupplierDestination(){supplierDestination=null;}
if($('supplierPrev')) $('supplierPrev').addEventListener('click',function(){supplierScroll(-1);});
if($('supplierNext')) $('supplierNext').addEventListener('click',function(){supplierScroll(1);});
if($('supplierTrack')) $('supplierTrack').addEventListener('scroll',queueSupplierUpdate,{passive:true});
if($('supplierTrack')) $('supplierTrack').addEventListener('pointerdown',stopSupplierDestination,{passive:true});
if($('supplierTrack')) $('supplierTrack').addEventListener('wheel',stopSupplierDestination,{passive:true});
if($('supplierTrack')) $('supplierTrack').addEventListener('keydown',function(event){
  if(event.target!==this || event.ctrlKey || event.altKey || event.metaKey || this.classList.contains('is-list'))return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();supplierScroll(event.key==='ArrowRight'?1:-1);}
  else if(event.key==='Home'||event.key==='End'){event.preventDefault();moveSuppliers(event.key==='Home'?0:supplierGeometry().maximum,true);}
});
if($('supplierView')) $('supplierView').addEventListener('click',function(){
  var track=$('supplierTrack'), geometry=supplierGeometry();
  if(!track.classList.contains('is-list'))supplierReadingIndex=nearestSupplier(geometry.positions,track.scrollLeft);
  supplierDestination=null;
  var list=track.classList.toggle('is-list');
  this.setAttribute('aria-pressed',String(list));this.textContent=list?'横向浏览':'列表查看';
  if(!list){geometry=supplierGeometry();moveSuppliers(geometry.positions[Math.min(supplierReadingIndex,geometry.positions.length-1)]||0,false);}
  supplierButtons();revealState(track);
});
window.addEventListener('resize',function(){supplierDestination=null;queueSupplierUpdate();},{passive:true});
function syncFAQState(details, nextOpen) {
  var summary=details.querySelector('summary'), content=details.querySelector('.v3-faq-content');
  var open=nextOpen===undefined?details.open:nextOpen;
  details.dataset.faqExpanded=String(open);
  if(summary)summary.setAttribute('aria-expanded',String(open));
  if(content){
    var closing=!open&&details.open;
    content.inert=closing;
    if(closing)content.setAttribute('aria-hidden','true');else content.removeAttribute('aria-hidden');
  }
}
function restoreFAQStyle(details, styles) {
  ['height','overflow'].forEach(function(name){var saved=styles[name];if(saved.value)details.style.setProperty(name,saved.value,saved.priority);else details.style.removeProperty(name);});
}
function finishFAQMotion(record) {
  activeMotions.delete(record.animation);
  if(faqMotions.get(record.details)!==record)return;
  faqMotions.delete(record.details);
  record.details.open=record.open;
  restoreFAQStyle(record.details,record.styles);syncFAQState(record.details);
}
function toggleFAQ(details) {
  var summary=details.querySelector('summary'), content=details.querySelector('.v3-faq-content');
  if(!summary||!content)return;
  var previous=faqMotions.get(details), nextOpen=previous?!previous.open:!details.open;
  var from=details.getBoundingClientRect().height, styles=previous?previous.styles:{};
  if(!previous)['height','overflow'].forEach(function(name){styles[name]={value:details.style.getPropertyValue(name),priority:details.style.getPropertyPriority(name)};});
  if(previous){faqMotions.delete(details);activeMotions.delete(previous.animation);previous.animation.cancel();}
  restoreFAQStyle(details,styles);
  if(!nextOpen&&content.contains(document.activeElement))summary.focus({preventScroll:true});
  if(reduce.matches || dataConnection&&dataConnection.saveData || document.hidden || typeof details.animate!=='function'){
    details.open=nextOpen;syncFAQState(details);return;
  }
  // Keep native details content present only while its closing animation runs.
  details.open=true;syncFAQState(details,nextOpen);
  var natural=details.getBoundingClientRect().height, style=getComputedStyle(details);
  var inset=['borderTopWidth','borderBottomWidth','paddingTop','paddingBottom'].reduce(function(sum,name){return sum+(parseFloat(style[name])||0);},0);
  // Press feedback scales the summary visually; the closed layout keeps its height.
  var collapsed=summary.offsetHeight+inset, to=nextOpen?natural:collapsed;
  var record={details:details,open:nextOpen,styles:styles,animation:null};faqMotions.set(details,record);
  if(Math.abs(to-from)<.5){finishFAQMotion(record);return;}
  details.style.setProperty('height',from+'px');details.style.setProperty('overflow','hidden');
  try {
    record.animation=details.animate([{height:from+'px'},{height:to+'px'}],{duration:Math.max(120,Math.min(260,260*Math.abs(to-from)/Math.max(1,natural-collapsed))),easing:'cubic-bezier(.2,.75,.3,1)'});
    activeMotions.add(record.animation);
    record.animation.onfinish=record.animation.oncancel=function(){finishFAQMotion(record);};
  } catch(_){finishFAQMotion(record);}
}
function settleFAQMotions() {
  faqMotions.forEach(function(record){if(record.animation)record.animation.cancel();finishFAQMotion(record);});
}
function initFAQ(details) {
  var summary=details.querySelector('summary'), content=details.querySelector('.v3-faq-content');
  if(!summary||!content)return;
  if(content.id)summary.setAttribute('aria-controls',content.id);
  syncFAQState(details);
  summary.addEventListener('click',function(event){
    if(event.defaultPrevented||event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();toggleFAQ(details);
  });
  details.addEventListener('toggle',function(){if(!faqMotions.has(details))syncFAQState(details);});
}
document.querySelectorAll('.v3-faq details').forEach(initFAQ);
window.addEventListener('resize',settleFAQMotions,{passive:true});
document.addEventListener('jx:languagechange',function(){
  settleFAQMotions();
  var copyingPlan=homeCopyTasks.has($('copyPlan'));
  cancelHomeCopy($('copyPlan'));
  if(copyingPlan)$('planCopyStatus').textContent='';
  if($('planCopyText'))$('planCopyText').value=planText();
  document.querySelectorAll('[data-cart-qty],#quickProductQty').forEach(function(input){
    if(input.validationMessage)input.setCustomValidity(tr(input.validationMessage));
  });
});
function initHomeReading() {
  var key='jxHomeReadingV27', pending=null, frame=0, watching=false, sequence=0;
  var session=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  var items=Array.from(document.querySelectorAll('.v3-faq details')).map(function(details){
    var content=details.querySelector('.v3-faq-content'),summary=details.querySelector('summary');
    return content&&content.id&&summary?{id:content.id,details:details,summary:summary}:null;
  }).filter(Boolean);
  if(!items.length)return;
  function address(){return location.pathname+location.search+location.hash;}
  function returning(){
    try{
      var activation=window.navigation&&window.navigation.activation;
      if(activation)return activation.navigationType==='traverse';
      var navigation=window.performance&&window.performance.getEntriesByType&&window.performance.getEntriesByType('navigation')[0];
      return navigation?navigation.type==='back_forward':!!(window.performance&&window.performance.navigation&&window.performance.navigation.type===2);
    }catch(_){return false;}
  }
  function entryKey(){try{return window.navigation&&window.navigation.currentEntry&&window.navigation.currentEntry.key||null;}catch(_){return null;}}
  var eligible=returning(),initialAddress=address(),initialEntryKey=entryKey();
  function sameEntry(){var current=entryKey();return address()===initialAddress&&(!initialEntryKey||!current||current===initialEntryKey);}
  function read(){
    try{
      var saved=history.state&&history.state[key];
      if(!eligible||!sameEntry()||!saved||saved.version!==1||typeof saved.id!=='string'||!saved.id||saved.url!==address()||!Array.isArray(saved.faq)||saved.faq.length>30||!Number.isFinite(saved.y)||saved.y<0)return null;
      var faq=saved.faq.filter(function(item){return item&&typeof item.id==='string'&&typeof item.open==='boolean'&&items.some(function(current){return current.id===item.id;});}).map(function(item){return {id:item.id,open:item.open};});
      if(!faq.length)return null;
      var anchor=saved.anchor;
      return {id:saved.id,url:saved.url,faq:faq,y:saved.y,anchor:anchor&&typeof anchor.id==='string'&&Number.isFinite(anchor.offset)&&items.some(function(item){return item.id===anchor.id;})?{id:anchor.id,offset:anchor.offset}:null};
    }catch(_){return null;}
  }
  function viewport(){
    var visual=window.visualViewport,header=document.querySelector('.site-header');
    var top=visual?visual.offsetTop||0:0;
    return {top:Math.max(top,header?header.getBoundingClientRect().bottom:0),bottom:top+(visual?visual.height:window.innerHeight)};
  }
  function save(){
    try{
      var prior=history.state;
      if(prior!==null&&(typeof prior!=='object'||Array.isArray(prior)))return;
      var view=viewport(),visible=items.filter(function(item){var bounds=item.details.getBoundingClientRect();return bounds.height>0&&bounds.bottom>view.top&&bounds.top<view.bottom;});
      var anchor=visible.find(function(item){return item.details.contains(document.activeElement);})||visible[0];
      var next=Object.assign({},prior);
      next[key]={version:1,id:session+'-'+(++sequence),url:address(),faq:items.map(function(item){var motion=faqMotions.get(item.details);return {id:item.id,open:motion?motion.open:item.details.open};}),
        anchor:anchor?{id:anchor.id,offset:anchor.summary.getBoundingClientRect().top}:null,y:Math.max(0,window.scrollY||0)};
      history.replaceState(next,'',location.href);
    }catch(_){/* Optional reading metadata must never block leaving the page. */}
  }
  var intents=['pointerdown','touchstart','touchmove','wheel','keydown','click','input','change'];
  function stopWatching(){
    intents.forEach(function(type){document.removeEventListener(type,interrupt,true);});
    window.removeEventListener('pageshow',queueRestore);
    window.removeEventListener('hashchange',cancel);
    window.removeEventListener('popstate',historyMoved);
  }
  function cancel(){
    watching=false;pending=null;if(frame)cancelAnimationFrame(frame);frame=0;stopWatching();
  }
  function interrupt(event){
    if(event.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key))return;
    cancel();
  }
  function position(){
    if(!pending||!sameEntry()||pending.url!==address()||document.hidden||document.querySelector('dialog[open]')){cancel();return;}
    try{
      var anchor=pending.anchor&&items.find(function(item){return item.id===pending.anchor.id;});
      var top=anchor?(window.scrollY||0)+anchor.summary.getBoundingClientRect().top-pending.anchor.offset:pending.y;
      window.scrollTo({top:Math.max(0,top),behavior:'instant'});
      // Retained reading stays still; sections first encountered later keep reveal.
      var view=viewport(),faq=$('faq');
      if(faq)faq.querySelectorAll('[data-reveal]').forEach(function(element){var bounds=element.getBoundingClientRect();if(bounds.height>0&&bounds.bottom>view.top&&bounds.top<view.bottom)element.removeAttribute('data-reveal');});
    }catch(_){cancel();}
  }
  function adopt(saved){
    if(!saved)return;
    pending=saved;
    pending.faq.forEach(function(value){var item=items.find(function(current){return current.id===value.id;});item.details.open=value.open;syncFAQState(item.details);});
  }
  function queueRestore(){
    if(!watching||frame)return;
    if(!pending)adopt(read());
    frame=requestAnimationFrame(function(){frame=0;if(!pending)adopt(read());position();cancel();});
  }
  function historyMoved(){
    if(!watching)return;
    var saved=read();
    // The cold return itself can emit popstate after pageshow and before native
    // scroll restoration. Keep its one correction; abandon a different entry.
    if(!sameEntry()||pending&&JSON.stringify(saved)!==JSON.stringify(pending)){cancel();return;}
    if(!pending)adopt(saved);
    queueRestore();
  }
  // A retained BFCache document already owns its live expansion and scroll.
  // Only a rebuilt history return reads this entry's compact public metadata.
  if(eligible){
    watching=true;adopt(read());
    intents.forEach(function(type){document.addEventListener(type,interrupt,{capture:true,passive:true});});
    window.addEventListener('hashchange',cancel);window.addEventListener('popstate',historyMoved);
    window.addEventListener('pageshow',queueRestore);
    // Dynamic lead categories and the saved procurement summary already exist.
    // Restore now, then once after native pageshow restoration; never poll scroll.
    if(pending)position();
    if(document.readyState==='complete')queueRestore();
  }
  window.addEventListener('pagehide',function(){cancel();save();});
  document.addEventListener('visibilitychange',function(){if(document.hidden){cancel();save();}});
}
function validate(id) {
  var field=$(id), value=field.value.trim(), message='';
  if(!value)message=id==='lfHotel'?'请填写酒店或单位名称':id==='lfName'?'请填写联系人':'请填写手机号';
  else if(id==='lfPhone'&&!/^1[3-9]\d{9}$/.test(value))message='请填写正确的 11 位手机号';
  $(id+'Error').textContent=message;field.setAttribute('aria-invalid',String(!!message));return !message;
}
['lfHotel','lfName','lfPhone'].forEach(function(id){
  $(id).addEventListener('blur',function(){if(this.value)validate(id);});
  $(id).addEventListener('input',function(){if(this.getAttribute('aria-invalid')==='true')validate(id);saveDraft();});
});
['lfCity','lfNote'].forEach(function(id){$(id).addEventListener('input',saveDraft);});
$('lfStage').addEventListener('change',saveDraft);
$('leadForm').addEventListener('submit',async function(e){
  e.preventDefault();if(submitting || $('leadSubmit').disabled)return;
  if(!validatePlanQuantities())return;
  loadCart();updatePlan();
  var first=null;
  ['lfHotel','lfName','lfPhone'].forEach(function(id){if(!validate(id)&&!first)first=$(id);});
  if(!picked.size&&!cart.length){$('leadCatsError').textContent='请选择采购品类，或先把产品加入清单。';if(!first)first=$('leadCats').querySelector('button');}
  if(first){first.focus();return;}
  var lines=[];
  if($('lfCity').value.trim())lines.push('项目所在地：'+$('lfCity').value.trim());
  if($('lfStage').value)lines.push('采购阶段：'+$('lfStage').value);
  if($('lfNote').value.trim())lines.push($('lfNote').value.trim());
  if(cart.length)lines.push('产品清单：\n'+cart.map(function(line){var p=productMap.get(line.id);return p.name+' × '+line.qty+' '+productUnit(p);}).join('\n'));
  var names=Array.from(picked).concat(cart.map(function(line){return productMap.get(line.id).name;}));
  var payload={company:$('lfHotel').value.trim(),contactName:$('lfName').value.trim(),phone:$('lfPhone').value.trim(),categories:Array.from(new Set(names)).join('、').slice(0,800),note:lines.join('\n\n').slice(0,2000),serviceArea:$('lfCity').value.trim(),source:'hotel-v3'};
  var button=$('leadSubmit'), submittedDraft=JSON.stringify(draftValues()),submittedCart=leadCartSnapshot(),feedback=trackLeadFeedback(button);
  submitting=true;leadState='pending';$('leadForm').dataset.state='pending';setBusy(button,true,'正在提交需求…');
  cancelHomeCopy($('copyLeadReceipt'));
  $('leadReceipt').hidden=true;
  $('leadMsg').className='v3-form-message is-pending';$('leadMsg').textContent='正在提交，请保留本页。';
  saveDraft();
  try {
    if(window.JXEnquiries)payload=await window.JXEnquiries.stamp(payload);
    var res=await requestHome('/api/public/supplier-leads',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    var result;try{result=await res.json();}catch(_){var unreadable=new Error('服务器响应未能读取，暂未确认是否提交成功，请先保留当前内容。');unreadable.uncertain=true;throw unreadable;}
    if(!res.ok||!result||!result.ok)throw new Error(result&&result.message||'未能提交，请稍后重试。');
    if(typeof result.id!=='string'||!result.id.trim()){var missingReceipt=new Error('服务器未返回需求编号，暂未确认提交结果，请避免连续重复提交。');missingReceipt.uncertain=true;throw missingReceipt;}
    // Read the latest available cart, merging any local unsaved operations.
    loadCart();updatePlan();
    var editedDuringRequest=JSON.stringify(draftValues())!==submittedDraft||leadCartSnapshot()!==submittedCart;
    leadState='success';$('leadForm').dataset.state='success';
    if(!editedDuringRequest){
      $('leadForm').reset();picked.clear();renderLeadCats();syncSelections();updatePlan();
      try{sessionStorage.removeItem(draftKey);sessionStorage.removeItem('jx-rfq-transfer-v42');setDraftStatus('empty','');}catch(_){setDraftStatus('unavailable','需求已提交，但浏览器未能清除旧草稿。请保留本次需求编号。');}
    }else saveDraft();
    if(window.JXEnquiries)window.JXEnquiries.save(result.id.trim(),'lead');
    $('leadReceiptId').value=result.id.trim();$('leadReceipt').hidden=false;
    $('leadMsg').className='v3-form-message success';
    $('leadMsg').textContent='需求已提交，编号 '+result.id.trim()+'。'+(editedDuringRequest?'提交期间的修改已保留，尚未提交。':cart.length?'产品清单已保留，方便继续核对。':'可以复制编号留存。');
    revealState($('leadReceipt'));
    if(feedback.current()){$('leadMsg').focus({preventScroll:true});scrollTo($('leadMsg'));}
  } catch(err) {
    leadState=err&&err.uncertain?'uncertain':'error';$('leadForm').dataset.state=leadState;
    $('leadMsg').className='v3-form-message '+(leadState==='uncertain'?'is-uncertain':'error');
    $('leadMsg').textContent=(err&&err.message?err.message:'暂时无法完成提交，请稍后重试。')+' 你填写的内容仍保留在本页。';
    saveDraft();if(feedback.current())$('leadMsg').focus({preventScroll:true});
  } finally {
    feedback.stop();
    submitting=false;
    setBusy(button,false,leadState==='uncertain'?'核对后再次提交':leadState==='error'?'重新提交需求':'提交采购需求');
  }
});
$('copyLeadReceipt').addEventListener('click',function(){
  var receipt=$('leadReceiptId'),button=this,text=receipt.value;if(!text)return;
  copyHomeText(button,text,{
    current:function(){return !$('leadReceipt').hidden && receipt.value===text;},
    success:function(){confirmButton(button,'编号已复制',true);toast('需求编号已复制。',{tone:'success',source:button});},
    fallback:function(focus){if(focus && canFocusHome(receipt)){receipt.focus({preventScroll:true});receipt.select();}toast('请长按或全选需求编号后复制。',{tone:'info',source:receipt});}
  });
});
$('leadReceiptId').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('copyLeadReceipt').click();}});
document.addEventListener('click',function(e){
  if((!cartPending.length&&!planQuantityDrafts.size)||!(e.target instanceof Element))return;
  var link=e.target.closest('a[href]');
  if(!link||link.hasAttribute('download')||link.target&&link.target!=='_self'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||link.matches('[data-quick-product],[data-category-request]'))return;
  var url;try{url=new URL(link.href,location.href);}catch(_){return;}
  if(planQuantityDrafts.size&&url.origin===location.origin&&url.pathname==='/mall'&&!validatePlanQuantities()){e.preventDefault();return;}
  if(!cartPending.length)return;
  if(url.origin===location.origin&&url.pathname===location.pathname&&url.search===location.search&&url.hash)return;
  if(canLeaveWithCart())return;
  e.preventDefault();
  document.querySelectorAll('dialog[open]').forEach(function(dialog){if(dialog.id!=='planDialog')closeDialog(dialog);});
  renderPlan();openDialog($('planDialog'),link);
},true);
document.addEventListener('click',function(e){
  if(!(e.target instanceof Element))return;
  if(e.defaultPrevented)return;
  var button=e.target.closest('[data-close-dialog]');if(button){closeDialog(button.closest('dialog'));return;}
  button=e.target.closest('[data-retry-cart]');if(button){var saved=saveCart();updatePlan();toast(saved?'采购清单已保存。':cartStorageMessage());return;}
  button=e.target.closest('[data-open-plan]');if(button){renderPlan();$('planCopyStatus').textContent='';openDialog($('planDialog'),button);return;}
  button=e.target.closest('[data-stage]');if(button){chooseStage(button.dataset.stage,false);return;}
  button=e.target.closest('[data-stage-pick]');if(button){chooseStage(button.dataset.stagePick,true);return;}
  button=e.target.closest('[data-search-term]');if(button){commitSearch(tr(button.dataset.searchTerm),true);return;}
  button=e.target.closest('[data-search-all]');if(button){commitSearch($('searchInput').value,true);return;}
  button=e.target.closest('[data-clear-search]');if(button){clearSearch();if(!sharedSearchLauncher)scrollTo($('searchForm'));return;}
  button=e.target.closest('[data-search-to-lead]');if(button){
    var need=$('searchInput').value.trim().slice(0,100)||query;
    if(need&&!$('lfNote').value.trim()){$('lfNote').value=tr('采购内容：')+need;saveDraft();}
    hideSuggestions();navigateHomeSection($('lead'),$('lfHotel'));return;
  }
  button=e.target.closest('[data-plan-category],[data-lead-cat]');if(button){toggleCategory(button.dataset.planCategory||button.dataset.leadCat,button);return;}
  button=e.target.closest('[data-category-request]');if(button){if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!(button.target&&button.target!=='_self')){e.preventDefault();requestCategory(button.dataset.categoryRequest);}return;}
  button=e.target.closest('[data-remove-category]');if(button){toggleCategory(button.dataset.removeCategory,button);return;}
  button=e.target.closest('[data-plan-browse]');if(button){if($('stages'))navigateHomeSection($('stages'));else if(canLeaveWithCart())location.href='/jx-hotel-supply-chain/go/suppliers.html';return;}
  button=e.target.closest('[data-add-product]');if(button){addProduct(button.dataset.addProduct,1,button);return;}
  button=e.target.closest('[data-quick-product]');if(button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey){e.preventDefault();quickProduct(button.dataset.quickProduct,button);return;}
  button=e.target.closest('[data-quick-add]');if(button){addQuickProduct(button);return;}
  button=e.target.closest('[data-cart-minus],[data-cart-plus]');if(button){
    stepPlanQuantity(button);
    return;
  }
  button=e.target.closest('[data-remove-product]');if(button){removeProduct(button.dataset.removeProduct,button);return;}
  if(!e.target.closest('.v3-search-wrap'))hideSuggestions();
});
$('planBody').addEventListener('input',function(e){var input=e.target.closest('[data-cart-qty]');if(input){input.dataset.quantityEditing='true';if(e.isComposing)input.dataset.composing='true';commitPlanQuantity(input,false);}});
$('planBody').addEventListener('compositionstart',function(e){var input=e.target.closest('[data-cart-qty]');if(input){input.dataset.composing='true';planQuantityDrafts.set(input.dataset.cartQty,input.value);}});
$('planBody').addEventListener('compositionend',function(e){var input=e.target.closest('[data-cart-qty]');if(input){delete input.dataset.composing;commitPlanQuantity(input,true);}});
$('planBody').addEventListener('keydown',function(e){
  var input=e.target.closest('[data-cart-qty]');
  if(!input||e.defaultPrevented||e.isComposing||e.keyCode===229||input.dataset.composing==='true'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();stepPlanQuantity(input.closest('.v3-plan-line').querySelector(e.key==='ArrowUp'?'[data-cart-plus]':'[data-cart-minus]'));}
  else if(e.key==='Enter'&&!e.repeat){e.preventDefault();if(commitPlanQuantity(input,true)===null)focusPlanQuantity(input);}
});
$('planBody').addEventListener('change',function(e){commitPlanQuantity(e.target.closest('[data-cart-qty]'),true);});
$('planBody').addEventListener('focusout',function(e){commitPlanQuantity(e.target.closest('[data-cart-qty]'),true);});
window.addEventListener('storage',function(e){if(e.key===cartKey||e.key===null){loadCart();updatePlan();}});
window.addEventListener('pageshow',function(e){if(e.persisted){restoreHomeLocation();syncExternalCategories();loadCart();updatePlan();}});
document.addEventListener('visibilitychange',function(){if(!document.hidden)syncExternalCategories();});
window.addEventListener('popstate',restoreHomeLocation);
function updateHomeNavigation() {
  homeNavFrame=0;if(document.hidden)return;
  var navLinks=document.querySelectorAll('[data-nav-section]'),dockLinks=document.querySelectorAll('[data-dock-section]');
  if(!navLinks.length&&!dockLinks.length)return;
  var header=document.querySelector('.v3-header'),height=window.innerHeight||document.documentElement.clientHeight;
  var line=Math.max(0,Math.min(height-1,(header?Math.max(0,header.getBoundingClientRect().bottom):0)+32));
  var paddingValue=getComputedStyle(document.scrollingElement||document.documentElement).scrollPaddingTop,padding=parseFloat(paddingValue)||0;
  if(paddingValue.indexOf('%')!==-1)padding=padding*height/100;
  var positions={},readingLines={};['stages','suppliers','services','lead'].forEach(function(id){
    var section=$(id);if(!section)return;positions[id]=section.getBoundingClientRect();
    // Anchor landing combines the root scroll padding and the section margin.
    var margin=parseFloat(getComputedStyle(section).scrollMarginTop)||0;
    readingLines[id]=Math.max(line,Math.min(height-1,padding+margin+2));
  });
  function contains(id){var rect=positions[id],edge=readingLines[id];return !!rect&&rect.top<=edge&&rect.bottom>edge;}
  var current=['stages','suppliers','services'].find(contains)||'',dock=['stages','lead'].find(contains)||'main';
  navLinks.forEach(function(link){
    var active=link.dataset.navSection===current;link.classList.toggle('is-active',active);
    if(active){if(link.getAttribute('aria-current')!=='location')link.setAttribute('aria-current','location');}else if(link.hasAttribute('aria-current'))link.removeAttribute('aria-current');
  });
  dockLinks.forEach(function(link){
    var active=link.dataset.dockSection===dock,value=dock==='main'?'page':'location';
    if(active){if(link.getAttribute('aria-current')!==value)link.setAttribute('aria-current',value);}else if(link.hasAttribute('aria-current'))link.removeAttribute('aria-current');
  });
}
function queueHomeNavigation(){if(!document.hidden&&!homeNavFrame&&document.querySelector('[data-nav-section],[data-dock-section]'))homeNavFrame=requestAnimationFrame(updateHomeNavigation);}
function cancelHomeNavigation(){if(homeNavFrame)cancelAnimationFrame(homeNavFrame);homeNavFrame=0;}
loadCart();loadDraft();renderLeadCats();renderCategories();updatePlan();renderCinema();renderSearch(false);supplierButtons();
if($('leadBootStatus')){
  var form=$('leadForm'),early=form.querySelectorAll('[data-edited-early]');
  var mobile=$('lfPhone'),normal=mobile.value.normalize('NFKC').trim().replace(/[\s()–—-]+/g,'').replace(/^(?:\+86|0086|86)(?=1[3-9]\d{9}$)/,'');
  if(/^1[3-9]\d{9}$/.test(normal))mobile.value=normal;
  if(early.length)saveDraft();
  $('leadBootStatus').hidden=true;
  form.setAttribute('aria-busy','false');$('leadSubmit').disabled=false;
}
// Shared B2B tools use the existing transaction-aware cart and draft state.
// This keeps quantity edits and unsaved local operations in one place.
window.JXHomeProcurementV35 = {
  snapshot:function(){syncExternalCategories();loadCart();return {cart:cart.map(function(line){return {id:line.id,qty:line.qty};}),categories:Array.from(picked)};},
  updateProduct:function(id,quantity,operation){
    if(!productMap.has(id)||operation!=='remove'&&(!Number.isInteger(quantity)||quantity<1||quantity>9999))return false;
    var saved=saveCart({type:operation==='remove'?'remove':operation==='add'?'add':'set',id:id,qty:quantity});
    // The existing setter intentionally ignores a missing line; adding one is
    // explicit so a room plan can safely introduce a new, verified SKU.
    if(operation!=='remove'&&!cart.some(function(line){return line.id===id;}))saved=saveCart({type:'add',id:id,qty:quantity})&&saved;
    updatePlan();window.dispatchEvent(new CustomEvent('jx:cart-change',{detail:{lines:cart.length}}));return saved;
  },
  removeCategory:function(name){picked.delete(name);renderLeadCats();syncSelections();updatePlan();var saved=saveDraft();window.dispatchEvent(new CustomEvent('jx:cart-change',{detail:{lines:cart.length}}));return saved;},
  refresh:function(){syncExternalCategories();loadCart();renderLeadCats();syncSelections();updatePlan();}
};
// The current five-page shell owns its own navigation. Only legacy in-page
// controls need this section observer and its scroll geometry reads.
if(document.querySelector('[data-nav-section],[data-dock-section]')){
  window.addEventListener('scroll',queueHomeNavigation,{passive:true});
  window.addEventListener('resize',queueHomeNavigation,{passive:true});
  window.addEventListener('load',queueHomeNavigation);
  if('IntersectionObserver' in window){
    var navObserver=new IntersectionObserver(queueHomeNavigation,{rootMargin:'-80px 0px -55% 0px',threshold:[0,1]});
    ['stages','suppliers','services','lead'].forEach(function(id){if($(id))navObserver.observe($(id));});
  }
}
queueHomeNavigation();
if(homeDialogHistory)homeDialogHistory.start();
if(params.get('plan')==='1'&&!document.querySelector('dialog[open]')){renderPlan();openDialog($('planDialog'),document.querySelector('[data-open-plan]'));}
initHomeReading();
requestHome('/api/public/session',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null;}).then(function(result){
  if(!result||!result.ok)return;var user=result.user||result;
  if(!$('lfHotel').value&&!$('lfHotel').hasAttribute('data-edited-early'))$('lfHotel').value=user.company||user.organizationName||'';
  if(!$('lfName').value&&!$('lfName').hasAttribute('data-edited-early'))$('lfName').value=user.name||'';
  if(!$('lfPhone').value&&!$('lfPhone').hasAttribute('data-edited-early'))$('lfPhone').value=user.phone||'';
}).catch(function(){});
})();
