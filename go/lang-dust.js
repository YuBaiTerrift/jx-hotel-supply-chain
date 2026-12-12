/* Local glyph-to-glyph transitions. The translated document is always live. */
(()=>{
 'use strict';
 if(window.JXInk48)return;
 const media=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (update: slow)');
 const trim=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
 const ease=x=>{x=trim(x);return x*x*(3-2*x)};
 const root=document.documentElement;
 const slow=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
 const allowed=()=>!document.hidden&&!media.matches&&!navigator.connection?.saveData&&
   !document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not([aria-hidden=true])');
 const deny='input,textarea,select,form,[contenteditable],[data-user-content],[inert],[hidden],dialog,[data-site-language-toggle],.pt35-result,.cart-item';
 // Capture public interface labels only. Keep the studio's already-localised
 // labels separate from the rest of its translate=no scene.
 const priority=['#heroTitle','#supplierPageTitle','#mallHeroTitle','.jx-dir-heading h1','.hotel-hero h1','.jx-scene-art h3','.jx-estimate-copy h3>span','#stParam','#stBrand','.st-switch #stSelection','#stPhases button','.st-strip #stRail a[aria-current] span','.jl-footer nav a','#stTitle','.st-tabs [data-t-zh]','#stSelection','.jl-brand>span>span','.jl-brand small span',
   '.site-brand strong','.site-brand small','.quick48 strong>span','.jl-heading h2','.jl-scene h3','.jl-tool-list strong>span','.jl-nav>a',
   '.site-nav-link','.site-mobile-link span','.sq32-page h1','.sp-intro h1','.v3-lead-intro h1','.s2-hero h1','.qr48 h1','.qr48 h2','[data-language-dust]'];
 let active=null;
 // Keep the particle budget small, while giving every changed visible label a
 // transition, including text inserted by the catalogue and studio controllers.
 const extraAnimations=new Set();
 const modalSelector='dialog[open],.sheet.show,[aria-modal=true]:not([aria-hidden=true]):not([hidden])';
 const canFade=()=>!document.hidden&&!media.matches;
 const ignored='script,style,noscript,svg,canvas,textarea,input,select,pre,code,[contenteditable],[data-user-content],[inert],[hidden],dialog:not([open]),[data-site-language-toggle],a[href^="tel:"]';
 function visibleWords(){
   const scope=[...document.querySelectorAll(modalSelector)].filter(el=>el.getClientRects().length).at(-1)||document.body;
   const words=new Map();
   if(!scope)return words;
   const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
   let node;
   while((node=walker.nextNode())){
     const parent=node.parentElement;
     if(!parent||parent.closest(ignored)||parent.closest('details:not([open])')&&!parent.closest('summary'))continue;
     const value=node.nodeValue?.trim();if(!value||value.length>1200||!/[\u3400-\u9fffA-Za-z]/.test(value))continue;
     const rect=parent.getBoundingClientRect();
     if(!rect.width||!rect.height||rect.top>=innerHeight||rect.bottom<0||rect.left>=innerWidth||rect.right<0)continue;
     if(getComputedStyle(parent).visibility!=='visible')continue;
     words.set(parent,(words.get(parent)||'')+value);
   }
   return words;
 }
 function animateLabels(before,used){
   if(!before||!canFade())return;
   const changed=[];
   for(const [el,str] of visibleWords()){
     if(str===before.get(el)||!el.animate)continue;
     if(used.some(x=>el===x||el.contains(x)||x.contains(el)))continue;
     if(changed.some(parent=>parent.contains(el)))continue;
     changed.push(el);
   }
   for(const el of changed){
     if(!el.isConnected)continue;
     // Never hide input or project data behind the text effect.
     const controlled=el.querySelector('input,select,textarea,[data-user-content],button,video,canvas');
     const frames=controlled?[{color:'#987040'},{color:getComputedStyle(el).color}]:[
        {opacity:.26,translate:'0 3px'},{opacity:.93,translate:'0 0',offset:.68},{opacity:1,translate:'0 0'}];
     try{
       const a=el.animate(frames,{duration:slow?230:350,easing:'cubic-bezier(.18,.75,.25,1)'});
       extraAnimations.add(a);
       a.finished.then(()=>extraAnimations.delete(a),()=>extraAnimations.delete(a));
     }catch{}
   }
 }

 function cancelLanguage(reason='interrupted'){
   for(const a of extraAnimations){try{a.cancel()}catch{}}
   extraAnimations.clear();
   const job=active;if(!job)return;
   active=null;cancelAnimationFrame(job.frame);clearTimeout(job.timer);
   for(const a of job.animations){try{a.cancel()}catch{}}
   job.canvas?.remove();root.removeAttribute('data-jx-ink');
   root.setAttribute('data-ink-result',reason);
 }
 function capture(el,limit){
   if(!el.isConnected||el.closest('details:not([open])')||el.closest(deny)||el.querySelector('img,svg,canvas,button,input,video,textarea,[data-user-content]'))return;
   const box=el.getBoundingClientRect();
   if(box.width<6||box.height<7||box.bottom<3||box.top>innerHeight-2||box.left>=innerWidth||box.right<=0)return;
   const style=getComputedStyle(el);
   if(style.visibility!=='visible'||+style.opacity<.2)return;
   const text=el.textContent.trim();if(!text||[...text].length>limit)return;
   const runs=[],range=document.createRange(),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   let node,l=Infinity,u=Infinity,r=-Infinity,d=-Infinity;
   while((node=walker.nextNode())){
     if(!node.nodeValue.trim()||node.parentElement.closest(deny))continue;
     const s=getComputedStyle(node.parentElement);
     const size=parseFloat(s.fontSize);
     if(size<10||!Number.isFinite(size))continue;
     const font=[s.fontStyle,s.fontWeight,s.fontSize,s.fontFamily].join(' ');let offset=0;
     for(const char of node.nodeValue){
       const start=offset;offset+=char.length;if(!char.trim())continue;
       range.setStart(node,start);range.setEnd(node,offset);
       const a=range.getBoundingClientRect();
       if(a.width<=0||a.height<=0||a.top<0||a.bottom>innerHeight||a.left<0||a.right>innerWidth)continue;
       l=Math.min(l,a.left);r=Math.max(r,a.right);u=Math.min(u,a.top);d=Math.max(d,a.bottom);
       runs.push({char,x:a.left,y:a.top,h:a.height,size,font,color:s.color});
     }
   }
   if(!runs.length||r-l>1900||d-u>370)return;
   return {el,text,runs,x:l-4,y:u-4,w:r-l+8,h:d-u+8};
 }
 function prepareLanguage(){
   cancelLanguage('replaced');
   const groups=[];
   if(canFade())groups.before=visibleWords();
   if(!allowed())return groups;
   const cap=slow?5:innerWidth<650?9:14;
   let remaining=slow?117:235;
   for(const selector of priority){
     for(const el of document.querySelectorAll(selector)){
       if(groups.length>=cap||remaining<1)return groups;
       if(groups.some(v=>v.el.contains(el)||el.contains(v.el)))continue;
       const old=capture(el,remaining);
       if(old){groups.push(old);remaining-=old.runs.length;}
     }
   }
   return groups;
 }
 function raster(b){
   const c=document.createElement('canvas');
   const scale=Math.min(1,Math.sqrt(88000/(b.w*b.h)));
   c.width=Math.ceil(b.w*scale);c.height=Math.ceil(b.h*scale);
   const g=c.getContext('2d',{willReadFrequently:true});if(!g)return;
   g.scale(scale,scale);g.textBaseline='alphabetic';
   for(const run of b.runs){
     g.font=run.font;g.fillStyle=run.color;
     const m=g.measureText(run.char);
     const a=m.actualBoundingBoxAscent||run.size*.77,d=m.actualBoundingBoxDescent||run.size*.18;
     g.fillText(run.char,run.x-b.x,run.y-b.y+(run.h+a-d)*.5);
   }
   const pixels=g.getImageData(0,0,c.width,c.height).data, points=[];
   const stride=c.height>52?2:1;
   // Column-major sampling keeps neighbouring strokes together in flight.
   for(let x=0;x<c.width;x+=stride)for(let y=0;y<c.height;y+=stride){
     if(pixels[(y*c.width+x)*4+3]>76)points.push([b.x+x/scale,b.y+y/scale]);
   }
   return points.length?{...b,points,c}:null;
 }
 function finishLanguage(groups){
   if(!groups)return;
   const used=[];
   try{renderDust(groups,used);}finally{animateLabels(groups.before,used);}
 }
 function renderDust(groups,used){
   if(!groups.length||!allowed())return;
   const pairs=[];let left=slow?590:innerWidth<650?1050:1820;
   for(const before of groups){
     if(left<25||!before.el.isConnected||before.text===before.el.textContent.trim())continue;
     const after=capture(before.el,125);if(!after)continue;
     if(Math.abs(after.y-before.y)>Math.min(145,innerHeight*.17))continue;
     const from=raster(before),to=raster(after);if(!from||!to)continue;
     const n=Math.min(left,Math.max(from.points.length,to.points.length),Math.max(50,Math.round(Math.sqrt(to.w*to.h)*3.75)));
     const particles=[];
     for(let i=0;i<n;i++){
       const q=(i+.5)/n, a=from.points[Math.floor(q*from.points.length)],b=to.points[Math.floor(q*to.points.length)];
       const phase=i*2.39996,scale=trim(after.h*.39,10,40);
       particles.push([a[0],a[1],b[0],b[1],Math.sin(phase)*scale*.72,-scale*(.37+.79*Math.cos(phase*.47)),q*.14,1+(i%7)*.15]);
     }
     pairs.push({from,to,particles});left-=n;
   }
   if(!pairs.length)return;
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
   if(!g)return;
   const w=root.clientWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1660000/(w*h)));
   canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
   canvas.setAttribute('aria-hidden','true');canvas.className='jx-ink48';
   canvas.style.cssText='position:fixed;inset:0;width:'+w+'px;height:'+h+'px;pointer-events:none;user-select:none;z-index:150;contain:strict';
   g.scale(ratio,ratio);
   const job=active={canvas,frame:0,animations:[],timer:0};
   const duration=slow?525:innerWidth<650?605:710;
   const begin=performance.now(), top=window.scrollY, reverse=root.lang!=='en';
   try{
     document.body.append(canvas);root.setAttribute('data-jx-ink','scatter');
     for(const {to} of pairs){
       if(!to.el.animate)continue;
       used.push(to.el);job.animations.push(to.el.animate([{opacity:.05,offset:0},{opacity:.28,offset:.33},{opacity:.92,offset:.78},{opacity:1}],{duration,easing:'linear'}));
     }
     const paint=now=>{
       if(job!==active)return;
       try{
         if(Math.abs(window.scrollY-top)>2||!allowed())return cancelLanguage('interrupted');
         const frame=trim(Math.round((now-begin)*1079/duration),0,1079),p=frame/1079;
         if(frame===1079)return cancelLanguage('completed');
         if(p>.39&&root.getAttribute('data-jx-ink')!=='gather')root.setAttribute('data-jx-ink','gather');
         g.clearRect(0,0,w,h);
         for(const {from,to,particles} of pairs){
           if(!to.el.isConnected)continue;
           if(p<.35){g.globalAlpha=1-ease(p/.35);g.drawImage(from.c,from.x,from.y,from.w,from.h)}
           g.globalAlpha=ease(p*5)*(1-ease((p-.56)/.44));
           const tones=['#d9a659','#f4d292','#ad7636','#fff0bb'];
           for(let i=0;i<4;i++){
             g.fillStyle=tones[i];
             for(let j=i;j<particles.length;j+=4){
               const [fx,fy,tx,ty,cx,cy,delay,size]=particles[j];
               const a=ease((p-(reverse?.14-delay:delay))/.84),wind=Math.sin(Math.PI*a);
               const x=fx+(tx-fx)*a+wind*(cx+(reverse?-6:6));
               const y=fy+(ty-fy)*a+wind*(cy+4*Math.sin(a*5+delay*24));
               g.fillRect(x,y,size,size);
             }
           }
         }
         job.frame=requestAnimationFrame(paint);
       }catch{cancelLanguage('fallback')}
     };
     job.timer=setTimeout(()=>{if(active===job)cancelLanguage('timeout')},duration+230);
     paint(begin);
   }catch{cancelLanguage('fallback')}
 }
 const interrupt=()=>cancelLanguage();
 for(const ev of ['resize','orientationchange','pagehide','blur'])window.addEventListener(ev,interrupt,{passive:true});
 for(const ev of ['visibilitychange','pointerdown','keydown','focusin'])document.addEventListener(ev,interrupt,{capture:true,passive:true});
 media.addEventListener?.('change',interrupt);
 window.JXInk48={prepareLanguage,finishLanguage,cancelLanguage};
})();
