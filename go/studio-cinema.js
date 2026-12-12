// Optional hardware-decoded frames from this site's own WebGL model.
// No playback element is inserted into the page. The canvas and hit-test
// coordinates advance together only when the requested frame has decoded.
import {pointsFor} from './room-motion-anchors.js?v=58';
// Both public hosts use the same pre-rendered media. No account request,
 // personal information or credentials are sent to the static asset host.
const media=new URL(window.JXPublicMobile?.base?window.JXPublicMobile.base+'assets/sourcing/':'https://yubaiterrift.github.io/jx-hotel-supply-chain/go/assets/sourcing/',location.origin);
const source=(beds,n)=>new URL('suite-motion-'+beds+'-'+n+'.mp4',media).href;
const clips=6,count=70,hz=24;
export function film(beds,notify,unavailable){
 const table=pointsFor(beds);
 const loaded=new Map(),bad=new Set();
 let dead=false,cursor=0,lastSlot=-1,locked=false,pending=0;
 const decodable=document.createElement('video').canPlayType?.('video/mp4; codecs="avc1.640028"');
 const tiles=new Map();
 let spriteMode=!decodable,broken=false;
 function releaseSheets(){
   for(const item of tiles.values()){item.img.onerror=item.img.onload=null;}
   tiles.clear();
 }
 function switchDecoder(){
   if(dead||spriteMode)return;
   spriteMode=true;
   for(const r of loaded.values())discard(r);
   loaded.clear();
  if(!broken)sheet(Math.floor(cursor/60));push();
 }
 function sheet(number){
   if(dead||number<0||number>6||broken)return;
   if(tiles.has(number)){
     const record=tiles.get(number);tiles.delete(number);tiles.set(number,record);return record;
   }
   const img=new Image(),record={img,ok:false};
   tiles.set(number,record);
   if(tiles.size>2){
     const old=Array.from(tiles.keys()).find(i=>i!==number&&i!==Math.floor(cursor/60));
     if(old!==undefined){const prev=tiles.get(old);prev.img.onload=prev.img.onerror=null;tiles.delete(old);}
   }
   img.decoding='async';img.fetchPriority=number===Math.floor(cursor/60)?'auto':'low';
   img.onload=async()=>{
     try{await img.decode?.()}catch{}
     if(!dead&&tiles.has(number)){record.ok=true;push();}
   };
   img.onerror=()=>{if(dead||!tiles.has(number))return;broken=true;releaseSheets();unavailable()};
   img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
   img.src=new URL('stage-hd-'+beds+'-'+number+'.webp',media).href;
   return record;
 }
 function fromSheet(d){
   const number=Math.floor(cursor/60),local=cursor%60;
   const r=sheet(number);if(!r?.ok)return null;
   if(d>0&&local>19)sheet(number+1);
   if(d<0&&local<31)sheet(number-1);
   const cell=Math.min(11,Math.round(local/5));
   return {video:r.img,frame:(number*12+cell)*5,tile:[cell%4*1008,Math.floor(cell/4)*714,1008,714]};
 }
 function discard(rec){
   if(!rec)return;
   rec.expired=true;
   if(rec.timer)clearTimeout(rec.timer);
   rec.abort.abort();
   rec.video.onloadeddata=rec.video.onseeked=rec.video.onerror=null;
   rec.video.pause();
   rec.video.removeAttribute('src');rec.video.load();
   if(rec.blob)URL.revokeObjectURL(rec.blob);
 }
 function push(){
   if(dead||pending)return;
   pending=requestAnimationFrame(()=>{pending=0;if(!dead)notify()});
 }
 function choose(rec){
   if(!rec||rec.expired||!rec.ready||rec.video.seeking||rec.video.readyState<2)return;
   const wanted=cursor-rec.number*count;
   if(wanted<0||wanted>=count||wanted===rec.at||rec.waiting)return;
   try{
    rec.waiting=true;rec.seekTo=wanted;
    rec.video.currentTime=(wanted+.35)/hz;
   }catch{rec.waiting=false;rec.failed()}
 }
 function get(idx){
   if(dead||idx<0||idx>=clips||bad.has(idx))return null;
   if(loaded.has(idx)){
     const r=loaded.get(idx);loaded.delete(idx);loaded.set(idx,r);return r;
   }
   const video=document.createElement('video');
   video.muted=true;video.defaultMuted=true;video.playsInline=true;video.disablePictureInPicture=true;
   video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
   video.setAttribute('x5-video-player-type','h5-page');video.preload='auto';
   const r={number:idx,video,ready:false,at:-1,seekTo:-1,waiting:false,expired:false,abort:new AbortController()};
   loaded.set(idx,r);
   if(loaded.size>2){
     const removed=Array.from(loaded.keys()).find(k=>k!==lastSlot&&k!==idx);
     if(removed!==undefined){discard(loaded.get(removed));loaded.delete(removed)}
   }
   r.failed=()=>{
    if(r.expired||dead)return;
    bad.add(idx);loaded.delete(idx);discard(r);
    if(idx===lastSlot)switchDecoder();
   };
   r.timer=setTimeout(r.failed,18000);
   video.onerror=r.failed;
   video.onloadeddata=()=>{
     if(dead||r.expired)return;
     clearTimeout(r.timer);r.ready=true;r.at=0;
     if(idx===lastSlot){choose(r);push()}
   };
   video.onseeked=()=>{
     if(dead||r.expired)return;
     r.at=r.seekTo;r.waiting=false;
     if(idx===lastSlot)push();
   };
   fetch(source(beds,idx),{signal:r.abort.signal,credentials:'omit',referrerPolicy:'no-referrer',priority:idx===lastSlot?'auto':'low'})
    .then(response=>{if(!response.ok)throw Error('clip');return response.arrayBuffer()})
    .then(buffer=>{
      if(dead||r.expired)return;
      r.blob=URL.createObjectURL(new Blob([buffer],{type:'video/mp4'}));
      video.src=r.blob;video.load();
    }).catch(r.failed);
   return r;
 }
 function update(t){
   if(dead)return;
   const before=cursor;
   cursor=Math.min(419,Math.max(0,Math.round(t*420)));
   const idx=Math.floor(cursor/count),d=cursor-before;
   if(bad.has(idx))switchDecoder();
   if(spriteMode)return fromSheet(d);
   lastSlot=idx;
   const r=get(idx);
   if(!r||!r.ready)return null;
   const key=cursor-idx*count;
   if(!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||'')){
     if(d>0&&key>count*.36)get(idx+1);
     if(d<0&&key<count*.48)get(idx-1);
   }
   // Present a completed frame before scheduling the next seek. Never chase
   // the cursor with an unbounded queue of intermediate seeks.
   let result=null;
   if(r.at>=0&&!r.video.seeking&&!r.waiting&&r.video.readyState>=2&&r.video.videoWidth){
     const frame=idx*count+r.at;
     if(Math.abs(frame-cursor)<=12)result={video:r.video,frame};
   }
   if(!locked&&r.at!==key){
     locked=true;
     queueMicrotask(()=>{locked=false;if(!dead&&idx===lastSlot)choose(r)});
   }
   return result;
 }
 function destroy(){
   dead=true;cancelAnimationFrame(pending);releaseSheets();
   for(const r of loaded.values())discard(r);
   loaded.clear();
 }
 return {update,point:table,destroy};
}