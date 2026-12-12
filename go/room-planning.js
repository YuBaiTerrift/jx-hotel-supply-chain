// Public project assumptions. Quantities are editable planning values, not a supplier quote.
export const roomDefaults={rooms:60,beds:1,par:3};
const bounds={rooms:[1,2000],beds:[1,2],par:[1,6]};
export function roomSettings(input={}){
  return Object.fromEntries(Object.entries(bounds).map(([k,[lo,hi]])=>{
    const n=Number(input?.[k]);
    return [k,Number.isInteger(n)&&n>=lo&&n<=hi?n:roomDefaults[k]];
  }));
}
const scopes={
  linen:['bed','核对床垫长宽高、被芯尺寸和洗后缩水率。','Check mattress dimensions, duvet size and shrinkage after washing.','FP_seed_linen'],
  light:['rooms','按客房核对灯具点位、色温及调光方式。','Confirm fixture positions, colour temperature and dimming for each room.'],
  smart:['rooms','确认门锁、取电、窗帘与前台系统的接口。','Check lock, power, curtain and front desk system compatibility.'],
  wallpanel:['rooms','按房型测量墙面净尺寸，列出收边和开孔。','Measure net wall areas by room type, including trims and cut-outs.'],
  deco:['project','备好平面图，分列客房、公区、拆改和安装范围。','Prepare floor plans and separate room, public space and fit-out requirements.'],
  energy:['project','提供客房数、峰值用水、现有管线和机房条件。','Specify peak water demand, pipes and available plant space.','FP_seed_energy'],
  pipes:['project','核对冷热水管径、走向、阀件和施工范围。','Check pipe sizing, routing, valves and installation scope.'],
  stone:['rooms','核对台面长宽、开孔和边型，先确认石材小样。','Confirm worktop dimensions, openings and edging with a material sample.'],
  projection:['screen','核对投射距离、幕布宽度、安装位置和报价范围。','Check throw distance, screen width, mounting and included work.','FP_zhengying_y5_lite'],
  robot:['device','从 1 台试配，核对电梯联动、路线及高峰配送量。','Start with one unit. Check lift access, routes and peak delivery demand.','FP_seed_robot'],
  kitchen:['project','按餐位数、后厨面积和水电条件确认设备方案。','Provide seating capacity, kitchen area, power and water requirements.','FP_seed_kitchen'],
  elevator:['project','提供楼层、井道尺寸、梯数和维保服务要求。','Specify floors, shaft dimensions, lift count and service needs.'],
  pms:['project','列出门店数、房量、预订渠道与系统对接要求。','List properties, rooms, booking channels and integrations.'],
  wash:['wash','按每人每天 1 套估算，挂装和大瓶装需另核容量。','Allow one kit per guest per day. Confirm capacity for dispensers and refills.','FP_seed_wash'],
  laundry:['project','按日均换洗量，确认收送时间、周转和损耗标准。','Confirm daily volume, collection times, rotation and loss allowances.'],
  health:['each','按每房 1 台试算，核对适用面积和滤芯更换成本。','Allow one per room. Check coverage and replacement filter costs.'],
  mep:['project','按图纸梳理给排水、暖通、电气和调试范围。','Use the drawings to specify plumbing, HVAC, electrical work and commissioning.'],
  glass:['rooms','按房型列出隔断、尺寸、玻璃厚度和五金要求。','Specify partitions, dimensions, glass thickness and fittings by room type.'],
  art:['eachArt','按每房 1 件试算，实际数量按位置和画幅核对。','Allow one artwork per room. Check placement, size and quantity.'],
  tv:['each','按每房 1 台试算，核对尺寸、投屏和布线要求。','Allow one TV per room. Confirm size, casting and wiring.']
};
export const projectUnits=(value,n,en=false)=>en?({'套':['set','sets'],'间':['room','rooms'],'项':['item','items'],'台':['unit','units'],'件':['piece','pieces'],'条':['piece','pieces']}[value]||['item','items'])[n===1?0:1]:value;
export function estimatePart(id,source,options={}){
  if(!Object.hasOwn(scopes,id))return null;
  const {rooms,beds,par}=roomSettings(source);
  const [kind,zh,en,product]=scopes[id];
  const display=(onsite,english)=>options.en?english:onsite;
  const n=kind==='bed'?rooms*beds*par:kind==='wash'?rooms*2*3:
    ['rooms','each','eachArt'].includes(kind)?rooms:1;
  const unit=({bed:'套',rooms:'间',project:'项',wash:'套',each:'台',eachArt:'件',device:'台',screen:'套'})[kind];
  const basis={
    bed:display(rooms+' 间 × '+beds+' 床 × '+par+' 套',rooms+' rooms × '+beds+(beds===1?' bed':' beds')+' × '+par+' sets'),
    rooms:display('按 '+rooms+' 间客房核量','Scope for '+rooms+' rooms'),
    project:display(rooms+' 间客房 · 按 1 个项目核价',rooms+' rooms · 1 project'),
    wash:display(rooms+' 间 × 2 人 × 3 天',rooms+' rooms × 2 guests × 3 days'),
    screen:display('先按 1 间影音房试配','One cinema room initially'),
    device:display('先按 1 台试配','One trial unit'),
    each:display(rooms+' 间 × 每房 1 台',rooms+' rooms × 1 unit'),
    eachArt:display(rooms+' 间 × 每房 1 件',rooms+' rooms × 1 piece')
  }[kind];
  const sku=id==='projection'&&options.model==='y8'?'FP_zhengying_y8_block_iii':product||'';
  return {slug:id,unit,kind,qty:n,basis,hint:display(zh,en),productId:sku,max:sku?9999:99999};
}
export function readRoomSettings(){
  try{return roomSettings(JSON.parse(sessionStorage.getItem('jx-room-estimate-v51')||'{}'));}catch{return {...roomDefaults};}
}
export function saveRoomSettings(settings){
  try{sessionStorage.setItem('jx-room-estimate-v51',JSON.stringify(roomSettings(settings)));return true;}catch{return false;}
}
