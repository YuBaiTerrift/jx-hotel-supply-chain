// Deterministic product studies. One shared playhead drives every animation.
const assets={
 kitchen:['/jx-hotel-supply-chain/go/assets/sourcing/supplier-kitchen.webp',.655,.47,'/jx-hotel-supply-chain/go/assets/sourcing/FP_seed_kitchen.webp'],
 projection:['/jx-hotel-supply-chain/go/assets/jx/linen/hotel-room-secondary.webp',.5,.5,'/jx-hotel-supply-chain/go/assets/jx/linen/hotel-room-primary.webp'],
 light:['/jx-hotel-supply-chain/go/assets/scenes-v32/craft-lighting.png',.5,.25,'/jx-hotel-supply-chain/go/assets/jx/light/linear-lighting.webp'],
 linen:['/jx-hotel-supply-chain/go/assets/scenes-v32/craft-linen.png',.58,.54,'/jx-hotel-supply-chain/go/assets/jx/linen/duvet.webp'],
 smart:['/jx-hotel-supply-chain/go/assets/jx/linen/hotel-room-primary.webp',.54,.49,'/jx-hotel-supply-chain/go/assets/jx/linen/hotel-room-secondary.webp'],
 robot:['/jx-hotel-supply-chain/go/assets/scenes-v32/craft-smart.png',.56,.55,'/jx-hotel-supply-chain/go/assets/sourcing/supplier-robot.webp']
};
const defaults={kitchen:65,projection:50,light:25,linen:15,smart:65,robot:50};
const LAST_FRAME=1079;
const marks={kitchen:[120,522,888],projection:[129,525,884],light:[128,513,879],linen:[98,459,849],smart:[102,500,872]};
const PI=Math.PI,tau=2*PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,f)=>a+(b-a)*f;
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ramp=(a,b,x)=>smooth((x-a)/(b-a));
const rgb=(c,a)=>'rgba('+c+','+clamp(a)+')';
function track(f,points){
 for(let i=1;i<points.length;i++){
   const [a,v]=points[i-1],[b,w]=points[i];
   if(f<=b)return mix(v,w,ramp(a,b,f));
 }
 return points[points.length-1][1];
}
export function createScene(host,ctx){
 let english=!!ctx.en,items=ctx.items;
 const t=(a,b)=>english?b:a;
 function strings(){
   const labels={
     kitchen:t(['备餐','烹饪','排烟'],['Prep','Cooking','Venting']),
     projection:t(['开机','对焦','观影'],['Power on','Focus','Cinema']),
     light:t(['窄光 18°','中光 36°','宽光 60°'],['Narrow 18°','Mid 36°','Wide 60°']),
     linen:t(['布面','包边','毛圈'],['Fabric','Hem','Terry']),
     smart:t(['迎宾','阅读','睡眠'],['Welcome','Reading','Sleep']),
     robot:t(['送至客房','送至会议室'],['Guest room','Meeting room'])
   };
   const titles={kitchen:t('后厨排烟模拟','Extraction preview'),projection:t('投影效果模拟','Projection preview'),light:t('光束角模拟','Beam preview'),linen:t('织物局部放大','Fabric close-up'),smart:t('灯光情景模拟','Lighting preview'),robot:t('配送路线模拟','Route preview')};
   return {labels,titles};
 }
 let {labels,titles}=strings();
 const root=document.createElement('div');
 root.className='sc44';root.setAttribute('translate','no');root.lang=t('zh-CN','en');
 root.innerHTML='<style></style><canvas aria-hidden="true"></canvas><div class="sc44-shade"></div><span class="sc44-badge"></span><a class="sc44-brand" draggable="false"><i aria-hidden="true"></i><span></span><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 12 4M4 4h8v8"/></svg></a><div class="sc44-load"></div><div class="sc44-tabs" role="group"></div>';
 root.querySelector('style').textContent=craftStyle;
 const canvas=root.querySelector('canvas'),g=canvas.getContext('2d');
 const tabs=root.querySelector('.sc44-tabs'),badge=root.querySelector('.sc44-badge'),loading=root.querySelector('.sc44-load');
 host.appendChild(root);
 const images=new Map();
 const brand=root.querySelector('.sc44-brand'),brandName=brand.querySelector('span');
 let movie=null;
 brand.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!ctx.select)return;
   e.preventDefault();e.stopPropagation();ctx.select(mode,brand);
 });
 let mode='',frame=0,level=0,active=-1,target=0,w=0,h=0,dpr=1,box=null,photo=null;
 let buttons=[],grab=null,manual=null,dead=false;
 function photoStatus(){
   loading.textContent=photo?.naturalWidth?'':photo?.dataset.failed?t('图片暂不可用','Image unavailable'):t('正在载入场景…','Loading scene…');
 }
 function setPhoto(id){
   let img=images.get(id);
   if(!img){
     img=new Image();images.set(id,img);
     img.className='sc44-photo';img.alt='';img.decoding='async';img.draggable=false;
     img.style.objectPosition=assets[id][1]*100+'% '+assets[id][2]*100+'%';
     img.onload=()=>{if(!dead&&img===photo){loading.textContent='';paint();}};
     img.onerror=()=>{
       if(dead)return;
       if(!img.dataset.backup){img.dataset.backup='1';img.src=assets[id][3];}
       else {img.dataset.failed='1';if(photo===img)photoStatus();}
     };
     const first=window.JXRoomPreviews?.[id];
     const full=new URL('./assets/sourcing/detail-'+id+'.webp?v=58',import.meta.url).href;
     if(first){
       img.src=first;
       const larger=new Image();larger.decoding='async';larger.fetchPriority='low';
       larger.onload=async()=>{try{await larger.decode?.()}catch{}if(!dead)img.src=full;};larger.src=full;
     }else img.src=full;
   }
   if(img!==photo){photo?.remove();root.insertBefore(img,canvas);photo=img;}
   photoStatus();
 }
 function localizeProduct(id){
   const item=items?.find(x=>x.id===id);
   const name=(typeof item?.brand==='string'?item.brand:item?.brand?.[english?'en':'zh'])||item?.label||titles[id];
   brandName.textContent=name;
   brand.href=ctx.href?.(id)||'/hotel/gys/'+encodeURIComponent(id);
   brand.setAttribute('aria-label',t('查看供应商','View supplier')+' · '+name);
   tabs.setAttribute('aria-label',titles[id]);
 }
 function setLanguage(nextEnglish,nextItems){
   if(dead)return;
   english=!!nextEnglish;
   if(Array.isArray(nextItems))items=nextItems;
   ({labels,titles}=strings());
   root.lang=t('zh-CN','en');
   if(!mode)return;
   // Preserve focus, the live image, the loupe and the selected destination.
   localizeProduct(mode);
   buttons.forEach((button,i)=>button.textContent=labels[mode][i]);
   photoStatus();
   paint();
 }
 function change(id){
   mode=id;root.dataset.mode=id;active=-1;manual=grab=null;
   localizeProduct(id);
   if(id==='projection'&&!movie){
     movie=new Image();movie.decoding='async';
     movie.onload=()=>{if(!dead&&mode==='projection')paint();};
     movie.src='/jx-hotel-supply-chain/go/assets/brand/home-wide.webp';
   }
   buttons=labels[id].map((text,i)=>{
     const b=document.createElement('button');
     b.type='button';b.textContent=text;
     b.addEventListener('click',()=>{
       if(dead||id!==mode)return;
       if(id==='robot'){target=i;paint();return;}
       ctx.interrupt?.();manual=null;
       frame=marks[id][i];ctx.seek?.(frame);paint();
     });
     return b;
   });
   tabs.replaceChildren(...buttons);setPhoto(id);
 }
 function status(index,text){
   if(active!==index){
     active=index;
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   }
   if(badge.textContent!==text)badge.textContent=text;
 }
 function circle(x,y,r){g.beginPath();g.arc(x,y,r,0,tau);}
 function glow(x,y,rx,ry,c,a,fall=.23){
   g.save();g.translate(x,y);g.scale(Math.max(1,rx),Math.max(1,ry));
   const fill=g.createRadialGradient(0,0,0,0,0,1);
   fill.addColorStop(0,rgb(c,a));fill.addColorStop(.5,rgb(c,a*fall));fill.addColorStop(1,rgb(c,0));
   g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
 }
 function line(x,y,xx,yy,c,l){
   g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
 }
 function fill(c){g.fillStyle=c;g.fillRect(0,0,w,h);}
 function cx(x){return box.x+box.w*x;}
 function cy(y){return box.y+box.h*y;}
 function beams(){
   const p=frame/LAST_FRAME,a=track(frame,[[0,36],[128,18],[513,36],[879,60],[LAST_FRAME,36]]);
   status(a<27?0:a>48?2:1,t('光束模拟 · ','Beam preview · ')+Math.round(a)+'°');
   const temp=level/100,I=1-.22*Math.sin(tau*p)**2;
   const color=[255-Math.round(38*temp),Math.round(164+69*temp),Math.round(77+178*temp)].join(',');
   const sx=cx(.5),sy=cy(.291),ey=cy(.868),lip=.092*box.w,R=lip+(ey-sy)*Math.tan(a*PI/360);
   const bg=g.createLinearGradient(0,sy,0,h);
   bg.addColorStop(0,rgb('8,15,28',.08+temp*.12));bg.addColorStop(.57,rgb('7,16,27',.33+temp*.18));bg.addColorStop(1,'rgba(6,14,24,.53)');
   fill(bg);if(temp>.06)fill(rgb('40,85,142',.21*temp));
   g.save();g.globalCompositeOperation='screen';
   g.beginPath();g.moveTo(sx-lip,sy);
   g.bezierCurveTo(sx-lip*.84,sy+box.h*.035,sx+lip*.84,sy+box.h*.035,sx+lip,sy);
   g.lineTo(sx+R,ey);g.ellipse(sx,ey,R,box.h*.06,0,0,PI);g.closePath();
   g.save();g.clip();
   const cone=g.createLinearGradient(0,sy,0,ey);
   cone.addColorStop(0,rgb(color,.65*I));cone.addColorStop(.35,rgb(color,.28*I));cone.addColorStop(.89,rgb(color,.1*I));cone.addColorStop(1,rgb(color,.035*I));fill(cone);
   for(let i=0;i<22;i++){
     const r=(i*.618+p)%1,u=.5+.423*Math.sin(41*i+p*tau);
     circle(sx+(u-.5)*2*mix(lip,R,r),sy+(ey-sy)*r,.52+(i%4)/4);
     g.fillStyle=rgb('255,247,215',.68*Math.sin(PI*r)**2);g.fill();
   }
   g.restore();
   glow(sx,ey,R*1.24,box.h*.148,color,.52*I,.52);
   glow(sx,sy,box.w*.21,box.h*.23,color,.72*I);
   glow(sx,sy-.009*box.h,box.w*.132,box.h*.052,'255,252,227',I,.37);
   g.strokeStyle=rgb(color,.44);g.lineWidth=1;g.beginPath();g.ellipse(sx,ey,R,box.h*.056,0,0,tau);g.stroke();
   g.setLineDash([3,5]);g.lineDashOffset=-16*p;
   for(const s of [-1,1])line(sx+s*lip,sy+.019*box.h,sx+s*R,ey,rgb('252,237,198',.55),1);
   g.restore();
 }
 function linen(){
   const f=frame,zoom=1+level/20,p=f/LAST_FRAME;
   const px=track(f,[[0,.313],[98,.247],[282,.286],[459,.35],[582,.367],[752,.823],[849,.88],[942,.811],[LAST_FRAME,.313]]);
   const py=track(f,[[0,.475],[98,.35],[282,.434],[459,.312],[582,.216],[752,.445],[849,.686],[942,.41],[LAST_FRAME,.475]]);
   const x=manual?.x??clamp(cx(px),.09*w,.92*w),y=manual?.y??clamp(cy(py),.21*h,.72*h);
   // Keep the loupe between the fixed brand link and presets, including when dragged.
   const top=clamp(w*.025,10,18)+44,foot=clamp(w*.034,10,24)+61;
   const r=Math.max(6,Math.min(h*.241,w*.199,(h-top-foot)*.48));
   const mx=clamp(x,r+9,w-r-9),my=clamp(y,r+top,h-r-foot);

   status(manual?-1:px>.58?2:f>303&&f<734?1:0,t('织物放大 · ','Close-up · ')+Number(zoom.toFixed(2))+'×');
   fill('#0c192b29');
   g.save();g.shadowBlur=r*.22;g.shadowColor='#040c1b80';g.shadowOffsetY=6;
   circle(mx,my,r+3);g.fillStyle='#fffcf5';g.fill();g.restore();
   g.save();circle(mx,my,r);g.clip();
   // Draw the source pixels at the chosen factor. No invented fibre texture.
   if(photo.naturalWidth){
     const d=r/zoom,xx=clamp(x,box.x+d,box.x+box.w-d),yy=clamp(y,box.y+d,box.y+box.h-d);
     const k=photo.naturalWidth/box.w;
     g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
     g.drawImage(photo,(xx-d-box.x)*k,(yy-d-box.y)*k,2*d*k,2*d*k,mx-r,my-r,r*2,r*2);
   }
   const glass=g.createRadialGradient(mx,my,.48*r,mx,my,r);
   glass.addColorStop(0,'rgba(255,255,255,0)');glass.addColorStop(.86,'rgba(14,25,44,.07)');glass.addColorStop(1,'rgba(14,25,44,.27)');fill(glass);
   g.restore();
   circle(mx,my,r+3);g.lineWidth=1.6;g.strokeStyle='#d8b67e';g.stroke();
   g.beginPath();g.arc(mx,my,r-5,p*tau+1.8,p*tau+3.28);g.strokeStyle='#fffc';g.lineWidth=1.4;g.stroke();
   for(let i=0;i<4;i++){
     const dx=Math.cos(i*PI/2),dy=Math.sin(i*PI/2);
     line(mx+dx*(r-4),my+dy*(r-4),mx+dx*(r-13),my+dy*(r-13),'#fffae6e8',1.6);
   }
 }
 function smart(){
   const f=frame,b=level/100;
   const dark=ramp(606,836,f);
   const read=ramp(225,425,f)*(1-dark),night=dark*(1-ramp(930,LAST_FRAME,f));
   const welcome=1-read-night;
   const idx=night>=.5?2:read>=.5?1:0;
   status(idx,t('客控模拟 · ','Scene · ')+labels.smart[idx]);
   // Local lights are anchored to the actual shade, pendant and ceiling fixtures in the room.
   const left=.18*night+.98*read+.65*welcome,right=.66*welcome+.08*read,ceiling=.92*welcome+.22*read;
   fill(rgb('8,18,39',clamp(.84-.62*b+.30*night+.13*read,0,.95)));
   g.save();g.globalCompositeOperation='screen';
   function lamp(x,y,brightness){
     const strength=brightness*b;
     glow(cx(x),cy(y),box.w*.17,box.h*.31,'255,156,47',.51*strength,.44);
     glow(cx(x),cy(y),box.w*.044,box.h*.069,'255,212,126',strength);
     glow(cx(x),cy(y+.103),box.w*.093,box.h*.041,'253,188,94',.61*strength);
   }
   lamp(.358,.459,left);lamp(.686,.436,right);lamp(.287,.452,left*.32);
   for(const x of [.472,.60]){
     glow(cx(x),cy(.13),.033*box.w,.043*box.h,'255,229,193',ceiling*b);
     glow(cx(x),cy(.30),box.w*.116,box.h*.28,'255,201,118',ceiling*b*.6,.52);
   }
   glow(cx(.529),cy(.655),box.w*.41,box.h*.225,'255,218,167',b*(.25*welcome+.10*read));
   glow(cx(.534),cy(.858),box.w*.298,box.h*.072,'255,170,52',night*b*.54);
   g.restore();
   const p=f/LAST_FRAME;
   const pins=[[.358,.46,left],[.686,.436,right],[.472,.13,ceiling],[.6,.13,ceiling],[.54,.84,night]];
   for(const [x,y,a] of pins){
     if(a<=0||!level)continue;
     const q=(p*4+x)%1,weight=a*ramp(0,.15,a)*ramp(0,.05,b);
     const X=cx(x),Y=cy(y);
     circle(X,Y,7+q*15);g.lineWidth=1;g.strokeStyle=rgb('255,228,164',Math.sin(q*PI)**2*weight);g.stroke();
     circle(X,Y,3.4);g.fillStyle=rgb('255,251,234',weight);g.fill();
     circle(X,Y,6);g.strokeStyle=rgb('255,235,201',weight*.8);g.stroke();
   }
 }
 function robot(){
   const p=frame/LAST_FRAME;
   const leg=track(p,[[0,0],[.046,0],[.269,.47],[.361,.47],[.586,1],[.674,1],[.824,.47],[.859,.47],[1,0]]);
   const phase=p<.046?t('前台装载','Loading'):p<.269?t('前往电梯','To lift'):p<.361?t('乘梯','In lift'):p<.586?t('楼层配送','In transit'):p<.674?t('到达取物','Collection'):t('返回前台','Returning');
   status(target,t('模拟配送 · ','Preview · ')+phase);
   const x=cx(.613),y=cy(.86),s=.52+.48*Math.cos(6*tau*p);
   const shade=g.createLinearGradient(0,0,w,0);
   shade.addColorStop(0,'#0a182adf');shade.addColorStop(.47,'#0a182a88');shade.addColorStop(.63,'#0a182a06');shade.addColorStop(1,'#1220320c');fill(shade);
   g.save();g.globalCompositeOperation='screen';
   glow(cx(.599),cy(.446),.045*box.w,.019*box.h,'255,204,119',.55+.45*s);
   glow(cx(.596),cy(.77),.07*box.w,.021*box.h,'255,172,64',.61+.27*s);
   for(let i=0;i<2;i++){
     const u=(p*4+.5*i)%1;
     g.beginPath();g.ellipse(x,y,box.w*(.087+.096*u),box.h*(.035+.047*u),0,0,tau);
     g.strokeStyle=rgb('255,222,159',.72*Math.sin(u*PI)**2);g.lineWidth=1.3;g.stroke();
   }
   g.restore();
   // A two-leg path with a pause for the lift. The moving dot and return trace share its arc length.
   const a=w*.09,z=w*.162,e=w*(target ? .239 : .09),bottom=h*.694,mid=h*.457,top=h*.225;
   const route=[[a,bottom],[a,mid+.07*h],[z,mid+.07*h],[z,mid],[z,mid-.08*h],[e,mid-.08*h],[e,top]];
   const dist=[0];for(let i=1;i<route.length;i++)dist.push(dist[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
   const total=dist[6],m=leg<=.47?dist[3]*leg/.47:mix(dist[3],total,(leg-.47)/.53);
   g.save();g.lineCap='round';g.lineJoin='round';
   function routeTo(length,color,lw){
     g.beginPath();g.moveTo(...route[0]);let X=a,Y=bottom;
     for(let i=1;i<route.length;i++){
       const u=clamp((length-dist[i-1])/(dist[i]-dist[i-1]));
       X=mix(route[i-1][0],route[i][0],u);Y=mix(route[i-1][1],route[i][1],u);
       g.lineTo(X,Y);if(u<1)break;
     }
     g.strokeStyle=color;g.lineWidth=lw;g.stroke();return [X,Y];
   }
   routeTo(total,'#fff5df63',1.5);
   const [xx,yy]=routeTo(m,'#f5cf8e',2.7);
   g.font='500 '+Math.round(clamp(w*.025,12,15))+'px system-ui, sans-serif';g.textBaseline='middle';g.textAlign='left';
   const stops=[t('前台','Desk'),t('电梯','Lift'),target?t('会议室','Meeting'):t('客房','Room')];
   [0,3,6].forEach((i,j)=>{
     const [X,Y]=route[i];circle(X,Y,5);g.fillStyle=m>=dist[i]?'#ffe0a6':'#142437';g.fill();g.strokeStyle='#ffedca';g.lineWidth=1.4;g.stroke();
     g.fillStyle='#fffaf2';g.fillText(stops[j],X+16,Y);
   });
   glow(xx,yy,21,21,'255,189,74',.92,.42);
   circle(xx,yy,8+5*s);g.strokeStyle=rgb('255,223,164',.4+.5*(1-s));g.lineWidth=1.2;g.stroke();
   circle(xx,yy,4.5);g.fillStyle='#fff';g.fill();
   g.restore();
 }
 function kitchen(){
   const f=frame,p=f/LAST_FRAME,b=level/100;
   const heat=track(f,[[0,.22],[120,.14],[294,.52],[522,1],[668,.78],[888,.12],[LAST_FRAME,.22]]);
   const air=b*track(f,[[0,.34],[120,.24],[435,.72],[638,.78],[888,1],[LAST_FRAME,.34]]);
   status(f<276||f>1020?0:f<707?1:2,t('排烟模拟','Extraction preview'));
   fill('#081a30'+'49');
   g.save();g.globalCompositeOperation='screen';
   // Heat radiates from the two hobs, then a fan draws warm air up to the hood.
   for(const [j,x,y,s] of [[0,.579,.505,.95],[1,.707,.552,1.13]]){
     const X=cx(x),Y=cy(y),R=box.w*.035*s;
     const hot=heat*(j?1:.8)*(.95+.05*Math.cos(tau*(p*8+j*.3)));
     glow(X,Y,R*2.4,R*.85,'255,122,34',hot*.8,.36);
     for(let i=1;i<=3;i++){
       g.beginPath();g.ellipse(X,Y,R*i*.29,R*i*.074,0,0,tau);
       g.lineWidth=1.5;g.strokeStyle=rgb('255,172,84',hot*.84);g.stroke();
     }
     for(let i=0;i<9;i++){
       const z=(p*5+i*.618+j*.32)%1;
       const top=cy(.177),spread=1.38-.84*air;
       const xx=X+Math.sin(5*i+3*z+p*tau)*R*spread*(.6+z);
       const yy=Y-(Y-top)*z*(.64+.36*air);
       glow(xx,yy,R*(.32+z*.79),R*(.58+z*.89),'255,247,224',(.13+.28*heat)*Math.sin(z*PI),.47);
     }
     if(air>.001){
       const top=cy(.181),rise=Y-top,solid='182,232,255';
       glow(X,top,box.w*.117,box.h*.062,solid,.42*air,.53);
       for(let i=-1;i<=1;i++){
         const base=X+i*R*.91;
         const path=z=>[base+Math.sin(tau*(z+p*2+i*.38))*R*.28*(1-z)-R*i*.28*z,Y-7-(rise-7)*z];
         g.beginPath();g.moveTo(...path(0));
         for(let k=1;k<=18;k++)g.lineTo(...path(k/18));
         g.lineWidth=1;g.strokeStyle=rgb(solid,air*.64);g.stroke();
         const r=(p*6+(i+1)*.27+j*.53)%1;
         const [xx,yy]=path(r),bright=Math.sin(r*PI)*air;
         glow(xx,yy,6,12,solid,bright*.77);
         for(const side of [-1,1])line(xx+side*3.4,yy+5,xx,yy-1.8,rgb('229,250,255',bright*1.6),1.6);
       }
     }
   }
   g.restore();
 }
 function projection(){
   const f=frame,p=f/LAST_FRAME,n=level/100;
   const idx=f<308||f>1037?0:f<680?1:2;
   status(idx,t('投影模拟 · ','Projection · ')+Number((80+40*n).toFixed(1))+'″');
   const lamp=track(f,[[0,.42],[126,.84],[297,.95],[585,.84],[786,1],[975,.98],[LAST_FRAME,.42]]);
   const test=ramp(198,384,f)*(1-ramp(588,758,f));
   const film=ramp(579,741,f)*(1-ramp(963,LAST_FRAME,f));
   const top=clamp(w*.025,10,18)+44,foot=clamp(w*.034,10,24)+61;
   const sw=Math.min(w*.88,h*.99,Math.max(20,h-top-foot)*16/9)*(.667+n*.333),sh=sw*9/16;
   const x=w*.5,y=clamp(h*.455,top+sh/2,h-foot-sh/2),L=x-sw/2,T=y-sh/2;
   fill(rgb('7,15,28',.69+.15*lamp));
   glow(x,y,sw*.82,sh*.97,'127,179,248',.38*lamp);
   g.save();
   const sy=h*.87;
   const rays=g.createLinearGradient(0,y,0,sy);
   rays.addColorStop(0,rgb('172,209,255',.02*lamp));
   rays.addColorStop(.68,rgb('172,209,255',.13*lamp));
   rays.addColorStop(1,rgb('211,232,255',.47*lamp));
   g.beginPath();g.moveTo(x,sy);g.lineTo(L,T);g.lineTo(L+sw,T);g.closePath();
   g.fillStyle=rays;g.fill();glow(x,sy,w*.062,h*.063,'168,213,255',lamp);
   const back=g.createLinearGradient(L,T,L+sw,T+sh);
   back.addColorStop(0,'#385276');back.addColorStop(.55,'#162b48');back.addColorStop(1,'#25344b');
   g.fillStyle='#081426';g.fillRect(L-4,T-4,sw+8,sh+8);
   g.fillStyle=back;g.fillRect(L,T,sw,sh);
   g.strokeStyle='#d7e7ff87';g.lineWidth=1;g.strokeRect(L-1,T-1,sw+2,sh+2);
   g.beginPath();g.rect(L,T,sw,sh);g.clip();
   const scan=track(f,[[0,.1],[222,.96],[372,.05],[587,.98],[735,.43],[LAST_FRAME,.1]]);
   glow(L+sw*scan,y,sw*.31,sh*.87,'126,195,243',.48*lamp);
   const d=(1-ramp(270,548,f)*(1-ramp(959,LAST_FRAME,f)))*.105*sw;
   for(let k=0;k<3;k++){
     const c=['255,192,111','157,231,217','202,217,255'][k],dx=(k-1)*d;
     circle(x+dx,y,sh*.32);
     g.strokeStyle=rgb(c,.5*lamp);g.lineWidth=1.55;g.stroke();
     circle(x+dx,y,sh*.091);g.stroke();
   }
   for(let i=1;i<16;i++)line(L+sw*i/16,T,L+sw*i/16,T+sh,rgb('214,230,250',test*.36),1);
   for(let i=1;i<9;i++)line(L,T+sh*i/9,L+sw,T+sh*i/9,rgb('214,230,250',test*.36),1);
   line(x-sw*.33,y,x+sw*.33,y,rgb('255,207,133',test*.9),1);
   line(x,y-sh*.43,x,y+sh*.43,rgb('255,207,133',test*.9),1);
   glow(x,y,sh*.105,sh*.105,'255,236,197',.6*lamp);
   if(film>0&&movie?.naturalWidth){
     g.globalAlpha=film;
     const k=Math.max(sw/movie.naturalWidth,sh/movie.naturalHeight);
     const mw=movie.naturalWidth*k,mh=movie.naturalHeight*k;
     g.drawImage(movie,x-mw/2,y-mh/2,mw,mh);
     glow(L+sw*.83,T+sh*.38,sw*.26,sh*.51,'255,220,164',.11+.10*Math.cos(p*tau*5));
     g.globalAlpha=1;
   }
   g.restore();
 }
 function paint(){
   if(dead||!mode||w<1||h<1)return;
   const [,ox,oy]=assets[mode],iw=photo.naturalWidth||1376,ih=photo.naturalHeight||768,k=Math.max(w/iw,h/ih);
   box={x:(w-k*iw)*ox,y:(h-k*ih)*oy,w:k*iw,h:k*ih};
   if(!g){status(mode==='robot'?target:0,titles[mode]);return;}
   g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   g.clearRect(0,0,w,h);
   if(mode==='light')beams();
   else if(mode==='linen')linen();
   else if(mode==='smart')smart();
   else if(mode==='kitchen')kitchen();
   else if(mode==='projection')projection();
   else robot();
 }
 function resize(){
   if(dead)return;
   const ww=root.clientWidth,hh=root.clientHeight,dd=Math.min(3,Math.max(1.15,devicePixelRatio||1),Math.sqrt((ctx.lightweight?1450000:4020000)/Math.max(1,ww*hh)));
   if(ww===w&&hh===h&&dd===dpr)return;
   w=ww;h=hh;dpr=dd;manual=grab=null;
   canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
   paint();
 }
 function render(next,id,values){
   if(dead)return;
   if(!Object.prototype.hasOwnProperty.call(assets,id))id='light';
   const f=clamp(Math.round(Number(next)||0),0,LAST_FRAME);
   const v=clamp(Number.isFinite(values?.level)?values.level:defaults[id],0,100);
   if(mode===id&&frame===f&&v===level&&w&&h)return;
   if(f!==frame)manual=null;
   frame=f;level=v;
   if(mode!==id)change(id);
   if(!w||!h)resize();else paint();
 }
 function locate(e){
   const rect=root.getBoundingClientRect();
   manual={x:clamp((e.clientX-rect.left)/rect.width)*w,y:clamp((e.clientY-rect.top)/rect.height)*h};
   paint();
 }
 root.addEventListener('pointerdown',e=>{
   if(mode!=='linen'||e.button!==0||!e.isPrimary||tabs.contains(e.target)||brand.contains(e.target))return;
   grab={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};
   if(grab.touch)return;
   ctx.interrupt?.();root.setPointerCapture?.(e.pointerId);locate(e);
 });
 root.addEventListener('pointermove',e=>{
   if(mode!=='linen'||grab?.id!==e.pointerId)return;
   if(grab.touch){
     const dx=Math.abs(e.clientX-grab.x),dy=Math.abs(e.clientY-grab.y);
     if(Math.max(dx,dy)<6)return;
     if(dy>dx){grab=null;return;}
     ctx.interrupt?.();grab.touch=false;
   }
   locate(e);
 });
 const clear=e=>{
   if(e.pointerId!==grab?.id)return;
   if(grab.touch&&e.type==='pointerup'){ctx.interrupt?.();locate(e);}
   grab=null;
 };
 for(const event of ['pointercancel','pointerup','lostpointercapture'])root.addEventListener(event,clear);
 function destroy(){
   dead=true;
   for(const img of images.values())img.onload=img.onerror=null;
   if(movie)movie.onload=null;movie=null;images.clear();root.remove();canvas.width=canvas.height=1;
 }
 resize();
 return {render,resize,setLanguage,destroy};
}
const craftStyle=`
.sc44{position:absolute;inset:0;isolation:isolate;overflow:hidden;contain:paint;touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none;border-radius:clamp(16px,2vw,25px);color:#fff;background:radial-gradient(ellipse at 55% 31%,#9c8261,#403a34 43%,#132033);box-shadow:0 14px 36px -22px #50422a85;container-type:inline-size;font:500 14px/1.3 var(--jx-ui,system-ui,sans-serif)}
.sc44 .sc44-photo,.sc44 canvas,.sc44 .sc44-shade{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none;pointer-events:none;margin:0;border:0;border-radius:0}
.sc44 .sc44-photo{object-fit:cover}
.sc44 .sc44-shade{background:linear-gradient(180deg,#10182164,transparent 22%,transparent 64%,#09132056);box-shadow:inset 0 0 0 1px #1725361a}
.sc44[data-mode=linen]{cursor:crosshair}
.sc44 .sc44-badge{display:flex;gap:8px;align-items:center;position:absolute;top:clamp(12px,3.6cqw,26px);left:clamp(13px,3.9cqw,28px);font:500 clamp(12px,2.3cqw,14px)/1.4 var(--jx-ui,system-ui,sans-serif);letter-spacing:.04em;text-shadow:0 1px 7px #000c;pointer-events:none;color:#fffdf7;font-variant-numeric:tabular-nums}
.sc44 .sc44-badge:before{content:"";width:6px;height:6px;display:inline-block;border-radius:50%;background:#f5d08a;box-shadow:0 0 0 4px #e7bf710f,0 0 12px #ffbf56}
.sc44 .sc44-tabs{position:absolute;left:50%;bottom:clamp(10px,3.4cqw,24px);transform:translateX(-50%);display:flex;align-items:center;max-width:96%;padding:3px;margin:0;gap:1px;border-radius:60px;border:1px solid #ffffff4a;background:#101e30c9;color:#fff;box-shadow:0 4px 16px #080d1422;cursor:default}
.sc44 .sc44-tabs button{cursor:pointer;touch-action:manipulation;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;min-height:40px;min-width:49px;flex:auto;border:0;margin:0;padding:0 clamp(10px,2.7cqw,21px);color:inherit;background:transparent;font:500 clamp(12px,2.25cqw,14px)/1.2 var(--jx-ui,system-ui,sans-serif);border-radius:100px;-webkit-tap-highlight-color:transparent}
.sc44 .sc44-tabs button[aria-pressed=true]{color:#192639;background:#fffaf0;box-shadow:0 2px 6px #0001}
.sc44 .sc44-tabs button:focus-visible{outline:3px solid #efb449;outline-offset:1px}
.sc44 .sc44-tabs button:hover:not([aria-pressed=true]){background:#ffffff1f}
.sc44 .sc44-tabs button:active{transform:scale(.96)}
.sc44 .sc44-load{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);color:#fff;white-space:nowrap;font-size:13px;text-shadow:0 1px 4px #000b;pointer-events:none}
.sc44 .sc44-load:empty{display:none}
.sc44 .sc44-brand{position:absolute;top:var(--sc44-y,25%);left:var(--sc44-x,70%);transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:7px;padding:0 11px 0 13px;box-sizing:border-box;height:34px;max-width:min(44%,210px);min-width:64px;border-radius:32px;color:#fffaf0;text-decoration:none;background:#102034cc;border:1px solid #fff5;box-shadow:0 4px 17px #06152926;white-space:nowrap;line-height:1;font-size:clamp(12px,2cqw,14px);cursor:pointer;touch-action:manipulation}
.sc44 .sc44-brand:before{content:"";position:absolute;inset:-6px -1px}
/* Explicit columns keep Safari from charging an extra flex gap for
   the absolutely positioned hit area. Long company names may wrap. */
.sc44 .sc44-brand{display:grid;grid-template-columns:7px minmax(0,1fr) 14px;gap:5px;width:max-content;max-width:min(45%,238px);min-height:36px;height:auto;line-height:1.22;padding:5px 9px;white-space:normal;text-align:left}
.sc44 .sc44-brand span{min-width:0;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;padding-inline-end:1px}
@container (max-width:355px){
 .sc44 .sc44-brand{grid-template-columns:minmax(0,1fr) 13px;gap:3px;min-width:61px;padding:4px 7px}
 .sc44 .sc44-brand i{display:none}
}
.sc44 .sc44-brand i{position:relative;flex:0 0 7px;height:7px;background:#ffdb93;border-radius:50%;box-shadow:0 0 8px #ffc661ad}
.sc44 .sc44-brand i:after{content:"";position:absolute;inset:-4px;border:1px solid #f9d991ad;border-radius:50%}
.sc44 .sc44-brand svg{flex:none;width:14px;height:14px}
.sc44 .sc44-brand:focus-visible{outline:3px solid #f5bf61;outline-offset:3px}
.sc44 .sc44-brand:hover{border-color:#fcdf9b;background:#122238ed;color:white}
.sc44[data-mode=linen] .sc44-brand,.sc44[data-mode=projection] .sc44-brand{transform:none;top:clamp(10px,2.5cqw,18px);left:auto;right:clamp(10px,2.5cqw,18px)}
.sc44[data-mode=light] .sc44-brand{--sc44-x:74%;--sc44-y:24%}
.sc44[data-mode=smart] .sc44-brand{--sc44-x:32%;--sc44-y:40%}
.sc44[data-mode=robot] .sc44-brand{--sc44-x:72%;--sc44-y:29%}
.sc44[data-mode=kitchen] .sc44-brand{--sc44-x:69%;--sc44-y:65%}
.sc44[data-mode=linen] .sc44-badge,.sc44[data-mode=projection] .sc44-badge{top:calc(clamp(10px,2.5cqw,18px) + 7px);max-width:47%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes sc44-ping{0%{opacity:.85;transform:scale(.75)}80%,100%{opacity:0;transform:scale(1.44)}}
@media(prefers-reduced-motion:no-preference){.sc44 .sc44-brand i:after{animation:sc44-ping 3.4s ease-out infinite}.sc44 .sc44-brand{transition:background-color .18s,border-color .18s}}
@container (max-width:355px){.sc44 .sc44-tabs button{padding-inline:8px}}
@media(pointer:coarse){.sc44 .sc44-tabs button{min-height:44px}}
@media(prefers-reduced-motion:no-preference){.sc44 .sc44-tabs button{transition:background-color .16s ease,color .16s ease,transform .14s ease}}
`;
