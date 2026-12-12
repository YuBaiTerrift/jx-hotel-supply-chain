// Each stop explains the visible item and offers one relevant action.
// No supplier, city or quantity is changed simply by watching.
const chapterCopy=[
 [
  ['客房全景','Room layout','先看床位、过道和开门空间。','Check bed clearance, walkways and the door swing.','设置房型','Bed layout','layout'],
  ['床品分层','Bedding layers','核对床垫厚度、床笠尺寸和周转套数。','Check mattress depth, sheet fit and sets per bed.','算床品','Estimate','linen'],
  ['床头夜灯','Bedside lighting','看光线落点，确认开关位置与色温。','Check light spread, switch placement and colour temperature.','调灯光','Try lighting','light'],
  ['机电拆解','Building services','核对管线走向、吊顶净高与检修空间。','Allow space for ducts, plumbing and maintenance.','查机电','Supplier','mep'],
  ['整屋复核','Final room check','确认每项规格与数量，再整理询价单。','Check quantities and specifications before asking for a quote.','看清单','My list','list']
 ],
 [
  ['选择项目城市','Choose the project city','点选城市，指定本次采购的收货地。','Tap a city to choose your project destination.','选城市','Cities','city'],
  ['对接当地需求','Find a supplier','路线为示意，配送范围和运费需核实。','Routes are illustrative. Confirm coverage and freight.','找供应商','Suppliers','directory'],
  ['确认到店时间','Confirm delivery','写明到货日期、卸货条件和安装要求。','Include arrival date, unloading and installation needs.','登记需求','Enquire','request']
 ]
];
const products={
 linen:[
  ['布面','Fabric','拖动放大镜或滑动下方倍率，查看布面。','Drag the lens or adjust magnification below.'],
  ['织纹','Weave','核实面料成分、密度和洗后缩水率。','Ask about fibre content, weave density and shrinkage.'],
  ['毛巾细节','Towels','对比毛圈、包边和克重，寄样后试洗。','Compare loops, edging and weight. Wash a sample.']
 ],
 light:[
  ['聚光','Accent light','关注光斑边缘和床头的眩光。','Check the beam edge and glare near the bed.'],
  ['阅读照明','Reading light','滑动色温，观察阅读区域的明暗变化。','Adjust the colour temperature for reading.'],
  ['泛光','Wide beam','核对照明覆盖、安装间距和调光方式。','Check beam coverage, spacing and dimming.']
 ],
 smart:[
  ['迎宾模式','Welcome scene','核对插卡、开门和灯光的联动。','Check how entry and lighting work together.'],
  ['阅读模式','Reading scene','确认床头开关能独立调节阅读灯。','Check the bedside controls for reading.'],
  ['睡眠模式','Sleep scene','确认一键关灯后仍保留起夜照明。','Plan night lighting after the main lights go off.']
 ],
 kitchen:[
  ['备餐区','Preparation','预留操作台面和清洁通道。','Plan worktop space and cleaning access.'],
  ['烹饪区','Cooking','核实设备功率、电源和上水位置。','Confirm rated power, outlets and water points.'],
  ['排烟系统','Extraction','检查烟罩范围、管道走向与补风。','Check hood coverage, ducting and replacement air.']
 ],
 projection:[
  ['开机准备','Power on','核对安装位置、插座与信号接口。','Check mounting, power and signal connections.'],
  ['投影对焦','Image alignment','按投影距离核对幕布尺寸和视距。','Match screen size to throw and viewing distance.'],
  ['客房观影','Cinema setup','对比两款套装，确认遮光和音响配置。','Compare the packages, room darkness and audio.']
 ],
 robot:[
  ['取货','Pick-up','确认前台交接和配送任务的入口。','Check handoff and the dispatch point.'],
  ['乘梯','Lift access','先核对梯控接口和电梯尺寸。','Confirm lift controls and cabin size.'],
  ['走廊配送','Corridor access','核对通道净宽、坡度和门槛高度。','Review corridor width, ramps and thresholds.'],
  ['到达房门','At the room','确认取件通知和超时处理方式。','Plan guest notification and missed collection.'],
  ['返航充电','Charging','为充电桩预留插座和停靠空间。','Set aside power and docking space.']
 ]
};
export function sceneNote(chapter,index,item,en){
 let row=chapterCopy[chapter]?.[index];
 if(!row){
   const copy=products[item]||products.linen;
   row=[...(copy[index]||copy[0]),'查供应商','Supplier','supplier'];
 }
 const i=en?1:0;
 return {title:row[i],note:row[i+2],action:row[i+4],key:row[6]};
}