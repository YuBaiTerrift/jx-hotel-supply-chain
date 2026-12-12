(function(){
'use strict';
if(window.JXProcurementV35)return;
var dialog=document.getElementById('procurementDialogV35'),body=document.getElementById('procurementDialogBodyV35'),heading=document.getElementById('procurementDialogTitleV35'),status=document.getElementById('procurementStatusV35');
if(!dialog||!body||!heading)return;
var data=window.JX_DATA;
if(!data){try{data=JSON.parse(document.getElementById('referenceContractsV32').textContent);}catch(_){return;}}
var categories=data.categories||[],products=data.mallItems||[],suppliers=(data.suppliers||[]).concat(data.supplementalSuppliers||[]);
var categoryMap=new Map(),productMap=new Map(products.map(function(p){return[p.id,p];})),supplierMap=new Map(suppliers.map(function(s){return[s.id,s];}));
categories.forEach(function(c){[c.slug,c.id,c.name,c.zh,c.en].forEach(function(key){if(key)categoryMap.set(key,c);});});
var localStore,sessionStore;try{localStore=window.localStorage;}catch(_){}try{sessionStore=window.sessionStorage;}catch(_){}
var cartKey='jx_mall_cart_v1',draftKey='jx-procurement-draft-v2',extraKey='jx_procurement_rfq_v35',sampleKey='jx_sample_draft_v35';
var enginePromise=null,engine=null,index=null,mode='',opener=null,lockState=null,renderRevision=0,searchTimer=0,printFrame=null;
var searchState={query:'',stage:'all',asset:'all'},calcValues={rooms:'60',segment:'midscale',beds:'1',par:'3',guests:'2',days:'3',projectionRooms:'0'},planRows=[],planGeneration=0,sharedRows=null,sampleContext={},samplePending=false,sampleResult=null;
var extraMemory={rows:[],notes:{},autoNotes:{},project:''},sampleValues=readSample();
sampleResult=sampleValues._receiptId||null;
var esc=function(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var tr=function(value){return window.JXI18n?window.JXI18n.t(value):value;};
function language(){return window.JXI18n&&window.JXI18n.language==='en'?'en':'zh';}
function bi(value){return typeof value==='string'?tr(value):value?value[language()]||value.zh||'':'';}
function fmt(key,values){var out=tr(key);Object.keys(values||{}).forEach(function(k){out=out.replaceAll('{'+k+'}',String(values[k]));});return out;}
function unit(value,qty){
  var raw=String(value||'项').trim();
  if(language()!=='en')return raw;
  var units={'件':['item','items'],'套':['set','sets'],'台':['unit','units'],'间':['room','rooms'],'条':['piece','pieces'],'项':['item','items']};
  if(Object.prototype.hasOwnProperty.call(units,raw))return units[raw][Number(qty)===1?0:1];
  var translated=window.JXI18n&&window.JXI18n.quantityUnit?window.JXI18n.quantityUnit(raw,qty):raw;
  return translated===raw?tr(raw):translated;
}
function refreshQuantityUnit(input,value,qty){if(!input||!Number.isInteger(qty)||qty<1)return;var label=input.closest('label'),caption=label&&label.querySelector('span');if(caption)caption.textContent=unit(value,qty);}
function money(value){return '¥'+Number(value).toLocaleString(language()==='en'?'en-US':'zh-CN');}
function signal(message,tone){status.textContent=message;status.dataset.tone=tone||'success';status.hidden=!message;}
function notify(message,tone){if(dialog.open)signal(message,tone);else if(window.JXUI&&window.JXUI.notify)window.JXUI.notify(message,{tone:tone||'success'});}
function safeJSON(storage,key,fallback){try{var value=JSON.parse(storage.getItem(key)||'null');return value&&typeof value==='object'?value:fallback;}catch(_){return fallback;}}
function extra(){var read=safeJSON(localStore,extraKey,null);if(read&&Array.isArray(read.rows))extraMemory={rows:read.rows.slice(0,100).filter(function(r){return r&&typeof r.key==='string'&&typeof r.category==='string';}),notes:read.notes&&typeof read.notes==='object'&&!Array.isArray(read.notes)?read.notes:{},autoNotes:read.autoNotes&&typeof read.autoNotes==='object'&&!Array.isArray(read.autoNotes)?read.autoNotes:{},project:typeof read.project==='string'?read.project.slice(0,80):''};return extraMemory;}
function planningUnitSignature(value){return JSON.stringify((value&&Array.isArray(value.rows)?value.rows:[]).filter(function(row){return row&&row.product&&row.unit;}).map(function(row){return[row.product,row.unit];}).sort(function(a,b){return a[0].localeCompare(b[0]);}));}
function saveExtra(value){extraMemory=value;try{var previous=safeJSON(localStore,extraKey,null);localStore.setItem(extraKey,JSON.stringify(value));if(planningUnitSignature(previous)!==planningUnitSignature(value))window.dispatchEvent(new CustomEvent('jx:rfq-units-change'));return true;}catch(_){return false;}}
function readSample(){var raw=safeJSON(sessionStore,sampleKey,{}),out={};[['company',80],['contactName',40],['phone',22],['city',40],['note',1000],['_autoNote',1000],['qty',3],['category',40],['_receiptId',200],['_receiptScope',10000]].forEach(function(pair){out[pair[0]]=typeof raw[pair[0]]==='string'?raw[pair[0]].slice(0,pair[1]):'';});if(!out.qty)out.qty='1';return out;}
function saveSample(){try{sessionStore.setItem(sampleKey,JSON.stringify(sampleValues));return true;}catch(_){return false;}}
function sampleScope(context){
  context=context||{};
  if(productMap.has(context.productId))return 'product:'+context.productId;
  if(supplierMap.has(context.supplierId))return 'supplier:'+context.supplierId;
  var category=categoryMap.get(context.categoryId||context.category);if(category)return 'category:'+category.slug;
  if(Array.isArray(context.rows)){var rows=context.rows.slice(0,100).map(function(row){var c=categoryMap.get(row.categorySlug);return c?[productMap.has(row.productId)?row.productId:'',row.planKey||'',c.slug,Number(row.qty)||1]:null;}).filter(Boolean);if(rows.length)return 'rfq:'+JSON.stringify(rows.sort(function(a,b){return JSON.stringify(a).localeCompare(JSON.stringify(b));}));}
  return '';
}
function clearSampleReceipt(){sampleResult=null;delete sampleValues._receiptId;delete sampleValues._receiptScope;saveSample();}
var searchPromise=null,searchModule=null;
function ensureEngine(){
  if(engine)return Promise.resolve(engine);
  if(!enginePromise)enginePromise=import('/jx-hotel-supply-chain/go/vendor/procurement-v35/planner.js?v=50').then(function(module){
    engine=module;return module;
  }).catch(function(error){enginePromise=null;throw error;});
  return enginePromise;
}
function ensureSearch(){
  if(!searchPromise)searchPromise=import('/jx-hotel-supply-chain/go/vendor/procurement-v35/engine.js?v=50').then(function(module){
    index=module.makeSearchIndex(data);searchModule=module;
    if(!engine)engine=module;return module;
  }).catch(function(error){searchPromise=null;throw error;});
  return searchPromise;
}
function current(){
  if(window.JXHomeProcurementV35)return window.JXHomeProcurementV35.snapshot();
  var cart=safeJSON(localStore,cartKey,[]),draft=safeJSON(sessionStore,draftKey,{});
  return{cart:Array.isArray(cart)?cart.filter(function(row){return row&&productMap.has(row.id)&&Number.isInteger(Number(row.qty))&&Number(row.qty)>0&&Number(row.qty)<=9999;}).map(function(row){return{id:row.id,qty:Number(row.qty)};}):[],categories:Array.isArray(draft.categories)?draft.categories.filter(function(name){return categoryMap.has(name);}):[]};
}
function emitChange(source){
  window.dispatchEvent(new CustomEvent('jx:cart-change',{detail:{source:source||opener}}));
  window.dispatchEvent(new CustomEvent('jx:procurement-added',{detail:{source:source||opener}}));
}
function updateCart(id,qty,operation){
  if(!productMap.has(id)||operation!=='remove'&&(!Number.isInteger(qty)||qty<1||qty>9999))return false;
  if(window.JXHomeProcurementV35)return window.JXHomeProcurementV35.updateProduct(id,qty,operation||'set');
  var rows=current().cart,at=rows.findIndex(function(row){return row.id===id;});
  if(operation==='remove'){if(at>=0)rows.splice(at,1);}else if(at<0)rows.push({id:id,qty:qty});else rows[at].qty=operation==='add'?Math.min(9999,rows[at].qty+qty):qty;
  try{
    localStore.setItem(cartKey,JSON.stringify(rows));
    window.dispatchEvent(new StorageEvent('storage',{key:cartKey,newValue:JSON.stringify(rows),storageArea:localStore}));
    emitChange();return true;
  }catch(_){return false;}
}
function addCategory(value,quiet){
  var category=categoryMap.get(value);if(!category)return false;
  var detail={category:category.name,handled:false,saved:false};document.dispatchEvent(new CustomEvent('jx:add-procurement-category',{detail:detail}));
  var saved=detail.saved;
  if(!detail.handled){var draft=safeJSON(sessionStore,draftKey,{});draft.categories=Array.from(new Set((Array.isArray(draft.categories)?draft.categories:[]).concat(category.name)));try{sessionStore.setItem(draftKey,JSON.stringify(draft));saved=true;}catch(_){saved=false;}}
  emitChange();if(!quiet)notify(tr(saved?'已加入采购清单。':'浏览器未能保存，请保留本页并导出询价单。'),saved?'success':'error');return saved;
}
function removeCategory(value){
  var category=categoryMap.get(value);if(!category)return;
  if(window.JXHomeProcurementV35){window.JXHomeProcurementV35.removeCategory(category.name);return;}
  var draft=safeJSON(sessionStore,draftKey,{});draft.categories=(draft.categories||[]).filter(function(name){return name!==category.name;});try{sessionStore.setItem(draftKey,JSON.stringify(draft));}catch(_){}emitChange();
}
// A marked specification belongs to one RFQ line. Keep existing buyer notes intact.
function addStudioSpec(slug, line){
  if(!categoryMap.has(slug))return 'missing';
  if(!addCategory(slug,true))return 'unavailable';
  if(!line)return 'saved';
  var rows=rfqRows().filter(function(r){return r.categorySlug===slug;});
  if(rows.length!==1)return 'ambiguous';
  var row=rows[0],text=String(row.note||'').trim();
  if(text.split('\n').includes(line))return 'saved';
  var next=text?text+'\n'+line:line;
  if(next.length>400)return 'limit';
  return saveRfqNote(row.key,next)?'saved':'unavailable';
}
function addProduct(id,qty,quiet){var saved=updateCart(id,Number(qty)||1,'add');if(!quiet)notify(tr(saved?'已加入采购清单。':'浏览器未能保存，请保留本页并导出询价单。'),saved?'success':'error');return saved;}
// The 3D room and the ordinary catalogue use the same cart. Replace an
// existing amount only after the shopper chooses to, and keep handwritten notes.
async function putRoomItem(line,confirmed){
  if(!line||sharedRows||!categoryMap.has(line.slug))return {state:'invalid'};
  var product=productMap.get(line.productId),count=Number(line.qty);
  if(line.productId&&!product||!Number.isInteger(count)||count<1||count>(product?9999:99999))return {state:'invalid'};
  if(extra().rows.length&&!engine)try{await ensureEngine();}catch(_){return {state:'unavailable'};}
  var rows=rfqRows(),found=rows.find(function(r){return product?r.productId===product.id:r.categorySlug===line.slug&&!r.productId;});
  if(found&&found.qty!==count&&!confirmed)return {state:'conflict',previous:found.qty};
  var key=found?.key||(product?'product:'+product.id:'category:'+line.slug),store=extra();
  var previous=String(store.notes[key]||''),last=store.notes['room-auto:'+key];
  var choice=line.notes||{},text=String(choice[language()]||'').trim();
  if(text.length>400)return {state:'limit'};
  if(!previous||previous===last?.zh||previous===last?.en||previous===store.autoNotes?.[key]){
    store.notes[key]=text;store.notes['room-auto:'+key]={zh:choice.zh,en:choice.en};delete store.autoNotes?.[key];
  }
  if(['项','间','台','套','件','条'].includes(line.unit))store.notes['room-unit:'+key]=line.unit;
  if(product){
    if(!updateCart(product.id,count,'set'))return {state:'unavailable'};
  }else{
    if(found?.planKey){
      var plan=store.rows.find(function(row){return row.key===found.planKey;});if(plan)plan.qty=count;
    }else store.notes['qty:'+line.slug]=count;
    if(!addCategory(line.slug,true))return {state:'unavailable'};
  }
  var ok=saveExtra(store);emitChange();
  return {state:ok?'saved':'unavailable'};
}
function hasBlockingModal(){
  if(dialog.inert||dialog.closest('[hidden],[inert]'))return true;
  return Array.from(document.querySelectorAll('dialog[open],[role="dialog"][aria-modal="true"],.sheet.show,[data-custom-modal][aria-hidden="false"]')).some(function(element){
    if(element===dialog||element.hidden||element.getAttribute('aria-hidden')==='true'||!element.getClientRects().length)return false;
    var style=getComputedStyle(element);return style.display!=='none'&&style.visibility!=='hidden'&&style.visibility!=='collapse';
  });
}
function lock(){
  if(lockState)return;var lenis=window.JXMotionV32&&window.JXMotionV32.lenis;
  lockState={html:document.documentElement.style.overflow,body:document.body.style.overflow,lenis:lenis,stopped:lenis?lenis.isStopped:true};
  if(lenis&&!lockState.stopped)lenis.stop();document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden';document.documentElement.setAttribute('data-procurement-modal-open','');
}
function unlock(){if(!lockState)return;var prior=lockState;lockState=null;document.documentElement.style.overflow=prior.html;document.body.style.overflow=prior.body;document.documentElement.removeAttribute('data-procurement-modal-open');if(prior.lenis&&!prior.stopped)prior.lenis.start();}
function close(restore){renderRevision++;signal('');unlock();if(dialog.open)dialog.close();if(opener)opener.setAttribute('aria-expanded','false');if(restore!==false&&opener&&opener.isConnected&&!opener.closest('[hidden],[inert]'))opener.focus({preventScroll:true});}
function open(next){
  if(hasBlockingModal())return false;
  if(!dialog.open){opener=document.activeElement;dialog.showModal();lock();if(opener&&opener.setAttribute)opener.setAttribute('aria-expanded','true');}
  mode=next;dialog.dataset.mode=next;renderRevision++;signal('');render();body.scrollTop=0;dialog.scrollTop=0;
  var first=body.querySelector(next==='search'?'#procurementSearchV35':'input,select,button');if(first&&(next==='search'||!matchMedia('(pointer:coarse)').matches))first.focus({preventScroll:true});else heading.focus({preventScroll:true});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&body.animate)body.animate([{transform:'translateY(8px)'},{transform:'translateY(0)'}],{duration:210,easing:'cubic-bezier(.22,1,.36,1)'});
  return true;
}
function announceSearchChange(){document.dispatchEvent(new CustomEvent('jx:procurement-search',{detail:{action:'change',query:searchState.query}}));}
function openSearch(query,options){searchState.query=typeof query==='string'?query.slice(0,100):'';searchState.stage=options&&options.stage||'all';searchState.asset=options&&options.asset||'all';var opened=open('search');if(opened)announceSearchChange();return opened;}
function openCalculator(preset){
  sharedRows=null;
  if(preset&&preset.generate){
    var rooms=Number(preset.rooms),beds=Number(preset.beds);
    if(Number.isInteger(rooms)&&rooms>0&&rooms<=2000&&Number.isInteger(beds)&&beds>0&&beds<=4){
      calcValues.rooms=String(rooms);calcValues.beds=String(beds);calcValues.par='3';planRows=[];
      if(Number(calcValues.projectionRooms)>rooms)calcValues.projectionRooms='0';
      if(open('calculator')){heading.focus({preventScroll:true});generatePlan(true);}return;
    }
  }
  open('calculator');
}
function openRFQ(){sharedRows=null;open('rfq');ensureEngine().catch(function(){signal(tr('导出组件加载失败，请重试。'),'error');});}
function openSample(context){
  if(samplePending){open('sample');return;}
  var nextContext=context||{},scope=sampleScope(nextContext);
  if(sampleResult&&(!scope||scope===sampleValues._receiptScope)){if(scope)sampleContext=nextContext;open('sample');return;}
  if(sampleResult)clearSampleReceipt();
  sampleContext=nextContext;var supplier=supplierMap.get(sampleContext.supplierId),product=productMap.get(sampleContext.productId),category=categoryMap.get(sampleContext.categoryId||sampleContext.category||product&&product.supplierSlug||supplier&&supplier.categorySlugs&&supplier.categorySlugs[0]);
  if(!category&&product&&product.id.startsWith('FP_zhengying'))category=categoryMap.get('projection');
  if(!category&&Array.isArray(sampleContext.rows)){var listed=sampleContext.rows.map(function(row){return categoryMap.get(row.categorySlug);}).filter(Boolean);category=listed.find(function(item){return item.slug===sampleValues.category;})||listed[0];}
  if(category)sampleValues.category=category.slug;
  var city=globalThis.location?.search ? new URLSearchParams(location.search).get('projectCity') : '';
  if(sampleContext.city)city=sampleContext.city;
  if(!sampleValues.city&&city&&(data.cities||[]).some(function(c){return c.zh===city;}))sampleValues.city=city;
  var automatic=sampleContext.suggestion|| (product?bi(product.title):Array.isArray(sampleContext.rows)?sampleContext.rows.map(function(row){return rowName(row)+' × '+row.qty+' '+unit(row.unit,row.qty);}).join('\n').slice(0,1000):'');
  if(!sampleValues.note||sampleValues._autoNote&&sampleValues.note===sampleValues._autoNote){sampleValues.note=automatic;sampleValues._autoNote=automatic;}
  saveSample();open('sample');
}
function highlight(value,q){var content=String(value||''),query=String(q||'').trim();if(!query||query.length>100)return esc(content);var at=content.toLowerCase().indexOf(query.toLowerCase());return at<0?esc(content):esc(content.slice(0,at))+'<mark>'+esc(content.slice(at,at+query.length))+'</mark>'+esc(content.slice(at+query.length));}
function filters(){return'<div class="pt35-filter-row" aria-label="'+esc(tr('全部阶段'))+'">'+[['all','全部阶段'],['fit','筹建装修'],['open','开业筹备'],['run','日常运营']].map(function(row){return'<button type="button" data-v35-stage="'+row[0]+'" aria-pressed="'+(searchState.stage===row[0])+'">'+esc(tr(row[1]))+'</button>';}).join('')+'</div><div class="pt35-filter-row" aria-label="'+esc(tr('全部分类'))+'">'+[['all','全部分类'],['FF&E','FF&E · 家具与设备'],['OS&E','OS&E · 运营物资'],['MEP','MEP · 机电配套']].map(function(row){return'<button type="button" data-v35-asset="'+esc(row[0])+'" aria-pressed="'+(searchState.asset===row[0])+'">'+esc(tr(row[1]))+'</button>';}).join('')+'</div>';}
function renderSearch(){
  body.innerHTML='<label for="procurementSearchV35" class="pt35-search-label">'+esc(tr('搜索供应商、产品与品类'))+'</label><input type="search" id="procurementSearchV35" class="pt35-search-input" value="'+esc(searchState.query)+'" placeholder="'+esc(tr('搜索品牌、品类或型号；支持拼音和首字母'))+'" autocomplete="off" autocapitalize="off" spellcheck="false" aria-controls="procurementResultsV35">'+filters()+'<p class="pt35-search-count" id="procurementSearchCountV35" role="status"></p><div class="pt35-results" id="procurementResultsV35"><p>'+esc(tr('正在准备搜索…'))+'</p></div>';
  var revision=renderRevision;ensureSearch().then(function(){if(dialog.open&&mode==='search'&&revision===renderRevision)renderResults();}).catch(function(){if(dialog.open&&mode==='search')document.getElementById('procurementResultsV35').innerHTML='<p>'+esc(tr('搜索加载失败，请重试。'))+'</p><button type="button" class="pt35-secondary" data-v35-retry>'+esc(tr('重试'))+'</button>';});
}
// The opaque ticket only works in the current tab. The free text never
// enters an enquiry URL or a server request until the visitor submits.
function prepareSearchEnquiry(link, value) {
  var term = String(value || '').trim().slice(0,100);
  var target = new URL(link.href, location.href);
  if (target.origin !== location.origin || (globalThis.JXPublicMobile?.physical(target.href)||target.pathname) !== '/hotel') return;
  target.searchParams.set('view','request');
  target.searchParams.delete('need');
  target.searchParams.delete('q');
  if (term) {
    try {
      var token='s48-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),function(n){return n.toString(16).padStart(8,'0');}).join('');
      sessionStore.setItem('jx-search-handoff-v48',JSON.stringify({token:token,term:term,expires:Date.now()+120000}));
      target.searchParams.set('need',token);
    } catch (_) {
      target.searchParams.set('need','unavailable');
    }
  }
  link.href=target.pathname+target.search+'#lead';
}
document.addEventListener('click',function(event){
  if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
  var link=event.target.closest?.('a[data-search-enquiry],a#supplierEmptyRequest');
  if(!link)return;
  var value=link.id==='supplierEmptyRequest'?document.getElementById('supplierSearch')?.value:searchState.query;
  prepareSearchEnquiry(link,value);
},true);
function renderResults(){
  if(!searchModule||!index||mode!=='search'||!dialog.open)return;
  var result=searchModule.search(index,searchState.query,searchState.stage,searchState.asset,32),target=document.getElementById('procurementResultsV35');
  document.getElementById('procurementSearchCountV35').textContent=searchState.query?fmt('匹配 {count} 项',{count:result.length}):tr('输入品类、品牌或型号。也可以试试“布草”“zykt”或“六小件”。');
  if(!result.length){target.innerHTML='<p class="pt35-empty">'+esc(tr('没有找到匹配项。换个品类或型号试试。'))+'</p><div class="pt35-actions"><a class="pt35-primary" data-search-enquiry href="/hotel?view=request'+(language()==='en'?'&amp;lang=en':'')+'#lead">'+esc(tr('登记采购需求'))+'</a><a class="pt35-secondary" href="/hotel/suppliers'+(language()==='en'?'?lang=en':'')+'">'+esc(tr('找供应商'))+'</a></div>';return;}
  target.innerHTML=[['supplier','供应商'],['product','商城产品'],['phase','阶段方案'],['category','采购品类']].map(function(group){
    var rows=result.filter(function(row){return row.type===group[0];});if(!rows.length)return'';
    return'<section class="pt35-result-group"><h3>'+esc(tr(group[1]))+'</h3>'+rows.slice(0,searchState.query?32:group[0]==='category'?6:4).map(function(row){
      var action=row.type==='supplier'?'<button class="pt35-small" type="button" data-v35-supplier="'+esc(row.id)+'">'+esc(tr('查看资料'))+'</button>':row.type==='product'?'<a class="pt35-small" href="/mall?product='+encodeURIComponent(row.id)+(language()==='en'?'&amp;lang=en':'')+'">'+esc(tr('查看参数'))+'</a>':row.type==='phase'?'<a class="pt35-small" href="/hotel/suppliers?stage='+esc(row.id)+(language()==='en'?'&amp;lang=en':'')+'">'+esc(tr('查看方案'))+'</a>':'<a class="pt35-small" href="/hotel/suppliers?category='+encodeURIComponent(row.id)+(language()==='en'?'&amp;lang=en':'')+'">'+esc(tr('查看资料'))+'</a>';
      if(row.type!=='phase')action+='<button class="pt35-small" type="button" '+(row.type==='product'?'data-v35-add-product="'+esc(row.id)+'"':'data-v35-add-category="'+esc(row.categorySlug)+'"')+'>'+esc(tr('加入清单'))+'</button>';
      return'<article class="pt35-result"><div><h4>'+highlight(bi(row.title),searchState.query)+'</h4>'+(row.type==='product'?'<span class="pt35-price">'+esc(row.price==null?tr('待核价'):money(row.price)+' / '+unit(row.source.unit||'套',1))+'</span>':'')+'<p>'+highlight(bi(row.summary),searchState.query)+'</p></div><div class="pt35-result-actions">'+action+'</div></article>';
    }).join('')+'</section>';
  }).join('');
}
function numberField(id,label,value,min,max){return'<label>'+esc(tr(label))+'<input type="number" id="'+id+'" data-v35-calc="'+id.replace('calcV35_','')+'" inputmode="numeric" value="'+esc(value)+'" min="'+min+'" max="'+max+'" step="1" required></label>';}
function renderCalculator(){
  body.innerHTML='<p class="pt35-help">'+esc(tr('数量按下方系数计算，可逐项调整后再加入清单。'))+'</p><form id="procurementCalculatorV35"><div class="pt35-fields">'+numberField('calcV35_rooms','客房数',calcValues.rooms,1,2000)+'<label>'+esc(tr('酒店定位'))+'<select data-v35-calc="segment" id="calcV35_segment">'+[['economy','经济型'],['midscale','中端商务'],['boutique','精品度假']].map(function(r){return'<option value="'+r[0]+'"'+(calcValues.segment===r[0]?' selected':'')+'>'+esc(tr(r[1]))+'</option>';}).join('')+'</select></label>'+numberField('calcV35_beds','每间床位数',calcValues.beds,1,4)+numberField('calcV35_par','布草周转套数',calcValues.par,1,6)+numberField('calcV35_guests','每间配置人数',calcValues.guests,1,6)+numberField('calcV35_days','洗护备货天数',calcValues.days,1,30)+numberField('calcV35_projectionRooms','影音房数量',calcValues.projectionRooms,0,2000)+'</div><button class="pt35-primary" type="submit">'+esc(tr('生成采购建议'))+'</button></form><div id="procurementPlanV35">'+planHTML()+'</div>';
}
function planHTML(){if(!planRows.length)return'';return'<div class="pt35-plan-list">'+planRows.map(function(row,i){return'<article class="pt35-plan-line"><label class="pt35-plan-check"><input type="checkbox" data-v35-plan-select="'+i+'" '+(row.selected?'checked':'')+' aria-label="'+esc(tr(row.name))+'"></label><div><h3>'+esc(tr(row.name))+'</h3><p>'+esc(fmt(row.basis,row.basisValues||{}))+'</p><p>'+esc(tr(row.note))+'</p></div><label>'+esc(tr('数量'))+'<input type="number" data-v35-plan-quantity="'+i+'" min="1" max="'+(row.product?9999:99999)+'" step="1" value="'+row.qty+'" inputmode="numeric" aria-label="'+esc(tr(row.name)+' '+tr('数量'))+'"><span>'+esc(unit(row.unit,row.qty))+'</span></label></article>';}).join('')+'</div><div class="pt35-actions"><button type="button" class="pt35-primary" data-v35-import-plan>'+esc(tr('加入所选建议'))+'</button><button type="button" class="pt35-secondary" data-v35-open="rfq">'+esc(tr('打开询价单'))+'</button></div>';}
function invalidatePlan(){var hadRows=planRows.length>0;planGeneration++;planRows=[];var target=document.getElementById('procurementPlanV35');if(target)target.innerHTML='';if(hadRows)signal(tr('参数已更新，请重新生成采购建议。'),'info');}
async function generatePlan(reveal){
  var generation=++planGeneration,revision=renderRevision,values=Object.assign({},calcValues);
  try{var module=await ensureEngine();if(!dialog.open||mode!=='calculator'||revision!==renderRevision||generation!==planGeneration)return;var target=document.getElementById('procurementPlanV35');if(!target)return;planRows=module.roomPlan(values);target.innerHTML=planHTML();signal('');
    if(reveal===true){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});}}
  catch(error){if(dialog.open&&mode==='calculator'&&revision===renderRevision&&generation===planGeneration)signal(tr(error.message||'导出组件加载失败，请重试。'),'error');}
}
async function importPlan(){
  var selected=planRows.filter(function(row){return row.selected;});if(!selected.length){signal(tr('请先添加采购项。'),'error');return;}
  for(var row of selected){if(!Number.isInteger(row.qty)||row.qty<1||row.qty>(row.product?9999:99999)){signal(tr('请核对采购数量，商品最多 9999 件，其他项目最多 99999。'),'error');return;}}
  var saved=true,store=extra();selected.forEach(function(row){
    saved=addCategory(row.category,true)&&saved;
    if(row.product){var before=current().cart.find(function(line){return line.id===row.product;});saved=updateCart(row.product,Math.max(before?before.qty:0,row.qty),'set')&&saved;}
    var entry={key:row.key,category:row.category,product:row.product||'',qty:row.qty,unit:row.unit};var at=store.rows.findIndex(function(item){return item.key===entry.key;});if(at>=0)store.rows[at]=entry;else store.rows.push(entry);
    var noteKey=row.product?'product:'+row.product:'plan:'+row.key;store.autoNotes=store.autoNotes||{};if(!Object.prototype.hasOwnProperty.call(store.notes,noteKey)||store.autoNotes[noteKey]&&store.autoNotes[noteKey]===store.notes[noteKey]){store.notes[noteKey]=row.note;store.autoNotes[noteKey]=row.note;}
  });saved=saveExtra(store)&&saved;emitChange();signal(saved?fmt('已加入 {count} 项采购建议。',{count:selected.length}):tr('浏览器未能保存，请保留本页并导出询价单。'),saved?'success':'error');
}
function rowName(row){if(row.productId){var p=productMap.get(row.productId);return p?bi(p.title):'';}if(row.planKey&&engine){var def=engine.knownPlan(row.planKey);if(def)return tr(def.name);}var c=categoryMap.get(row.categorySlug);return c?bi({zh:c.name,en:c.en}):'';}
function rfqNote(row){var value=String(row.note||'');if(row.roomText&&(value===row.roomText.zh||value===row.roomText.en))return bi(row.roomText);return row.noteAutomatic?tr(value):value;}
function saveRfqNote(key,value){var store=extra();store.notes[key]=String(value||'').slice(0,400);if(store.autoNotes)delete store.autoNotes[key];return saveExtra(store);}
function normalizedRow(row){
  var product=productMap.get(row.productId),definition=row.planKey&&engine&&engine.knownPlan(row.planKey),category=categoryMap.get(row.categorySlug||product&&product.supplierSlug||definition&&definition.category);
  if(!category&&product&&product.id.startsWith('FP_zhengying'))category=categoryMap.get('projection');
  var key=product?'product:'+product.id:definition?'plan:'+definition.key:'category:'+(category?category.slug:'');
  return{key:key,productId:product?product.id:'',planKey:definition?definition.key:'',categorySlug:category?category.slug:'',qty:Number.isInteger(Number(row.qty))&&Number(row.qty)>0&&Number(row.qty)<=99999?Number(row.qty):1,unit:row.unit||definition&&definition.unit||product&&product.unit||'项',price:product&&Number.isFinite(product.marketPrice)?product.marketPrice:null,product:product,category:category,note:''};
}
function rfqRows(){
  if(sharedRows)return sharedRows.map(normalizedRow);
  var state=current(),store=extra(),rows=state.cart.map(function(line){var plan=store.rows.find(function(r){return r.product===line.id;});return normalizedRow({productId:line.id,planKey:plan&&plan.key,qty:line.qty,unit:plan&&plan.unit});});
  store.rows.forEach(function(row){if(!row.product&&categoryMap.has(row.category)&&engine&&engine.knownPlan(row.key)&&Number.isInteger(Number(row.qty))&&row.qty>0&&row.qty<=99999)rows.push(normalizedRow({planKey:row.key,categorySlug:row.category,qty:row.qty,unit:row.unit}));});
  var covered=new Set(rows.map(function(row){return row.categorySlug;}));
  state.categories.forEach(function(name){var c=categoryMap.get(name);if(c&&!covered.has(c.slug)){rows.push(normalizedRow({categorySlug:c.slug,qty:Number(store.notes['qty:'+c.slug])||1}));covered.add(c.slug);}});
  rows.forEach(function(row){var savedUnit=store.notes['room-unit:'+row.key];if(!row.planKey&&['项','间','台','套','件','条'].includes(savedUnit))row.unit=savedUnit;
    row.roomText=store.notes['room-auto:'+row.key];row.note=String(store.notes[row.key]||'').slice(0,400);row.noteAutomatic=!!(store.autoNotes&&store.autoNotes[row.key]&&store.autoNotes[row.key]===row.note);});return rows;
}
function renderRFQ(){
  if(!engine){body.innerHTML='<p class="pt35-help">'+esc(tr('正在准备询价单…'))+'</p>';var revision=renderRevision;ensureEngine().then(function(){if(dialog.open&&mode==='rfq'&&revision===renderRevision){renderRFQ();body.scrollTop=0;dialog.scrollTop=0;refreshCount();}}).catch(function(){signal(tr('导出组件加载失败，请重试。'),'error');});return;}
  var rows=rfqRows(),store=extra();
  var priced=rows.filter(function(row){return row.price!=null;}).length;
  var total=priced?money(rows.reduce(function(sum,row){return sum+(row.price==null?0:row.price*row.qty);},0)):tr('待核价');
  body.innerHTML=(sharedRows?'<div class="pt35-shared">'+esc(tr('同事分享的询价草稿'))+'<div class="pt35-actions"><button type="button" class="pt35-primary" data-v35-import-shared>'+esc(tr('加入我的清单'))+'</button><button type="button" class="pt35-secondary" data-v35-open="rfq">'+esc(tr('本机采购清单'))+'</button></div></div>':'<label class="pt35-project-title">'+esc(tr('项目名称'))+'<input id="rfqProjectV35" maxlength="80" value="'+esc(store.project)+'" placeholder="'+esc(tr('填写酒店或项目名称'))+'"></label>')+
    (!rows.length?'<div class="pt35-empty"><p>'+esc(tr('清单为空，先选品类或按房量配单。'))+'</p><div class="pt35-actions"><button type="button" class="pt35-primary" data-v35-open="calculator">'+esc(tr('按房量配单'))+'</button><button type="button" class="pt35-secondary" data-v35-open="search">'+esc(tr('浏览品类'))+'</button></div></div>':'<div class="jx-count-line"><span>'+esc(tr('采购清单'))+' · '+rows.length+'</span><button type="button" data-jump-actions>'+esc(tr('导出与分享'))+'</button></div><div class="pt35-rfq-lines">'+rows.map(function(row){var category=row.category?bi({zh:row.category.name,en:row.category.en}):'';return'<article class="pt35-rfq-line" data-v35-rfq-line="'+esc(row.key)+'"><div class="pt35-rfq-top"><div><h3>'+esc(rowName(row))+'</h3><p>'+esc(category)+' · '+esc(row.price==null?tr('待核价'):money(row.price)+' / '+unit(row.unit,1))+'</p></div><label>'+esc(tr('数量'))+'<input type="number" data-v35-rfq-quantity="'+esc(row.key)+'" min="1" max="'+(row.productId?9999:99999)+'" step="1" inputmode="numeric" value="'+row.qty+'" '+(sharedRows?'readonly':'')+'><span>'+esc(unit(row.unit,row.qty))+'</span></label>'+(!sharedRows?'<button type="button" class="pt35-remove" data-v35-remove="'+esc(row.key)+'" aria-label="'+esc(tr('移除')+' '+rowName(row))+'">×</button>':'')+'</div>'+(!sharedRows?'<label>'+esc(tr('采购要求'))+'<textarea data-v35-rfq-note="'+esc(row.key)+'" maxlength="400" placeholder="'+esc(tr('填写具体规格、到货时间或安装要求'))+'">'+esc(rfqNote(row))+'</textarea></label>':'')+'</article>';}).join('')+'</div><div class="pt35-rfq-total">'+esc(tr(priced?'已标价商品小计':'报价状态'))+'<strong>'+esc(total)+'</strong>'+(priced&&priced<rows.length?'<br>'+esc(tr('其余项目待核价')):'')+'</div><div class="pt35-actions jx-confirm-line">'+(!sharedRows?'<button type="button" class="pt35-primary" data-v42-to-lead>'+esc(tr('带入需求单'))+'</button>':'')+'<button type="button" class="pt35-secondary" data-v35-export="xlsx">'+esc(tr('导出 Excel'))+'</button></div><div class="pt35-actions jx-extra-actions"><button type="button" class="pt35-secondary" data-v35-export="print">'+esc(tr('打印 / PDF'))+'</button><button type="button" class="pt35-secondary" data-v35-sample-list>'+esc(tr('申请寄样'))+'</button>'+(!sharedRows?'<button type="button" class="pt35-secondary" data-v50-list-qr>'+esc(tr('生成清单二维码'))+'</button><button type="button" class="pt35-secondary" data-v35-share>'+esc(tr('复制团队分享链接'))+'</button>':'')+'</div><p class="pt35-help">'+esc(tr('含税、运费、安装、交期与质保请分别填写。'))+'</p><div id="rfqShareOutputV35" class="pt35-share-output"></div>');
}
// Copy only after an explicit action. Never put project notes in a URL.
function transferToRequest(){
  if(sharedRows||!validateRfqControls())return;
  var rows=rfqRows(),draft=safeJSON(sessionStore,draftKey,{}),values=extra();
  if(!rows.length)return;
  var previous=safeJSON(sessionStore,'jx-rfq-transfer-v42',{}),original=typeof draft.note==='string'?draft.note:'';
  if(previous.tail && original.endsWith(previous.tail))original=original.slice(0,-previous.tail.length);
  var lines=rows.map(function(row){var note=rfqNote(row).trim();return rowName(row)+' × '+row.qty+' '+unit(row.unit,row.qty)+(note?' · '+note:'');});
  var tail=(original?'\n\n':'')+tr('清单明细')+'\n'+lines.join('\n');
  if((original+tail).length>1500){signal(tr('请先缩短采购要求，或导出完整询价单。'),'error');return;}
  draft.note=original+tail;
  if(!draft.company && values.project)draft.company=values.project;
  // The existing product cart is restored separately by the form controller.
  var categories=new Set(Array.isArray(draft.categories)?draft.categories:[]);
  rows.forEach(function(row){if(!row.productId&&row.category)categories.add(row.category.name);});
  draft.categories=Array.from(categories);
  try{
    sessionStore.setItem(draftKey,JSON.stringify(draft));
    sessionStore.setItem('jx-rfq-transfer-v42',JSON.stringify({tail:tail}));
  }catch(_){signal(tr('暂时无法保存，请先导出询价单。'),'error');return;}
  close(false);
  var destination='/hotel?view=request&lang='+language()+'#lead';
  if(location.pathname+location.search===destination.split('#')[0])location.reload();
  else location.assign(window.JXPublicMobile?.route(destination,language())||destination);
}
function changeQuantity(key,value,input){
  var row=rfqRows().find(function(r){return r.key===key;});if(!row||sharedRows)return;var qty=Number(value),valid=Number.isInteger(qty)&&qty>0&&qty<=(row.productId?9999:99999);
  if(input)input.setAttribute('aria-invalid',String(!valid));if(!valid){signal(tr('请核对采购数量，商品最多 9999 件，其他项目最多 99999。'),'error');return;}
  refreshQuantityUnit(input,row.unit,qty);
  var saved=true;if(row.productId)saved=updateCart(row.productId,qty,'set');else{var store=extra();if(row.planKey){var plan=store.rows.find(function(r){return r.key===row.planKey;});if(plan)plan.qty=qty;}else store.notes['qty:'+row.categorySlug]=qty;saved=saveExtra(store);}
  signal(tr(saved?'已保存清单修改。':'浏览器未能保存，请保留本页并导出询价单。'),saved?'success':'error');
  var total=body.querySelector('.pt35-rfq-total strong');if(total&&rfqRows().some(function(row){return row.price!=null;}))total.textContent=money(rfqRows().reduce(function(sum,line){return sum+(line.price==null?0:line.price*line.qty);},0));
}
function removeRow(key){var row=rfqRows().find(function(r){return r.key===key;});if(!row||sharedRows)return;var store=extra();if(row.productId)updateCart(row.productId,0,'remove');if(row.planKey)store.rows=store.rows.filter(function(r){return r.key!==row.planKey;});if(row.productId)store.rows=store.rows.filter(function(r){return r.product!==row.productId;});delete store.notes[row.key];delete store.notes['room-unit:'+row.key];delete store.notes['room-auto:'+row.key];delete store.notes['qty:'+row.categorySlug];if(store.autoNotes)delete store.autoNotes[row.key];saveExtra(store);var remaining=rfqRows().filter(function(r){return r.key!==key&&r.key!=='category:'+row.categorySlug;});if(!remaining.some(function(r){return r.categorySlug===row.categorySlug;}))removeCategory(row.categorySlug);renderRFQ();}
function exportTable(rows){var headers=['类别','型号与规格','供应商 / 品牌','数量','单位','单价','含税开票','交付周期','运费 / 安装费','质保与售后','采购要求'];return[headers.map(tr)].concat(rows.map(function(row){var supplier=row.category&&(row.category.supplierId&&supplierMap.get(row.category.supplierId)||supplierMap.get(row.category.slug));return[row.category?bi({zh:row.category.name,en:row.category.en}):'',rowName(row),supplier?bi(supplier.brand):'',row.qty,unit(row.unit,row.qty),row.price==null?tr('待核价'):row.price,'','','','',rfqNote(row)];}));}
function rfqMeta(){var date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());return{title:tr('采购询价单'),project:sharedRows?'':extra().project,date:tr('生成日期')+': '+date,reference:'RFQ-'+date.replaceAll('-','')};}
function download(blob,name){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},60000);}
function validateRfqControls(){
  if(mode!=='rfq'||sharedRows)return true;
  var fields=Array.from(body.querySelectorAll('[data-v35-rfq-quantity]'));
  for(var input of fields){var qty=Number(input.value),max=Number(input.max)||99999;if(!Number.isInteger(qty)||qty<1||qty>max){input.setAttribute('aria-invalid','true');signal(tr('请核对采购数量，商品最多 9999 件，其他项目最多 99999。'),'error');input.focus();return false;}}
  var rows=rfqRows(),byKey=new Map(rows.map(function(row){return[row.key,row];}));
  var changed=fields.length!==rows.length||fields.some(function(input){var row=byKey.get(input.dataset.v35RfqQuantity);return !row||Number(input.value)!==row.qty;});
  var notes=Array.from(body.querySelectorAll('[data-v35-rfq-note]'));changed=changed||notes.some(function(input){var row=byKey.get(input.dataset.v35RfqNote);return !row||input.value!==rfqNote(row);});
  var project=body.querySelector('#rfqProjectV35');if(project&&project.value!==extra().project)changed=true;
  if(changed){renderRFQ();signal(tr('采购清单已更新，请核对数量与要求后再继续。'),'info');return false;}
  return true;
}
async function exportRFQ(kind){
  try{var module=await ensureEngine();if(!validateRfqControls())return false;var rows=rfqRows();if(!rows.length){signal(tr('请先添加采购项。'),'error');return false;}var table=exportTable(rows),meta=rfqMeta();
    if(kind==='print'){printRFQ(table,meta);return true;}
    var bytes=module.createWorkbook(table,meta);download(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Jiangxi-Hotel-RFQ-'+new Date().toISOString().slice(0,10)+'.xlsx');signal(tr('已导出询价单。'));return true;
  }catch(_){signal(tr('导出组件加载失败，请重试。'),'error');return false;}
}
function printRFQ(table,meta){
  if(printFrame)printFrame.remove();printFrame=document.createElement('iframe');printFrame.className='pt35-print-frame';printFrame.title=tr('采购询价单');
  var html='<!doctype html><html lang="'+(language()==='en'?'en':'zh-CN')+'"><head><meta charset="utf-8"><title>'+esc(meta.title)+'</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px/1.5 Arial,"Noto Sans CJK SC",sans-serif;color:#172b49}h1{font-size:24px;margin:0 0 8px}p{margin:5px 0}table{border-collapse:collapse;width:100%;margin-top:20px;table-layout:fixed}th,td{border:1px solid #aeb7c2;padding:7px 5px;vertical-align:top;overflow-wrap:anywhere}thead{display:table-header-group}th{background:#e9edf2;font-weight:700}tr{break-inside:avoid}th:nth-child(4),td:nth-child(4),th:nth-child(5),td:nth-child(5){width:4%}th:last-child,td:last-child{width:18%}footer{margin-top:20px;font-size:10px}</style></head><body><h1>'+esc(meta.title)+'</h1><p>'+esc(meta.project)+'</p><p>'+esc(meta.date)+' · '+esc(meta.reference)+'</p><p>'+esc(tr('含税、运费、安装、交期与质保请分别填写。'))+'</p><table><thead><tr>'+table[0].map(function(c){return'<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>'+table.slice(1).map(function(row){return'<tr>'+row.map(function(value){return'<td>'+esc(value)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table><footer>'+esc(tr('采购咨询'))+' 187 0705 0052</footer></body></html>';
  printFrame.onload=function(){try{printFrame.contentWindow.focus();printFrame.contentWindow.print();signal(tr('询价单打印预览已打开。'));}catch(_){download(new Blob([html],{type:'text/html;charset=utf-8'}),'Jiangxi-Hotel-RFQ.html');}};printFrame.srcdoc=html;document.body.appendChild(printFrame);
}
var shareVersion=0;
function invalidateShare(){
  shareVersion++;
  var output=document.getElementById('rfqShareOutputV35');
  if(output&&output.childNodes.length){output.replaceChildren();signal(tr('内容有更新，请重新分享。'),'info');}
}
async function shareRFQ(qrMode){
  var version=++shareVersion;
  var target=document.getElementById('rfqShareOutputV35');
  function activeShare(){return version===shareVersion&&target?.isConnected&&dialog.open&&mode==='rfq'&&!sharedRows;}
  try{
    var module=await ensureEngine();
    if(!activeShare()||!validateRfqControls())return;
    var rows=rfqRows();
    if(!rows.length){signal(tr('请先添加采购项。'),'error');return;}
    var encoded=module.encodeShared(rows,data,!!qrMode),url=(qrMode||window.JXPublicMobile?'https://yubaiterrift.github.io/jx-hotel-supply-chain/go/':'https://jiang-yubai-hotel-20261205.terrift.chatgpt.site/hotel')+(language()==='en'?'?lang=en':'')+'#rfq='+encoded;
    target.replaceChildren();signal('');
    if(qrMode){
      if(url.length>710){signal(tr('清单较长，请复制团队链接或导出 Excel。'),'info');return;}
      signal(tr('正在生成清单二维码…'),'info');
      var png;
      try{
        if(!window.JXLocalQR)await import('/jx-hotel-supply-chain/go/qr-runtime.js?v=20261206-v28');
        if(!activeShare())return;
        png=window.JXLocalQR?.pngDataURL(url);
      }catch(_){}
      if(!activeShare())return;
      if(!png){signal(tr('二维码生成失败，请复制团队分享链接。'),'error');return;}
      var panel=document.createElement('section');panel.className='jx-list-qr';
      var title=document.createElement('h3');title.textContent=tr('扫码查看询价清单');
      var explanation=document.createElement('p');explanation.textContent=tr('只分享品类、型号与数量，接收方确认后才会加入自己的清单。');
      var img=new Image(320,320);img.alt=tr('询价清单二维码');img.src=png;
      var save=document.createElement('a');save.href=png;save.download='Jiangxi-Hotel-RFQ-QR.png';save.className='pt35-primary';save.textContent=tr('保存清单二维码');
      panel.append(title,explanation,img,save);target.append(panel);signal('');panel.tabIndex=-1;panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'start',behavior:'instant'});return;
    }
    target.innerHTML='<p class="pt35-help">'+esc(tr('链接仅包含品类、型号与数量。'))+'</p><input type="url" readonly aria-label="'+esc(tr('复制团队分享链接'))+'" value="'+esc(url)+'">';
    requestAnimationFrame(function(){if(activeShare())target.scrollIntoView({block:'nearest'});});
    if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(url);if(activeShare())signal(tr('分享链接已复制。'));return;}catch(_){}}
    if(!activeShare())return;
    signal(tr('复制未完成，请长按下方链接复制。'),'info');target.querySelector('input').focus();target.querySelector('input').select();
  }catch(error){if(activeShare())signal(tr(error.message||'导出组件加载失败，请重试。'),'error');}
}
function importShared(){
  if(!sharedRows)return;
  var incoming=sharedRows,existing;
  sharedRows=null;
  try{existing=new Map(rfqRows().map(function(row){return [row.key,row.qty];}));}finally{sharedRows=incoming;}
  var conflicts=incoming.some(function(row){var key=normalizedRow(row).key;return existing.has(key)&&existing.get(key)!==row.qty;});
  if(conflicts&&!window.confirm(language()==='en'?'Replace quantities for matching items? Your other items and notes will be kept.':'清单中已有同款，是否改用分享单的数量？其他品项和备注会保留。'))return;
  var saved=true,store=extra();
  incoming.forEach(function(row){if(row.productId)saved=updateCart(row.productId,row.qty,'set')&&saved;if(row.categorySlug)saved=addCategory(row.categorySlug,true)&&saved;if(row.planKey){var def=engine.knownPlan(row.planKey),entry={key:def.key,category:def.category,product:def.product||'',unit:def.unit,qty:row.qty};var at=store.rows.findIndex(function(r){return r.key===entry.key;});if(at>=0)store.rows[at]=entry;else store.rows.push(entry);}else if(row.categorySlug&&!row.productId)store.notes['qty:'+row.categorySlug]=row.qty;});saved=saveExtra(store)&&saved;
  if(saved&&location.hash.startsWith('#rfq=')){try{history.replaceState(history.state,'',location.pathname+location.search);}catch(_){}}
  sharedRows=saved?null:incoming;renderRFQ();signal(tr(saved?'已将共享项目加入采购清单。':'浏览器未能保存，请保留本页并导出询价单。'),saved?'success':'error');}
function renderSample(){
  if(sampleResult){body.innerHTML='<div class="pt35-receipt">'+esc(fmt('寄样需求已提交，编号 {id}。',{id:sampleResult}))+'</div><div class="pt35-actions"><button type="button" class="pt35-secondary" data-v35-sample-edit>'+esc(tr('继续编辑'))+'</button><button type="button" class="pt35-secondary" data-v35-clear-contact>'+esc(language()==='en'?'Clear contact details':'清除本机联系信息')+'</button><a class="pt35-secondary" href="tel:18707050052">'+esc(tr('采购咨询'))+' 187 0705 0052</a></div>';return;}
  var supplier=supplierMap.get(sampleContext.supplierId),product=productMap.get(sampleContext.productId);
  body.innerHTML=(supplier||product?'<div class="pt35-sample-scope">'+esc(product?bi(product.title):bi(supplier.brand))+(supplier?'<small>'+esc(categoryMap.has(sampleValues.category)?bi(categoryMap.get(sampleValues.category)):bi(supplier.category))+'</small>':'')+'</div>':'')+'<form id="sampleFormV35"><div class="pt35-fields"><label class="pt35-field-full">'+esc(tr('寄样内容'))+'<select name="category" required><option value="">'+esc(tr('选择采购品类'))+'</option>'+categories.map(function(c){return'<option value="'+esc(c.slug)+'"'+(sampleValues.category===c.slug?' selected':'')+'>'+esc(bi({zh:c.name,en:c.en}))+'</option>';}).join('')+'</select></label><label>'+esc(tr('样品数量'))+'<input name="qty" type="number" min="1" max="100" step="1" inputmode="numeric" value="'+esc(sampleValues.qty||'1')+'" required></label>'+[['company','酒店 / 公司',80],['contactName','联系人',40],['phone','联系手机',22],['city','项目所在地',40]].map(function(row){return'<label>'+esc(tr(row[1]))+'<input name="'+row[0]+'" type="'+(row[0]==='phone'?'tel':'text')+'" maxlength="'+row[2]+'" value="'+esc(sampleValues[row[0]]||'')+'"'+(row[0]!=='city'?' required':'')+(row[0]==='phone'?' inputmode="tel" autocomplete="tel" placeholder="'+esc(tr('11 位中国大陆手机号'))+'"':row[0]==='city'?' placeholder="'+esc(tr('如：南昌市'))+'"':'')+'></label>';}).join('')+'<label class="pt35-field-full">'+esc(tr('样品规格与要求'))+'<textarea name="note" maxlength="1000" placeholder="'+esc(tr('填写尺寸、颜色、材质或需要比较的型号'))+'">'+esc(sampleValues.note||'')+'</textarea></label></div><div class="pt35-actions"><button type="submit" class="pt35-primary" '+(samplePending?'disabled':'')+'>'+esc(tr(samplePending?'正在提交寄样需求…':'提交寄样需求'))+'</button><button type="button" class="pt35-secondary" data-v35-save-sample>'+esc(tr('保存寄样草稿'))+'</button></div></form>';
  if(samplePending)body.querySelectorAll('input,select,textarea').forEach(function(field){field.disabled=true;});
}
async function submitSample(){
  if(samplePending)return;var category=categoryMap.get(sampleValues.category),qty=Number(sampleValues.qty);
  if(!category||!Number.isInteger(qty)||qty<1||qty>100){signal(tr('请填写需要的样品与数量。'),'error');return;}
  if(!String(sampleValues.company||'').trim()||!String(sampleValues.contactName||'').trim()){signal(tr('请填写酒店 / 公司与联系人。'),'error');return;}
  if(!/^1[3-9]\d{9}$/.test(String(sampleValues.phone||'').trim())){
    var phone=body.querySelector('[name=phone]');if(phone){phone.setAttribute?.('aria-invalid','true');phone.focus?.();}
    signal(tr('请填写正确的 11 位中国大陆手机号。'),'error');return;
  }
  var supplier=supplierMap.get(sampleContext.supplierId),product=productMap.get(sampleContext.productId);
  var payload={company:sampleValues.company.trim().slice(0,80),contactName:sampleValues.contactName.trim().slice(0,40),phone:sampleValues.phone.trim(),categories:category.name,serviceArea:String(sampleValues.city||'').trim().slice(0,40),source:'sample-request-v35',note:['寄样需求',category.name+' × '+qty,product?'产品：'+product.name:'',supplier?'供应商：'+supplier.name:'',String(sampleValues.note||'').trim()].filter(Boolean).join('\n').slice(0,2000)};
  saveSample();samplePending=true;renderSample();signal(tr('正在提交寄样需求…'),'info');var controller=new AbortController(),timeout=setTimeout(function(){controller.abort();},15000);
  try{
    if(globalThis.JXEnquiries)payload=await globalThis.JXEnquiries.stamp(payload);
    var response=await window.JXPublicMobile.mobileFetch('/api/public/supplier-leads',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
    var result;try{result=await response.json();}catch(_){throw new Error('uncertain');}
    if(!response.ok||!result||!result.ok){signal(tr('暂未提交成功，请保留内容后重试。'),'error');return;}
    if(typeof result.id!=='string'||!result.id.trim())throw new Error('uncertain');
    sampleResult=result.id.trim();if(globalThis.JXEnquiries)globalThis.JXEnquiries.save(sampleResult,'sample');sampleValues._receiptId=sampleResult;sampleValues._receiptScope=sampleScope(sampleContext);saveSample();if(mode==='sample'&&dialog.open){renderSample();signal('');}
  }catch(_){if(mode==='sample'&&dialog.open)signal(tr('提交结果尚未确认，请保留内容并联系客服核对。'),'error');}
  finally{clearTimeout(timeout);samplePending=false;if(mode==='sample'&&dialog.open&&!sampleResult){body.querySelectorAll('input,select,textarea').forEach(function(field){field.disabled=false;});var button=body.querySelector('[type="submit"]');if(button){button.disabled=false;button.textContent=tr('提交寄样需求');}}}
}
function render(){
  var titles={search:'搜索供应商、产品与品类',calculator:'按房量配单',rfq:'采购询价单',sample:'申请寄样'};
  heading.textContent=tr(titles[mode]||'采购工具');dialog.querySelector('[data-v35-dialog-kicker]').textContent=tr('采购工具');dialog.querySelector('[data-v35-close]').setAttribute('aria-label',tr('关闭采购工具'));
  if(mode==='search')renderSearch();else if(mode==='calculator')renderCalculator();else if(mode==='rfq')renderRFQ();else if(mode==='sample')renderSample();
}
dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('translate','no');
dialog.querySelector('[data-v35-close]').addEventListener('click',function(){close();});dialog.addEventListener('cancel',function(event){event.preventDefault();close();});dialog.addEventListener('close',unlock);
var backdropDown=false;dialog.addEventListener('pointerdown',function(event){var r=dialog.getBoundingClientRect();backdropDown=event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom);});dialog.addEventListener('pointerup',function(event){if(backdropDown&&event.target===dialog)close();backdropDown=false;});
dialog.addEventListener('input',function(event){var el=event.target;if(!(el instanceof Element))return;
  if((el.dataset.v35RfqQuantity||el.dataset.v35RfqNote||el.id==='rfqProjectV35')&&mode==='rfq')invalidateShare();
  if(el.id==='procurementSearchV35'){searchState.query=el.value.slice(0,100);clearTimeout(searchTimer);if(!event.isComposing){announceSearchChange();searchTimer=setTimeout(renderResults,45);}}
  if(el.dataset.v35Calc){calcValues[el.dataset.v35Calc]=el.value;invalidatePlan();}
  if(el.dataset.v35PlanQuantity!==undefined){var row=planRows[Number(el.dataset.v35PlanQuantity)];if(row){row.qty=Number(el.value);refreshQuantityUnit(el,row.unit,row.qty);}}
  if(el.dataset.v35RfqNote)saveRfqNote(el.dataset.v35RfqNote,el.value);
  if(el.id==='rfqProjectV35'){var currentExtra=extra();currentExtra.project=el.value.slice(0,80);saveExtra(currentExtra);}
  if(el.closest('#sampleFormV35')&&el.name){el.removeAttribute('aria-invalid');sampleValues[el.name]=el.value;if(el.name==='note')sampleValues._autoNote='';saveSample();}
});
dialog.addEventListener('compositionend',function(event){if(event.target.id==='procurementSearchV35'){searchState.query=event.target.value.slice(0,100);announceSearchChange();renderResults();}});
dialog.addEventListener('change',function(event){var el=event.target;if(el.dataset.v35Calc==='segment'){calcValues.segment=el.value;calcValues.par=el.value==='boutique'?'4':'3';calcValues.days=el.value==='economy'?'2':el.value==='boutique'?'5':'3';invalidatePlan();renderCalculator();}
  if(el.name==='category'&&el.closest('#sampleFormV35')){
    var subtitle=body.querySelector('.pt35-sample-scope small');
    if(subtitle)subtitle.textContent=bi(categoryMap.get(el.value));
  }
  if(el.dataset.v35PlanSelect!==undefined&&planRows[Number(el.dataset.v35PlanSelect)])planRows[Number(el.dataset.v35PlanSelect)].selected=el.checked;
  if(el.dataset.v35RfqQuantity)changeQuantity(el.dataset.v35RfqQuantity,el.value,el);
  if(el.closest('#sampleFormV35')&&el.name){el.removeAttribute('aria-invalid');sampleValues[el.name]=el.value;if(el.name==='note')sampleValues._autoNote='';saveSample();}
});
dialog.addEventListener('keydown',function(event){
  if(event.key!=='Escape'||event.isComposing||event.keyCode===229)return;
  var no=body.querySelector('[data-remove-no]');
  if(no){event.preventDefault();no.click();return;}
  if(event.target.id==='procurementSearchV35'){event.preventDefault();event.stopPropagation();close();}
});
dialog.addEventListener('submit',function(event){if(event.target.id==='procurementCalculatorV35'){event.preventDefault();generatePlan();}if(event.target.id==='sampleFormV35'){event.preventDefault();submitSample();}});
dialog.addEventListener('click',function(event){var el=event.target.closest('button,a');if(!el)return;
  if(el.dataset.v35Stage){searchState.stage=el.dataset.v35Stage;body.querySelectorAll('[data-v35-stage]').forEach(function(b){b.setAttribute('aria-pressed',String(b===el));});renderResults();}
  if(el.dataset.v35Asset){searchState.asset=el.dataset.v35Asset;body.querySelectorAll('[data-v35-asset]').forEach(function(b){b.setAttribute('aria-pressed',String(b===el));});renderResults();}
  if(el.hasAttribute('data-v35-retry'))renderSearch();
  if(el.dataset.v35Supplier){var id=el.dataset.v35Supplier;close(false);if(window.openSupplierDrawer)window.openSupplierDrawer(id);else location.href=window.JXI18n?.link('/hotel/gys/'+encodeURIComponent(id))||'/hotel/gys/'+encodeURIComponent(id);}
  if(el.dataset.v35AddCategory)addCategory(el.dataset.v35AddCategory);
  if(el.dataset.v35AddProduct)addProduct(el.dataset.v35AddProduct,1);
  if(el.hasAttribute('data-v35-import-plan'))importPlan();
  if(el.hasAttribute('data-jump-actions')){
    var actions=body.querySelector('.jx-extra-actions');
    if(actions){actions.scrollIntoView({block:'end',behavior:'instant'});actions.querySelector('button')?.focus({preventScroll:true});}
  }
  if(el.dataset.v35Remove){
    var article=el.closest('.pt35-rfq-line');
    var pending=article.querySelector('.jx-confirm-remove');
    if(pending){pending.querySelector('button')?.focus();return;}
    body.querySelectorAll('.jx-confirm-remove').forEach(function(node){node.remove();});
    var banner=document.createElement('div');banner.className='jx-confirm-remove';banner.setAttribute('role','group');
    banner.innerHTML='<span>'+esc(tr('移除这一项？'))+'</span><button type="button" data-remove-no>'+esc(tr('取消'))+'</button><button type="button" data-remove-yes>'+esc(tr('确认移除'))+'</button>';
    article.prepend(banner);banner.querySelector('[data-remove-no]').focus();
  }
  if(el.hasAttribute('data-remove-no')||el.hasAttribute('data-remove-yes')){
    var trigger=el.closest('.pt35-rfq-line').querySelector('[data-v35-remove]');
    if(el.hasAttribute('data-remove-no')){el.parentElement.remove();trigger.focus();}
    else{removeRow(trigger.dataset.v35Remove);refreshCount();(body.querySelector('[data-v35-rfq-quantity]')||heading).focus();}
    return;
  }
  if(el.hasAttribute('data-v42-to-lead'))return transferToRequest();
  if(el.dataset.v35Export)exportRFQ(el.dataset.v35Export);
  if(el.hasAttribute('data-v35-share'))shareRFQ(false);
  if(el.hasAttribute('data-v50-list-qr'))shareRFQ(true);
  if(el.hasAttribute('data-v35-import-shared'))importShared();
  if(el.hasAttribute('data-v35-sample-list')&&validateRfqControls())openSample({rows:rfqRows()});
  if(el.hasAttribute('data-v35-save-sample'))signal(tr(saveSample()?'寄样草稿已保存在本标签页。':'浏览器未能保存，请保留本页并导出询价单。'));
  if(el.hasAttribute('data-v35-clear-contact')){
    var message=language()==='en'?'Clear the sample contact details on this device? The receipt will be kept.':'清除本机寄样联系人、电话、公司和备注，保留申请编号？';
    if(window.confirm(message)){
      sampleValues={_receiptId:sampleResult,_receiptScope:sampleScope(sampleContext)};
      var cleared=saveSample();
      if(cleared)signal(language()==='en'?'Contact details cleared.':'本机寄样联系信息已清除。');
      else signal(language()==='en'?'Storage unavailable.':'无法访问浏览器存储。','error');
    }
    return;
  }
  if(el.hasAttribute('data-v35-sample-edit')){clearSampleReceipt();renderSample();}
});
document.addEventListener('click',function(event){if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||!(event.target instanceof Element))return;var button=event.target.closest('[data-v35-open],[data-v35-search-class]');if(!button)return;event.preventDefault();if(button.dataset.v35SearchClass){openSearch('',{asset:button.dataset.v35SearchClass});return;}var target=button.dataset.v35Open;if(target==='search')openSearch(button.dataset.v35Query||'');if(target==='calculator')openCalculator();if(target==='rfq')openRFQ();if(target==='sample')openSample({});});
document.addEventListener('click',function(event){if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||!(event.target instanceof Element))return;var button=event.target.closest('.site-cart,[data-open-plan]');if(!button||button.closest('dialog'))return;event.preventDefault();event.stopImmediatePropagation();openRFQ();},true);
document.addEventListener('keydown',function(event){if(!event.defaultPrevented&&!event.isComposing&&(event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!event.altKey&&!hasBlockingModal()){event.preventDefault();openSearch('');}});
document.addEventListener('jx:sample-request',function(event){openSample(event.detail||{});});
window.addEventListener('jx:sample-request',function(event){if(event.target===window)openSample(event.detail||{});});
var supplierDrawer=document.getElementById('supplierPreviewV32');
if(supplierDrawer){
  var supplierActions=supplierDrawer.querySelector('.sq32-actions');
  if(supplierActions&&!supplierActions.querySelector('[data-v35-supplier-sample]')){
    var sampleAction=document.createElement('button');sampleAction.type='button';sampleAction.className='pt35-secondary';sampleAction.setAttribute('data-v35-supplier-sample','');sampleAction.textContent=tr('申请寄样');
    sampleAction.addEventListener('click',function(){
      var supplierId=supplierDrawer.dataset.supplierId;
      var selectedCategory=new URL(supplierDrawer.querySelector('[data-supplier-brief]').href,location.href).searchParams.get('category');
      if(!supplierDrawer.open){openSample({supplierId:supplierId,category:selectedCategory});return;}
      supplierDrawer.addEventListener('close',function(){if(!supplierDrawer.open)openSample({supplierId:supplierId,category:selectedCategory});},{once:true});
      if(window.JXSupplierPreviewV32&&window.JXSupplierPreviewV32.close)window.JXSupplierPreviewV32.close();else supplierDrawer.close();
    });supplierActions.appendChild(sampleAction);
  }
}
function languageChange(){if(!dialog.open)return;
  var savedTop=body.scrollTop;
  var typed=Array.from(body.querySelectorAll('[data-v35-rfq-quantity],[data-v35-plan-quantity]')).map(function(n){return {key:n.dataset.v35RfqQuantity||n.dataset.v35PlanQuantity,value:n.value};});
  var active=document.activeElement,id=active&&active.id,name=active&&active.name,key=active&&active.dataset&&active.dataset.v35RfqNote;renderRevision++;render();var next=id&&document.getElementById(id)||name&&body.querySelector('[name="'+CSS.escape(name)+'"]')||key&&Array.from(body.querySelectorAll('[data-v35-rfq-note]')).find(function(e){return e.dataset.v35RfqNote===key;});if(next)next.focus({preventScroll:true});
  Array.from(body.querySelectorAll('[data-v35-rfq-quantity],[data-v35-plan-quantity]')).forEach(function(n){
    var prior=typed.find(function(v){return v.key===(n.dataset.v35RfqQuantity||n.dataset.v35PlanQuantity);});
    if(prior)n.value=prior.value;
  });
  body.scrollTop=savedTop;
}
var unsubscribe=window.JXI18n&&window.JXI18n.subscribe?window.JXI18n.subscribe(languageChange):null;if(!unsubscribe)document.addEventListener('jx:languagechange',languageChange);
window.addEventListener('storage',function(event){if(mode==='rfq'&&dialog.open&&(event.key===cartKey||event.key===extraKey))invalidateShare();});
window.addEventListener('pagehide',function(){clearTimeout(searchTimer);unlock();});window.addEventListener('pageshow',function(){if(dialog.open)lock();});
// Count the actual visible RFQ lines. A category also covered by a product is one line.
function refreshCount(){
  if(sharedRows)return;
  var n=rfqRows().length;
  document.querySelectorAll('[data-site-cart-count],[data-total]').forEach(function(b){
    var value=n?String(n):'';
    if(b.textContent!==value)b.textContent=value;
    b.hidden=!n;
  });
}
function queueCount(){queueMicrotask(refreshCount);}
for(var eventName of ['pageshow','storage','jx:cart-change','jx:rfq-units-change'])window.addEventListener(eventName,queueCount);
dialog.addEventListener('close',queueCount);
window.JXProcurementV35={putRoomItem:putRoomItem,refreshCount:refreshCount,openSearch:openSearch,addStudioSpec:addStudioSpec,openCalculator:openCalculator,openRFQ:openRFQ,openSample:openSample,addCategory:addCategory,addProduct:addProduct,exportRFQ:exportRFQ,close:close,getRows:rfqRows};
queueCount();
if(extra().rows.some(function(r){return r&&!r.product;}))ensureEngine().then(refreshCount).catch(function(){});
document.dispatchEvent(new CustomEvent('jx:procurement-search',{detail:{action:'ready'}}));
if(location.hash.startsWith('#rfq=')){ensureEngine().then(function(module){try{sharedRows=module.decodeShared(location.hash.slice(5),data);open('rfq');}catch(_){open('rfq');signal(tr('分享链接无效或内容已无法识别。'),'error');}}).catch(function(){});}
})();
