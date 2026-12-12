
import { LAST } from './studio-core.js?v=58';

// Native scroll owns the document. Frame density is independent of travel.
// The scroll axis has three chapters. Product choices stay in chapter three.
export function scrollTrack(height,width,count=3){
  const size=Math.round(Math.min(1840,Math.max(1110,height*1.57),Math.max(1260,width*1.85)));
  const bounds=[0];
  for(let i=0;i<count;i++)bounds.push(bounds[bounds.length-1]+Math.round(size*(i===0?1.31:i===1 ? .96 : 1.14)));
  const end=bounds[count];
  function decode(y){
    const x=Math.min(end,Math.max(0,y));
    let scene=0;
    while(scene<count-1&&x>=bounds[scene+1])scene++;
    const unit=(x-bounds[scene])/(bounds[scene+1]-bounds[scene]);
    return [scene,Math.max(0,Math.min(LAST,Math.round((unit-.035)/.93*LAST)))];
  }
  function encode(i,f){return bounds[i]+(Math.max(0,Math.min(LAST,f))/LAST*.93+.035)*(bounds[i+1]-bounds[i]);}
  return {decode,encode,end,bounds};
}
export function connectScroll(el,settings){
 const stage=el.querySelector('.st-studio');
 const subscriptions=[];let closed=false;
 const priorRestoration=history.scrollRestoration;
 const on=(node,name,fn,options)=>{node.addEventListener(name,fn,options);subscriptions.push(()=>node.removeEventListener(name,fn,options));};
 let track=scrollTrack(window.innerHeight,document.documentElement.clientWidth,settings.count);
 let job=0,time=0,target=0,value=0,pin=0,prevWidth=-1,prevHeight=0,settleUntil=0;
 let resizing=0,writing=false,anchored=true,lastY=0,rounding=0,expanded=false;
 let glide=null,gesture=null,wheelTime=-1000,wheelDir=0,lastWrite=0,interacted=false;
 const visual=stage.querySelector('.st-visual');
 const scenes=()=>settings.landmarks?.()||[[0,247,478,817,LAST],[124,540,944],[98,459,849,LAST]];
 const pace=()=>Math.max(.5,Math.min(2,settings.pace?.()||1));
 function selectLandmark(dir,from){
   const markers=scenes().flatMap((frames,i)=>frames.map(f=>track.encode(i,f)));
   if(dir<0)markers.reverse();
   const section=track.decode(from)[0];
   const tolerance=Math.max(10,(track.bounds[section+1]-track.bounds[section])*.035);
   return markers.find(mark=>(mark-from)*dir>tolerance);
 }
 const exact=()=>{
   const [i,f]=settings.read();
   return track.encode(i,f);
 };
 function motion(on){
   if(stage.hasAttribute('data-st-moving')===on)return;
   stage.toggleAttribute('data-st-moving',on);
   settings.moving?.(on);
 }
 function present(px,align=false){
   value=target=clamp(px);
   const [i,f]=track.decode(value);
   const stamp=performance.now();
   if(!settings.full()&&(align||stamp-lastWrite>124||y()<pin-1)){
     lastWrite=stamp;
     const pos=!i&&!f?0:value+pin;
     writeY(pos);rounding=Math.abs(pos-lastY)<2?pos-lastY:0;
   }
   settings.frame(i,f);
 }
 // Touch displacement provides immediate feedback. Once released the camera
 // continues to the next useful view instead of racing to the end of the tour.
 function glideTo(px,duration){
   interacted=true;const from=value;stop();settings.pause();
   if(settings.still()||Math.abs(px-from)<1){present(px,true);return;}
   settings.prepare?.(...track.decode(px));
   glide={from,to:px,start:performance.now(),duration:duration/pace()};
   motion(true);job=requestAnimationFrame(draw);
 }
 function animate(i,f){
   const x=track.encode(i,f);
   if(!job)value=exact();
   const fraction=Math.abs(value-x)/(track.bounds[i+1]-track.bounds[i]);
   glideTo(x,Math.min(2450,740+fraction*2300));
 }
 function onWheel(e){
   if(closed||settings.blocked()||resizing||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||
      !e.cancelable||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||settings.still())return;
   if(e.target?.closest?.('input,textarea,select,dialog,[role=listbox],#stRail,.st-utilities'))return;
   if(!settings.full()&&y()>track.end+pin+3)return;
   if(settings.full()&&stage.scrollHeight>stage.clientHeight+6&&!visual.contains(e.target))return;
   const now=performance.now(),dir=Math.sign(e.deltaY),delta=Math.abs(e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1));
   const repeat=wheelDir===dir&&now-wheelTime<195;
   wheelDir=dir;wheelTime=now;
   const start=job?value:exact();
   const next=selectLandmark(dir,start);
   if(next===undefined&&!glide)return;
   e.preventDefault();
   if(repeat||delta<1.7||glide&&dir===Math.sign(glide.to-glide.from)&&now-glide.start<360)return;
   const from=glide&&dir===Math.sign(glide.to-glide.from)?glide.to:start;
   const to=selectLandmark(dir,from);
   if(to===undefined)return;
   value=start;glideTo(to,Math.min(2400,1280+Math.abs(to-start)*.84));
 }
 function touchStart(e){
   gesture=null;
   if(closed||settings.blocked()||settings.still()||e.touches.length!==1||
      e.target.closest?.('input,select,textarea,dialog')||
      (!settings.full()&&y()>track.end+pin+6))return;
   const p=e.touches[0];
   gesture={x:p.clientX,y:p.clientY,drag:false,from:job?value:exact()};
 }
 function touchMove(e){
   if(!gesture||settings.blocked())return;
   if(e.touches.length!==1){gesture=null;stop();return;}
   const p=e.touches[0],dy=gesture.y-p.clientY,dx=gesture.x-p.clientX;
   if(!gesture.drag){
     if(Math.hypot(dx,dy)<5)return;
     if(Math.abs(dx)*1.08>=Math.abs(dy)||!e.cancelable){gesture=null;return;}
     const goal=selectLandmark(Math.sign(dy),gesture.from);
     if(goal===undefined){gesture=null;return;}
     interacted=true;const keep=gesture;stop();gesture=keep;gesture.drag=true;settings.pause();
     value=target=gesture.from;motion(true);
   }
   if(e.cancelable)e.preventDefault();
   const goal=selectLandmark(Math.sign(dy),gesture.from);
   gesture.to=goal??gesture.from;
   gesture.amount=Math.abs(dy);
   const u=Math.min(.78,Math.abs(dy)/Math.max(310,Math.min(680,visual.clientHeight*1.35)));
   target=gesture.from+(gesture.to-gesture.from)*u;
   if(!job)job=requestAnimationFrame(draw);
 }
 function touchEnd(e){
   const g=gesture;gesture=null;
   if(!g?.drag)return;
   if(e?.type==='touchcancel'){stop();motion(false);return;}
   if(g.amount<26){glideTo(g.from,325);return;}
   const left=Math.abs(g.to-value)/Math.max(1,Math.abs(g.to-g.from));
   glideTo(g.to,Math.min(1790,640+1040*left));
 }
 const y=()=>Math.max(0,window.scrollY);
 const clamp=n=>Math.max(0,Math.min(track.end,n));
 const sizeChanged=()=>prevWidth!==document.documentElement.clientWidth||
   Math.abs(window.innerHeight-prevHeight)>(navigator.maxTouchPoints?140:0);
 function stop(){
   cancelAnimationFrame(job);job=0;time=0;
   glide=null;gesture=null;motion(false);anchored=true;
 }
 function draw(t){
   job=0;
   if(closed||settings.blocked()||document.hidden){stop();return;}
   if(glide){
     const current=glide;
     const s=Math.max(0,Math.min(1,(t-current.start)/current.duration));
     // Quintic smootherstep. Exact frame and zero velocity at both ends.
     const q=s*s*s*(10-15*s+6*s*s);
     const v=current.from+(current.to-current.from)*(q*.81+.19*(1-(1-s)**3));
     present(s>=1?current.to:v,s>=1);
     if(glide!==current)return;
     if(s>=1){glide=null;motion(false);settings.done?.();}else job=requestAnimationFrame(draw);
     return;
   }
   if(gesture?.drag){
     const dt=time?Math.min(42,Math.max(1,t-time)):16;time=t;
     const next=target,s=1-Math.exp(-dt/78);
     present(Math.abs(next-value)<.5?next:value+(next-value)*s);
     target=next;
     if(Math.abs(next-value)>.5)job=requestAnimationFrame(draw);else time=0;
     return;
   }
   if(!settings.full()&&(expanded||settings.blocked()||resizing||sizeChanged())){
     if(!settings.blocked()&&!resizing)size();
     return;
   }
   const dt=time?Math.max(0,Math.min(62,t-time)):16;time=t;
   const distance=target-value;
   const ease=settings.still()?1:1-Math.exp(-dt/123);
   const limit=settings.still()?Infinity:dt*Math.max(1.02,Math.abs(distance)/495)*pace();
   value+=Math.sign(distance)*Math.min(Math.abs(distance)*ease,limit);
   if(Math.abs(value-target)<.72)value=target;
   settings.frame(...track.decode(value));
   if(target!==value)job=requestAnimationFrame(draw);else{time=0;motion(false);settings.done?.();}
 }
 // Scroll coordinates may be quantized to device pixels. Keep the exact
 // playhead separately, including when several frames share one CSS pixel.
 function writeY(top){
   writing=true;
   try{window.scrollTo({top,behavior:'instant'});lastY=y();}
   finally{writing=false;}
 }
 function respond(){
   if(closed||!track||writing||settings.blocked()||resizing||glide||gesture?.drag)return;
   if(expanded||sizeChanged()){size();return;}
   const now=y();
   if(Math.abs(now-lastY)<.001)return;
   // A delayed fragment jump (the chapter links are inside the sticky
   // header), focus restoration or a viewport clamp is not a user gesture.
   if(anchored){
     // A fragment targets a tab inside the sticky header. WebKit can align
     // it twice, before and after fonts load. The first genuine wheel, touch
     // or key event releases this guard synchronously via intent().
     const focusTab=document.activeElement?.matches('.st-tabs a');
     if((!interacted&&document.readyState!=='complete')||performance.now()<settleUntil||Math.abs(now-lastY)<3||
        (focusTab&&Math.abs(now-lastY)<210)){writeY(lastY);return;}
     // Keep native keyboard, accessibility and browser scrollbar scrolling
     // functional even on webviews that never fire a pointer intent.
     if(document.activeElement?.matches('.st-tabs a')&&now<Math.max(12,pin+8)&&lastY>pin+40){writeY(lastY);return;}
     anchored=false;
   }
   lastY=now;
   const next=clamp(now-pin+rounding);
   if(Math.abs(next-target)<.05)return;
   settings.pause();
   target=next;motion(!settings.still());
   if(!job)job=requestAnimationFrame(draw);
 }
 function follow(scene,frame){
   if(!track)return;
   stop();settleUntil=performance.now()+640;value=target=track.encode(scene,frame);
   const start=scene===0&&frame===0;
   const pos=start?0:value+pin;
   writeY(pos);
   rounding=!start&&Math.abs(pos-lastY)<2?pos-lastY:0;
 }
 function layout(force=false){
   if(closed)return;
   if(settings.full()){
     const [i,f]=settings.read();
     expanded=true;value=target=track.encode(i,f);
     return;
   }
   const w=document.documentElement.clientWidth,h=window.innerHeight;
   if(!sizeChanged()&&!force&&!expanded)return;
   // Preserve the logical selection, not the browser's transient scrollY.
   // Below the journey, preserve the reader's offset into the footer instead.
   const [scene,frame]=settings.read();
   const beyond=track&&!expanded?Math.max(0,lastY-track.end-pin):0;
   expanded=false;
   prevWidth=w;prevHeight=h;
   const top=parseFloat(getComputedStyle(el).getPropertyValue('--top'))||0;
   const extra=Math.ceil(Math.max(0,stage.offsetHeight+top-h));
   // On short landscape screens leave the top bar free to move out of the way.
   pin=Math.min(extra,Math.round(h*.78));
   el.style.setProperty('--pin',pin+'px');
   track=scrollTrack(h,w,settings.count);
   el.style.setProperty('--travel',track.end+'px');
   if(beyond>0){
     stop();value=target=track.end;rounding=0;
     writeY(track.end+pin+beyond);
     settings.frame(...track.decode(track.end));
   }else follow(scene,frame);
 }
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 on(window,'scroll',respond,{passive:true});
 function size(event){
   if(settings.full()||resizing)return;
   if(!expanded&&!sizeChanged()&&event?.type!=='orientationchange')return;
   stop();
   resizing=requestAnimationFrame(()=>{resizing=0;layout(true);});
 }
 on(window,'resize',size,{passive:true});
 on(window,'orientationchange',size,{passive:true});
 // Autoplay and interrupted easing may have moved the renderer away from
 // the last scroll target. Start the next gesture at the visible pose.
 function adoptFrame(){
   if(!anchored||job)return;
   const [scene,frame]=settings.read(),[i,f]=track.decode(value);
   if(scene!==i||frame!==f||target!==value)sync(scene,frame);
 }
 // Outside the stage, let native scrolling and accessibility navigation own the page.
 function intent(){
   if(!track||settings.blocked()||resizing||expanded||sizeChanged())return;
   if(glide||gesture?.drag){stop();target=value;}
   interacted=true;adoptFrame();anchored=false;
 }
 on(window,'wheel',e=>{
   if(!e.defaultPrevented&&!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))intent();
 },{passive:true});
 on(window,'touchmove',e=>{if(!e.defaultPrevented&&!gesture?.drag&&e.touches.length===1&&!e.target.closest?.('input,select,textarea,dialog'))intent();},{passive:true});
 on(window,'pointerdown',e=>{
   if(e.button===1||e.target===document.documentElement||e.clientX>=document.documentElement.clientWidth)intent();
 },{passive:true});
 on(window,'keydown',e=>{
   if(!e.defaultPrevented&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Tab'].includes(e.key)&&
      !e.target.closest?.('input,select,textarea,dialog,[contenteditable]'))intent();
 });
 on(stage,'wheel',onWheel,{passive:false});
 on(visual,'touchstart',touchStart,{passive:true,capture:true});
 on(visual,'touchmove',touchMove,{passive:false,capture:true});
 on(visual,'touchend',touchEnd,{passive:true,capture:true});
 on(visual,'touchcancel',touchEnd,{passive:true,capture:true});
 on(document,'visibilitychange',()=>{if(document.hidden)stop()});
 function sync(scene,frame){
   interacted=true;
   if(settings.full()){expanded=true;stop();settleUntil=performance.now()+640;value=target=track.encode(scene,frame);}
   else follow(scene,frame);
 }
 layout(true);
 // Image decode and window.load may complete in the middle of the first
 // swipe. Never re-anchor the camera after the visitor has taken control.
 const align=()=>{
   if(!closed&&!interacted&&!job&&!glide&&!gesture&&!settings.full()&&anchored&&!stage.hasAttribute('data-st-moving'))layout(true);
 };
 if(document.readyState!=='complete')on(window,'load',()=>requestAnimationFrame(align),{once:true});
 function destroy(){
   if(closed)return;
   closed=true;stop();cancelAnimationFrame(resizing);resizing=0;
   subscriptions.forEach(remove=>remove());subscriptions.length=0;
   el.style.removeProperty('--travel');el.style.removeProperty('--pin');
   if(priorRestoration)history.scrollRestoration=priorRestoration;
 }
 return {sync,stop,destroy,animate,refresh:()=>layout(true)};
}

