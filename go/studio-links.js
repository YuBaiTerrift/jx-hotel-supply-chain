
import {cities,modules} from './studio-core.js?v=51';
const route=url=>url.pathname+url.search+url.hash;
const validCity=name=>cities.some(c=>c[0]===name);
const cityLabel=(id,en)=>cities.find(c=>c[0]===id)?.[en?1:0]||'';
const category=(id,en)=>modules.find(m=>m[0]===id)?.[en?2:1]||'';
const brand=(s,en)=>s.brand?.[en?'en':'zh']||s.name;
export function projectLink(path,city,english){
  const url=new URL(path,'https://site.invalid');
  if(validCity(city))url.searchParams.set('projectCity',city);
  url.searchParams.set('lang',english?'en':'zh');
  return route(url);
}
export function cityLink(id,english){
  const i=cities.findIndex(c=>c[0]===id);
  return '/hotel?view=guide&lang='+(english?'en':'zh')+'&city='+Math.max(0,i)+'&vendors=1#theatre-ch2';
}
export function directory(suppliers,api){
 const get=id=>document.getElementById(id);
 const modal=get('stDirectory'),grid=get('stVendors'),picker=get('stLocation'),search=get('stFind');
 const rail=get('stRail'),card=get('stProfile');
 const icon=()=>{const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';return arrow;};
 const thumb=s=>{const img=new Image(47,43);img.src=s.image;img.alt='';img.decoding='async';img.loading='lazy';return img;};
 const en=api.en;
 const city=()=>validCity(api.city())?api.city():'';
 const url=(id,location=city())=>{
   if(window.JXMobile51)return window.JXMobile51.link(id);
   const value=suppliers.has(id)?projectLink(suppliers.get(id).href,location,en()):cityLink(id,en());
   return window.JXPublicMobile?.route(value)||value;
 };
 const normal=e=>!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.button===0;
 const open=(id,trigger,location=city())=>{
   api.pause();
   if(!suppliers.has(id))return;
   const s=suppliers.get(id);
   if(window.JXMobile51){window.JXMobile51.profile(id,location);return;}
   const ok=window.JXSupplierPreviewV32?.open(id,trigger||card);
   if(!ok){window.location.assign(url(id,location));return;}
   const drawer=get('supplierPreviewV32');
   // Carry only the chosen destination and the listed supplier into an enquiry.
   const brief=drawer.querySelector('[data-supplier-brief]');
   if(brief){
      const u=new URL(brief.getAttribute('href'),window.location.origin);
      u.searchParams.set('vendor',s.id);
      brief.href=projectLink(route(u),location,en());
      if(location)brief.textContent=cityLabel(location,en())+(en()?' · Enquire':' · 询价');
      else brief.textContent=en()?'Enquire':'带入需求单';
   }
   for(const a of drawer.querySelectorAll('a[data-supplier-full-page]'))a.href=url(id,location);
 };
 function paint(){
   const q=search.value.trim().toLowerCase();
   const local=picker.value;
   const where=cityLabel(local,en());
   const opts=Array.from(suppliers.values()).filter(s=>{
     const tokens=[s.name,s.brand?.en,s.company?.zh,s.id,category(s.id,true),category(s.id,false),s.category?.zh,s.category?.en,...(s.aliases||[])].join(' ').toLowerCase();
     return q.split(/\s+/).every(word=>tokens.includes(word));
   });
   const heading=where?where+(en()?' · Project sourcing':' · 项目选品'):(en()?'All suppliers':'全部供应商');
   get('stDirTitle').textContent=heading;
   get('stResults').textContent=opts.length+(en()?(opts.length===1?' supplier':' suppliers'):' 家供应商');
   get('stCityRequest').href=window.JXMobile51?window.JXMobile51.enquiryLink(local):projectLink('/hotel?view=request#lead',local,en());
   get('stCityRequest').textContent=where?where+(en()?' · Enquire':' · 登记需求'):(en()?'New enquiry':'登记采购需求');
   grid.replaceChildren(...opts.map(s=>{
      const a=document.createElement('a'),title=document.createElement('span'),b=document.createElement('strong'),small=document.createElement('small');
      a.href=url(s.id,local);a.setAttribute('data-supplier-full-page','');
      b.textContent=brand(s,en());small.textContent=category(s.id,en());title.append(b,small);
      a.append(thumb(s),title);
      a.onclick=e=>{if(normal(e)){e.preventDefault();open(s.id,a,local);}};
      return a;
   }));
   if(!opts.length){
     const reset=document.createElement('button');reset.textContent=en()?'No matches · Clear search':'没有匹配项，清空搜索';
     reset.onclick=()=>{search.value='';paint();search.focus();};grid.append(reset);
   }
   grid.scrollTop=0;
 }
 function refreshDirectory(id){
   const top=grid.scrollTop;
   search.placeholder=en()?'Category or supplier':'查品类、供应商';
   picker.replaceChildren(new Option(en()?'Project city':'项目城市',''),...cities.map(c=>new Option(c[en()?1:0],c[0])));
   picker.value=validCity(id)?id:'';
   paint();grid.scrollTop=top;
 }
 function show(id){
   api.pause();search.value='';grid.scrollTop=0;refreshDirectory(id);
   modal.showModal();modal.querySelector('[data-act=close]').focus({preventScroll:true});
 }
 picker.onchange=()=>{api.location(picker.value);paint();};
 search.oninput=paint;
 card.onclick=e=>{if(!normal(e))return;e.preventDefault();if(api.chapter()===1)show(api.active());else open(api.active(),card);};
 function track(list){
   const i=api.chapter(),label=get('stBrowseLabel');
   label.textContent=i===0?(en()?'All parts':'全部部件'):i===2?(en()?'Products':'全部产品'):(en()?'Suppliers':'全部供应商');
   rail.replaceChildren(...list.map(item=>{
     const s=suppliers.get(item.id);
     const a=document.createElement('a');a.href=url(item.id);a.dataset.choice=item.id;
     a.setAttribute('data-supplier-full-page','');
     if(s)a.append(thumb(s));
     const title=document.createElement('span');title.textContent=item.label;
     a.append(title);
     a.title=s?brand(s,en()):item.label;
     a.onclick=e=>{
       if(!normal(e))return;e.preventDefault();
       if(i===2&&api.active()!==item.id){api.select(item.id);return;}
       api.pick(item.id,a);
     };return a;
   }));
 }
 function focus(instant=false){
   const el=Array.from(rail.children).find(a=>a.dataset.choice===api.active());
   for(const a of rail.children){
     a.href=url(a.dataset.choice);
     if(el===a)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
   }
   if(!el)return;
   const start=el.offsetLeft;
   if(start<rail.scrollLeft||start+el.offsetWidth>rail.scrollLeft+rail.clientWidth)rail.scrollTo({left:Math.max(0,start-(rail.clientWidth-el.clientWidth)*.5),behavior:instant||api.still()?'instant':'smooth'});
 }
 function forward(){
   rail.scrollTo({left:rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3?0:rail.scrollLeft+rail.clientWidth*.83,behavior:api.still()?'instant':'smooth'});
 }
 return {open,show,track,focus,url,forward,refresh(){if(modal.open)refreshDirectory(picker.value);}};
}

