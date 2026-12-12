// One visual layer for public pages, the studio and account forms. All
// controls stay native. It never reads text values, images, or user data.
(()=>{
'use strict';
if(window.JXFloatLight)return;
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');

const link=navigator.connection||navigator.mozConnection;
const small=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=3;
const key='jx-float-light-58';
let opted=true;try{opted=localStorage.getItem(key)!=='off'}catch{}
let active=false,hidden=false,started=false,editing=false,lower=small,logicallyDark=false;
let width=0,height=0,ratio=1,clock=3.72,wind=0,offset=0,oldY=0,scrollAt=0;
let request=0,layoutId=0,prev=0,slow=0,stable=0,hero=null,stage=null,lightButton=null;
let surface=null,g=null,atlas=[],points=[],masks=[],qrMasks=[],dim=[],heroBottom=0,fullArea=false;
let hover=null,hit=null,lastSpark=0,hoverAt=0,pointerLast=0,dialog=null;
let art=null,sceneRoot=null,afterScroll=0;
const bursts=[],flights=[],tracks=[],rings=[];
const pos={x:-200,y:-200,on:false};
const τ=Math.PI*2,rand=Math.random;
const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
const inside=(b,x,y,m=0)=>!!b&&x>b.left-m&&x<b.right+m&&y>b.top-m&&y<b.bottom+m;
const action='button:not([disabled]),a[href],summary,[role="button"],[data-v35-open]';
const photo='.jl-hero,.jl-supplier-hero,.jx-directory-hero,.dir-hero,.jx-scene-art,.jl-scene,.jl-sup-grid a,.jx-preview-photo,.suite58,.q-head,.banner,.showcase,.mall-hero,.site-cover,.jl-footer,footer.site-footer,.jl-service,.business-hero,.brand-hero,.v3-hero,.profile-hero,.head,.qx-cover';
const shield='form.jl-search,.suite58-lead,.jl-slide,.jl-tour,.jx-footer-code,.matrix,[data-site-qr],img[src*="site-qr"],img[src*="qr/mobile"],.qr-box,.qr-code,.qr-image,[data-v35-share-qr],.st-visual,.jl-hero-copy h1,.jl-sub,.jl-hot,.jl-bar .jl-brand,.jl-eyebrow,.jl-actions,.site-brand,.site-nav,.site-header-actions,.st-panel,.st-player,.st-top,.st-strip,.jl-cat-list,.st-story-copy,main input,main textarea,main select,form label,.auth-card,.login-card,.lead-form,.jl-heading h2,.st-support,.quick48 strong,.quick48 small,main [data-user-content],.order-panel,table,:is(h1,h2,h3)[data-language-dust]';
const strongShield='input,textarea,select,dialog,.matrix,[data-site-qr],.qr-box,.qr-code,.jx-footer-code,.st-visual,table,form,[data-user-content]';
const palette=['255,217,139','255,247,218','255,187,80','186,119,40','218,159,69','77,157,170'];
let seed=57435;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const enabled=()=>opted&&!reduce.matches&&!forced.matches&&!link?.saveData;
function sprite(rgb,type){
 const s=document.createElement('canvas');s.width=s.height=72;
 const c=s.getContext('2d');if(!c)return;
 const shine=c.createRadialGradient(36,36,0,36,36,36);
 const stops=type===0?[[0,.95],[.09,.92],[.24,.48],[.55,.11],[1,0]]:
   type===1?[[0,.34],[.54,.19],[.68,.22],[.78,.09],[1,0]]:
   [[0,.85],[.14,.48],[.5,.15],[1,0]];
 for(const [t,a] of stops)shine.addColorStop(t,'rgba('+rgb+','+a+')');
 c.fillStyle=shine;c.fillRect(0,0,72,72);
 if(type===0){c.fillStyle='rgba('+rgb+',.93)';c.beginPath();c.arc(36,36,5,0,τ);c.fill()}
 if(type===2){
   c.fillStyle='rgb('+rgb+')';
   c.beginPath();c.moveTo(36,2);c.bezierCurveTo(39,32,40,32,65,36);
   c.bezierCurveTo(40,39,39,40,36,70);c.bezierCurveTo(33,40,31,39,7,36);
   c.bezierCurveTo(31,32,33,32,36,2);c.fill();
   c.fillStyle='#fff9dc';c.beginPath();c.arc(36,36,3.6,0,τ);c.fill();
 }
 return s;
}
function drawLight(x,y,d,a,tone,type=0){
 if(a<=.012||d<.5||x< -d||x>width+d||y< -d||y>height+d)return;
 const flame=atlas[tone*3+type];if(!flame)return;
 g.globalAlpha=bound(a,0,1);
 g.drawImage(flame,x-d/2,y-d/2,d,d);
}
function box(el,pad=0){
 if(!el?.isConnected)return null;
 const r=el.getBoundingClientRect();
 if(r.width<1||r.height<1||r.bottom<-65||r.top>height+65)return null;
 return {left:r.left-pad,top:r.top-pad,right:r.right+pad,bottom:r.bottom+pad};
}
function measure(){
 layoutId=0;if(!active)return;
 const cover=box(hero);
 heroBottom=cover?.bottom||0;
 // Cache the exclusion geometry. No layout reads in the particle loop.
 const pool=all(shield).slice(0,130);
 qrMasks=all('.matrix,[data-site-qr],.qr-box,.jx-footer-code,[data-v35-share-qr]').map(el=>box(el,14)).filter(Boolean);
 masks=pool.map(el=>box(el,el.matches('.matrix,[data-site-qr],.qr-box,.jx-footer-code')?12:4)).filter(Boolean);
 dim=all(photo).slice(0,46).map(el=>box(el)).filter(Boolean);
 hit=hover?box(hover):null;
 art=stage?box(stage):null;fullArea=!!art;
 dialog=q('dialog[open],.sheet.show,[data-custom-modal][aria-hidden=false]');
 logicallyDark=!hero&&!!q('body.login-page,.auth-layout,.login-bg');
}
function scheduleMeasure(){
 if(!active||layoutId)return;
 layoutId=requestAnimationFrame(measure);
}
function resize(){
 if(!active)return;
 const w=document.documentElement.clientWidth,h=window.innerHeight;
 const d=Math.min(devicePixelRatio||1,lower?1.15:1.75,Math.sqrt((lower?580000:1250000)/Math.max(1,w*h)));
 if(width===w&&height===h&&Math.abs(d-ratio)<.01){scheduleMeasure();return}
 width=w;height=h;ratio=d;surface.width=Math.round(w*d);surface.height=Math.round(h*d);
 g.setTransform(d,0,0,d,0,0);g.imageSmoothingEnabled=true;
 const count=bound(Math.round(w*h/(lower?20500:11200)),lower?20:32,lower?54:112);
 points=Array.from({length:count},(_,i)=>{
   const layer=random(),type=i%13===7?2:i%9===2?1:0;
   return {x:random(),y:random(),phase:random()*τ,z:layer,spin:random()>.5?1:-1,freq:.38+.76*random(),
     type,sz:type===2?12+16*layer:type===1?16+35*layer:4.5+8.4*layer,dx:0,dy:0,vx:0,vy:0};
 });
 measure();
}
function sky(x,y){return logicallyDark||y<heroBottom-32||dim.some(r=>inside(r,x,y))}
function drawDust(dt){
 const n=points.length,limit=fullArea?Math.ceil(n*.72):n;
 for(let i=0;i<limit;i++){
   const o=points[i],t=clock*o.freq,u=t+o.phase;
   let x=o.x*width+(Math.sin(.42*u)*27+Math.sin(u*.9)*10)*(.22+o.z)+o.dx;
   let y=(o.y*(height+76)-clock*(6+o.z*9)-offset*(.12+o.z*.34)+Math.cos(u*.44)*21+o.dy)%(height+76);
   if(y<0)y+=height+76;y-=38;
   if(pos.on){
     const dx=pos.x-x,dy=pos.y-y,sq=dx*dx+dy*dy;
     if(sq<34000){
       const f=.75*(1-sq/34000);
       o.vx+=(dx*.95-dy*.65*o.spin)*f*dt*11;o.vy+=(dy*.95+dx*.65*o.spin)*f*dt*11;
     }
   }
   o.vx=(o.vx-o.dx*dt*11)*Math.exp(-dt*4.1);o.vy=(o.vy-o.dy*dt*11)*Math.exp(-dt*4.1);
   o.dx=bound(o.dx+o.vx*dt,-95,95);o.dy=bound(o.dy+o.vy*dt,-95,95);
   const night=sky(x,y),alpha=(.53+.47*Math.sin(1.87*u))*(.40+o.z*.54);
   const tone=night?(i%3===0?1:i%3===1?2:0):(i%11===3?5:i%3?4:3);
   const power=night?1.1:o.type===1?.25:o.type===2?.86:.57;
   drawLight(x,y,o.sz*(1.13+.20*Math.sin(u)),alpha*power,tone,o.type);
 }
}
function currents(){
 const dark=heroBottom>128,level=dark?Math.min(heroBottom,height):height;
 const mobile=width<700;
 const start=dark?(mobile?.87:.76):.64;
 const count=lower?20:mobile?34:58;
 const phase=clock*(dark?.049:.034);
 // Floating champagne glints collect over the lake. Two neighboring currents
 // travel at different speeds and slip past one another as the page moves.
 for(let band=0;band<(lower?1:2);band++){
   const side=band?1:-1;
   const curve=p=>mobile&&dark?level*(.80+.045*Math.sin(5.4*p+clock*.45+band*.31)-.13*p+.04*band)+4*Math.cos(p*7+clock*.51):
      level*(start+.14*Math.sin(p*4.7+clock*.29+band*.42)-.20*p+.095*band)
      +side*8*Math.sin(p*9+clock*.33)-Math.max(-18,Math.min(18,wind*4));
   const startX=dark?(mobile?-.14:.32):-.08;
   const pathX=t=>(startX+(1.13-startX)*t)*width;
   if(dark||!fullArea){
     g.beginPath();
     for(let k=0;k<=36;k++){const t=k/36;if(k)g.lineTo(pathX(t),curve(t));else g.moveTo(pathX(t),curve(t))}
     const gradient=g.createLinearGradient(pathX(0),0,width,0);
     gradient.addColorStop(0,'rgba(240,181,83,0)');gradient.addColorStop(.44,dark?'#ffe3a5':'#d49c45');gradient.addColorStop(.90,dark?'#fff1af':'#d0a465');gradient.addColorStop(1,'rgba(255,210,112,0)');
     g.globalAlpha=dark?.32:.084;g.lineWidth=band?.78:1.08;g.strokeStyle=gradient;g.stroke();
   }
   for(let i=0;i<count;i++){
     const p=(i*.61803398875+phase*(band?.81:1)+band*.18)%1;
     const spread=(i%7)*2+4;
     const x=pathX(p),y=curve(p)+Math.sin(clock*.91+i*1.37)*spread;
     const a=(.42+.58*Math.pow(.5+.5*Math.sin(i*3.703+clock*2.4),3))*Math.sin(p*Math.PI);
     const star=i%14===3,dimmed=dark?(i%3?0:1):(i%7===1?5:3);
     drawLight(x,y,star?18+14*a:6+(i%8)*.99,a*(dark?1.3:.53),dimmed,star?2:0);
     if(dark&&i%19===0)drawLight(x,y,58+24*a,a*.37,0,1);
   }
 }
}
function burst(x,y,n=10,cold=false){
 if(!active||dialog||editing||!Number.isFinite(x+y))return;
 const angle=rand()*τ;
 for(let i=0;i<n&&bursts.length<54;i++){
   const a=i*2.39996+angle,s=48+rand()*128;
   bursts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-32,age:0,life:.36+rand()*.43,size:rand()*8+7,
      tone:cold?5:sky(x,y)?i%2:3+i%2,type:i%5===2?2:0});
 }
 rings.push({x,y,life:0,gold:sky(x,y)});if(rings.length>4)rings.shift();
}
function accent(){
 if(heroBottom>180&&width<700){
   // The narrow strip below the navigation is clear of the search field.
   const y=Math.max(2,heroBottom-383);
   const x=width*(.16+.72*(.5+.5*Math.sin(clock*.50-.6)));
   for(let i=0;i<18;i++){
     const f=i/18,t=clock*.69-i*.14;
     drawLight(x-i*5,y+Math.cos(t)*8+Math.sin(clock*1.3+i*2.8)*4,i?6+Math.sin(t)*3:22,(1-f)*.8,i%3===0?1:0,i===0?2:0);
   }
 }
 if(!fullArea||!art||!sceneRoot||sceneRoot.dataset.chapter!=='1')return;
 const w=art.right-art.left,h=art.bottom-art.top;
 if(w<120||h<100)return;
 const phase=(clock*.105)%1;
 // A low orbit follows the display plinth. The face of the model and
 // the pointer labels stay untouched.
 for(let k=0;k<26;k++){
   const r=k/26,p=(phase+1-r*.19)%1,x=art.left+w*(.225+.565*p);
   const y=art.bottom-h*(.065+.105*(2*p-1)**2)+Math.sin(k*7.2+clock*2)*3;
   const gain=(1-r)*Math.sin(p*Math.PI);
   drawLight(x,y,k>0?6+gain*4:21,gain*.94,k%3===0?3:4,k===0?2:0);
 }
 for(let j=0;j<(lower?8:18);j++){
   const v=(j*.618+clock*.052)%1;
   const px=art.left+w*(.30+.38*(.5+.5*Math.cos(j*.727+.4*clock)));
   drawLight(px,art.top+h*(.017+.16*v),j%5===0?15:7,Math.sin(v*Math.PI)*.59,j%2?4:3,j%5===0?2:0);
 }
}
function pointerFx(dt,now){
 if(pos.on&&now-pointerLast>970)pos.on=false;
 if(hit&&hover&&pos.on){
   const r=hit;
   const sx=bound(pos.x,r.left,r.right),sy=bound(pos.y,r.top,r.bottom);
   const radius=Math.min(122,Math.max(38,(r.right-r.left)*.58)),shade=g.createRadialGradient(sx,sy,0,sx,sy,radius);
   shade.addColorStop(0,'rgba(252,202,109,.26)');shade.addColorStop(1,'rgba(255,206,126,0)');
   g.save();g.beginPath();
   if(g.roundRect)g.roundRect(r.left,r.top,r.right-r.left,r.bottom-r.top,Math.min(15,(r.bottom-r.top)/2));else g.rect(r.left,r.top,r.right-r.left,r.bottom-r.top);
   g.clip();g.globalAlpha=.62;g.fillStyle=shade;g.fill();
   const L=r.right-r.left,H=r.bottom-r.top;
   const k=1-((Math.max(0,now-hoverAt)/1160)%1),t=2*(L+H)*k;
   const x=t<L?r.left+t:t<L+H?r.right:t<L*2+H?r.right-(t-L-H):r.left;
   const y=t<L?r.top:t<L+H?r.top+(t-L):t<L*2+H?r.bottom:r.bottom-(t-L*2-H);
   drawLight(x,y,24,.88,0,2);
   g.restore();
 }
 for(let i=tracks.length-1;i>=0;i--){
   const v=tracks[i];v.age+=dt;if(v.age>=.53){tracks.splice(i,1);continue}
   const a=1-v.age/.53;v.x+=v.vx*dt;v.y-=v.vy*dt;
   drawLight(v.x,v.y,(v.type?20:10)*a,.82*a,v.tone,v.type);
 }
 for(let i=bursts.length-1;i>=0;i--){
   const p=bursts[i];p.age+=dt;if(p.age>p.life){bursts.splice(i,1);continue}
   const decay=Math.exp(-dt*3.2),k=1-p.age/p.life;
   p.vx*=decay;p.vy=p.vy*decay+dt*42;p.x+=p.vx*dt;p.y+=p.vy*dt;
   drawLight(p.x,p.y,p.size*(.55+k),k*(p.type?1:.86),p.tone,p.type);
 }
 for(let i=rings.length-1;i>=0;i--){
   const r=rings[i];r.life+=dt*2.25;
   if(r.life>=1){rings.splice(i,1);continue}
   g.globalAlpha=.50*(1-r.life);g.lineWidth=1.3;g.strokeStyle=r.gold?'#ffe6a8':'#ac762a';g.beginPath();g.arc(r.x,r.y,8+38*(1-(1-r.life)**3),0,τ);g.stroke();
 }
 for(let i=flights.length-1;i>=0;i--){
   const o=flights[i];o.time+=dt;
   for(let j=0;j<13;j++){
     const f=bound(o.time/.57-j*.019,0,1),u=1-f;
     const x=o.x*u*u+2*o.mx*f*u+o.tx*f*f,y=o.y*u*u+2*o.my*f*u+o.ty*f*f;
     drawLight(x,y,(j===0?31:15-j*.6),Math.sin(f*Math.PI)*(1-j/14),j%3?4:2,j===0?2:0);
   }
   if(o.time>.7)flights.splice(i,1);
 }
}
function paint(now){
 request=0;
 if(!active||hidden||document.hidden||!width||!height)return;
 const busy=pos.on||bursts.length||flights.length||tracks.length;
 const playing=fullArea&&sceneRoot?.hasAttribute('data-st-running');
 const fps=playing?(lower?10:16):busy?(lower?30:52):lower?16:26;
 const elapsed=now-prev;
 if(elapsed<1000/fps-1){queue();return}
 if(elapsed>95&&elapsed<380){if(++slow>6)lower=true;stable=0}else if(elapsed<52){slow=Math.max(0,slow-1);if(++stable>80)lower=small}
 const dt=Math.min(.065,Math.max(.001,elapsed*.001||.032));prev=now;
 clock+=dt;wind*=Math.exp(-dt*4.6);
 g.clearRect(0,0,width,height);
 if(editing||dialog||root.hasAttribute('data-jx-ink'))return;
 drawDust(dt);currents();
 for(const r of masks)g.clearRect(r.left,r.top,r.right-r.left,r.bottom-r.top);
 accent();pointerFx(dt,now);
 for(const r of qrMasks)g.clearRect(r.left,r.top,r.right-r.left,r.bottom-r.top);
 g.globalAlpha=1;queue();
}
function queue(){if(active&&!request&&!document.hidden&&!hidden&&!editing&&!dialog)request=requestAnimationFrame(paint)}
function settle(){
 if(request)cancelAnimationFrame(request);request=0;
 if(!g)return;
 g.clearRect(0,0,width,height);pos.on=false;prev=0;bursts.length=rings.length=tracks.length=flights.length=0;
}
function pointerMove(e){
 if(!active||editing||dialog||e.isPrimary===false||e.pointerType==='touch')return;
 const now=performance.now(),el=e.target?.closest?.(action);
 if(el!==hover){hover?.removeAttribute('data-light-hover');hover=el;hit=null;
   if(hover&&!hover.closest(strongShield)){hover.setAttribute('data-light-hover','');hit=box(hover);hoverAt=now}
 }
 if(e.target?.closest?.(strongShield)){pos.on=false;return;}
 const x=e.clientX,y=e.clientY;
 if(pos.on&&now-lastSpark>19&&tracks.length<20&&Math.hypot(x-pos.x,y-pos.y)>4){
   const n=Math.min(3,Math.ceil(Math.hypot(x-pos.x,y-pos.y)/27)),bg=sky(x,y);
   for(let i=0;i<n;i++){
     const f=i/n;tracks.push({x:pos.x+(x-pos.x)*f+4*rand()-2,y:pos.y+(y-pos.y)*f+4*rand()-2,age:0,vx:rand()*15-7,vy:11+rand()*21,tone:bg?i%2:4,type:rand()<.18?2:0});
   }lastSpark=now;
 }
 pos.x=x;pos.y=y;pos.on=true;pointerLast=now;queue();
}
function onInput(e){
 if(!active||editing||e.target?.closest?.('input,select,textarea,.matrix,.qr-image,[data-site-qr],.jx-footer-code,[disabled]'))return;
 const el=e.target?.closest?.(action);
 if(!el||e.target.closest('[data-site-language-toggle]'))return;
 if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
 const r=e.type==='keydown'?el.getBoundingClientRect():null;
 const x=r?r.x+r.width/2:e.clientX,y=r?r.y+r.height/2:e.clientY;
 burst(x,y,lower?6:11);queue();
}
function onUse(){
 if(!active)return;
 const next=q('dialog[open],.sheet.show,[data-custom-modal][aria-hidden=false]');
 const focus=document.activeElement;
 const typing=!!focus?.matches?.('textarea,input:not([type=range]):not([type=button]):not([type=submit]),select,[contenteditable=true]');
 if(next!==dialog||typing!==editing){
   dialog=next;editing=typing;settle();
   if(!dialog&&!editing){measure();queue()}
 }
}
function toggleText(){
 if(!lightButton)return;
 const en=root.lang==='en',on=enabled();
 lightButton.hidden=!!(reduce.matches||forced.matches||link?.saveData);
 lightButton.setAttribute('aria-pressed',String(on));
 lightButton.querySelector('span').textContent=en?(on?'Light effects on':'Light effects off'):(on?'浮光已开':'浮光已关');
 lightButton.title=en?'Toggle light effects':'切换浮光效果';
}
function refresh(){
 toggleText();
 if(!enabled()){settle();active=false;surface?.remove();root.dataset.glow='off';return}
 if(!surface){
   surface=document.createElement('canvas');surface.className='jx-light';surface.setAttribute('aria-hidden','true');surface.setAttribute('translate','no');
   try{g=surface.getContext('2d',{alpha:true,desynchronized:true})}catch{return}
   if(!g)return;
   for(const color of palette)for(let i=0;i<3;i++)atlas.push(sprite(color,i));
 }
 if(!g)return;
 if(!surface.isConnected)document.body.append(surface);
 active=true;root.dataset.glow='on';resize();measure();queue();
}
function init(){
 if(started)return;started=true;
 hero=q('.jl-hero');stage=q('.st-visual');sceneRoot=q('.st-main');oldY=window.scrollY;
 const slot=q('.jl-footer nav,.site-footer-links,.site-footer-inner nav,.qprint,footer nav,.jx-light-tools')||q('footer');
 if(slot){
   lightButton=document.createElement('button');lightButton.type='button';lightButton.className='jx-light-switch';
   lightButton.setAttribute('translate','no');lightButton.setAttribute('data-i18n-skip','');
   lightButton.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M9 2C10.4 9 11 10 17 11 11 12.5 10.2 13.8 9 21 7.7 13.8 7 12 1.5 11 7 10 8 9 9 2M18 1C18.7 4.6 19 5 22.5 5.8 19 6.5 18.6 7 18 10.4 17.3 7 17 6.5 13.5 5.8 17 5 17.5 4.5 18 1Z"/></svg><span></span>';
   lightButton.onclick=()=>{opted=!opted;try{localStorage.setItem(key,opted?'on':'off')}catch{}refresh()};
   slot.append(lightButton);
 }
 refresh();onUse();
}
const options={passive:true};
for(const media of [reduce,forced,link])media?.addEventListener?.('change',refresh);
window.addEventListener('pointermove',pointerMove,options);
window.addEventListener('touchmove',e=>{
 if(!active||editing||dialog||e.touches.length!==1||performance.now()-lastSpark<37||e.target?.closest?.(strongShield))return;
 const point=e.touches[0],x=point.clientX,y=point.clientY;
 lastSpark=performance.now();
 if(tracks.length<13)tracks.push({x,y,age:0,vx:rand()*22-11,vy:18+rand()*24,tone:sky(x,y)?1:4,type:rand()<.34?2:0});
 queue();
},options);
document.addEventListener('pointerdown',onInput,{passive:true,capture:true});
document.addEventListener('keydown',onInput,true);
window.addEventListener('pointerout',e=>{if(!e.relatedTarget){pos.on=false;hover?.removeAttribute('data-light-hover');hover=hit=null}},options);
window.addEventListener('scroll',()=>{
 if(!active)return;
 const y=scrollY,delta=y-oldY;oldY=y;wind=bound(wind+delta*.02,-8,8);offset+=delta*.55;
 const now=performance.now();
 if(now-scrollAt>62&&!(fullArea&&sceneRoot?.hasAttribute('data-st-running'))){scrollAt=now;scheduleMeasure()}
 clearTimeout(afterScroll);afterScroll=setTimeout(scheduleMeasure,115);
 queue();
},options);
window.addEventListener('resize',resize,options);
window.visualViewport?.addEventListener('resize',scheduleMeasure,options);
window.addEventListener('pagehide',()=>{hidden=true;settle()});
window.addEventListener('pageshow',()=>{hidden=false;onUse();resize();measure();queue()});
document.addEventListener('visibilitychange',()=>document.hidden?settle():queue());
document.addEventListener('focusin',onUse,true);document.addEventListener('focusout',()=>queueMicrotask(onUse),true);
document.addEventListener('close',()=>queueMicrotask(onUse),true);
document.addEventListener('jx:languagechange',()=>{toggleText();scheduleMeasure();setTimeout(()=>{onUse();queue()},850)});
document.addEventListener('jx:roomstep',()=>{scheduleMeasure();if(stage&&active){const r=box(stage);if(r)burst(r.left+14,r.bottom-12,7)}queue()});
function added(event){
 if(!active||dialog||editing||flights.length||!event.detail?.source?.getBoundingClientRect)return;
 const a=box(event.detail.source),d=box(q('#roomList:not([hidden]),.jl-cart,.site-header [data-v35-open="rfq"],.site-cart-button'));
 if(!a||!d)return;
 flights.push({x:(a.left+a.right)/2,y:a.top,tx:(d.left+d.right)/2,ty:d.bottom,mx:Math.min(width-18,(a.right+d.right)/2+60),my:Math.max(6,Math.min(a.top,d.top)-74),time:0});queue();
}
window.addEventListener('jx:procurement-added',added);window.addEventListener('jx:cart-add',added);
window.addEventListener('storage',e=>{if(e.key===key){opted=e.newValue!=='off';refresh()}});
const structure=new MutationObserver(()=>{onUse();scheduleMeasure();queue()});
const pageLanguage=new MutationObserver(()=>{toggleText();scheduleMeasure();queue()});
pageLanguage.observe(root,{attributes:true,attributeFilter:['lang']});
structure.observe(root,{subtree:true,attributeFilter:['open','data-jx-ink','aria-modal']});
window.JXFloatLight=Object.freeze({refresh,get enabled(){return active},pulse:(x,y)=>{burst(x,y);queue()}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();