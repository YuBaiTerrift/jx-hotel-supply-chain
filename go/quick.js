(()=>{
 'use strict';
 const form=document.querySelector('#jxSearch48'),panel=document.querySelector('#jxMatches');
 const api=window.JXProcurementV35;
 if(!form||!panel||!api)return;
 const input=form.querySelector('input[type=search]');
 const data=JSON.parse(document.querySelector('#referenceContractsV32').textContent);
 const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s·.，,\-_/]/g,'');
 const t=(a,b)=>document.documentElement.lang==='en'?b:a;
 const index=[];
 for(const s of [...data.suppliers,...data.supplementalSuppliers]){
   const zh=s.brand?.zh||s.name,en=s.brand?.en||zh;
   index.push({id:s.id,supplier:true,zh,en,thumb:"/jx-hotel-supply-chain/go/assets/sourcing/supplier-"+s.id+".webp",cat:s.category,
      terms:[zh,en,s.company?.zh,s.company?.en,s.category?.zh,s.category?.en,...(s.aliases||[]),...data.categories.filter(c=>s.categorySlugs.includes(c.slug)).flatMap(c=>[c.zh,c.en,...String(c.keywords||'').split(',')])].filter(Boolean).map(normalize)});
 }
 for(const p of data.mallItems){
   const zh=p.title?.zh||p.name,en=p.title?.en||zh;
   index.push({id:p.id,product:true,zh,en,thumb:'/jx-hotel-supply-chain/go/assets/sourcing/'+p.id+'.webp',
     terms:[zh,en,p.from,p.spec,p.kw,p.supplierMember].filter(Boolean).map(normalize)});
 }
 for(const c of data.categories){
   index.push({id:c.slug,zh:c.zh||c.name,en:c.en||c.name,thumb:c.image,
      terms:[c.zh,c.en,c.name,c.member,...String(c.keywords||'').split(/[,，]/)].filter(Boolean).map(normalize)});
 }
 document.body.append(panel);
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
 input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',panel.id);
 let matches=[],selected=-1,composing=false,job=0,restore=false;
 const hide=()=>{
   panel.hidden=true;selected=-1;matches=[];
   input.removeAttribute('aria-activedescendant');input.setAttribute('aria-expanded','false');
   cancelAnimationFrame(job);job=0;
 };
 function position(){
   job=0;if(panel.hidden)return;
   const rect=form.getBoundingClientRect(),vp=window.visualViewport;
   const top=vp?.offsetTop||0,h=vp?.height||innerHeight;
   const below=top+h-rect.bottom-15,above=rect.top-top-16;
   const reverse=below<158&&above>below;
   if(rect.top<top-9||rect.bottom>top+h||Math.max(above,below)<71){hide();return;}
   const maxH=Math.min(335,reverse?above:below);
   panel.style.width=Math.min(rect.width,document.documentElement.clientWidth-24)+'px';
   panel.style.maxHeight=maxH+'px';panel.style.left=rect.left+'px';
   panel.style.top=(reverse?rect.top-7-panel.offsetHeight:rect.bottom+7)+'px';
 }
 function move(){if(!panel.hidden&&!job)job=requestAnimationFrame(position)}
 function mark(i){
   selected=i;
   Array.from(panel.children).forEach((a,n)=>a.setAttribute('aria-selected',String(n===i)));
   const a=panel.children[i];if(!a)return;
   input.setAttribute('aria-activedescendant',a.id);
   const y=a.offsetTop;
   if(y<panel.scrollTop)panel.scrollTop=y;
   else if(y+a.offsetHeight>panel.scrollTop+panel.clientHeight)panel.scrollTop=y+a.offsetHeight-panel.clientHeight;
 }
 function choose(i){
   const hit=matches[i];hide();restore=true;
   if(hit?.product){location.href=window.JXI18n.link('/mall?product='+encodeURIComponent(hit.id));return;}
   if(hit?.supplier){window.openSupplierDrawer(hit.id,input);return;}
   if(hit){
     const known=[...data.suppliers,...data.supplementalSuppliers].some(s=>s.categorySlugs.includes(hit.id));
     location.href=window.JXI18n.link(known?'/hotel/suppliers?category='+encodeURIComponent(hit.id):'/hotel?category='+encodeURIComponent(hit.zh)+'#lead');return;
   }
   api.openSearch(input.value.trim());
 }
 function lookup(){
   const q=normalize(input.value);
   if(!q||composing||document.activeElement!==input)return hide();
   const rank=row=>{
     let best=999;
     row.terms.forEach((word,i)=>{
       const at=word.indexOf(q);if(at<0)return;
       best=Math.min(best,(i<2?0:4)+(word===q?0:at===0?1:2));
     });
     return best;
   };
   matches=index.map(row=>({row,n:rank(row)})).filter(a=>a.n<999)
     .sort((a,b)=>a.n-b.n||Number(!!b.row.supplier)-Number(!!a.row.supplier))
     .slice(0,4).map(a=>a.row);
   selected=-1;input.removeAttribute('aria-activedescendant');
   const opts=matches.concat(null).map((m,i)=>{
     const el=document.createElement('div');el.id='jxChoice'+i;
     el.setAttribute('role','option');el.setAttribute('aria-selected','false');
     if(m){
       if(m.thumb){const image=new Image(38,34);image.alt='';image.src=m.thumb;image.onerror=()=>image.remove();el.append(image);}
       const title=document.createElement('strong');title.textContent=t(m.zh,m.en);el.append(title);
       const sub=document.createElement('span');
       sub.textContent=m.supplier?t('供应商','Supplier'):m.product?t('商城产品','Product'):[...data.suppliers,...data.supplementalSuppliers].some(s=>s.categorySlugs.includes(m.id))?t('找供应商','Suppliers'):t('登记询价','Enquire');el.append(sub);
     }else{
       el.className='q-all';el.textContent=matches.length?t('查看全部搜索结果','See all results'):t('搜索全部品类与产品','Search all categories and products');
     }
     el.addEventListener('click',()=>choose(i));
     return el;
   });
   panel.setAttribute('aria-label',t('选品建议','Search suggestions'));
   panel.replaceChildren(...opts);panel.hidden=false;panel.scrollTop=0;
   input.setAttribute('aria-expanded','true');position();
 }
 panel.addEventListener('mousedown',event=>event.preventDefault());
 input.addEventListener('focus',()=>{if(restore){restore=false;return;}lookup()});
 input.addEventListener('click',()=>{if(panel.hidden)lookup()});
 input.addEventListener('input',lookup);
 input.addEventListener('compositionstart',()=>{composing=true;hide()});
 input.addEventListener('compositionend',()=>{composing=false;lookup()});
 input.addEventListener('keydown',e=>{
   if(e.isComposing||composing||e.keyCode===229)return;
   if(e.key==='Escape'&&!panel.hidden){e.preventDefault();hide();return;}
   if(e.key==='Tab'){hide();return;}
   if(e.key==='Enter'&&selected>=0&&!panel.hidden){e.preventDefault();choose(selected);return;}
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   if(panel.hidden)lookup();
   if(panel.hidden)return;
   e.preventDefault();const n=panel.childElementCount;
   mark(selected<0?(e.key==='ArrowDown'?0:n-1):(selected+(e.key==='ArrowDown'?1:-1)+n)%n);
 });
 form.addEventListener('submit',()=>{hide();restore=true},true);
 const outside=e=>{if(!panel.hidden&&e.target!==input&&!panel.contains(e.target))hide()};
 document.addEventListener('pointerdown',outside,true);
 document.addEventListener('focusin',outside);
 document.addEventListener('jx:languagechange',hide);
 window.addEventListener('pagehide',hide);
 for(const host of [window,window.visualViewport])for(const e of ['scroll','resize'])host?.addEventListener(e,move,{passive:true});
})();
