(function () {
  'use strict';
  if (window.JXSupplierPreviewV32) return;
  var dataNode = document.getElementById('supplierProfilesV32');
  var dialog = document.getElementById('supplierPreviewV32');
  if (!dataNode || !dialog || typeof dialog.showModal !== 'function') return;
  var profiles;
  try { profiles = JSON.parse(dataNode.textContent || '[]'); } catch (_) { return; }
  if (!Array.isArray(profiles)) return;
  var supplementalNode = document.getElementById('supplierSupplementalV32');
  if (supplementalNode) try { var supplemental = JSON.parse(supplementalNode.textContent || '[]'); if (Array.isArray(supplemental)) profiles = profiles.concat(supplemental); } catch (_) {}
  var byId = new Map(), byPath = new Map();
  profiles.forEach(function (profile) {
    if (!profile || typeof profile.id !== 'string' || typeof profile.name !== 'string') return;
    byId.set(profile.id, profile); byPath.set(profile.href, profile);
    (profile.aliases || []).forEach(function (alias) { byPath.set('/hotel/gys/' + alias, profile); });
  });
  var content = document.getElementById('supplierPreviewContentV32');
  var title = document.getElementById('supplierPreviewTitleV32');
  var feedback = document.getElementById('supplierPreviewFeedbackV32');
  var addButton = dialog.querySelector('[data-supplier-add]');
  var brief = dialog.querySelector('[data-supplier-brief]');
  var active = null, opener = null, bodyLock = null, closing = null, backdropDown = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var draftKey = 'jx-procurement-draft-v2';
  var stageNames = {fit:'筹建装修',open:'开业筹备',run:'日常运营'};
  var arrow = '';

  function escapeHTML(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function tr(value) { return window.JXI18n ? window.JXI18n.t(value) : value; }
  function localizedLink(value) { return window.JXI18n ? window.JXI18n.link(value) : value; }
  function motionOff() { return reduce.matches || document.documentElement.dataset.experienceMotion === 'off' || navigator.connection && navigator.connection.saveData; }
  function profileFromLink(link) {
    if (!link || link.hasAttribute('data-supplier-full-page') || link.hasAttribute('data-supplier-external') || link.hasAttribute('download')) return null;
    var explicit = link.getAttribute('data-supplier-preview');
    if (explicit && byId.has(explicit)) return byId.get(explicit);
    try {
      var url = new URL(link.getAttribute('href') || '', location.href);
      if (url.origin !== location.origin) return null;
      return byPath.get((globalThis.JXPublicMobile?.physical(url.href)||url.pathname).replace(/\/$/, '')) || null;
    } catch (_) { return null; }
  }
  function readDraft() {
    var saved = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {categories:[]};
    return saved;
  }
  function isPicked(category) {
    try { var draft = readDraft(); return Array.isArray(draft.categories) && draft.categories.indexOf(category) !== -1; } catch (_) { return false; }
  }
  function updateAdd() {
    if (!active) return;
    var picked = isPicked(active.category);
    addButton.textContent = tr(picked ? '已加入清单' : '加入清单');
    addButton.setAttribute('aria-pressed', String(picked));
  }
  function lock() {
    if (bodyLock) return;
    var lenis = window.JXMotionV32 && window.JXMotionV32.lenis;
    bodyLock = {x:window.scrollX,y:window.scrollY,html:document.documentElement.style.overflow,body:document.body.style.overflow,lenis:lenis,stopped:lenis ? lenis.isStopped : true};
    if (lenis && !bodyLock.stopped) lenis.stop();
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    document.documentElement.setAttribute('data-supplier-drawer-open', '');
  }
  function unlock() {
    if (!bodyLock) return;
    var prior = bodyLock; bodyLock = null;
    document.documentElement.style.overflow = prior.html; document.body.style.overflow = prior.body;
    document.documentElement.removeAttribute('data-supplier-drawer-open');
    if (Math.abs(window.scrollY - prior.y) > 1) window.scrollTo({left:prior.x,top:prior.y,behavior:'instant'});
    if (prior.lenis && !prior.stopped) prior.lenis.start();
  }
  function renderProfile(profile) {
    var cover = '<div class="sq32-cover'+(profile.id==='wash'?' sq32-cover--contain':'')+'"><img src="'+escapeHTML(profile.image)+'" width="960" height="600" alt="" decoding="async"><div class="sq32-cover-label"><span>主营品类</span><p>'+escapeHTML(profile.category)+'</p></div></div>';
    var source = profile.directPhone ? '<div class="sq32-section sq32-source"><h2>供应商联系电话</h2><a href="tel:'+escapeHTML(profile.directPhone.replace(/[^0-9+]/g,''))+'">'+escapeHTML(profile.directPhone)+'</a></div>' : '';
    if (profile.supplemental) return cover+'<div class="sq32-content"><p class="sq32-summary">'+escapeHTML(profile.summary)+'</p>'+source+'<div class="sq32-source-link"><a href="'+escapeHTML(profile.href)+'" data-supplier-full-page>查看完整资料与案例'+arrow+'</a></div></div>';
    return cover + '<div class="sq32-content"><div class="sq32-stages" aria-label="适配阶段">'+profile.stages.map(function(stage){return '<span>'+stageNames[stage]+'</span>';}).join('')+'</div><p class="sq32-summary">'+escapeHTML(profile.summary)+'</p>' +
      '<section class="sq32-section"><h2>解决什么问题</h2><p>'+escapeHTML(profile.problem)+'</p></section>' +
      '<section class="sq32-section"><h2>适合哪类酒店</h2><p>'+escapeHTML(profile.fit)+'</p></section>' +
      '<section class="sq32-section"><h2>主营范围</h2><ul class="sq32-scopes">'+profile.scopes.map(function(item){return '<li>'+escapeHTML(item)+'</li>';}).join('')+'</ul></section>' +
      '<section class="sq32-section"><h2>采购时的优势</h2><ul class="sq32-list">'+profile.advantages.map(function(item){return '<li>'+escapeHTML(item)+'</li>';}).join('')+'</ul></section>' +
      '<section class="sq32-section sq32-quote"><h2>核价前准备</h2><ol>'+profile.quote.map(function(item,index){return '<li><span aria-hidden="true">0'+(index+1)+'</span><p>'+escapeHTML(item)+'</p></li>';}).join('')+'</ol></section>' + source + (profile.originalHtml || '') +
      '<div class="sq32-source-link"><a href="'+escapeHTML(profile.href)+'" data-supplier-full-page>查看完整资料与案例'+arrow+'</a>' +
      (profile.website ? '<a href="'+escapeHTML(profile.website)+'" target="_blank" rel="noopener noreferrer" data-supplier-external>品牌官网<span aria-hidden="true">↗</span></a>' : '')+'</div></div>';
  }
  function supplierLinks(profile, trigger) {
    var context = new URL(location.href);
    var card = trigger?.closest?.('[data-supplier-id]');
    var request = card?.querySelector?.('.sp-card-request');
    // A catalogue card carries the selected service even for a multi-service firm.
    var category = profile.category, slug = '';
    var city = context.searchParams.get('projectCity');
    if (request) {
      var selected = new URL(request.href, location.href);
      if (selected.origin === context.origin && selected.searchParams.get('vendor') === profile.id) {
        city = selected.searchParams.get('projectCity') || city;
        category = selected.searchParams.get('category') || category;
        var filter = context.searchParams.get('category');
        if (profile.categorySlugs?.includes(filter)) slug = filter;
      }
    }
    var params = new URLSearchParams({category:category,vendor:profile.id});
    var detail = new URL(profile.href, context);
    if (/^(南昌|九江|景德镇|上饶|鹰潭|抚州|宜春|新余|萍乡|吉安|赣州)市$/.test(city)) {
      params.set('projectCity', city);
      detail.searchParams.set('projectCity', city);
    }
    if (slug) detail.searchParams.set('category',slug);
    return {brief:'/hotel?'+params.toString()+'#lead', detail:detail.pathname+detail.search};
  }
  function open(profile, trigger) {
    if (!profile) return false;
    if (closing) { closing.cancel(); closing = null; }
    var links = supplierLinks(profile, trigger);
    var requested = new URL(links.brief,location.href).searchParams.get('category');
    active = requested && requested!==profile.category ? Object.assign({},profile,{category:requested}) : profile;
    opener = trigger || document.activeElement;
    title.textContent = profile.name; content.innerHTML = renderProfile(active);
    brief.href = localizedLink(links.brief);
    brief.textContent = tr('带入需求单');
    content.querySelectorAll('[data-supplier-full-page]').forEach(function(link){link.href=localizedLink(links.detail);});
    feedback.hidden = true; feedback.textContent = ''; updateAdd();
    if (window.JXI18n) window.JXI18n.refresh(dialog);
    if (!dialog.open) {
      try { dialog.showModal(); } catch (_) { active = null; opener = null; return false; }
      lock();
    }
    dialog.dataset.supplierId = profile.id; content.scrollTop = 0;
    title.focus({preventScroll:true});
    if (!motionOff() && dialog.animate) dialog.animate([{transform:'translate3d(48px,0,0)',opacity:.3},{transform:'translate3d(-3px,0,0)',opacity:1,offset:.74},{transform:'translate3d(0,0,0)',opacity:1}],{duration:470,easing:'cubic-bezier(.2,.8,.2,1)'});
    if (window.JXExperienceV3) window.JXExperienceV3.refresh(dialog);
    return true;
  }
  function finishClose(restore) {
    if (closing) { closing.cancel(); closing = null; }
    if (dialog.open) dialog.close();
    unlock();
    if (restore && opener && opener.isConnected && !opener.closest('[hidden],[inert]')) opener.focus({preventScroll:true});
    active = null; opener = null; delete dialog.dataset.supplierId;
  }
  function close(immediate, restore) {
    if (!dialog.open) { unlock(); return; }
    if (closing) { if (!immediate) return; closing.cancel(); closing = null; }
    if (immediate || motionOff() || !dialog.animate) { finishClose(restore !== false); return; }
    closing = dialog.animate([{transform:'translate3d(0,0,0)',opacity:1},{transform:'translate3d(38px,0,0)',opacity:0}],{duration:210,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    closing.onfinish = function () { finishClose(restore !== false); };
  }
  function addCategory(category, source) {
    var detail = {category:category,source:source,handled:false,saved:false};
    document.dispatchEvent(new CustomEvent('jx:add-procurement-category',{detail:detail}));
    if (detail.handled) return detail.saved;
    try {
      var draft = readDraft();
      var names = Array.isArray(draft.categories) ? draft.categories.filter(function(name){return typeof name==='string';}) : [];
      draft.categories = Array.from(new Set(names.concat(category)));
      sessionStorage.setItem(draftKey,JSON.stringify(draft));
      return true;
    } catch (_) { return false; }
  }
  function add() {
    if (!active) return;
    var already = isPicked(active.category), saved = addCategory(active.category,addButton);
    feedback.textContent = tr(saved ? already ? '该品类已在清单中。' : '采购品类已加入清单。' : '浏览器未能保存清单。请点击“带入需求单”继续填写。');
    feedback.hidden = false; feedback.dataset.tone = saved ? 'success' : 'error'; updateAdd();
    window.dispatchEvent(new CustomEvent('jx:cart-change',{detail:{category:active.category,source:addButton}}));
    if (saved && !already) {
      window.dispatchEvent(new CustomEvent('jx:procurement-added',{detail:{source:addButton,category:active.category}}));
      document.querySelectorAll('[data-site-cart-count]').forEach(function(badge){if(!motionOff()&&badge.animate)badge.animate([{transform:'scale(1)'},{transform:'scale(1.28)',offset:.4},{transform:'scale(1)'}],{duration:400,easing:'cubic-bezier(.18,.8,.3,1)'});});
    }
  }
  document.addEventListener('click',function(event){
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    var link = event.target.closest('a[href],[data-supplier-preview]'), profile = profileFromLink(link);
    if (!profile || link.target && link.target !== '_self') return;
    if (open(profile,link)) event.preventDefault();
  });
  dialog.querySelector('[data-supplier-close]').addEventListener('click',function(){close(false);});
  dialog.addEventListener('cancel',function(event){event.preventDefault();close(false);});
  dialog.addEventListener('close',function(){unlock();});
  dialog.addEventListener('pointerdown',function(event){backdropDown=event.target===dialog&&outside(event);});
  dialog.addEventListener('pointerup',function(event){if(backdropDown&&event.target===dialog&&outside(event))close(false);backdropDown=false;});
  function outside(event) { var rect=dialog.getBoundingClientRect();return event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom; }
  dialog.addEventListener('keydown',function(event){
    if(event.key!=='Tab')return;
    var nodes=Array.from(dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')).filter(function(el){return el.getClientRects().length&&!el.closest('[hidden]');});
    if(!nodes.length){event.preventDefault();title.focus({preventScroll:true});return;}
    var first=nodes[0],last=nodes[nodes.length-1];
    if(event.shiftKey&&(document.activeElement===first||document.activeElement===title)){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  addButton.addEventListener('click',add);
  brief.addEventListener('click',function(event){if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)close(true,false);});
  document.addEventListener('jx:languagechange',function(){if(dialog.open){updateAdd();brief.href=localizedLink(brief.getAttribute('href'));}});
  window.addEventListener('pagehide',function(){close(true,false);});
  window.addEventListener('pageshow',function(){if(!dialog.open)unlock();});
  window.JXSupplierPreviewV32={open:function(id,trigger){return open(byId.get(id)||byPath.get('/hotel/gys/'+id),trigger);},close:function(){close(false);}};
})();
