
import { LAST } from './studio-core.js?v=46';

// Native scroll owns the document. Frame density is independent of travel.
// 01 suite, 02 cities, 03-08 product studies. Keep a short hold at either end.
export function scrollTrack(height,width,count=8){
  const size=Math.min(795,Math.max(395,height*.72),Math.max(442,width*.92));
  const bounds=[0];
  for(let i=0;i<count;i++)bounds.push(bounds.at(-1)+Math.round(size*(i===0?1.09:i===1 ? .89 : .69)));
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
 let track,job=0,time=0,target=0,value=0,pin=0,prevWidth=-1,prevHeight=0;
 let resizing=0,writing=false,anchored=true,lastY=0,rounding=0,expanded=false;
 const y=()=>Math.max(0,window.scrollY);
 const clamp=n=>Math.max(0,Math.min(track.end,n));
 const sizeChanged=()=>prevWidth!==document.documentElement.clientWidth||
   Math.abs(window.innerHeight-prevHeight)>(navigator.maxTouchPoints?140:0);
 function stop(){
   cancelAnimationFrame(job);job=0;time=0;
   anchored=true;
 }
 function draw(t){
   job=0;
   if(!settings.full()&&(expanded||settings.blocked()||resizing||sizeChanged())){
     if(!settings.blocked()&&!resizing)size();
     return;
   }
   const dt=time?Math.max(0,Math.min(62,t-time)):16;time=t;
   const distance=target-value;
   const ease=settings.still()?1:1-Math.exp(-dt/(Math.abs(distance)>360?43:65));
   value+=distance*ease;
   if(Math.abs(value-target)<.37)value=target;
   settings.frame(...track.decode(value));
   if(target!==value)job=requestAnimationFrame(draw);else time=0;
 }
 // Scroll coordinates may be quantized to device pixels. Keep the exact
 // playhead separately, including when several frames share one CSS pixel.
 function writeY(top){
   writing=true;
   try{window.scrollTo({top,behavior:'instant'});lastY=y();}
   finally{writing=false;}
 }
 function respond(){
   if(!track||writing||settings.blocked()||resizing)return;
   if(expanded||sizeChanged()){size();return;}
   const now=y();
   if(Math.abs(now-lastY)<.001)return;
   // A delayed fragment jump (the chapter links are inside the sticky
   // header), focus restoration or a viewport clamp is not a user gesture.
   if(anchored){writeY(lastY);return;}
   lastY=now;
   const next=clamp(now-pin+rounding);
   if(Math.abs(next-target)<.05)return;
   settings.pause();
   target=next;
   if(!job)job=requestAnimationFrame(draw);
 }
 function follow(scene,frame){
   if(!track)return;
   stop();value=target=track.encode(scene,frame);
   const start=scene===0&&frame===0;
   const pos=start?0:value+pin;
   writeY(pos);
   rounding=!start&&Math.abs(pos-lastY)<2?pos-lastY:0;
 }
 function layout(force=false){
   if(settings.full())return;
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
 window.addEventListener('scroll',respond,{passive:true});
 function size(event){
   if(settings.full()||resizing)return;
   if(!expanded&&!sizeChanged()&&event?.type!=='orientationchange')return;
   stop();
   resizing=requestAnimationFrame(()=>{resizing=0;layout(true);});
 }
 window.addEventListener('resize',size,{passive:true});
 window.addEventListener('orientationchange',size,{passive:true});
 // Autoplay and interrupted easing may have moved the renderer away from
 // the last scroll target. Start the next gesture at the visible pose.
 function adoptFrame(){
   if(!anchored||job)return;
   const [scene,frame]=settings.read(),[i,f]=track.decode(value);
   if(scene!==i||frame!==f||target!==value)sync(scene,frame);
 }
 // Release the anchor on real navigation, including native keyboard and
 // scrollbar input. Never cancel the page's normal wheel/touch behavior.
 function intent(){
   if(!track||settings.blocked()||resizing||expanded||sizeChanged())return;
   adoptFrame();
   anchored=false;
 }
 window.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))intent();
 },{passive:true});
 window.addEventListener('touchmove',e=>{if(e.touches.length===1)intent();},{passive:true});
 window.addEventListener('pointerdown',e=>{
   if(e.button===1||e.target===document.documentElement||e.clientX>=document.documentElement.clientWidth)intent();
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(!e.defaultPrevented&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Tab'].includes(e.key)&&
      !e.target.closest?.('input,select,textarea,dialog,[contenteditable]'))intent();
 });
 let sw=null;
 // Expanded mode keeps its own gesture surface, leaving the page position intact.
 stage.addEventListener('wheel',e=>{
   if(!settings.full()||e.ctrlKey||e.target.closest('input,dialog,#stRail')||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
   if(stage.scrollHeight>stage.clientHeight+4)return;
   e.preventDefault();adoptFrame();settings.pause();
   target=clamp(target+e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?stage.clientHeight:1));
   if(!job)job=requestAnimationFrame(draw);
 },{passive:false});
 stage.addEventListener('touchstart',e=>{
   sw=null;
   if(!settings.full()||stage.scrollHeight>stage.clientHeight+4||e.touches.length!==1||e.target.closest('input,#stRail,dialog'))return;
   const p=e.touches[0];sw={x:p.clientX,y:p.clientY,active:false};
 },{passive:true});
 stage.addEventListener('touchmove',e=>{
   if(!sw||!settings.full()||e.touches.length!==1){sw=null;return;}
   const next=e.touches[0],dy=sw.y-next.clientY;
   if(!sw.active){
     const dx=Math.abs(sw.x-next.clientX);
     if(Math.max(dx,Math.abs(dy))<9)return;
     if(dx>=Math.abs(dy)){sw=null;return;}
     sw.active=true;adoptFrame();settings.pause();
   }
   if(e.cancelable)e.preventDefault();
   sw.y=next.clientY;target=clamp(target+dy*1.6);
   if(!job)job=requestAnimationFrame(draw);
 },{passive:false});
 for(const type of ['touchend','touchcancel'])stage.addEventListener(type,()=>{sw=null;},{passive:true});
 function sync(scene,frame){
   if(settings.full()){expanded=true;stop();value=target=track.encode(scene,frame);}
   else follow(scene,frame);
 }
 layout(true);
 const align=()=>{if(anchored&&!settings.full())layout(true);};
 if(document.readyState!=='complete')window.addEventListener('load',()=>requestAnimationFrame(align),{once:true});
 return {sync,stop,refresh:()=>layout(true)};
}

