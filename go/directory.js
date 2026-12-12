import {directoryIndex,filterSuppliers,readFilters,enquiryLink} from './directory-model.js?v=49';

const $=id=>document.getElementById(id);
const $$=(css,base=document)=>Array.from(base.querySelectorAll(css));
const data=JSON.parse($('referenceContractsV32').textContent);
const index=directoryIndex(data);
const byId=new Map(index.map(s=>[s.id,s]));
const byCat=new Map(data.categories.map(c=>[c.slug,c]));
const key='jx-partner-shortlist-v1';
const form=$('supplierSearchForm'),query=$('supplierSearch'),city=$('partnerCity');
const compare=$('dirCompare'),chooser=$('dirCategory'),lookup=$('catLookup');
const text=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const label=v=>text(v.zh,v.en||v.zh);
const link=value=>window.JXI18n?.link(value)||value;
const create=(type,content,cl='')=>{
  const el=document.createElement(type);if(content!=null)el.textContent=content;if(cl)el.className=cl;return el;
};
let state=readFilters(new URLSearchParams(location.search),data);
let selected=[],composing=false,timer=0,toastTimer=0;
const cards=new Map($$('[data-supplier-id]',$('supplierResults')).map(card=>[card.dataset.supplierId,card]));
const filterButtons=$$('[data-category]',chooser);
function restoreSelection(){
  try{const ids=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(ids))selected=[...new Set(ids.filter(id=>byId.has(id)))].slice(0,3);}catch{}
}
function notify(zh,en){
  const msg=$('dirMessage');
  msg.textContent=text(zh,en);msg.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>msg.hidden=true,3200);
}
function relatedCategory(s){
  return s.categorySlugs.includes(state.category)?state.category:s.categorySlugs[0];
}
function detailLink(s){
  const url=new URL(s.href,location.origin);
  if(state.city)url.searchParams.set('projectCity',state.city);
  if(state.category&&s.categorySlugs.includes(state.category))url.searchParams.set('category',state.category);
  return link(url.pathname+url.search);
}
function paintSelection(){
  for(const btn of $$('[data-compare]')){
    const current=selected.includes(btn.dataset.compare);
    btn.setAttribute('aria-pressed',String(current));
    const name=label(byId.get(btn.dataset.compare).brand);
    const action=current?text('已选对比','Selected'):text('加入对比','Compare');
    btn.querySelector('span').textContent=action;
    btn.setAttribute('aria-label',action+' · '+name);
  }
  for(const el of $$('[data-count]'))el.textContent=String(selected.length);
  $('compareBar').hidden=!selected.length;
  document.body.toggleAttribute('data-has-comparison',!!selected.length);
  $('compareNames').textContent=selected.map(id=>label(byId.get(id).brand)).join('  /  ');
}
function choose(id){
  if(!byId.has(id))return;
  if(selected.includes(id))selected=selected.filter(item=>item!==id);
  else if(selected.length>=3){
    notify('最多同时对比 3 家。请先取消一家。','You can compare 3 at a time. Remove one first.');return;
  }else selected.push(id);
  try{localStorage.setItem(key,JSON.stringify(selected));}catch{}
  paintSelection();
}
function showComparison(){
  if(!selected.length){notify('点击供应商资料中的“加入对比”，最多选择 3 家。','Choose Compare on up to 3 supplier cards.');return;}
  const firms=selected.map(id=>byId.get(id)),container=$('dirComparison');
  container.replaceChildren();container.style.setProperty('--cols',String(firms.length));
  const notice=create('p',text('按公开资料整理。起订量、含税价和交期须单独确认。','Based on listed information. Confirm minimum order, tax and delivery terms.'),'jx-compare-note');
  if(firms.length>2&&matchMedia('(max-width:520px)').matches)notice.textContent=text('左右滑动查看 3 家资料。起订量和交期须单独确认。','Swipe across to see all three. Confirm minimum order and delivery separately.');
  container.append(notice);
  const table=create('div',null,'jx-compare-grid');
  const group=(name,content)=>{
    table.append(create('h3',name));
    for(const s of firms){
      const cell=create('div',null,'jx-cell');content(cell,s);table.append(cell);
    }
  };
  for(const s of firms){
    const cell=create('div',null,'jx-compare-firm');
    const picture=new Image(196,112);picture.src='/jx-hotel-supply-chain/go/assets/sourcing/supplier-'+s.id+'.webp';picture.alt='';
    const b=create('button',text('移除','Remove'));b.type='button';b.dataset.remove=s.id;
    b.setAttribute('aria-label',b.textContent+' · '+label(s.brand));
    cell.append(picture,create('strong',label(s.brand)),b);
    table.append(cell);
  }
  group(text('主营范围','Products and services'),(cell,s)=>{
    cell.append(create('b',label(s.category)));
    const items=label(s.products);if(items.length)cell.append(create('p',items.slice(0,4).join(' · ')));
  });
  group(text('适配阶段','Project stage'),(cell,s)=>cell.append(s.stages.map(id=>({fit:text('筹建装修','Build-out'),open:text('开业筹备','Pre-opening'),run:text('日常运营','Operations')})[id]).join(' · ')));
  group(text('适用项目','Project fit'),(cell,s)=>cell.append(label(s.fit)||label(s.summary)));
  group(text('询价要点','Quote checklist'),(cell,s)=>{
    const list=create('ul');
    const items=label(s.quote);
    for(const item of (items.length?items:[text('确认尺寸、数量、安装范围、交付周期和质保。','Confirm size, quantity, installation, lead time and warranty.')]))list.append(create('li',item));
    cell.append(list);
  });
  group(text('资料与询价','Profiles and enquiries'),(cell,s)=>{
    const profile=create('a',text('完整资料','Full profile'));profile.href=detailLink(s);profile.setAttribute('data-supplier-full-page','');
    const enquiry=create('a',text('登记询价','Enquire'));enquiry.href=link(enquiryLink(data,state,s));
    cell.append(profile,enquiry);
  });
  container.append(table);
  if(!compare.open)compare.showModal();
  container.scrollTop=0;container.scrollLeft=0;
  if(firms.length===3){container.setAttribute('tabindex','0');container.setAttribute('aria-label',text('供应商对比内容，可横向滚动','Supplier comparison, scroll horizontally'));}
  else{container.removeAttribute('tabindex');container.removeAttribute('aria-label');}
  const add=$('addCompared');add.disabled=false;add.textContent=text('加入采购清单','Add to list');
}
compare.addEventListener('click',event=>{
  const remove=event.target.closest('[data-remove]');
  if(!remove)return;
  choose(remove.dataset.remove);
  if(selected.length){showComparison();compare.querySelector('[data-remove]')?.focus();}
  else compare.close();
});
$('addCompared').addEventListener('click',()=>{
  const api=window.JXProcurementV35;if(!api)return;
  const slugs=[...new Set(selected.map(id=>relatedCategory(byId.get(id))))];
  const ok=slugs.map(slug=>api.addCategory(slug,true)).every(Boolean);
  if(!ok){$('addCompared').textContent=text('保存失败，请重试','Save failed. Retry');return;}
  compare.close();api.openRFQ();
});
function filterCategories(){
  const q=lookup.value.normalize('NFKC').trim().toLowerCase();
  let n=0;
  for(const button of filterButtons){
    const slug=button.dataset.category,c=byCat.get(slug);
    button.hidden=!!(c&&q&&![c.name,c.en,c.slug,c.keywords,c.member].join(' ').normalize('NFKC').toLowerCase().includes(q));
    if(!button.hidden&&slug)n++;
    button.setAttribute('aria-pressed',String(slug===state.category));
  }
  for(const section of $$('section',chooser))section.hidden=!section.querySelector('button:not([hidden])');
  $('noCatHit').hidden=n>0;
}
function render(){
  const matches=filterSuppliers(index,state),ids=new Set(matches.map(s=>s.id));
  form.elements.category.value=state.category;form.elements.stage.value=state.stage;
  for(const chip of $$('[data-supplier-stage-choice]'))chip.setAttribute('aria-pressed',String(chip.dataset.supplierStageChoice===state.stage));
  const filter=byCat.get(state.category);
  $('dirChosen').setAttribute('translate','no');
  $('dirChosen').textContent=filter?text(filter.name,filter.en):text('筛选品类','Categories');
  $('filterCategory').classList.toggle('is-active',!!filter);
  $('supplierReset').hidden=!(state.q||state.category||state.stage!=='all');
  $('dirCityTip').hidden=!state.city;
  $('supplierResultCount').textContent=text(matches.length+' 家供应商',matches.length+(matches.length===1?' supplier':' suppliers'));
  for(const [id,el] of cards){
    const s=byId.get(id);el.hidden=!ids.has(id);
    if(el.hidden)continue;
    el.querySelector('.sp-card-request').href=link(enquiryLink(data,state,s));
    el.querySelectorAll('[data-supplier-preview]').forEach(a=>a.href=detailLink(s));
  }
  $('supplierResults').hidden=matches.length===0;$('supplierEmpty').hidden=matches.length!==0;
  const noProfiles=filter&&!index.some(s=>s.categorySlugs.includes(filter.slug));
  $('dirNoHit').setAttribute('translate','no');
  $('dirNoHit').textContent=noProfiles?text('“'+filter.name+'”暂未收录企业资料。可直接提交该品类的采购需求。','No suppliers listed for '+filter.en+'. Send an enquiry for this category.'):text('试试更短的关键词，或清除已选条件。','Try a shorter keyword or clear the filters.');
  $('supplierEmptyRequest').href=$('directEnquiry').href=link(enquiryLink(data,state,null));
  paintSelection();
}
function change(patch,method='pushState'){
  clearTimeout(timer);
  state={...state,q:query.value.trim().slice(0,100),...patch};city.value=state.city;
  const url=new URL(location.href);
  for(const [k,v] of Object.entries({category:state.category,stage:state.stage==='all'?'':state.stage,q:state.q,projectCity:state.city})){
    if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
  }
  if(location.href!==url.href)try{history[method](history.state,'',url.pathname+url.search+url.hash);}catch{}
  render();
}
function sync(){
  state=readFilters(new URLSearchParams(location.search),data);
  query.value=state.q;city.value=state.city;restoreSelection();render();
}
function reset(event){
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();query.value='';change({category:'',stage:'all',q:''});query.focus({preventScroll:true});
}
$('supplierReset').addEventListener('click',reset);$('supplierEmptyReset').addEventListener('click',reset);
query.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer)});
query.addEventListener('compositionend',()=>{composing=false;change({},'replaceState')});
query.addEventListener('input',()=>{if(composing)return;clearTimeout(timer);timer=setTimeout(()=>change({},'replaceState'),140)});
form.addEventListener('submit',event=>{
  event.preventDefault();if(composing)return;
  change({});query.blur();$('supplierResultTitle').focus({preventScroll:true});
  if($('supplierResultTitle').getBoundingClientRect().top>innerHeight*.6)$('partnerFilters').scrollIntoView({block:'start'});
});
city.addEventListener('change',()=>change({city:city.value}));
$('filterCategory').addEventListener('click',()=>{
  lookup.value='';filterCategories();chooser.showModal();$('dirPool').scrollTop=0;
  if(!matchMedia('(pointer:coarse)').matches)lookup.focus({preventScroll:true});
});
lookup.addEventListener('input',filterCategories);
$('main').addEventListener('click',event=>{
  const el=event.target.closest('button');if(!el)return;
  if(el.hasAttribute('data-close'))el.closest('dialog').close();
  if(el.hasAttribute('data-compare-open'))showComparison();
  if(el.dataset.compare)choose(el.dataset.compare);
  if(el.dataset.supplierStageChoice){
    const stage=el.dataset.supplierStageChoice;
    const keep=stage==='all'||byCat.get(state.category)?.stage===stage||index.some(s=>s.stages.includes(stage)&&s.categorySlugs.includes(state.category));
    change({stage,category:keep?state.category:''});
  }
  if(el.hasAttribute('data-category')){
    const category=el.dataset.category;
    const keep=!category||byCat.get(category)?.stage===state.stage||index.some(s=>s.stages.includes(state.stage)&&s.categorySlugs.includes(category));
    chooser.close();change({category,stage:keep?state.stage:'all'});
  }
});
for(const modal of [chooser,compare]){
  modal.addEventListener('click',e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()});
}
window.addEventListener('storage',e=>{if(e.key===key){restoreSelection();paintSelection();if(compare.open){if(selected.length)showComparison();else compare.close();}}});
document.addEventListener('jx:languagechange',()=>{
  render();if(chooser.open)filterCategories();
  if(compare.open){
    const area=$('dirComparison'),x=area.scrollLeft,y=area.scrollTop;
    showComparison();area.scrollLeft=x;area.scrollTop=y;
  }
});
window.addEventListener('popstate',sync);window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
sync();
