// Keep the original link when an embedded browser does not support dialogs.
(()=>{
 'use strict';
 if(window.JXPhotoView)return;
 const links=Array.from(document.querySelectorAll('a.sq32-original-image[href]')).filter(a=>{
   try{
     const u=new URL(a.href,location.href);
     return u.origin===location.origin&&/\.(?:webp|png|jpe?g)$/i.test(u.pathname);
   }catch{return false}
 });
 if(!links.length)return;
 const box=document.createElement('dialog');
 if(typeof box.showModal!=='function')return;
 const t=(a,b)=>document.documentElement.lang==='en'?b:a;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const icon=k=>'<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" viewBox="0 0 24 24" aria-hidden="true"><path d="'+k+'"/></svg>';
 box.className='jx-photo';box.setAttribute('translate','no');box.setAttribute('aria-labelledby','jxPhotoTitle');
 box.innerHTML='<div class="jx-photo-head"><strong id="jxPhotoTitle"></strong><b id="jxPhotoCount"></b><button type="button" data-photo="exit">'+icon('M6 6l12 12M6 18 18 6')+'</button></div>'+
 '<div class="jx-photo-stage" aria-busy="false" tabindex="0"><img alt="" draggable="false"><div class="jx-photo-state" role="status"></div></div>'+
 '<div class="jx-photo-controls"><button type="button" data-photo="back">'+icon('m15 5-7 7 7 7')+'</button><button type="button" data-photo="zoom">'+icon('M17 17l5 5M13 9H6.8M10 5.8v6.4M17.3 9a7.3 7.3 0 1 1-14.6 0 7.3 7.3 0 1 1 14.6 0')+'<span></span></button><a target="_blank" rel="noopener noreferrer">'+icon('M13 4h7v7M20 4 9 15M8 5H4v15h15v-4')+'<span></span></a><button type="button" data-photo="next">'+icon('m9 5 7 7-7 7')+'</button></div>';
 document.body.append(box);
 const get=s=>box.querySelector(s),btn=k=>get('[data-photo="'+k+'"]');
 const stage=get('.jx-photo-stage'),heading=get('strong'),status=get('.jx-photo-state'),large=get('a'),index=get('b');
 let origin=null,frame=0,generation=0,touch=null,scale=1,preview=get('img'),lastSwipe=0,priorOverflow='';
 function localize(){
   btn('exit').setAttribute('aria-label',t('关闭图片','Close image'));
   btn('back').setAttribute('aria-label',t('上一张','Previous'));
   btn('next').setAttribute('aria-label',t('下一张','Next'));
   large.querySelector('span').textContent=t('打开原图','Original');
   btn('zoom').querySelector('span').textContent=scale===1?t('放大','Zoom in'):t('适应屏幕','Fit');
   btn('zoom').setAttribute('aria-pressed',String(scale!==1));
   stage.setAttribute('aria-label',t('点击放大，左右滑动切换图片','Tap to zoom. Swipe for other images.'));
 }
 function fit(){
   scale=1;stage.removeAttribute('data-large');
   if(preview){preview.style.removeProperty('width');preview.style.removeProperty('height')}
   stage.scrollLeft=stage.scrollTop=0;localize();
 }
 function zoom(evt){
   if(!preview?.naturalWidth||stage.getAttribute('aria-busy')==='true')return;
   if(scale!==1){fit();return}
   const w=stage.clientWidth,h=stage.clientHeight;
   const rect=stage.getBoundingClientRect(),imageRatio=preview.naturalWidth/preview.naturalHeight;
   const fittedWidth=Math.min(w,h*imageRatio),fittedHeight=fittedWidth/imageRatio;
   const x=evt?.clientX?evt.clientX-rect.left:w/2,y=evt?.clientY?evt.clientY-rect.top:h/2;
   const fx=Math.min(1,Math.max(0,(x-(w-fittedWidth)/2)/fittedWidth)),fy=Math.min(1,Math.max(0,(y-(h-fittedHeight)/2)/fittedHeight));
   scale=Math.max(1.6,Math.min(3.4,preview.naturalWidth/fittedWidth));
   const nw=Math.round(fittedWidth*scale),nh=Math.round(fittedHeight*scale);
   stage.setAttribute('data-large','');
   preview.style.width=nw+'px';preview.style.height=nh+'px';
   stage.scrollLeft=fx*nw-x;stage.scrollTop=fy*nh-y;localize();
 }
 function present(i){
   const token=++generation;
   frame=(i+links.length)%links.length;
   const link=links[frame],src=link.href;
   const alt=link.querySelector('img')?.alt||t('供应商图片','Supplier photo');
   fit();heading.textContent=alt;heading.title=alt;index.textContent=(frame+1)+' / '+links.length;
   large.href=src;
   preview.hidden=true;stage.setAttribute('aria-busy','true');status.hidden=false;
   status.textContent=t('正在载入图片…','Loading image…');
   btn('back').hidden=btn('next').hidden=links.length<2;
   const im=new Image();im.alt=alt;im.draggable=false;im.decoding='async';
   im.onload=async()=>{
     try{await im.decode?.()}catch{}
     if(generation!==token||!box.open)return;
     preview.replaceWith(im);preview=im;status.textContent='';status.hidden=true;
     stage.setAttribute('aria-busy','false');fit();
     if(!reduce.matches)im.animate?.([{opacity:.65},{opacity:1}],{duration:180,easing:'ease-out'});
   };
   im.onerror=()=>{
    if(generation!==token)return;
    stage.setAttribute('aria-busy','false');status.textContent=t('加载失败，请打开原图或切换图片。','Open the original or try another image.');
   };
   im.src=src;
 }
 box.addEventListener('click',e=>{
   const action=e.target.closest('[data-photo]')?.dataset.photo;
   if(action==='exit')box.close();
   else if(action==='back')present(frame-1);
   else if(action==='next')present(frame+1);
   else if(action==='zoom')zoom();
   else if(e.target===preview&&performance.now()-lastSwipe>410)zoom(e);
   else if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}
 });
 stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 stage.addEventListener('touchmove',e=>{if(e.touches.length!==1)touch=null},{passive:true});
 stage.addEventListener('touchcancel',()=>touch=null,{passive:true});
 stage.addEventListener('touchend',e=>{
   if(!touch||!e.changedTouches.length)return;
   const p=e.changedTouches[0],x=p.clientX-touch.clientX,y=p.clientY-touch.clientY;touch=null;
   if(Math.abs(x)+Math.abs(y)>12)lastSwipe=performance.now();
   if(scale===1&&Math.abs(x)>44&&Math.abs(x)>Math.abs(y)*1.23)present(frame+(x<0?1:-1));
 },{passive:true});
 box.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)&&scale===1){
    e.preventDefault();e.stopPropagation();present(frame+(e.key==='ArrowLeft'?-1:1));
   }else if((e.key==='Enter'||e.key===' ')&&e.target===stage){e.preventDefault();zoom()}
 });
 box.addEventListener('close',()=>{
   ++generation;document.documentElement.style.overflow=priorOverflow;
   if(origin?.isConnected)origin.focus({preventScroll:true});origin=null;touch=null;
   preview.removeAttribute('src');status.textContent='';
 });
 function refresh(){if(box.open){fit();localize()}}
 window.addEventListener('resize',refresh,{passive:true});
 document.addEventListener('jx:languagechange',()=>{if(box.open)present(frame)});
 links.forEach((link,i)=>{
   link.setAttribute('aria-haspopup','dialog');
   link.removeAttribute('title');
   link.addEventListener('click',e=>{
     if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button>0)return;
     try{if(!box.open)box.showModal()}catch{return}
     e.preventDefault();origin=link;priorOverflow=document.documentElement.style.overflow;
     document.documentElement.style.overflow='hidden';present(i);btn('exit').focus({preventScroll:true});
   });
 });
 window.JXPhotoView={open:()=>box.open};
})();