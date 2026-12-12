(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  const connection = navigator.connection;
  const small = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a,v));
  // Four optical depths, drawn just once. The main canvas only composites sprites.
  function lens(pale,kind){
    const c = document.createElement('canvas');
    c.width=c.height=72;
    const g = c.getContext('2d');
    if(!g)return null;
    const tone = pale ? ['#be8a40','#aa722b','#c1a477','#db9e41'] : ['#ffe5a8','#fff4cc','#ddebff','#fff6da'];
    const ink=tone[kind];
    const wash = g.createRadialGradient(36,36,0,36,36,36);
    const bokeh=kind===0 || kind===2;
    wash.addColorStop(0,ink+(bokeh?'9b':'ff'));
    wash.addColorStop(bokeh ? .50:.16,ink+(bokeh?'78':'e5'));
    wash.addColorStop(bokeh ? .68:.32,ink+(bokeh?'8b':'55'));
    wash.addColorStop(bokeh ? .79:.61,ink+(bokeh?'50':'15'));
    wash.addColorStop(1,ink+'00');
    g.fillStyle=wash;g.fillRect(0,0,72,72);
    if(kind===3){
      g.fillStyle=pale?'#ba792a9e':'#fffbeaeb';
      g.beginPath();g.moveTo(36,4);
      for(let i=0;i<4;i++){
        g.quadraticCurveTo(36,36, [65,36,7,36][i], [36,68,36,4][i]);
      }
      g.fill();
    }
    return c;
  }
  // One canvas per page. Directory, store and enquiry pages supply their own
  // context for language transitions and cart feedback; share its frame clock.
  const scenePage=document.body.classList.contains('jl-page');
  const hero=document.querySelector('.jl-hero');
  const suite=document.querySelector('.st-visual');
  const controls=document.querySelector('.st-player');
  const panel=document.querySelector('.st-panel');
  const headline=document.querySelector('.jl-hero-copy');
  const weak=small || matchMedia('(update:slow)').matches;
  const TAU=2*Math.PI,frames=1080;
  const visible=()=>!(document.hidden||reduced.matches||contrast.matches||connection?.saveData);
  const sprites=[true,false].map(pale=>[0,1,2,3].map(k=>lens(pale,k)));
  if(sprites.some(s=>s.some(c=>!c)))return;
  const makePool=(tone)=>{
    const c=document.createElement('canvas');c.width=c.height=192;
    const ctx=c.getContext('2d');if(!ctx)return;
    const light=ctx.createRadialGradient(96,96,0,96,96,96);
    light.addColorStop(0,tone+'38');light.addColorStop(.43,tone+'1a');light.addColorStop(1,tone+'00');
    ctx.fillStyle=light;ctx.fillRect(0,0,192,192);return c;
  };
  const halo=[makePool('#edb970'),makePool('#fff0bd')];
  let seed=86732;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const dust=Array.from({length:146},(_,i)=>{
    const type=i%19===2?3:i%9===5?0:i%14===6?2:1;
    const bokeh=type===0||type===2;
    const z=rnd();
    return {type,z,x:rnd(),y:rnd(),a:rnd()*TAU,spin:rnd()>.5?1:-1,rate:i%5===0?2:1,
      size:bokeh?13+z*27:type===3?11+z*7:5+z*8,
      alpha:bokeh?.23+rnd()*.21:.52+rnd()*.38,dx:0,dy:0};
  });
  let mouse,flow=0,scroll=0,top=window.scrollY,step=161;
  const rings=[],trail=[];
  let box=null,mark=null,selection=null,copy=null,heroBottom=0;
  function measure(){
    box=suite?.getBoundingClientRect();mark=controls?.getBoundingClientRect();
    selection=panel?.getBoundingClientRect();copy=headline?.getBoundingClientRect();
    heroBottom=hero?hero.getBoundingClientRect().bottom+window.scrollY:0;
  }
  const inside=(rect,x,y)=>rect&&rect.left<x&&rect.right>x&&rect.top<y&&y<rect.bottom;
  const motion=(x,y,type,reset)=>{
    if(!visible())return;
    const now=performance.now();
    const last=(!mouse||now-mouse.time>190||reset)?{x,y}:mouse;
    const dx=x-last.x,dy=y-last.y;
    if(!reset&&dx*dx+dy*dy<2)return;
    const burst=reset&&type!=='hover';
    mouse={x,y,vx:clamp(dx/10,-1,1),vy:clamp(dy/10,-1,1),time:now,touch:type==='touch'};
    if(burst&&scenePage){
      rings.push({x,y,a:0,offset:rnd()*TAU,r:type==='touch'?53:41});
      if(rings.length>3)rings.shift();
    }
    if((!trail.length||now-trail.at(-1).stamp>23)&&(dx*dx+dy*dy>8||burst)){
      for(let i=0;i<(weak?1:2);i++){
        const angle=rnd()*TAU;
        trail.push({x,y,stamp:now,a:0,vx:14*Math.cos(angle)-mouse.vx*8,vy:14*Math.sin(angle)-15,
          size:7+rnd()*6});
      }
      while(trail.length>(weak?13:27))trail.shift();
    }
    flow=1;
  };
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary!==false&&e.button===0)motion(e.clientX,e.clientY,e.pointerType,true);
  },{passive:true,capture:true});
  document.addEventListener('pointermove',e=>{
    if(e.isPrimary!==false&&e.pointerType!=='touch')motion(e.clientX,e.clientY,'hover',false);
  },{passive:true,capture:true});
  // Touch events continue during native panning after the browser cancels PointerEvents.
  document.addEventListener('touchmove',e=>{
    if(e.touches.length===1)motion(e.touches[0].clientX,e.touches[0].clientY,'touch',false);
  },{passive:true,capture:true});
  if(!('PointerEvent' in window))document.addEventListener('touchstart',e=>{
    if(e.touches.length===1)motion(e.touches[0].clientX,e.touches[0].clientY,'touch',true);
  },{passive:true});
  window.addEventListener('scroll',()=>{
    const change=window.scrollY-top;top=window.scrollY;
    scroll=clamp(scroll+change*.004,-1.5,1.5);
  },{passive:true});
  function draw(g,w,h,dt){
    // Sine and cosine tracks meet at both ends of the 1080-frame cycle.
    // Interpolate the playhead on high-refresh displays for sub-frame movement.
    step=(step+dt*60)%frames;
    const theta=(step/frames)*TAU;
    const onHero=heroBottom-top;
    const n=Math.min(weak?62:146,Math.floor(29+w*h/(weak?16200:10600)));
    const scale=w<600?.84:1;
    const r=clamp(.205*w,116,226),decay=Math.exp(-3.25*dt);
    flow*=Math.exp(-3.2*dt);scroll*=Math.exp(-4.7*dt);
    const active=mouse&&flow>.008;
    const darkAt=y=>y<onHero?1:0;
    const photo=darkAt(mouse?.y??0);
    if(active&&halo[photo]){
      g.globalAlpha=flow*(photo?.64:.53);
      const l=2*r;
      g.drawImage(halo[photo],mouse.x-r,mouse.y-r,l,l);
    }
    for(let i=0;i<n;i++){
      const p=dust[i],index=theta*p.rate+p.a;
      let x=w*p.x+scale*(21+29*p.z)*Math.sin(index)*p.spin;
      let y=h*p.y+scale*(38+35*p.z)*Math.cos(theta+p.a)+13*Math.sin(index*2);
      x=((x+20)%(w+40)+w+40)%(w+40)-20;
      y=((y+24)%(h+48)+h+48)%(h+48)-24;
      if(active){
        const dx=x-mouse.x,dy=y-mouse.y;
        const weight=clamp(1-(dx*dx+dy*dy)/(r*r))**2*flow*(.68+p.z)*dt;
        p.dx+=(dx*.88-dy*.75+mouse.vx*137)*weight;
        p.dy+=(dy*.88+dx*.75+mouse.vy*137)*weight;
      }
      p.dx=clamp(p.dx*decay,-32,32);p.dy=clamp((p.dy-scroll*p.z*dt*72)*decay,-34,34);
      x+=p.dx;y+=p.dy;
      const z=darkAt(y);
      const quiet=inside(mark,x,y)||inside(selection,x,y) ? .14 :
        inside(box,x,y) ? .36 : z&&inside(copy,x,y+top) ? .33 : scenePage ? .91 : .64;
      const pulse=.76+.24*Math.cos(theta*4+p.a+Math.cos(index));
      const size=scale*p.size*(1+.07*Math.sin(index));
      g.globalAlpha=clamp(p.alpha*quiet*pulse);
      g.drawImage(sprites[z][p.type],x-size*.5,y-size*.5,size,size);
    }
    for(let i=trail.length-1;i>=0;i--){
      const s=trail[i];s.a+=dt/.47;
      if(s.a>=1){trail.splice(i,1);continue;}
      const x=s.x+s.vx*s.a,y=s.y+s.vy*s.a;
      const v=s.size*(1-s.a*.56);
      g.globalAlpha=.75*(1-s.a)**1.65;g.drawImage(sprites[darkAt(y)][1],x-v/2,y-v/2,v,v);
    }
    for(let i=rings.length-1;i>=0;i--){
      const s=rings[i];s.a+=dt/.59;
      if(s.a>=1){rings.splice(i,1);continue;}
      const q=1-(1-s.a)**3, radius=s.r*q+4,z=darkAt(s.y);
      g.globalAlpha=.45*(1-s.a)**2;
      g.beginPath();g.lineWidth=1.15;g.strokeStyle=z?'#fff3bc':'#be8c47';
      g.arc(s.x,s.y,radius,0,TAU);g.stroke();
      g.globalAlpha=.9*(1-s.a)**2;
      for(let k=0;k<8;k++){
        const a=k*TAU/8+s.offset+q*.38,d=radius*(.69+.09*(k%5));
        g.drawImage(sprites[z][k%4===0?3:1],s.x+d*Math.cos(a)-6,s.y+d*Math.sin(a)-6,12,12);
      }
    }
    g.globalAlpha=1;
  }
  measure();
  if(!scenePage){window.JXAir46=draw;return;}
  const c=document.createElement('canvas'),g=c.getContext('2d');
  if(!g)return;
  c.className='jx-air';c.setAttribute('aria-hidden','true');document.body.append(c);
  let w,h,last=0,job=0;
  function tick(now){
    if(!visible()){stop();return;}
    const elapsed=now-last,interval=1000/((flow>.055||rings.length||Math.abs(scroll)>.10)?(weak?40:60):(weak?24:30));
    if(elapsed>=interval-.6){
      g.clearRect(0,0,w,h);
      draw(g,w,h,Math.min(.064,elapsed*.001));last=now;
    }
    job=requestAnimationFrame(tick);
  }
  function stop(){
    if(job)cancelAnimationFrame(job);job=0;flow=scroll=0;mouse=null;rings.length=trail.length=0;
    g.clearRect(0,0,w||1,h||1);
  }
  function layout(){
    measure();w=document.documentElement.clientWidth;h=window.innerHeight;
    if(!visible()||!w||!h){stop();return;}
    const ratio=Math.min(devicePixelRatio||1,1.6,Math.sqrt((weak?710000:1520000)/(w*h)));
    const sw=Math.round(w*ratio),sh=Math.round(h*ratio);
    if(c.width!==sw||c.height!==sh){c.width=sw;c.height=sh;}
    g.setTransform(sw/w,0,0,sh/h,0,0);
    if(!job){last=performance.now();job=requestAnimationFrame(tick);}
  }
  if('ResizeObserver'in window){
    const ro=new ResizeObserver(measure);
    for(const el of [hero,suite,controls,panel,headline])if(el)ro.observe(el);
  }
  for(const m of [reduced,contrast,connection])m?.addEventListener?.('change',layout);
  document.addEventListener('visibilitychange',layout);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',layout);
  window.addEventListener('resize',layout,{passive:true});
  layout();
})();