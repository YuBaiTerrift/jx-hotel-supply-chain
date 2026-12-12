(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const locale=(zh,en)=>document.documentElement.lang==='en'?en:zh;
 const store=$('referenceContractsV32');
 const catalog=store?JSON.parse(store.textContent):{categories:[]};
 const onChange=(type,fn)=>document.addEventListener(type,fn);
 const input=$('lfNote'), form=$('leadForm');
 if(form&&input){
   const prompt=$('notePrompt'),hint=$('noteHint'),length=$('noteLength'),categoryPanel=$('leadCats');
   const more=$('moreLeadCats'),field=$('leadCatFind'),filter=$('leadCategoryFilter');
   const items=catalog.categories||[],byName=new Map(items.map(c=>[c.name,c]));
   const topics={
     linen:['床型与成品尺寸、面料和周转套数','Bed and linen sizes, fabric and rotation sets'],
     laundry:['日均洗涤量、收送频次、交接时间','Daily laundry volume, collection frequency and cut-off time'],
     wash:['单瓶容量、包装方式、预计月用量','Bottle volume, packaging and monthly usage'],
     kitchen:['后厨面积、出餐人数、设备尺寸和安装条件','Kitchen area, meal capacity, appliance sizes and installation'],
     projection:['房间数量、投射距离、幕布尺寸和安装要求','Room count, throw distance, screen size and installation'],
     smart:['房间数量、现有系统和需要对接的设备','Room count, existing systems and required integrations'],
     robot:['楼层、电梯品牌、配送路线和高峰单量','Floors, lifts, delivery routes and peak traffic'],
     energy:['客房数量、峰值用水和改造条件','Rooms, peak water demand and retrofit constraints'],
     hvac:['建筑面积、房间数量和现有空调系统','Floor area, rooms and existing air-conditioning'],
     light:['使用区域、灯具数量、色温与控制方式','Spaces, fixture quantity, colour temperature and controls'],
     deco:['施工范围、楼层面积、图纸和进场时间','Scope, area, drawings and site access'],
     other:['型号、尺寸、材质或安装条件','Model, size, materials or installation requirements']
   };
   function activeTopic(){
     const current=[...categoryPanel.querySelectorAll('[aria-pressed=true]')].map(b=>byName.get(b.dataset.leadCat)?.slug);
     return topics[current.find(slug=>topics[slug])]||topics.other;
   }
   function tip(){
     length.textContent=input.value.length+' / 1500';
     hint.setAttribute('translate','no');
     const line=locale(...activeTopic());
     hint.textContent=locale('建议补充'+line+'。','Include '+line.charAt(0).toLowerCase()+line.slice(1)+'.');
     prompt.disabled=input.value.length>=1450;
   }
   function updateCategories(){
     const expanded=more.getAttribute('aria-expanded')==='true';
     filter.hidden=!expanded;
     if(!expanded)field.value='';
     const term=field.value.trim().normalize('NFKC').toLowerCase();
     let n=0;
     for(const button of categoryPanel.children){
       const c=byName.get(button.dataset.leadCat);
       const match=!term||!c||[c.name,c.en,c.keywords,c.member].join(' ').normalize('NFKC').toLowerCase().includes(term);
       button.hidden=!match&&button.getAttribute('aria-pressed')!=='true';
       if(match)n++;
     }
     $('leadNoCats').hidden=!!n;
     tip();
   }
   prompt.addEventListener('click',()=>{
     const sep=input.value.trim()?'\n\n':'';
     const template=locale('采购数量（含单位）\n规格要求（'+activeTopic()[0]+'）\n期望到货时间\n预算及含税、运费要求',
        'Quantity and unit\nSpecifications ('+activeTopic()[1]+')\nDelivery date\nBudget, tax and freight');
     if(input.value.includes(template)){input.focus();return;}
     if(input.value.length+template.length+sep.length>1500){
       hint.textContent=locale('剩余字数不足，请缩短内容后再插入。','Shorten your text before adding the template.');return;
     }
     const at=input.value.length+sep.length+template.split('\n')[0].length;
     input.value+=sep+template;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();input.setSelectionRange(at,at);
   });
   input.addEventListener('input',tip);field.addEventListener('input',updateCategories);
   $('leadCatClear').addEventListener('click',()=>{field.value='';updateCategories();field.focus()});
   more.addEventListener('click',()=>{updateCategories();if(!filter.hidden)filter.scrollIntoView({block:'nearest'});});
   const observer=new MutationObserver(updateCategories);observer.observe(categoryPanel,{attributes:true,subtree:true,attributeFilter:['aria-pressed'],childList:true});
   form.addEventListener('reset',()=>setTimeout(updateCategories));
   onChange('jx:languagechange',updateCategories);
   window.addEventListener('pageshow',updateCategories);updateCategories();
   // A form search is a filter, never an implicit submission of personal details.
   field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();categoryPanel.querySelector('button:not([hidden])')?.focus();}});
 }
 const scene=$('mallScenes');
 if(scene){
   scene.addEventListener('click',e=>{if(e.target.closest('[data-scene]')){scene.open=false;scene.querySelector('summary').focus({preventScroll:true});}});
 }
 for(const b of document.querySelectorAll('[data-action-sample]'))b.addEventListener('click',()=>window.JXProcurementV35?.openSample({supplierId:b.dataset.actionSample}));
 const shell=document.querySelector('.site-header');
 if(shell){
   const cart=shell.querySelector('.site-cart');const badge=shell.querySelector('[data-site-cart-count]');
   if(cart&&badge){
     const describe=()=>{
       const n=Number(badge.textContent);
       const name=locale('采购清单','My list')+(n?locale('，共 '+n+' 项',', '+n+(n===1?' item':' items')):'');
       if(cart.getAttribute('aria-label')!==name)cart.setAttribute('aria-label',name);
     };
     new MutationObserver(describe).observe(badge,{childList:true,characterData:true,subtree:true});
     onChange('jx:languagechange',describe);describe();
   }
 }
})();
