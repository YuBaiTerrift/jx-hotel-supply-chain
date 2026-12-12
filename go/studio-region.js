// Relative positions from server/scroll-story.ts. This is a service-area diagram,
// not a provincial boundary or a feed of live shipments. Last pair = label berth.
const cities = [
  ['南昌市','Nanchang',   0,   -.08,.505,.270],
  ['九江市','Jiujiang',  -.08,-.36,.322,.075],
  ['景德镇市','Jingdezhen',.28,-.34,.738,.077],
  ['上饶市','Shangrao',   .38,-.14,.883,.254],
  ['鹰潭市','Yingtan',    .24,-.03,.895,.520],
  ['抚州市','Fuzhou',     .16, .11,.652,.657],
  ['宜春市','Yichun',    -.26,-.06,.177,.273],
  ['新余市','Xinyu',     -.18, .05,.384,.581],
  ['萍乡市','Pingxiang', -.38, .08,.100,.443],
  ['吉安市','Ji’an',     -.12, .22,.255,.762],
  ['赣州市','Ganzhou',   -.02, .41,.490,.904]
];
const FRAME_COUNT=1080;
const τ = Math.PI * 2;
const {sin,cos,min,max,abs} = Math;
const pin = (x,lo,hi) => min(hi,max(lo,x));
const rules = [
  '.r44-orbit{position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate;user-select:none;-webkit-user-select:none}',
  '.r44-orbit canvas{position:absolute;inset:0;height:100%;width:100%;pointer-events:none}',
  '.r44-orbit .r44-city{text-decoration:none;-webkit-user-drag:none;position:absolute;top:0;left:0;width:max-content;min-width:42px;background:none;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;padding:0;line-height:1;white-space:nowrap;touch-action:manipulation;color:#192d42;text-shadow:0 1px 4px #fff,0 0 12px #fff;font:550 var(--r44-size)/1.25 var(--jx-ui,system-ui);letter-spacing:.02em;-webkit-tap-highlight-color:transparent}',
  '.r44-orbit .r44-city span{display:block;padding:.34em .64em;border:1px solid transparent;border-radius:40px;background:rgba(253,251,246,.64);transition:color .23s,background .23s,transform .26s cubic-bezier(.2,.8,.3,1),box-shadow .23s}',
  '.r44-orbit[data-small] .r44-city[aria-label=Pingxiang] span{padding-inline:3px;letter-spacing:-.015em}',
  '.r44-orbit .r44-city[aria-current=true] span{background:linear-gradient(150deg,#2a415a,#102137);color:#fffdfa;border-color:#cfad72;box-shadow:0 4px 12px #44301824;text-shadow:none}',
  '.r44-orbit .r44-city[aria-current=true]{z-index:2}',
  '.r44-orbit .r44-city:focus-visible{outline:none;z-index:3}',
  '.r44-orbit .r44-city:focus-visible span{outline:3px solid #a76822;outline-offset:2px}',
  '.r44-orbit .r44-city:active span{transform:scale(.95)}',
  '.r44-orbit .r44-lines{position:absolute;top:0;left:0;width:100%;height:100%;max-width:none;overflow:visible;pointer-events:none}',
  '.r44-orbit .r44-lines path{fill:none;stroke:transparent;stroke-width:15;cursor:pointer;pointer-events:stroke;touch-action:manipulation}',
  '@media(pointer:coarse){.r44-orbit .r44-lines path{stroke-width:22}}',
  '.r44-orbit .r44-point{position:absolute;inset:0 auto auto 0;width:24px;height:24px;pointer-events:auto;cursor:pointer;touch-action:manipulation;transform:translate(-50%,-50%)}',
  '@media(hover:hover){.r44-orbit .r44-city:hover span{background:#fffdf9;border-color:#cba87091;box-shadow:0 3px 15px #4430181c;transform:translateY(-2px)}.r44-orbit .r44-city[aria-current=true]:hover span{background:#233e57}}',
  '@media(prefers-reduced-motion:reduce){.r44-orbit .r44-city span{transition:none!important}}'
].join('');
function circle(g,x,y,r,paint,stroke=0) {
  g.beginPath();g.arc(x,y,r,0,τ);
  if(stroke){g.lineWidth=stroke;g.strokeStyle=paint;g.stroke();}
  else{g.fillStyle=paint;g.fill();}
}
function bloom(g,x,y,r,paint,alpha) {
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,paint+alpha);glow.addColorStop(1,paint+'00');
  g.fillStyle=glow;g.fillRect(x-r,y-r,r*2,r*2);
}
// Cache the layered terrain once per size. Its unit disc projects to an ellipse.
function relief(g,w,h) {
  const cx=w*.5,cy=h*.52,rx=w*.487,ry=h*.425;
  g.save();g.translate(cx,cy);g.scale(rx,ry);
  const bg=g.createRadialGradient(0,-.02,0,0,0,1.09);
  bg.addColorStop(0,'#fffef8');bg.addColorStop(.53,'#f2e6d296');
  bg.addColorStop(.84,'#ded1b746');bg.addColorStop(1,'#ddcfb000');
  g.fillStyle=bg;g.fillRect(-1.2,-1.3,2.4,2.6);
  g.restore();
  // Shallow relief with a quiet, open centre and filigree at the perimeter.
  const count=pin(Math.round(w/15),26,58),res=200;
  for(let k=0;k<count;k++){
    const f=k/(count-1),r=.18+.83*f;
    const line=g.createLinearGradient(0,0,w,h);
    const fade=sin(Math.PI*f)**.7;
    line.addColorStop(0,'rgba(133,95,54,'+(.22*fade)+')');
    line.addColorStop(.28,'rgba(170,136,87,'+(.36*fade)+')');
    line.addColorStop(.56,'rgba(89,111,131,'+(.15*fade)+')');
    line.addColorStop(.81,'rgba(166,132,82,'+(.36*fade)+')');
    line.addColorStop(1,'rgba(46,77,106,'+(.27*fade)+')');
    g.beginPath();
    for(let i=0;i<=res;i++){
      const a=τ*i/res;
      const wave=sin(3*a+f*4.8)+.56*cos(7*a-f*4)+.31*sin(12*a+2*f);
      const x=cx+rx*cos(a)*r*(1+wave*.035);
      const y=cy+ry*(sin(a)*r*(1+.065*wave)-.052*wave*fade-.03*sin(6*a-f*5));
      if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.closePath();g.strokeStyle=line;g.lineWidth=k%5===0?1.05:.56;g.stroke();
  }
  // A stippled surface under the links gives depth without drawing an artificial border.
  const steps=Math.round(w/11);
  for(let i=-steps;i<=steps;i++){
    const x=i/steps, edge=Math.sqrt(1-x*x);
    for(let j=-.9;j<.91;j+=8/ry){
      if(abs(j)>edge)continue;
      const phase=sin(x*8+j*5)*.5+.5;
      g.fillStyle='rgba(139,106,68,'+(.23*(1-x*x-j*j))+')';
      g.fillRect(cx+x*rx,cy+(j+.051*phase)*ry,1.25,1.25);
    }
  }
  const outer=g.createLinearGradient(0,0,w,0);
  outer.addColorStop(0,'#b5945f12');outer.addColorStop(.5,'#b9996459');outer.addColorStop(1,'#b5945f12');
  g.strokeStyle=outer;g.lineWidth=.76;
  g.beginPath();g.ellipse(cx,cy,rx*.998,ry*.992,0,0,τ);g.stroke();
  for(let i=0;i<144;i++){
    const a=τ*i/144,mark=i%6===0?.975:.993;
    g.beginPath();g.moveTo(cx+rx*cos(a)*mark,cy+ry*sin(a)*mark);
    g.lineTo(cx+rx*cos(a)*1.012,cy+ry*sin(a)*1.012);g.stroke();
  }
}
function link(g,a,b,k,phase,zoom) {
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<5)return;
  const bend=(dx>0?1:-1)*.11;
  const mx=(a.x+b.x)/2+dy*bend;
  const my=(a.y+b.y)/2-min(len*.41,Math.max(12,min(a.y,b.y)*.78))*(1+.055*cos(phase*τ+k));
  a.mx=mx;a.my=my;
  a.path?.setAttribute('d','M'+a.x.toFixed(2)+' '+a.y.toFixed(2)+' Q'+mx.toFixed(2)+' '+my.toFixed(2)+' '+b.x.toFixed(2)+' '+b.y.toFixed(2));
  const shade=g.createLinearGradient(a.x,a.y,b.x,b.y);
  shade.addColorStop(0,'#ae792b9e');shade.addColorStop(.52,'#ca9742fb');shade.addColorStop(1,'#85622f9e');
  g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(mx,my,b.x,b.y);
  const delay=((k*7)%11)*.012;
  const enter=pin((phase-.08-delay)/.34,0,1);
  const settle=pin((phase-.74-delay)/.13,0,1);
  g.globalAlpha=.16+enter*.72+settle*.12;
  g.lineWidth=(.85+.37*enter)*zoom;g.strokeStyle=shade;g.stroke();
  g.globalAlpha=1;
  // A Bezier sub-curve terminates exactly at the moving point. No dashed-line jumps.
  const t=pin((phase-.09-delay)*1.57,0,1),u=1-t;
  const x=u*u*a.x+2*u*t*mx+t*t*b.x, y=u*u*a.y+2*u*t*my+t*t*b.y;
  const t0=max(0,t-.185),v=1-t0;
  const x0=v*v*a.x+2*v*t0*mx+t0*t0*b.x,y0=v*v*a.y+2*v*t0*my+t0*t0*b.y;
  const trail=g.createLinearGradient(x0,y0,x,y);
  trail.addColorStop(0,'#d8b06a00');trail.addColorStop(.77,'#ce912b');trail.addColorStop(1,'#fff6db');
  g.globalAlpha=min(1,t*12,u*10);
  g.beginPath();g.moveTo(x0,y0);
  g.quadraticCurveTo(x0+(t-t0)*(v*(mx-a.x)+t0*(b.x-mx)),y0+(t-t0)*(v*(my-a.y)+t0*(b.y-my)),x,y);
  g.lineWidth=2.2*zoom;g.strokeStyle=trail;g.stroke();
  bloom(g,x,y,8*zoom,'#f7b642','a0');
  circle(g,x,y,2.35*zoom,'#93621e');circle(g,x,y,1.55*zoom,'#fff6d4');
  g.globalAlpha=1;
}
function station(g,p,active,phase,scale) {
  const {x,y}=p;
  const r=(active?8.2:4.8)*scale;
  if(active){
    bloom(g,x,y,r*5,'#ffc357','96');
    for(let i=0;i<2;i++){
      const t=(phase*5+i*.5)%1;
      g.globalAlpha=(1-t)**1.45;
      circle(g,x,y,r*(1.5+2.7*t),'#a87331',1.22);g.globalAlpha=1;
    }
  }
  circle(g,x,y+r*.25,r*1.52,'#725b3425');
  circle(g,x,y,r+1.9,'#fffbf2');
  circle(g,x,y,r+1.9,active?'#ad7c38':'#c6a572',.9);
  const metal=g.createRadialGradient(x-r*.36,y-r*.5,.1,x,y,r*1.12);
  if(active){metal.addColorStop(0,'#ffe6ad');metal.addColorStop(.48,'#dbab55');metal.addColorStop(1,'#926022');}
  else{metal.addColorStop(0,'#7a93aa');metal.addColorStop(.53,'#344e66');metal.addColorStop(1,'#14273c');}
  circle(g,x,y,r,metal);circle(g,x,y,r*.27,'#fffdf4');
}
export function createScene(host, ctx) {
  const root=document.createElement('div'),style=document.createElement('style');
  root.className='r44-orbit';root.setAttribute('role','group');
  let english=!!ctx.en;
  style.textContent=rules;
  const surface=document.createElement('canvas'),reliefLayer=document.createElement('canvas');
  surface.setAttribute('aria-hidden','true');
  root.append(style,surface);
  const g=surface.getContext('2d'),base=reliefLayer.getContext('2d');
  let picked='',current=0,w=0,h=0,s=1,dpr=1,dead=false,drawn='',hover='';
  const svg='http://www.w3.org/2000/svg';
  const lines=document.createElementNS?.(svg,'svg');
  if(lines){
    lines.setAttribute('class','r44-lines');lines.setAttribute('aria-hidden','true');
    root.append(lines);
  }
  // Track movement outside the label as well. Vertical pans and multi-touch
  // gestures stay native and never turn into an accidental city action.
  let tap=null;
  const begin=e=>{
    if(e.isPrimary===false){if(tap)tap.cancel=true;return;}
    // Hold the visible anchor under the finger until click or native scrolling.
    // Only the click handler commits the city. Keyboard and modified links stay native.
    const primary=!(e.button>0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey);
    tap={id:e.pointerId,x:e.clientX,y:e.clientY,threshold:e.pointerType==='touch'?11:8,cancel:false,held:primary};
    if(primary)ctx.interrupt?.();
  };
  const moved=e=>{
    if(!tap||e.pointerId!==tap.id)return;
    if(e.type==='pointercancel'||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>tap.threshold)tap.cancel=true;
  };
  root.addEventListener('pointerdown',begin,{capture:true,passive:true});
  const events=['pointermove','pointerup','pointercancel'];
  for(const ev of events)window.addEventListener?.(ev,moved,{capture:true,passive:true});
  function activate(event,id){
    if(dead)return;
    const fromPointer=event.detail!==0;
    const swipe=fromPointer&&tap?.cancel;
    const held=fromPointer&&tap?.held;
    tap=null;
    if(!swipe&&(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.button>0))return;
    event.preventDefault();event.stopPropagation();
    if(swipe)return;
    if(!held)ctx.interrupt?.();
    render(current,id);ctx.select(id);
  }
  // Adjacent arcs share a destination. Resolve overlapping touch corridors to
  // the closest visible curve, independent of SVG paint order.
  function routeAt(event,fallback){
    const rect=root.getBoundingClientRect();
    if(!rect.width||!rect.height||!event.detail)return fallback;
    const x=(event.clientX-rect.left)*w/rect.width,y=(event.clientY-rect.top)*h/rect.height;
    const b=points.find(p=>p.id===picked);
    let best=Infinity,id=fallback;
    for(const p of points){
      if(p===b||p.mx===undefined)continue;
      let ax=p.x,ay=p.y;
      for(let j=1;j<=24;j++){
        const t=j/24,u=1-t,bx=u*u*p.x+2*t*u*p.mx+t*t*b.x,by=u*u*p.y+2*t*u*p.my+t*t*b.y;
        const dx=bx-ax,dy=by-ay;
        const r=pin(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
        const d=(x-ax-r*dx)**2+(y-ay-r*dy)**2;
        if(d<best){best=d;id=p.id;}
        ax=bx;ay=by;
      }
    }
    return id;
  }
  const points=cities.map(([id,en,lx,ly,cx,cy],i)=>{
    const button=document.createElement('a'),text=document.createElement('span');
    button.draggable=false;button.className='r44-city';
    text.setAttribute('translate','no');button.append(text);
    const pinButton=document.createElement('i');
    pinButton.className='r44-point';pinButton.setAttribute('aria-hidden','true');
    if(!g)pinButton.style.cssText='border-radius:50%;background:#b28b51;border:2px solid #fff9e8;width:12px;height:12px;margin:6px';
    const focus=()=>{if(hover!==id){hover=id;paint();}};
    const blur=()=>{if(hover===id){hover='';paint();}};
    let path,line;
    if(lines){
      line=document.createElementNS(svg,'a');
      path=document.createElementNS(svg,'path');
      line.setAttribute('tabindex','-1');
      line.setAttribute('focusable','false');line.append(path);lines.append(line);
      line.addEventListener('click',e=>activate(e,routeAt(e,id)));
      line.addEventListener('dragstart',e=>e.preventDefault());
      line.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')focus();});
      line.addEventListener('pointerleave',blur);
    }
    button.addEventListener('click',e=>activate(e,id));
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')focus();});
    button.addEventListener('pointerleave',blur);
    button.addEventListener('focus',focus);button.addEventListener('blur',blur);
    button.append(pinButton);root.append(button);
    return {id,en,lx,ly,cx,cy,button,text,pinButton,i,path,line};
  });
  host.append(root);
  function measureLabels(fw,fh){
    const fs=pin(fw/(english?31:26),english?10.5:12,english?15:17);
    root.toggleAttribute('data-small',fw<340);
    root.style.setProperty('--r44-size',fs+'px');
    const tapH=pin(Math.floor(fh*.153),30,46);
    for(const p of points)p.button.style.height=tapH+'px';
    for(const p of points){
      p.halfWidth=(p.button.offsetWidth||56)*.5;
      p.halfHeight=tapH*.5;
    }
  }
  function setLanguage(nextEnglish,nextItems){
    if(dead)return;
    english=!!nextEnglish;
    root.lang=english?'en':'zh-CN';
    root.setAttribute('aria-label',english?'Jiangxi · Select the project city':'江西 · 选择项目所在城市');
    for(const p of points){
      const title=nextItems?.find(item=>item.id===p.id)?.label||(english?p.en:p.id);
      const href=ctx.href?.(p.id)||('/hotel/suppliers?city='+encodeURIComponent(p.id));
      p.button.setAttribute('aria-label',title);
      p.text.textContent=english?title:title.replace(/市$/,'');
      p.button.setAttribute('href',href);
      p.line?.setAttribute('href',href);
    }
    // Text widths change, but the cached terrain and active route remain valid.
    if(w<2||h<2)return;
    measureLabels(min(w,h*1.95),min(h,w*.88));
    drawn='';paint();
  }
  function resize(){
    if(dead)return;
    const nw=Math.round(host.clientWidth),nh=Math.round(host.clientHeight);
    if(nw===w&&nh===h&&dpr===pin(window.devicePixelRatio||1,.5,min(3,2350/max(w,h),Math.sqrt((ctx.lightweight?1350000:3200000)/Math.max(1,w*h)))))return;
    w=nw;h=nh;
    if(w<2||h<2)return;
    dpr=pin(window.devicePixelRatio||1,.5,min(3,2350/max(w,h),Math.sqrt((ctx.lightweight?1350000:3200000)/Math.max(1,w*h))));
    const fw=min(w,h*1.95),fh=min(h,w*.88);
    s=pin(min(fw/540,fh/375),.79,1.24);
    measureLabels(fw,fh);
    if(g&&base) {
      for(const c of [surface,reliefLayer]){
        c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
      }
      base.setTransform(dpr,0,0,dpr,0,0);base.translate((w-fw)/2,(h-fh)/2);
      relief(base,fw,fh);
      g.setTransform(dpr,0,0,dpr,0,0);g.lineCap='round';
    }
    drawn='';paint();
  }
  function paint(){
    if(dead||w<2||h<2)return;
    const key=current+'/'+picked+'/'+hover;if(drawn===key)return;drawn=key;
    const phase=current/FRAME_COUNT,turn=phase*τ;
    const fw=min(w,h*1.95),fh=min(h,w*.88);
    const sway=(ctx.reduced?0:1)*min(1,fw/620);
    const pitch=sin(turn)*.064*sway,zoom=1+(.5-.5*cos(turn))*.036*sway;
    const cosP=cos(pitch),sinP=sin(pitch);
    const ax=w*.5,ay=h*.5;
    const centre=points.find(p=>p.id===picked)||points[0];
    if(g){
      g.clearRect(0,0,w,h);
      if(base){
        g.save();g.translate(ax,ay);g.scale(zoom,zoom);
        g.rotate(pitch*.6);g.drawImage(reliefLayer,-ax,-ay,w,h);g.restore();
      }
    }
    for(const p of points){
      const x=p.lx*.947,y=(p.ly*.828-.036);
      const xx=(x*cosP-y*sinP)*zoom,yy=(x*sinP+y*cosP)*zoom;
      p.x=ax+fw*xx;p.y=ay+fh*yy;
      const tx=(xx-x)*fw,ty=(yy-y)*fh;
      p.tx=pin(ax+(p.cx-.5)*fw+tx*.86,p.halfWidth+3,w-p.halfWidth-3);
      p.ty=pin(ay+(p.cy-.5)*fh+ty*.86,p.halfHeight,h-p.halfHeight);
      p.button.style.transform='translate3d('+(p.tx-p.halfWidth).toFixed(1)+'px,'+(p.ty-p.halfHeight).toFixed(1)+'px,0)';
      p.pinButton.style.transform='translate3d('+(p.x-12-p.tx+p.halfWidth).toFixed(1)+'px,'+(p.y-12-p.ty+p.halfHeight).toFixed(1)+'px,0)';
      if(g){
        g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.tx,p.ty);
        g.strokeStyle=p===centre?'#a37d43ae':'#93826c58';
        g.lineWidth=p===centre?1.15:.76;g.stroke();
      }
    }
    if(!g)return;
    centre.path?.setAttribute('d','');
    for(const p of points)if(p!==centre)link(g,p,centre,p.i,phase,s);
    for(const p of points)if(p!==centre)station(g,p,false,phase,s*(p.id===hover?1.28:1));
    // A ring at the chosen destination marks the end of this illustrative
    // sequence. This is not a live delivery or a shipping confirmation.
    const arrive=pin((phase-.713)/.229,0,1);
    if(arrive>0){
      for(let i=0;i<3;i++){
        const u=pin((arrive-i*.21)*1.7,0,1);
        if(u===0||u===1)continue;
        g.globalAlpha=Math.sin(Math.PI*u)*.8;
        circle(g,centre.x,centre.y,s*(14+44*u),'#b58032',1.55);
      }
      g.globalAlpha=1;
    }
    station(g,centre,true,phase,s*(1+.14*arrive));
  }
  function render(frame,selection) {
    if(dead)return;
    current=pin(Math.round(Number(frame)||0),0,FRAME_COUNT-1);
    const city=points.find(p=>p.id===selection)||points[0];
    if(picked!==city.id){
      picked=city.id;
      for(const p of points)p.button.setAttribute('aria-current',String(p===city));
    }
    paint();
  }
  function destroy(){
    if(dead)return;
    dead=true;tap=null;
    for(const ev of events)window.removeEventListener?.(ev,moved,true);
    surface.width=reliefLayer.width=1;surface.height=reliefLayer.height=1;
    root.remove();
  }
  setLanguage(english,ctx.items);
  render(0,ctx.items?.[0]?.id||cities[0][0]);resize();
  return {render,resize,setLanguage,destroy};
}
