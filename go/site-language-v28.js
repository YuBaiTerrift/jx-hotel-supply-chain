(function () {
  'use strict';
  var core=window.JXI18nCore;
  if(!core||window.JXI18n)return;
  var dictionaryTask=null,loaded=document.documentElement.lang==='en';
  function loadEnglish(){
    if(loaded)return Promise.resolve();
    if(dictionaryTask)return dictionaryTask;
    var data=document.getElementById('siteI18nData'),path=data&&data.getAttribute('data-language-source');
    if(!path||typeof createTranslator!=='function'){loaded=true;return Promise.resolve();}
    var ctrl=new AbortController(),timer=setTimeout(function(){ctrl.abort();},9000);
    dictionaryTask=window.JXPublicMobile.mobileFetch(path,{signal:ctrl.signal,credentials:'omit'}).then(function(response){
      if(!response.ok)throw new Error('Dictionary unavailable');
      return response.json();
    }).then(function(dict){
      if(!dict.messages||!Array.isArray(dict.patterns))throw new Error('Dictionary unavailable');
      core=window.JXI18nCore=createTranslator(dict);loaded=true;
    }).finally(function(){clearTimeout(timer);dictionaryTask=null;});
    return dictionaryTask;
  }
  var language=document.documentElement.getAttribute('data-site-language')==='en'?'en':'zh';
  var textRecords=new WeakMap(),attributeRecords=new WeakMap(),linkRecords=new WeakMap();
  var textHistory=new WeakMap(),hydratedTitles=new WeakSet();
  var renderedSources=new Map();
  var skip='script,style,textarea,input,pre,code,[contenteditable],[translate="no"],[data-i18n-skip],[data-user-content]';
  var attrNames=['placeholder','title','aria-label','aria-description','aria-valuetext','alt'];
  var applying=false, languageIntent=0, revision=0, queuedLanguage=null, requestedLanguage=null;
  var subscribers=new Set(), animations=new Set(), observer=null;
  var observerOptions={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrNames.concat(['content','href','data-jxi-zh','data-jxi-en','data-zh','data-en','data-i18n'])};
  function sourceOf(value){return /[\u3400-\u9fff]/.test(value)?value:(core.source(value)||value);}
  var quantityUnits={'件':['item','items'],'套':['set','sets'],'台':['unit','units'],'间':['room','rooms']};
  function quantityUnit(value,count){
    var unit=String(value==null?'':value);
    return language==='en'&&Object.prototype.hasOwnProperty.call(quantityUnits,unit)?quantityUnits[unit][Number(count)===1?0:1]:unit;
  }
  function originalText(node,value){
    var prior=textHistory.get(node.parentElement);
    return prior&&prior.has(value)?prior.get(value):renderedSources.has(value)?renderedSources.get(value):value;
  }
  function fixedText(node){
    var parent=node.parentElement;
    if(!parent)return null;
    if(!String(node.nodeValue||'').trim())return null;
    if(parent.childNodes&&Array.from(parent.childNodes).filter(function(child){return child.nodeType===3&&String(child.nodeValue||'').trim();}).length>1)return null;
    // Explicit language pairs are authoritative. Never infer a new canonical
    // source from text another controller has just rendered in English.
    var zh=parent.getAttribute('data-jxi-zh')||parent.getAttribute('data-zh');
    var en=parent.getAttribute('data-jxi-en')||parent.getAttribute('data-en');
    var key=parent.getAttribute('data-i18n'), data=window.JX_DATA&&window.JX_DATA.i18n;
    if(key&&data&&data.zh&&typeof data.zh[key]==='string'){
      zh=data.zh[key];en=data.en&&data.en[key]||core.t(zh,'en');
    }
    return zh!=null&&en!=null?{zh:zh,en:en}:null;
  }
  function text(node){
    if(!node.parentElement||node.parentElement.closest(skip))return;
    var record=textRecords.get(node),raw=node.nodeValue;
    if(!record){
      var previous=node.previousSibling,original;
      if(previous&&previous.nodeType===8&&previous.nodeValue.indexOf('jxi:')===0){
        try{
          var decoded=decodeURIComponent(previous.nodeValue.slice(4));
          if(raw===decoded||raw===core.t(decoded,'en')||raw===node.parentElement.getAttribute('data-jxi-en'))original=decoded;
        }catch(_){}
      }
      if(node.parentElement.tagName==='TITLE'&&!hydratedTitles.has(node.parentElement)){
        hydratedTitles.add(node.parentElement);
        if(node.parentElement.hasAttribute('data-jxi'))try{
          var title=JSON.parse(decodeURIComponent(node.parentElement.getAttribute('data-jxi'))).text;
          if(raw===title||raw===core.t(title,'en'))original=title;
        }catch(_){}
      }
      record={source:original==null?originalText(node,raw):original,last:raw};
      textRecords.set(node,record);
    }else if(raw!==record.last){record.source=originalText(node,raw);}
    var fixed=fixedText(node);
    if(fixed)record.source=fixed.zh;
    var next=fixed?fixed[language]:language==='en'&&node.parentElement.hasAttribute('data-jxi-en')?node.parentElement.getAttribute('data-jxi-en'):core.t(record.source,language);
    if(next!==record.source){
      var prior=textHistory.get(node.parentElement);
      if(!prior){prior=new Map();textHistory.set(node.parentElement,prior);}
      prior.set(next,record.source);
      if(prior.size>64)prior.delete(prior.keys().next().value);
    }
    record.last=next;
    if(raw!==next)node.nodeValue=next;
  }
  function linkURL(value){
    if(window.JXPublicMobile)return window.JXPublicMobile.route(value,language);
    if(!value||value[0]==='#'||/^(?:tel:|mailto:|javascript:|blob:|data:)/i.test(value))return value;
    try{
      var target=new URL(value,location.href);
      if(target.origin!==location.origin||!/^\/(?:home$|hotel(?:\/|$)|mall(?:\/|$)|jx$|zc$|share$|qr$|install$|field-guide\.html$|login\.html$|index\.html$|m$)/.test(target.pathname))return value;
      target.searchParams.set('lang',language);
      return target.pathname+target.search+target.hash;
    }catch(_){return value;}
  }
  function attributes(element){
    if(!element||element.nodeType!==1||element.closest('[translate="no"],[data-i18n-skip]'))return;
    if(element.tagName==='OPTION'&&!element.hasAttribute('value')&&element.textContent){
      element.setAttribute('value',element.textContent);
    }
    var records=attributeRecords.get(element);
    if(!records){
      records={};attributeRecords.set(element,records);
      var originals={};
      if(element.hasAttribute('data-jxi'))try{originals=JSON.parse(decodeURIComponent(element.getAttribute('data-jxi')));}catch(_){}
      Object.keys(originals).forEach(function(name){if(name!=='text')records[name]={source:originals[name],last:element.getAttribute(name)};});
    }
    var names=attrNames;
    if(element.tagName==='META'&&/^(description|og:title|og:description|twitter:title|twitter:description)$/.test(element.getAttribute('name')||element.getAttribute('property')||''))names=attrNames.concat('content');
    names.forEach(function(name){
      if(!element.hasAttribute(name))return;
      var raw=element.getAttribute(name),record=records[name];
      if(!record){record={source:renderedSources.get(raw)||raw,last:raw};records[name]=record;}
      else if(raw!==record.last)record.source=renderedSources.get(raw)||(core.t(record.source,'en')===raw?record.source:raw);
      var next=core.t(record.source,language);record.last=next;
      if(raw!==next)element.setAttribute(name,next);
    });
    if(element.tagName==='A'&&element.hasAttribute('href')&&!element.hasAttribute('download')){
      var href=element.getAttribute('href'),link=linkRecords.get(element);
      if(!link||href!==link.last)link={source:href,last:href};
      var nextHref=linkURL(link.source);link.last=nextHref;linkRecords.set(element,link);
      if(href!==nextHref)element.setAttribute('href',nextHref);
    }
    if(element.tagName==='FORM'&&(element.getAttribute('method')||'get').toLowerCase()==='get'&&element.hasAttribute('action')){
      var action=element.getAttribute('action');
      if(!/^\/api(?:\/|$)/.test(action)){
        var input=element.querySelector('input[name="lang"]');
        if(!input){input=document.createElement('input');input.type='hidden';input.name='lang';element.appendChild(input);}
        input.value=language;
      }
    }
  }
  function scan(root){
    if(!root||root.nodeType===8)return;
    if(root.nodeType===3){
      if(root.parentElement&&root.parentElement.tagName==='OPTION')attributes(root.parentElement);
      text(root);return;
    }
    if(root.nodeType===1)attributes(root);
    var walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    var node;
    while((node=walker.nextNode())){
      if(node.nodeType===1)attributes(node);else text(node);
    }
  }
  function toggleState(){
    document.querySelectorAll('[data-site-language-toggle]').forEach(function(button){
      var label=language==='en'?'中文 · Switch to Chinese':'EN · 切换到英文';
      if(button.classList.contains('jx-dialog-language')){
        var caption=language==='en'?'中文':'EN';
        if(button.textContent!==caption)button.textContent=caption;
        button.lang=language==='en'?'zh-CN':'en';
      }
      if(button.getAttribute('data-language')!==language)button.setAttribute('data-language',language);
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      if(button.getAttribute('title')!==label)button.setAttribute('title',label);
    });
  }
  function savePreference(){
    try{document.cookie='jx_site_lang='+language+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');}catch(_){}
  }
  function stopMorph(){
    animations.forEach(function(animation){try{animation.cancel();}catch(_){}});animations.clear();
  }
  function fadeBodyCopy(){
    stopMorph();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    // Core headings use the real glyph-powder canvas. Only supporting copy
    // fades; form values, interactive controls and geometry remain untouched.
    var candidates=document.querySelectorAll('main p:not([data-language-dust]),.site-footer-inner');
    Array.from(candidates).filter(function(el){var r=el.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight&&!el.closest('form,[data-user-content],[contenteditable],[hidden],[inert],dialog:not([open])');}).slice(0,18).forEach(function(el){
      if(typeof el.animate!=='function')return;
      var animation=el.animate([{opacity:.58},{opacity:1}],{duration:400,easing:'ease-out'});
      animations.add(animation);if(animation.finished)animation.finished.then(function(){animations.delete(animation);},function(){animations.delete(animation);});
    });
  }
  function atmosphere(){return window.JXInk48||window.JXAtmosphereV32||window.JXAtmosphereV30;}
  function cancelLanguageIntent(reason){
    languageIntent++;requestedLanguage=null;
    var visual=atmosphere();
    try{if(visual&&visual.cancelLanguage)visual.cancelLanguage(reason||'interrupted');}catch(_){}
  }
  function requestLanguage(button){
    if(language==='zh'&&!loaded){
      if(button.getAttribute('aria-busy')==='true')return;
      button.setAttribute('aria-busy','true');
      var ticket=++languageIntent;
      loadEnglish().then(function(){
        if(ticket===languageIntent&&language==='zh')requestLanguage(button);
      }).catch(function(){
        // Do not reload over a draft when the connection is down.
        var row=document.getElementById('languageRetry');
        if(!row){row=document.createElement('div');row.id='languageRetry';row.setAttribute('role','alert');document.body.append(row);}
        row.textContent='切换失败，请重试 · Please reconnect and retry';row.hidden=false;
        setTimeout(function(){row.hidden=true;},4200);
      }).finally(function(){button.removeAttribute('aria-busy');});
      return;
    }
    var next=(requestedLanguage||language)==='en'?'zh':'en',intent=++languageIntent;
    requestedLanguage=next;
    function apply(){
      if(intent!==languageIntent)return false;
      requestedLanguage=null;setLanguage(next,{morphIntent:intent});return true;
    }
    function fallback(){
      if(intent!==languageIntent)return;
      cancelLanguageIntent('fallback');setLanguage(next);
    }
    var powder=window.JXInk48||window.textPowderMorph||atmosphere();
    if(!powder||typeof powder.triggerLanguageMorph!=='function'){apply();return;}
    try{
      Promise.resolve(powder.triggerLanguageMorph(apply,button)).then(function(){
        if(intent===languageIntent)requestedLanguage=null;
      },fallback);
    }catch(_){fallback();}
  }
  function pauseObserver(){if(observer&&observer.disconnect)observer.disconnect();}
  function resumeObserver(){if(observer){if(observer.takeRecords)observer.takeRecords();observer.observe(document.documentElement,observerOptions);}}
  function setLanguage(next,options){
    options=options||{};
    if(next!=='en'&&next!=='zh')return;
    if(next==='en'&&!loaded){loadEnglish().then(function(){setLanguage(next,options);}).catch(function(){});return;}
    if(applying){queuedLanguage={language:next,options:options};return;}
    var visual=atmosphere(),externalMorph=!!(visual&&visual.isLanguageMorphApplying),dust=null;
    if(!externalMorph&&options.morphIntent!==languageIntent)cancelLanguageIntent(options.history?'history':'replaced');
    if(next===language)return;
    try{if(!externalMorph&&!options.history&&visual)dust=visual.prepareLanguage();}catch(_){}
    var previous=language;
    var story=window.JXScrollStoryV32,storyAnchor=null;
    if(!options.history&&story&&typeof story.captureLanguageAnchor==='function'){
      try{storyAnchor=story.captureLanguageAnchor();}catch(_){}
    }
    var anchor=null,top=0;
    // At the top, a taller translation must not pull a lower heading into the
    // role of a reading anchor and scroll the new hero beneath the header.
    if(!options.history&&window.scrollY>2&&!document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])')){
      var header=document.querySelector('.site-header,.jl-bar'),edge=header?header.getBoundingClientRect().bottom:0;
      anchor=Array.from(document.querySelectorAll('main section[id], main h2')).find(function(el){var rect=el.getBoundingClientRect();return rect.top>=edge&&rect.top<innerHeight;})||null;
      if(anchor)top=anchor.getBoundingClientRect().top;
    }
    language=next;revision++;applying=true;pauseObserver();stopMorph();
    var previousError=document.getElementById('languageRetry');if(previousError)previousError.hidden=true;
    document.documentElement.lang=language==='en'?'en':'zh-CN';
    document.documentElement.setAttribute('data-site-language',language);
    savePreference();
    var canonical=document.querySelector('link[rel="canonical"]');
    if(canonical){
      var dest=new URL(canonical.href,location.href);
      if(language==='en')dest.searchParams.set('lang','en');else dest.searchParams.delete('lang');
      canonical.href=dest.href;
      document.querySelector('meta[property="og:url"]')?.setAttribute('content',dest.href);
    }
    var url=new URL(location.href);url.searchParams.set('lang',language);
    if(!options.history)try{history.replaceState(history.state,'',url.pathname+url.search+url.hash);}catch(_){}
    scan(document.documentElement);toggleState();
    var detail={language:language,previous:previous,revision:revision};
    subscribers.forEach(function(listener){try{listener(language,detail);}catch(error){if(window.console)console.error('Language subscriber failed',error);}});
    document.dispatchEvent(new CustomEvent('jx:languagechange',{detail:detail}));
    // Existing product and scene controllers may render during this event.
    // Reconcile those nodes within the same transaction, before the next paint.
    scan(document.documentElement);toggleState();applying=false;resumeObserver();
    if(!options.history&&!window.JXInk48)fadeBodyCopy();
    var sceneRestored=false;
    if(!options.history&&storyAnchor!=null&&story&&typeof story.restoreLanguageAnchor==='function'){
      try{sceneRestored=story.restoreLanguageAnchor(storyAnchor)===true;}catch(_){}
    }
    if(!sceneRestored&&anchor&&anchor.isConnected){var delta=anchor.getBoundingClientRect().top-top;if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:'instant'});}
    try{if(!externalMorph&&visual)visual.finishLanguage(dust);}catch(_){}
    if(queuedLanguage){var queued=queuedLanguage;queuedLanguage=null;setLanguage(queued.language,queued.options);}
    return language;
  }
  window.JXI18n={
    get language(){return language;},
    get revision(){return revision;},
    t:function(value){var source=sourceOf(String(value==null?'':value)),result=core.t(source,language);if(result!==source){renderedSources.set(result,source);if(renderedSources.size>4000)renderedSources.delete(renderedSources.keys().next().value);}return result;},
    toEnglish:function(value){return core.t(value,'en');},
    source:sourceOf,
    quantityUnit:quantityUnit,
    searchText:function(value){return core.searchText(value);},
    link:linkURL,
    setLanguage:setLanguage,
    subscribe:function(listener,options){
      if(typeof listener!=='function')throw new TypeError('Language subscriber must be a function');
      subscribers.add(listener);if(options&&options.immediate)listener(language,{language:language,previous:language,revision:revision});
      return function(){subscribers.delete(listener);};
    },
    refresh:function(root){pauseObserver();scan(root||document.documentElement);toggleState();resumeObserver();}
  };
  window.JXLanguageStore=window.JXI18n;
  observer=new MutationObserver(function(mutations){
    if(applying)return;
    var roots=new Set();
    mutations.forEach(function(mutation){
      if(mutation.type==='characterData')roots.add(mutation.target);
      else if(mutation.type==='attributes'){attributes(mutation.target);if(/^data-(?:jxi|zh|en|i18n)/.test(mutation.attributeName||''))roots.add(mutation.target);}
      else mutation.addedNodes.forEach(function(node){if(node.nodeType===1||node.nodeType===3)roots.add(node);});
    });
    pauseObserver();roots.forEach(function(root){if(root.isConnected)scan(root);});
    toggleState();resumeObserver();
  });
  observer.observe(document.documentElement,observerOptions);
  document.addEventListener('click',function(event){
    var button=event.target.closest('[data-site-language-toggle]');
    if(button){
      event.preventDefault();requestLanguage(button);
    }
  });
  window.addEventListener('popstate',function(){
    var next=new URL(location.href).searchParams.get('lang');
    if(next==='en'||next==='zh')setLanguage(next,{history:true});
    else cancelLanguageIntent('history');
  });
  window.addEventListener('pageshow',function(event){
    if(!event.persisted)return;
    var remembered;try{remembered=document.cookie.match(/(?:^|;\s*)jx_site_lang=(en|zh)(?:;|$)/)?.[1];}catch(_){}
    if(remembered&&remembered!==language)setLanguage(remembered,{history:true});
  });
  window.addEventListener('pagehide',function(){cancelLanguageIntent('pagehide');stopMorph();});
  // A native modal makes the page header inert. Keep an accessible switch
  // inside the active dialog, outside the body replaced by search/list renders.
  function decorateDialogs(){
    document.querySelectorAll('.pt35-dialog-head,.jx-modal-title,.sq32-dialog-head,.jl-cat-top,.site-access-head,.st-dialog-head,.sheet-head').forEach(function(head){
      if(head.querySelector('[data-site-language-toggle]'))return;
      var last=head.lastElementChild;
      if(!last||last.tagName!=='BUTTON')return;
      var b=document.createElement('button');
      b.type='button';b.className='jx-dialog-language';
      b.setAttribute('data-site-language-toggle','');b.setAttribute('translate','no');
      head.insertBefore(b,last);
    });
  }
  function ready(){
    decorateDialogs();scan(document.documentElement);toggleState();savePreference();
    function prime(e){
      if(!loaded&&language==='zh'&&!navigator.connection?.saveData&&e.target?.closest?.('[data-site-language-toggle]'))loadEnglish().catch(function(){});
    }
    document.addEventListener('focusin',prime);
    document.addEventListener('pointerover',prime,{passive:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
