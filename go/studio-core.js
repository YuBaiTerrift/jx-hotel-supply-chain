
// The playhead, scrubber and keyboard all address the same 1080 discrete positions.
export const FRAMES=1080, LAST=FRAMES-1;
export const limitFrame=n=>Math.max(0,Math.min(LAST,Math.round(Number(n)||0)));
export const speedFor=(item,level,rate=1)=>rate*(item==='robot' ? .5+level/100 : 1);
export function stepFrame(cursor,elapsed,speed=1){
 return Math.min(LAST,cursor+Math.min(100,Math.max(0,elapsed))*(FRAMES/12000)*speed);
}
export const modules=[
 ['linen','床品与巾类','Bed linen'],['light','灯光照明','Lighting'],['smart','智能客控','Room controls'],
 ['wallpanel','墙板收口','Wall panels'],['deco','空间硬装','Interiors'],['energy','暖通热水','Heating'],
 ['pipes','给排水管线','Plumbing'],['stone','台面石材','Stonework'],['projection','影音投影','Projection'],
 ['robot','智能配送','Delivery robot'],['kitchen','厨房设备','Kitchen'],['elevator','电梯维保','Lifts'],
 ['pms','酒店管理系统','Hotel software'],['wash','洗护用品','Toiletries'],['laundry','布草洗涤','Laundry'],
 ['health','空气净化','Air purifier'],['mep','机电工程','Building systems'],['glass','玻璃与不锈钢','Glass & steel'],
 ['art','装饰画','Artwork'],['tv','智能电视','Smart TV']
];
export const cities=[['南昌市','Nanchang'],['九江市','Jiujiang'],['景德镇市','Jingdezhen'],['上饶市','Shangrao'],['鹰潭市','Yingtan'],['抚州市','Fuzhou'],['宜春市','Yichun'],['新余市','Xinyu'],['萍乡市','Pingxiang'],['吉安市','Ji’an'],['赣州市','Ganzhou']];
export const details={
 light:[25,'色温','Colour temperature',n=>(2700+n*38)+' K'],
 linen:[15,'纹理放大','Magnification',n=>Number((1+n/20).toFixed(2))+'×'],
 smart:[65,'客房亮度','Brightness',n=>n+'%'],
 robot:[50,'配送演示速度','Route speed',n=>Number((.5+n/100).toFixed(2))+'×'],
 kitchen:[65,'排烟强度','Extraction',n=>n+'%'],
 projection:[50,'画面尺寸','Screen size',n=>Number((80+n*.4).toFixed(1))+'″']
};
// Continuous playback is deliberately slower than a pointer drag. All 1080
// positions remain addressable by the slider, chapter links and sharing.
export const chapterDurations=[18400,13500,16600];
export const phases={
 suite:[[0,'全景','Room',0],[123,'床品','Beds',247],[375,'夜灯','Night',478],[614,'拆解','Layers',817],[945,'复位','Return',1079]],
 region:[[0,'选城市','City',124],[312,'看配套','Supply',540],[757,'核交期','Delivery',944]],
 kitchen:[[0,'备餐','Prep',120],[315,'烹饪','Cooking',522],[698,'排烟','Venting',888]],
 projection:[[0,'开机','Power on',129],[315,'对焦','Focus',525],[698,'观影','Cinema',884]],
 light:[[0,'聚光','Spot',128],[315,'标准','Standard',513],[698,'泛光','Flood',879]],
 linen:[[0,'面料','Fabric',98],[279,'织纹','Weave',459],[717,'细节','Detail',849]],
 smart:[[0,'迎宾','Arrival',102],[327,'阅读','Reading',500],[758,'睡眠','Sleep',872]],
 robot:[[0,'接单','Load'],[290,'乘梯','Lift'],[390,'配送','Route'],[633,'取物','Pickup'],[728,'返航','Return']]
};
export const phaseAt=(key,frame)=>phases[key].reduce((i,item,n)=>frame>=item[0]?n:i,0);
export function parseView(input){
 const url=new URL(input),p=url.searchParams;
 const legacy=['#hotel-story-fit','#hotel-story-open','#hotel-story-run'].indexOf(url.hash);
 const chapter=legacy>=0?legacy: Number(url.hash.match(/^#theatre-ch([123])$/)?.[1]||1)-1;
 const region=cities[Number(p.get('city'))]?.[0]||cities[0][0];
 const item=modules.find(r=>r[0]===p.get('part'))?.[0]||'linen';
 const detail=Object.hasOwn(details,p.get('detail'))?p.get('detail'):'light';
 const level=p.get('level');return {chapter,picks:[item,region,detail],frame:limitFrame(Number(p.get('frame')||1)-1),manual:p.has('frame'),
   level:level!==null&&/^\d{1,3}$/.test(level)?Math.min(100,+level):details[detail][0]};
}
export function shareURL(origin,lang,chapter,picks,frame,levels){
 const u=new URL('/hotel',origin);u.searchParams.set('view','guide');u.searchParams.set('lang',lang==='en'?'en':'zh');
 if(chapter===0)u.searchParams.set('part',picks[0]);
 if(chapter===1)u.searchParams.set('city',String(cities.findIndex(c=>c[0]===picks[1])));
 if(chapter===2){u.searchParams.set('detail',picks[2]);u.searchParams.set('level',String(levels[picks[2]]));}
 u.searchParams.set('frame',String(limitFrame(frame)+1));u.hash='theatre-ch'+(chapter+1);return u.href;
}

