// The host supplies a single playback clock for the full showroom.
const LAST=1080-1;
const plotted={"overview1":{"linen":[0.346191,0.563232],"light":[0.578125,0.400635],"smart":[0.659912,0.674561],"wallpanel":[0.358887,0.300293],"deco":[0.372803,0.752197],"energy":[0.645752,0.300293],"pipes":[0.543213,0.765381],"stone":[0.748535,0.538086],"projection":[0.497314,0.382813],"robot":[0.566406,0.723633],"kitchen":[0.12915,0.558594],"elevator":[0.897949,0.470459],"pms":[0.417969,0.637207],"wash":[0.78418,0.519043],"laundry":[0.293457,0.408691],"health":[0.208984,0.62085],"mep":[0.350342,0.227051],"glass":[0.193848,0.363525],"art":[0.459229,0.281006],"tv":[0.626221,0.36084]},"bed1":{"linen":[0.408691,0.559326],"light":[0.703613,0.316895],"smart":[0.930664,0.843994],"wallpanel":[0.34668,0.145264],"deco":[0.499023,0.942871],"energy":[0.818848,0.217285],"pipes":[0.715088,0.883789],"stone":[0.959473,0.483887],"projection":[0.647217,0.415039],"robot":[0.796387,0.917236],"kitchen":[0.117676,0.679199],"elevator":[1.179688,0.390381],"pms":[0.560791,0.789795],"wash":[1.017578,0.467773],"laundry":[0.26709,0.313721],"health":[0.249512,0.776611],"mep":[0.37793,0.135986],"glass":[0.149658,0.318115],"art":[0.503906,0.13208],"tv":[0.758789,0.235352]},"lights1":{"linen":[0.30835,0.585205],"light":[0.580811,0.420166],"smart":[0.618408,0.70166],"wallpanel":[0.360596,0.310303],"deco":[0.3125,0.786133],"energy":[0.646484,0.301514],"pipes":[0.513428,0.817871],"stone":[0.762695,0.581543],"projection":[0.463867,0.376465],"robot":[0.515625,0.754395],"kitchen":[0.060303,0.563965],"elevator":[0.924072,0.508057],"pms":[0.363525,0.656494],"wash":[0.798584,0.558838],"laundry":[0.281738,0.42749],"health":[0.139893,0.633057],"mep":[0.330322,0.210938],"glass":[0.1604,0.362793],"art":[0.464355,0.287842],"tv":[0.640381,0.381104]},"layers1":{"linen":[0.329102,0.500488],"light":[0.544678,0.298584],"smart":[0.616699,0.686279],"wallpanel":[0.480469,0.247803],"deco":[0.412842,0.678467],"energy":[0.644287,0.282471],"pipes":[0.449463,0.818848],"stone":[0.721191,0.546387],"projection":[0.481201,0.407471],"robot":[0.583984,0.705078],"kitchen":[0.189941,0.49292],"elevator":[0.816406,0.512207],"pms":[0.392334,0.575195],"wash":[0.752686,0.515381],"laundry":[0.331299,0.31958],"health":[0.251465,0.556641],"mep":[0.407471,0.172119],"glass":[0.320068,0.263916],"art":[0.501221,0.215088],"tv":[0.643555,0.391602]},"top1":{"linen":[0.388428,0.505859],"light":[0.556641,0.384033],"smart":[0.615967,0.793457],"wallpanel":[0.397705,0.199463],"deco":[0.407715,0.71582],"energy":[0.605713,0.419434],"pipes":[0.531494,0.660645],"stone":[0.68042,0.480225],"projection":[0.498047,0.541992],"robot":[0.548096,0.793457],"kitchen":[0.230957,0.532959],"elevator":[0.788818,0.499756],"pms":[0.44043,0.681885],"wash":[0.706299,0.5],"laundry":[0.350098,0.261963],"health":[0.288818,0.612549],"mep":[0.391357,0.305908],"glass":[0.277832,0.309326],"art":[0.470459,0.247559],"tv":[0.591553,0.338623]},"overview2":{"linen":[0.406006,0.579346],"light":[0.578125,0.400635],"smart":[0.659912,0.674561],"wallpanel":[0.358887,0.300293],"deco":[0.372803,0.752197],"energy":[0.645752,0.300293],"pipes":[0.543213,0.765381],"stone":[0.748535,0.538086],"projection":[0.497314,0.382813],"robot":[0.566406,0.723633],"kitchen":[0.12915,0.558594],"elevator":[0.897949,0.470459],"pms":[0.417969,0.637207],"wash":[0.78418,0.519043],"laundry":[0.293457,0.408691],"health":[0.208984,0.62085],"mep":[0.350342,0.227051],"glass":[0.193848,0.363525],"art":[0.459229,0.281006],"tv":[0.626221,0.36084]},"bed2":{"linen":[0.500244,0.581787],"light":[0.703613,0.316895],"smart":[0.930664,0.843994],"wallpanel":[0.34668,0.145264],"deco":[0.499023,0.942871],"energy":[0.818848,0.217285],"pipes":[0.715088,0.883789],"stone":[0.959473,0.483887],"projection":[0.647217,0.415039],"robot":[0.796387,0.917236],"kitchen":[0.117676,0.679199],"elevator":[1.179688,0.390381],"pms":[0.560791,0.789795],"wash":[1.017578,0.467773],"laundry":[0.26709,0.313721],"health":[0.249512,0.776611],"mep":[0.37793,0.135986],"glass":[0.149658,0.318115],"art":[0.503906,0.13208],"tv":[0.758789,0.235352]},"lights2":{"linen":[0.371338,0.604004],"light":[0.580811,0.420166],"smart":[0.618408,0.70166],"wallpanel":[0.360596,0.310303],"deco":[0.3125,0.786133],"energy":[0.646484,0.301514],"pipes":[0.513428,0.817871],"stone":[0.762695,0.581543],"projection":[0.463867,0.376465],"robot":[0.515625,0.754395],"kitchen":[0.060303,0.563965],"elevator":[0.924072,0.508057],"pms":[0.363525,0.656494],"wash":[0.798584,0.558838],"laundry":[0.281738,0.42749],"health":[0.139893,0.633057],"mep":[0.330322,0.210938],"glass":[0.1604,0.362793],"art":[0.464355,0.287842],"tv":[0.640381,0.381104]},"layers2":{"linen":[0.359619,0.522217],"light":[0.544678,0.298584],"smart":[0.616699,0.686279],"wallpanel":[0.480469,0.247803],"deco":[0.412842,0.678467],"energy":[0.644287,0.282471],"pipes":[0.449463,0.818848],"stone":[0.721191,0.546387],"projection":[0.481201,0.407471],"robot":[0.583984,0.705078],"kitchen":[0.189941,0.49292],"elevator":[0.816406,0.512207],"pms":[0.392334,0.575195],"wash":[0.752686,0.515381],"laundry":[0.331299,0.31958],"health":[0.251465,0.556641],"mep":[0.407471,0.172119],"glass":[0.320068,0.263916],"art":[0.501221,0.215088],"tv":[0.643555,0.391602]},"top2":{"linen":[0.431885,0.536377],"light":[0.556641,0.384033],"smart":[0.615967,0.793457],"wallpanel":[0.397705,0.199463],"deco":[0.407715,0.71582],"energy":[0.605713,0.419434],"pipes":[0.531494,0.660645],"stone":[0.68042,0.480225],"projection":[0.498047,0.541992],"robot":[0.548096,0.793457],"kitchen":[0.230957,0.532959],"elevator":[0.788818,0.499756],"pms":[0.44043,0.681885],"wash":[0.706299,0.5],"laundry":[0.350098,0.261963],"health":[0.288818,0.612549],"mep":[0.391357,0.305908],"glass":[0.277832,0.309326],"art":[0.470459,0.247559],"tv":[0.591553,0.338623]}};
// Keep the opening frame on both hosts. The other HD stops share one
// public distribution with the film. The local mesh works with no network.
const studyFile=k=>{
  const remote=!window.JXPublicMobile&&!k.startsWith('overview');
  const base=remote?'https://yubaiterrift.github.io/jx-hotel-supply-chain/go/':import.meta.url;
  return new URL('./assets/sourcing/study-'+k+'.webp?v=58',base).href;
};
const css=`
.ss44-layer{position:absolute;inset:0;isolation:isolate;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:pan-y pinch-zoom;cursor:grab;-webkit-tap-highlight-color:transparent}
.ss44-layer.is-drag{cursor:grabbing}
.ss44-layer[data-no-labels] :is(.ss44-tag,.ss44-dot,.ss44-halo,.ss44-wire){display:none!important}
.ss44-layer[data-mode=tour] .ss44-photo{transition:filter .2s}
.ss44-layer .ss44-photo img{clip-path:none!important;object-fit:contain!important}
.ss44-layer .ss44-photo{filter:none}
.ss44-layer .ss44-tech{display:none!important}
.ss44-layer:focus-visible{outline:2px solid #b58237;outline-offset:-3px;border-radius:18px}
.ss44-layer .ss44-gl,.ss44-layer .ss44-map{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ss44-photo{position:absolute;inset:0;pointer-events:none;filter:drop-shadow(0 16px 14px #51321931)}
.ss44-photo img{position:absolute;left:0;top:50%;transform:translateY(-50%);width:100%;height:100%;object-fit:fill;clip-path:polygon(9% 20.6%,49.7% 8.55%,91.2% 20.6%,91.1% 68.4%,52.85% 91.2%,9% 68.4%);display:block}
.ss44-layer .ss44-tag{z-index:3;max-width:calc(50% - 5px);text-decoration:none;position:absolute;min-width:38px;min-height:44px;padding:0;border:none;border-radius:100px;display:block;cursor:pointer;color:#223449;line-height:1.3;white-space:nowrap;transform:translate(-50%,-50%);background:transparent;box-shadow:none;text-shadow:none;touch-action:manipulation}
.ss44-layer .ss44-tag>span{display:flex;align-items:center;justify-content:center;gap:7px;height:33px;padding:0 13px;border-radius:50px;background:#fffcf6f7;border:1px solid #e6d9c7;font:500 13px/1.2 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:.035em;box-shadow:0 5px 18px #3b2c1515;transition:background .24s,color .24s,box-shadow .24s,transform .24s}
.ss44-layer .ss44-tag>span:before{content:"";width:6px;height:6px;background:#b98c46;border-radius:50%;box-shadow:0 0 0 2px #c59b5530}
.ss44-layer .ss44-tag[aria-current=true]>span{background:#14273b;color:#fffaf0;border-color:#364354;box-shadow:0 5px 18px #13243826}
.ss44-layer .ss44-tag[aria-current=true]>span:before{background:#f3ce91}
.ss44-layer .ss44-dot{position:absolute;z-index:2;border:none;box-shadow:none;background:transparent;transform:translate(-50%,-50%);border-radius:50%;width:40px;height:40px;cursor:pointer;padding:0;touch-action:manipulation}
.ss44-layer .ss44-dot:before,.ss44-layer .ss44-dot:after{content:"";position:absolute;top:50%;left:50%;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none}
.ss44-layer .ss44-dot:before{background:#f2c683;width:10px;height:10px;border:2px solid white;box-shadow:0 1px 6px #341e1459}
.ss44-layer .ss44-dot:after{width:21px;height:21px;border:1px solid #ffffffdc;box-shadow:0 1px 7px #85684431;background:#ffd59120}
.ss44-layer .ss44-dot[data-selected=true]:after{background:#ffd08643;border-color:#ffe0a7}
.ss44-layer [hidden]{display:none!important}
.ss44-layer .ss44-wire{fill:none;stroke:#fff4d8;stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round}
.ss44-layer .ss44-halo{fill:none;stroke:#84612c85;stroke-width:2.35;stroke-linecap:round;stroke-linejoin:round}
.ss44-layer .ss44-wire[data-selected=true]{stroke:#ffda89;stroke-width:1.8}
.ss44-layer[data-small] .ss44-tag>span{font-size:12px;padding-inline:10px;height:30px;gap:6px}
@media (hover:hover){.ss44-layer .ss44-tag:hover>span{transform:translateY(-2px);box-shadow:0 7px 16px #1f35462b}}
@media(prefers-reduced-motion:no-preference){
 .ss44-layer .ss44-dot[data-selected=true]:after{animation:ss44ping 3.8s ease-in-out infinite}
 @keyframes ss44ping{0%,100%{transform:translate(-50%,-50%) scale(.93);opacity:.86}50%{transform:translate(-50%,-50%) scale(1.13);opacity:.68}}
 .ss44-layer[data-mode=pending]{animation:ss44wait .15s ease .28s backwards}
 @keyframes ss44wait{from{opacity:0}to{opacity:1}}
}
`;
const names={
  linen:['客房布草','Bedding'],light:['照明','Lighting'],wallpanel:['墙板','Panels'],deco:['硬装','Finishes'],
  smart:['客控','Controls'],energy:['暖通','HVAC'],stone:['石材','Stone'],projection:['投影','Projector'],
  pipes:['给排水','Plumbing'],robot:['配送','Delivery'],kitchen:['厨房设备','Kitchen'],
  elevator:['电梯','Lift'],pms:['酒店系统','PMS'],wash:['洗护用品','Amenities'],laundry:['布草洗涤','Laundry'],
  health:['净化设备','Purifier'],mep:['机电工程','MEP'],glass:['玻璃','Glass'],art:['装饰画','Artwork'],tv:['智能电视','TV']
};
const photoPoints={
  linen:[.419,.616],light:[.483,.446],wallpanel:[.319,.371],deco:[.445,.758],
  smart:[.632,.49],energy:[.353,.189],stone:[.805,.557],projection:[.368,.27],
  pipes:[.713,.541],robot:[.7,.69],kitchen:[.167,.58],tv:[.571,.397],
  elevator:[.58,.475],pms:[.562,.69],wash:[.819,.459],laundry:[.265,.586],
  health:[.26,.677],mep:[.316,.173],glass:[.187,.327],art:[.38,.38]
};
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const svgNS='http://www.w3.org/2000/svg';
// A progressive axonometric overlay is kept available even when WebGL is
// disabled or its context is lost. Points are in the source cutaway's own
// coordinate system. Each system travels along a different assembly axis.
const elevations=[
  ['pipes',.035,-9,61,
    'M146 521L725 680L1234 520L603 401Z',
    'M189 507L714 643Q728 649 745 644L1016 553L1007 465M238 496L716 619Q729 625 744 620L1093 507L1093 446M760 615L762 574L445 490M864 603L864 559L1146 470L1146 402'],
  ['wallpanel',.105,-58,-36,
    'M318 222L670 170L871 199V500L655 490L318 552Z',
    'M332 226L332 545M365 221L365 539M399 216L399 527M433 211L433 524M467 206L467 517M501 201L501 513M535 197L535 508M569 192L569 504M603 188L603 498M638 183L638 493M672 178V492M701 180L701 492M730 187L730 495M760 190L760 495M790 195L790 497M820 200L820 498M850 203L850 499'],
  ['stone',.155,74,-22,
    'M890 221L1036 252L1234 196V504L1046 563L890 504Z',
    'M895 237L1037 263L1229 207M1036 253V540M896 367L1036 377L1224 353M895 500L1036 533L1229 481M980 247V515M1123 228V514M894 438L1232 428M1038 393L1122 408L1234 386'],
  ['energy',.195,24,-70,
    'M121 157L680 65L1253 156L1034 216L665 170L333 219Z',
    'M156 160L680 82L1219 159L1048 201L665 155L330 205Z M381 150L669 109L955 151L899 161L663 132L432 162Z M467 148L485 152L667 125L837 148L868 145L668 118Z'],
  ['light',.235,0,-45,
    'M335 186L673 126L1038 185L1038 212L669 167L335 211Z',
    'M337 196L668 156L1037 200M389 207V378M663 169V315M377 381Q388 371 401 381V409Q390 420 377 409Z M653 316Q665 307 673 316V357Q663 364 653 357Z'],
  ['linen',.29,-57,40,
    'M392 435L607 385L802 465Q812 475 804 508L565 582L388 524Z',
    'M392 435L562 497L800 467M391 502L564 552L803 489M563 499V579M465 469L669 417L722 437L510 486Z M411 407L487 392L508 443L433 455Z M491 389L571 368L600 420L527 437Z'],
  ['deco',.325,0,28,
    'M125 503L724 665L1250 502L1250 527L724 702L125 525Z',
    'M124 515L724 684L1249 514M725 667V701M480 603L565 621L815 546M142 532L142 547M727 710V725M1236 537V552']
];
function elevationOverlay(stage,elem){
  const root=elem('svg','ss44-tech',stage,true);
  root.setAttribute('viewBox','0 0 1376 768');root.setAttribute('preserveAspectRatio','none');
  root.setAttribute('overflow','visible');root.style.pointerEvents='none';
  const shifts={},paths=elevations.map(([id,start,dx,dy,face,wire])=>{
    const group=elem('g','',root,true),surface=elem('path','',group,true),lines=elem('path','',group,true);
    group.setAttribute('stroke-linejoin','round');group.setAttribute('stroke-linecap','round');
    surface.setAttribute('d',face);surface.setAttribute('stroke-width','2.65');
    surface.setAttribute('fill',id==='linen'?'#fdf8ee':'#15263a');
    surface.setAttribute('fill-opacity',id==='linen'?'.32':'.46');
    lines.setAttribute('d',wire);lines.setAttribute('fill','none');
    lines.setAttribute('stroke-width',id==='pipes'?'5.2':'2.05');lines.setAttribute('pathLength','1000');
    group.setAttribute('opacity','0');
    return {id,start,dx,dy,group,surface,lines};
  });
  const ease=x=>{const k=Math.min(1,Math.max(0,x));return k*k*(3-2*k)};
  function resize([x,y,w,h]){
    root.setAttribute('x',x);root.setAttribute('y',y);
    root.setAttribute('width',w);root.setAttribute('height',h);
  }
  function move(t,selection){
    root.style.display='';
    for(const {id,start,dx,dy,group,surface,lines} of paths){
      const level=ease((t-start)/.24)*(1-ease((t-.625+start*.19)/.346));
      const motion=level*(.943+.057*Math.sin(Math.PI*5.5*t+start*13));
      const active=selection===id;
      const x=dx*motion,y=dy*motion;
      shifts[id]=[x/1376,y/768];
      group.setAttribute('opacity',(level*(active?1:.71)).toFixed(3));
      group.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+')');
      surface.setAttribute('stroke',active?'#ffce74':'#fff1cf');
      lines.setAttribute('stroke',active?'#ffde99':id==='pipes'?'#b7dce5':'#ffe2a7');
      lines.setAttribute('stroke-dasharray',(level*1000).toFixed(1)+' 1000');
    }
  }
  // Fine line drawings identify components that sit outside the photograph's
  // focal plane. Only the currently annotated pair is shown at any one time.
  const symbols={
    art:'M434 250L595 234V328L434 346Z M446 260L582 248V318L446 332Z M455 308L492 275L528 296L551 280L576 314',
    tv:'M709 259L853 276V359L709 344Z M716 267L844 282V350L716 337Z M745 357L811 364',
    elevator:'M744 218L854 233V477L744 480Z M753 248L845 256V469L753 470Z M799 253V469 M790 237H808',
    projection:'M501 176V193 M474 193L537 188V225L474 228Z M503 210a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    mep:'M275 153L576 101V119L275 172Z M313 147V164M449 124V143M501 116V133',
    pms:'M752 497L821 501L815 548L747 543Z M745 545L818 551L797 562L729 554Z M761 509L806 511M761 518L789 520M761 528L799 530',
    health:'M329 483L381 473L394 480V567L342 575L329 564Z M342 491L394 480M350 541L385 535M350 549L385 543M350 557L385 551M362 510h9',
    robot:'M928 489Q969 476 994 489V584Q961 606 928 585Z M928 509Q957 523 994 509M945 533H978V565H945ZM940 491H981',
    wash:'M1105 375V326H1122V375ZM1131 375V332H1148V375ZM1110 325V317H1125M1138 331V324H1151',
    laundry:'M328 435L382 423L402 435L348 446ZM328 435V461L348 473L402 461V435M348 446V473M348 459L402 447',
    kitchen:'M187 413L248 401L274 410L214 427ZM186 413V488L214 505L274 484V410M214 427V505M224 443L264 431V467L224 482Z',
    smart:'M853 344L886 347V408L853 406Z M859 355H880M859 369H880M859 383H880'
  };
  const drawings=Object.entries(symbols).map(([id,d])=>{
    const symbol=elem('path','',root,true);symbol.setAttribute('d',d);
    symbol.setAttribute('stroke','#f5d699');symbol.setAttribute('stroke-width','2.65');
    symbol.setAttribute('stroke-linejoin','round');symbol.setAttribute('fill','#1b3042');
    symbol.setAttribute('fill-opacity','.66');symbol.style.display='none';
    return {id,symbol};
  });
  function annotate(ids){
    for(const {id,symbol} of drawings)symbol.style.display=ids.includes(id)?'':'none';
  }
  function offset(id){return shifts[id]||[0,0];}
  return {root,move,resize,offset,annotate};
}
export function createScene(host,ctx){
  let en=!!ctx.en;
  const elem=(tag,cls,parent,svg=false)=>{
    const node=svg?document.createElementNS(svgNS,tag):document.createElement(tag);
    if(cls)node.setAttribute('class',cls);
    if(parent)parent.append(node);return node;
  };
  const layer=elem('div','ss44-layer',host);
  layer.dataset.mode='pending';
  layer.setAttribute('translate','no');
  layer.setAttribute('role','group');
  function describe(){
    layer.setAttribute('lang',en?'en':'zh-CN');
    layer.setAttribute('aria-label',layer.dataset.mode==='tour'
      ?(en?'Suite guide. Swipe or use arrow keys to select items.':'样板间导览。左右轻扫或使用方向键切换部件。')
      :(en?'Suite model. Drag or use arrow keys to rotate.':'客房模型。拖动或使用方向键旋转。'));
  }
  describe();
  layer.tabIndex=0;
  const style=elem('style','',layer);style.textContent=css;
  const poster=elem('div','ss44-photo',layer);
  const image=elem('img','',poster);image.alt='';image.referrerPolicy='no-referrer';image.draggable=false;
  const previews=window.JXRoomPreviews||{};
  const sources=new Map();
  let wanted='overview1';
  function loadPlate(name){
    wanted=name;
    const source=studyFile(name);
    if(previews[name]&&!sources.get(name)?.naturalWidth)image.src=previews[name];
    if(sources.get(name)?.naturalWidth){if(image.src!==source)image.src=source;return;}
    if(sources.has(name))return;
    const photo=new Image();photo.referrerPolicy='no-referrer';
    sources.set(name,photo);photo.decoding='async';photo.fetchPriority=previews[name]?'low':'auto';
    photo.onload=async()=>{
      try{await photo.decode?.()}catch{}
      if(wanted!==name||!image.isConnected||disposed)return;
      image.src=source;last='';if(!host.hidden)draw();
    };
    photo.onerror=()=>{sources.delete(name);};
    photo.src=source;
  }
  loadPlate('overview1');
  const canvas=elem('canvas','ss44-gl',layer);canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
  const stage=elem('svg','ss44-map',layer,true);stage.setAttribute('aria-hidden','true');
  const path=elem('path','',stage,true);
  path.setAttribute('stroke','#ffdfa0');path.setAttribute('stroke-width','1.65');path.setAttribute('fill','none');
  path.setAttribute('stroke-linecap','round');path.setAttribute('pathLength','1000');
  const engineer=elevationOverlay(stage,elem);
  let disposed=false,w=1,h=1,yaw=0,pitch=0,t=0,selected='linen',gpu=null,last='',drag=null;
  let photoRect=[0,0,0,0],prevKey='',suspended=true,scale=0;
  const index=new Map((ctx.items||[]).map(i=>[i.id,i]));
  // Landmarks change with the subject on screen, not with every few frames.
  const tours=[
    [0,'wallpanel','light','stone'],[123,'linen','laundry','wash'],
    [375,'light','smart','tv'],[614,'mep','pipes','energy'],[945,'linen','smart','stone']
  ];
  const lower=new Set(['linen','kitchen','deco','pms','health','pipes','robot','smart','stone','wash']);
  const leftSide=new Set(['linen','wallpanel','glass','laundry','mep','pipes','art','deco','kitchen']);
  const spotFor=id=>(leftSide.has(id)?0:1)+(lower.has(id)?2:0);
  let heldTag=null;
  let zoom=1,evening=0,beds=1,viewMode='overview',viewJob=0,labelsOn=true;
  function stopView(){cancelAnimationFrame(viewJob);viewJob=0;}
  function setView(mode,instant=false){
    stopView();
    if(mode==='labels'){
      labelsOn=!labelsOn;layer.toggleAttribute('data-no-labels',!labelsOn);ctx.view?.({labels:labelsOn});return;
    }
    const from=[yaw,pitch,zoom,evening];
    const end=mode==='focus'?[yaw,pitch,zoom>1.1?1:1.85,evening]:
      mode==='top'?[0,48,1,evening]:mode==='evening'?[yaw,pitch,zoom,evening>.5?0:1]:[0,0,1,mode==='reset'?0:evening];
    if(mode!=='evening'&&mode!=='focus')viewMode=mode;
    if(!gpu&&mode==='top')end[0]=0;
    const duration=instant||ctx.reduced?0:slowRenderer?185:390,started=performance.now();
    function tween(now){
      if(disposed)return;
      const f=duration?clamp((now-started)/duration,0,1):1,k=f*f*(3-2*f);
      [yaw,pitch,zoom,evening]=from.map((v,i)=>v+(end[i]-v)*k);
      if(!gpu)poster.style.filter='brightness('+(1-evening*.28)+') sepia('+(evening*.18)+')';
      draw();
      if(f<1)viewJob=requestAnimationFrame(tween);
      else{viewJob=0;ctx.view?.({top:pitch>33,focus:zoom>1.1,night:evening>.5});}
    }
    tween(started);
  }
  const pins=[],arranged=[];
  const pick=id=>{if(id&&names[id]){ctx.interrupt?.();ctx.select(id);}};
  for(let i=0;i<4;i++){
    const halo=elem('path','ss44-halo',stage,true);
    const wire=elem('path','ss44-wire',stage,true);
    const dot=elem('button','ss44-dot',layer);
    dot.type='button';dot.tabIndex=-1;dot.setAttribute('aria-hidden','true');
    const label=elem('a','ss44-tag',layer);
    label.setAttribute('data-supplier-full-page','');label.draggable=false;
    const word=elem('span','',label);
    const pin={halo,wire,dot,label,word,id:null};
    for(const link of [dot,label]){
      link.addEventListener('pointerdown',e=>{
        if(e.isPrimary&&e.button===0){heldTag={x:e.clientX,y:e.clientY,id:pin.id,blocked:false};ctx.interrupt?.();}
      });
      link.addEventListener('pointermove',e=>{
        if(heldTag&&Math.hypot(e.clientX-heldTag.x,e.clientY-heldTag.y)>7)heldTag.blocked=true;
      });
      link.addEventListener('pointercancel',()=>heldTag=null);
      link.addEventListener('click',e=>{
        if(e.button>0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
        e.preventDefault();e.stopPropagation();
        const held=heldTag;heldTag=null;
        if(e.detail&&held&&(held.blocked||held.id!==pin.id||Math.hypot(e.clientX-held.x,e.clientY-held.y)>8))return;
        pick(pin.id);
      });
    }
    pins.push(pin);
  }
  function place(node,x,y){node.style.left=(Math.round(x*10)/10)+'px';node.style.top=(Math.round(y*10)/10)+'px';}
  function localize(pin){
    const id=pin.id;
    if(!id)return;
    const item=index.get(id);
    const caption=names[id][en?1:0];
    const title=[item?.label||caption,item?.brand].filter(Boolean).join(' · ');
    pin.word.textContent=caption;
    pin.label.dataset.part=id;
    pin.label.setAttribute('href',ctx.href?.(id)||'/hotel/suppliers');
    pin.label.setAttribute('aria-label',caption+' · '+title);
    pin.label.setAttribute('title',title);
    pin.dot.setAttribute('title',title);
  }
  function config(){
    const compact=w<500||h<300;
    const frame=Math.round(t*LAST);
    let step=0;
    while(step<tours.length-1&&tours[step+1][0]<=frame)step++;
    const lead=ctx.tour?.()&&zoom<=1.2&&!drag?(
       step===1?'linen':step===2?'light':step===3?'mep':selected
    ):selected;
    const key=[selected,lead,compact,step,w,h,zoom>1.2].join('/');
    if(key===prevKey)return;
    prevKey=key;
    layer.toggleAttribute('data-small',compact);
    const left=Math.min(w*.25,clamp(w*.125,compact?62:82,117)),top=Math.min(h*.25,clamp(h*.116,25,84));
    const layout=[];
    for(const id of [lead,selected,...tours[step].slice(1),...tours[(step+1)%tours.length].slice(1)]){
      if(layout.includes(id))continue;
      if(layout.filter(Boolean).length===(zoom>1.2?1:compact?3:4))break;
      const pos=spotFor(id);
      const available=[pos,pos^2,pos^1,pos^3].find(n=>!layout[n]);
      if(available!==undefined)layout[available]=id;
    }
    engineer.annotate(layout);
    pins.forEach((pin,i)=>{
      const id=layout[i],show=!!id;
      pin.dot.hidden=pin.label.hidden=!show;
      pin.wire.style.display=pin.halo.style.display=show?'':'none';
      if(!show)return;
      pin.id=id;pin.x=i%2===0?left:w-left;pin.y=i<2?top:h-top;
      place(pin.label,pin.x,pin.y);
      localize(pin);
      pin.label.setAttribute('aria-current',String(id===selected));
      pin.label.toggleAttribute('data-explained',id===lead&&lead!==selected);
      pin.dot.toggleAttribute('data-explained',id===lead&&lead!==selected);
      pin.wire.dataset.selected=pin.dot.dataset.selected=String(id===selected);
    });
  }
  let fallbackKey='overview1',flatBounds=[0,0,1,1];
  // Reuse views rendered from this exact model where WebGL is unavailable
  // or misses the interaction budget. Per-frame anchors remain selectable.
  const frames=elem('canvas','ss44-film',poster);
  frames.hidden=true;
  frames.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  let film=null,desired=0,slowRenderer=!!ctx.lightweight,motionEntry=null;
  let cinema=null,clipBed=0,clipRequested=false,clipPose=-1,lastPresented=-1,clipError=false;
  let detailTimer=0,quick=false,precise=false;
  let sketch=null,usingSketch=false,drawAt=0,drawnPose=-1;
  let meshPending=false;
  function loadSketch(){
    if(meshPending||sketch||disposed)return;
    meshPending=true;
    import('./studio-raster.js?v=59').then(module=>{
      if(disposed)return;
      sketch=module.softwareRoom();last='';if(!host.hidden)draw();
    }).catch(()=>{meshPending=false;});
  }
  function renderSketch(){
    if(!sketch||pitch>33||zoom>1.001||evening>.01)return false;
    const pw=Math.min(w*1.04,h*24/17),ph=pw*17/24;
    const now=performance.now(),sketchPose=Math.round(t*420)+(beds===2?421:0);
    if(usingSketch&&((now-drawAt<20&&!precise)||drawnPose===sketchPose))return true;
    if(!frameCanvas)frameCanvas=frames.getContext('2d',{alpha:true,desynchronized:true});
    if(!frameCanvas)return false;
    try{
      sketch.render(frameCanvas,frames,t,beds,Math.min(1260,pw*Math.max(1.25,Math.min(scale||1,2.65))));
    }catch{sketch.dispose();sketch=null;return false}
    clipPose=-1;lastPresented=-1;motionEntry=null;filmStep=-1;usingSketch=true;
    frames.hidden=false;image.hidden=true;
    drawAt=now;drawnPose=sketchPose;
    flatBounds=[(w-pw)/2,(h-ph)/2,pw,ph];
    Object.assign(poster.style,{left:flatBounds[0]+'px',top:flatBounds[1]+'px',width:pw+'px',height:ph+'px'});
    path.style.display='none';engineer.root.style.display='none';
    layer.dataset.quality='local-3d';layer.dataset.study='mesh'+beds;
    layer.dataset.motionFrame=String(Math.round(t*420));
    return true;
  }
  const quiet=()=>navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'');
  const plateAt=t=>{
    if(pitch>33)return 'top';
    const n=Math.round(t*420);
    if(n<2||n>=419)return 'overview';
    if(Math.abs(n-96)<=1)return 'bed';
    if(Math.abs(n-186)<=1)return 'lights';
    if(Math.abs(n-318)<=1)return 'layers';
    return '';
  };
  function nextFor(v){const f=Math.round(v*420);return f<45?'overview':f<143?'bed':f<245?'lights':f<372?'layers':'overview'}
  function prime(name,slot=beds){
    const key=name+slot;
    if(!name||sources.has(key)||quiet())return;
    const p=new Image();p.referrerPolicy='no-referrer';p.decoding='async';p.fetchPriority='low';sources.set(key,p);
    p.onload=()=>{if(wanted===key&&!disposed){image.src=p.src;last='';if(!host.hidden)draw()}};
    p.onerror=()=>sources.delete(key);
    p.src=studyFile(key);
  }
  function prepare(frame){
    const v=clamp(frame/LAST,0,1);
    if(!gpu||slowRenderer){prime(nextFor(v));warmMotion();}
  }
  function requestDetail(){
    clearTimeout(detailTimer);
    detailTimer=setTimeout(()=>{
      if(disposed||host.hidden)return;
      precise=true;
      if(gpu&&quick){quick=false;gpu.resize(w,h,false);}
      last='';draw();
    },175);
  }
  function warmMotion(){
    loadSketch();
    if(disposed||quiet())return;
    const wantedBed=beds;
    if(clipBed===wantedBed&&(clipRequested||cinema||clipError))return;
    cinema?.destroy();cinema=null;clipPose=-1;lastPresented=-1;clipBed=wantedBed;
    clipRequested=true;clipError=false;
    const backup=()=>{
      if(disposed||clipBed!==wantedBed||clipError)return;
      clipError=true;if(!sketch)warmSheet();last='';if(!host.hidden)draw();
    };
    import('./studio-cinema.js?v=59').then(module=>{
      if(disposed||clipBed!==wantedBed)return;
      clipRequested=false;
      cinema=module.film(wantedBed,()=>{if(!disposed&&!host.hidden&&clipBed===wantedBed){last='';draw();}},backup);
      if(clipError){cinema.destroy();cinema=null;return;}
      cinema.update(t);
    }).catch(backup);
  }
  function bitmap(frame){
    if(!frame?.video||!(frame.video.videoWidth||frame.video.naturalWidth))return false;
    const {video,frame:n,tile}=frame,width=tile?tile[2]:video.videoWidth,height=tile?tile[3]:video.videoHeight;
    const pw=Math.min(w*1.04,h*width/height),ph=pw*height/width;
    if(frames.width!==width||frames.height!==height||!frameCanvas){
      frames.width=width;frames.height=height;
      frameCanvas=frames.getContext('2d',{alpha:true,desynchronized:true});
      lastPresented=-1;
    }
    if(!frameCanvas)return false;
    if(lastPresented!==n){
      try{
        if(tile){frameCanvas.clearRect(0,0,width,height);frameCanvas.drawImage(video,...tile,0,0,width,height);}
        else frameCanvas.drawImage(video,0,0,width,height);
      }catch{return false}
      lastPresented=n;layer.dataset.motionFrame=String(n);
    }
    usingSketch=false;motionEntry=null;clipPose=n;filmStep=-1;
    frames.hidden=false;image.hidden=true;
    flatBounds=[(w-pw)/2,(h-ph)/2,pw,ph];
    Object.assign(poster.style,{left:flatBounds[0]+'px',top:flatBounds[1]+'px',width:pw+'px',height:ph+'px'});
    path.style.display='none';engineer.root.style.display='none';
    layer.dataset.quality=tile?'sequence-hd':'motion-hd';layer.dataset.study='cinema'+beds;
    return true;
  }
  let checking=false,slowCount=0,filmStep=-1,frameCanvas,watch=0;
  function warmSheet(){
    if(desired===beds||disposed||navigator.connection?.saveData)return;
    const slot=desired=beds,source=new Image();
    source.decoding='async';source.referrerPolicy='no-referrer';source.crossOrigin='anonymous';
    const ready=new Promise((ok,no)=>{source.onload=async()=>{try{await source.decode?.()}catch{}ok()};source.onerror=no;});
    source.src=studyFile('motion'+slot);
    Promise.all([import('./room-keyframes.js?v=58'),ready]).then(([info])=>{
      if(disposed||slot!==desired||slot!==beds)return;
      const {cols,rows,width,height,ids,points}=info.default;
      if(!source.naturalWidth||!points[slot-1]||source.naturalWidth!==width*cols)return;
      frames.width=width;frames.height=height;
      frameCanvas=frames.getContext('2d',{alpha:true,desynchronized:true});
      if(!frameCanvas)return;
      film={slot,source,cols,width,height,ids,points:points[slot-1]};
      filmStep=-1;last='';if(!host.hidden)draw();
    }).catch(()=>{if(!disposed)desired=-slot;});
  }
  // Measure actual presentation over two animation frames. Never classify
  // hardware by brand. Hysteresis avoids bouncing between rendering paths.
  function checkPresentation(){
    if(checking||slowRenderer||disposed||host.hidden||document.hidden)return;
    checking=true;const start=performance.now();
    watch=requestAnimationFrame(()=>{watch=requestAnimationFrame(()=>{
      checking=false;if(disposed||document.hidden||host.hidden)return;
      const cost=performance.now()-start;
      slowCount=cost>90?slowCount+1:Math.max(0,slowCount-1);
      if(slowCount>=3||cost>340){
        slowRenderer=true;layer.dataset.adaptive='true';document.documentElement.classList.add('st-efficient');warmMotion();last='';draw();
      }
    });});
  }
  function staticView(){
    const keyPose=plateAt(t);
    const movieReady=cinema&&clipBed===beds&&zoom<=1.001&&pitch<33&&!clipError;
    const clip=movieReady?cinema.update(t):null;
    const fixed=keyPose&&sources.get(keyPose+beds)?.naturalWidth;
    if(!fixed&&clip&&bitmap(clip))return;
    if(!fixed&&movieReady&&!frames.hidden&&clipPose!==-1&&Math.abs(t*420-clipPose)<12)return;
    if(!fixed&&(!film||film.slot!==beds)&&renderSketch()){
      if(keyPose){wanted=keyPose+beds;prime(keyPose);}
      return;
    }
    usingSketch=false;clipPose=-1;lastPresented=-1;
    const useKeyframes=!keyPose&&film?.slot===beds&&pitch<33&&t>.002&&t<.998&&zoom<=1.001;
    if(useKeyframes){
      const n=Math.round(t*(film.points.length-1)),{width,height,cols,source}=film;
      const pw=Math.min(w*1.04,h*width/height),ph=pw*height/width;
      layer.dataset.quality='compat';
      if(frames.width!==width||frames.height!==height){frames.width=width;frames.height=height;filmStep=-1;}
      if(filmStep!==n){
        frameCanvas.clearRect(0,0,width,height);
        frameCanvas.drawImage(source,(n%cols)*width,Math.floor(n/cols)*height,width,height,0,0,width,height);
        filmStep=n;layer.dataset.study='motion'+beds;layer.dataset.motionFrame=String(n);
      }
      motionEntry=film.points[n];frames.hidden=false;image.hidden=true;
      flatBounds=[(w-pw)/2,(h-ph)/2,pw,ph];
      Object.assign(poster.style,{left:flatBounds[0]+'px',top:flatBounds[1]+'px',width:pw+'px',height:ph+'px'});
      path.style.display='none';engineer.root.style.display='none';
      return;
    }
    motionEntry=null;frames.hidden=true;image.hidden=false;filmStep=-1;
    const key=(keyPose||nextFor(t))+beds;
    layer.dataset.quality=sources.get(key)?.naturalWidth?'still-hd':'preview';
    if(fallbackKey!==key||layer.dataset.study!==key){
      fallbackKey=key;loadPlate(key);layer.dataset.study=key;
    }
    const pw=Math.min(w*1.04,h*1080/766),ph=pw*766/1080;
    const [cx,cy]=plotted[key][selected]||[.5,.5];
    const ratio=clamp((zoom-1)*1.32,0,1);
    const left=w/2-(.5+(cx-.5)*ratio)*pw*zoom;
    const top=h/2-(.5+(cy-.5)*ratio)*ph*zoom;
    flatBounds=[left,top,pw*zoom,ph*zoom];
    Object.assign(poster.style,{left:left+'px',top:top+'px',width:pw*zoom+'px',height:ph*zoom+'px'});
    path.style.display='none';engineer.root.style.display='none';
  }
  function point(id){
    if(gpu&&!canvas.hidden)return gpu.point(id);
    if(usingSketch&&sketch){
      const a=sketch.point(id);
      if(a)return [flatBounds[0]+a[0]*flatBounds[2],flatBounds[1]+a[1]*flatBounds[3]];
    }
    if(clipPose>=0&&cinema){
      const a=cinema.point(clipPose,id);
      if(a)return [flatBounds[0]+a[0]*flatBounds[2],flatBounds[1]+a[1]*flatBounds[3]];
    }
    if(motionEntry){
      const a=motionEntry[film.ids.indexOf(id)];
      if(a)return [flatBounds[0]+a[0]*flatBounds[2]/1000,flatBounds[1]+a[1]*flatBounds[3]/1000];
    }
    if(plotted[fallbackKey]?.[id]){
      const [x,y]=plotted[fallbackKey][id];return [flatBounds[0]+x*flatBounds[2],flatBounds[1]+y*flatBounds[3]];
    }
    const [x,y]=photoPoints[id], [dx,dy]=engineer.offset(id);
    return [photoRect[0]+(x+dx)*photoRect[2],photoRect[1]+(y+dy)*photoRect[3]];
  }
  function fallback(){
    if(disposed)return;
    gpu?.destroy();gpu=null;poster.hidden=false;canvas.hidden=true;
    layer.dataset.mode='tour';describe();ctx.mode?.('tour');last='';warmMotion();draw();
  }
  function draw(){
    if(disposed||suspended||w<2||h<2)return;
    const useGPU=gpu&&(!slowRenderer||viewMode==='manual'||!ctx.tour?.()||
      precise&&!plateAt(t)&&(!cinema||clipError||frames.hidden));
    if(gpu&&useGPU&&quick===precise){
      quick=!precise;gpu.resize(w,h,quick);
    }
    if((slowRenderer||!gpu&&layer.dataset.mode==='tour')&&clipBed!==beds)warmMotion();
    const key=[t,selected,yaw,pitch,w,h,!!useGPU,beds,zoom,evening,precise].join('/');
    if(key===last)return;
    last=key;
    if(useGPU){
      try{
        layer.dataset.quality=quick?'live':'live-hd';
        if(!precise&&ctx.tour?.())checkPresentation();gpu.render(t,selected,yaw,pitch,{beds,zoom,evening});
        // Do not expose an uninitialized or zero-size drawing buffer.
        if(gpu&&(canvas.hidden||layer.dataset.mode!=='3d')){
          poster.hidden=true;canvas.hidden=false;path.style.display='none';
          engineer.root.style.display='none';layer.dataset.mode='3d';
          describe();ctx.mode?.('3d');
        }
      }catch{fallback();return;}
    }else{
      if(poster.hidden||!canvas.hidden){poster.hidden=false;canvas.hidden=true;}
      staticView();
      const sweep=500-500*Math.cos(2*Math.PI*t);
      path.setAttribute('stroke-dasharray',sweep.toFixed(2)+' 1000');
      path.setAttribute('stroke-dashoffset',(-485*t).toFixed(2));
      path.setAttribute('opacity',t>0&&t<1?'.85':'0');
    }
    config();
    // The selected part wins when two projected anchors pass each other.
    // Text links always remain available, even on narrow screens.
    arranged.length=0;
    for(let order=0;order<2;order++)for(const pin of pins){
      if(pin.label.hidden||(pin.id===selected)!==(order===0))continue;
      const xy=point(pin.id);
      const clipped=!xy||!Number.isFinite(xy[0]+xy[1])||xy[0]<-5||xy[0]>w+5||xy[1]<-5||xy[1]>h+5;
      const vis=clipped?'hidden':'';
      if(pin.label.style.visibility!==vis)for(const el of [pin.label,pin.dot,pin.halo,pin.wire])el.style.visibility=vis;
      if(clipped)continue;
      const x=clamp(xy[0],Math.min(w/2,21),Math.max(w/2,w-21));
      const y=clamp(xy[1],Math.min(h/2,21),Math.max(h/2,h-21));
      let nearest=Infinity;
      for(const prior of arranged){
        nearest=Math.min(nearest,Math.hypot(x-prior.px,y-prior.py));
      }
      const visible=clamp((nearest-10)/23,0,1);
      arranged.push(pin);pin.px=x;pin.py=y;
      pin.dot.style.opacity=String(.08+.92*visible);
      pin.dot.style.pointerEvents=visible<.7?'none':'auto';
      place(pin.dot,x,y);
      const dx=pin.x-x;
      const d='M'+x.toFixed(1)+' '+y.toFixed(1)+' L'+(x+dx*.42).toFixed(1)+' '+pin.y.toFixed(1)+' H'+pin.x.toFixed(1);
      pin.halo.setAttribute('d',d);pin.wire.setAttribute('d',d);
    }
  }
  function resize(){
    if(disposed)return;
    const width=layer.clientWidth||host.clientWidth,height=layer.clientHeight||host.clientHeight;
    if(width<2||height<2){suspended=true;return;}
    const dpr=typeof window==='undefined'?1:window.devicePixelRatio||1;
    if(!suspended&&width===w&&height===h&&scale===dpr&&(!gpu||layer.dataset.mode==='3d'))return;
    suspended=false;w=width;h=height;scale=dpr;drawnPose=-1;sketch?.dispose();
    if(gpu)gpu.resize(w,h,quick);requestDetail();
    const pw=Math.min(1.075*w,1.08*h*1376/768),ph=pw*768/1376;
    photoRect=[(w-pw)/2,(h-ph)/2,pw,ph];
    Object.assign(poster.style,{inset:'auto',left:photoRect[0]+'px',top:photoRect[1]+'px',width:pw+'px',height:ph+'px'});
    engineer.resize(photoRect);
    const outline=[[.09,.206],[.497,.0855],[.912,.206],[.911,.684],[.5285,.912],[.09,.684],[.09,.206],[.248,.273],[.485,.198],[.751,.274],[.751,.659],[.584,.731],[.287,.641],[.287,.278]];
    path.setAttribute('d',outline.map(([x,y],i)=>(i?'L':'M')+(photoRect[0]+x*pw)+' '+(photoRect[1]+y*ph)).join(' '));
    last='';draw();
  }
  function render(frame,selection,values){
    if(!attempt&&!readyTimer)scheduleRenderer();
    const nextFrame=clamp(Number(frame)||0,0,LAST)/LAST;
    if(slowRenderer&&ctx.tour?.()&&viewMode==='manual'&&nextFrame!==t){
      viewMode='overview';yaw=0;pitch=0;zoom=1;evening=0;
    }
    if(t!==nextFrame){precise=false;requestDetail();}
    t=nextFrame;
    const next=Object.hasOwn(names,selection)?selection:'linen';
    const newBeds=values?.beds===2?2:1;
    if(beds!==newBeds){
      beds=newBeds;layer.dataset.beds=String(beds);filmStep=-1;clipPose=-1;
      motionEntry=null;lastPresented=-1;
      if(clipBed!==beds){cinema?.destroy();cinema=null;clipBed=0;clipError=false;}
    }
    selected=next;draw();
  }
  function setLanguage(nextEnglishBoolean,nextItemsArray){
    if(disposed)return;
    en=!!nextEnglishBoolean;
    index.clear();
    for(const item of nextItemsArray||[])index.set(item.id,item);
    describe();
    // Keep the live canvas, projection, focus, selected part and timeline.
    // Hidden pins also need fresh links before the next resize or chapter.
    pins.forEach(localize);
    last='';draw();
  }
  function cycle(delta){
    const step=tours.filter(([frame])=>frame<=Math.round(t*LAST)).length-1;
    ctx.seek?.(tours[(step+delta+tours.length)%tours.length][0]);
  }
  function rotate(x,y){precise=false;requestDetail();stopView();yaw=clamp(x,-89,52);pitch=clamp(y,-9,48);viewMode='manual';draw();ctx.view?.({top:pitch>33,focus:zoom>1.1,night:evening>.5});}
  layer.addEventListener('pointerdown',e=>{
    if(e.target.closest('button,a')||!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId,active:false};
    layer.setPointerCapture?.(e.pointerId);
  });
  layer.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.active){
      if(Math.hypot(dx,dy)<6)return;
      if(e.pointerType!=='mouse'&&Math.abs(dy)*1.15>Math.abs(dx)){drag=null;return;}
      drag.active=true;layer.classList.add('is-drag');ctx.interrupt?.();
    }
    if(gpu){
      drag.next=[drag.yaw-dx*135/w,drag.pitch+dy*53/h];
      if(!drag.job)drag.job=requestAnimationFrame(()=>{if(!drag?.next)return;drag.job=0;rotate(...drag.next);drag.next=null;});
    }
  });
  function stop(){
    if(drag?.job)cancelAnimationFrame(drag.job);
    if(drag?.next&&!disposed)rotate(...drag.next);
    drag=null;layer.classList.remove('is-drag');
  }
  layer.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const state=drag;stop();
    if(state.active){
      if(!gpu&&Math.abs(e.clientX-state.x)>32)cycle(e.clientX<state.x?1:-1);
      return;
    }
    if(Math.hypot(e.clientX-state.x,e.clientY-state.y)>7)return;
    const rect=layer.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
    if(gpu&&!canvas.hidden)pick(gpu.pick(x,y));
    else{
      const distances=Object.keys(names).map(id=>{const [px,py]=point(id);return [id,Math.hypot(px-x,py-y)];});
      distances.sort((a,b)=>a[1]-b[1]);if(distances[0]&&distances[0][1]<Math.max(32,w*.074))pick(distances[0][0]);
    }
  });
  layer.addEventListener('pointercancel',stop);layer.addEventListener('lostpointercapture',stop);
  layer.addEventListener('keydown',e=>{
    if(e.target!==layer||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();ctx.interrupt?.();
    if(e.key==='Home'){setView('reset');return;}
    const dir=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1;
    if(!gpu){cycle(dir);return;}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(yaw+dir*8,pitch);
    else rotate(yaw,pitch+dir*5);
  });
  layer.addEventListener('dblclick',e=>{if(!e.target.closest('button,a')){ctx.interrupt?.();setView('reset');}});
  function destroy(){
    if(disposed)return;
    disposed=true;clearTimeout(detailTimer);cinema?.destroy();cancelAnimationFrame(readyTimer);cancelAnimationFrame(watch);film=null;motionEntry=null;stopView();stop();
    if(gpu)gpu.destroy();
    else if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
    gpu=null;sketch?.dispose();sketch=null;sources.clear();layer.remove();
  }
  let gl,attempt=0,readyTimer=0;
  function startRenderer(){
    if(disposed||attempt||host.hidden||document.hidden)return;
    attempt++;
    try{if(!ctx.lightweight)gl=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});}catch{}
    if(!gl){fallback();return;}
    import('./studio-suite.gpu.js?v=58').then(module=>{
      if(disposed)return;
      if(gl.isContextLost()){fallback();return;}
      const build=()=>{
        if(disposed)return;
        try{
          const began=performance.now();
          gpu=module.mount(canvas,gl,fallback);last='';resize();
          // A long first compilation is only a hint: prepare the correct
          // scene ahead of the first swipe, but keep the real camera active.
          if(performance.now()-began>100){warmMotion();prime('bed');}
          if(!document.hidden&&!host.hidden)checkPresentation();
        }catch{fallback();}
      };
      if('requestIdleCallback'in window)window.requestIdleCallback(build,{timeout:480});else setTimeout(build,16);
    }).catch(fallback);
  }
  function scheduleRenderer(){
    if(disposed||attempt||readyTimer||host.hidden)return;
    // Let the visible, selectable room and all chapter buttons paint before
    // creating a GPU context, which can be slow in an embedded browser.
    readyTimer=requestAnimationFrame(()=>{readyTimer=requestAnimationFrame(()=>{
      readyTimer=0;
      if('requestIdleCallback'in window)window.requestIdleCallback(startRenderer,{timeout:600});else setTimeout(startRenderer,80);
    });});
  }
  resize();loadSketch();scheduleRenderer();
  return {render,resize,setLanguage,setView,prepare,destroy};
}
