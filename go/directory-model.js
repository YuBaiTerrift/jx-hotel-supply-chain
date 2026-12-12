// Pure filters shared by server rendering and client history navigation.
const fold = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[\s，、,·\-_.\/]+/g,'');
const keywords={
  linen:'酒店布草 床上用品 床品 床单 被套 四件套 枕头 毛巾 浴巾 巾类 linen towel bedding bucao jhd',
  energy:'暖通 中央空调 新风 空气能 热水器 热泵 HVAC heat pump cooling',
  kitchen:'厨房 后厨 厨具 炊具 排烟 灶具 设备 kitchen cooking',
  deco:'客房装修 设计 施工 fit-out interior renovation',
  laundry:'洗涤 布草洗涤 洗衣 布草租赁 布草清洗 laundry towel rental',
  smart:'门锁 智能门锁 网络 客控 RCU 安防 监控 弱电 门禁 smart lock wifi',
  robot:'机器人 配送 送物 跑腿 送餐 智能设备 云迹 delivery robot',
  tv:'电视机 智能电视 智慧屏 TV television', light:'灯光 照明 灯具 lighting',
  glass:'玻璃 淋浴房 隔断 glass shower', projection:'影音 投影 影院 电影房 臻影 投影仪 Y5 Y8 projector',
  wash:'沐浴露 洗发水 洗发液 洗浴 洗护 日化用品 shampoo amenities toiletries',
  pms:'酒店系统 房态 管理系统 收银 PMS software', health:'空气净化器 滤芯 除味 air purifier',
  pipes:'管材 管道 给排水 阀门 水管 piping', mep:'水电 暖通 给排水 安装 机电工程 MEP',
  art:'装饰画 艺术品 挂画 画框 painting artwork', wallpanel:'护墙板 木饰面 panel cladding',
  stone:'岩板 石材 大理石 台面 stone marble', elevator:'电梯 维修 维保 货梯 扶梯 elevator lift'
};
export function directoryIndex(data){
  const pool=[...data.suppliers,...data.supplementalSuppliers];
  return pool.map(s=>{
    const tags=data.categories.filter(c=>s.categorySlugs.includes(c.slug));
    return {...s,search:[s.name,s.company?.zh,s.company?.en,s.brand?.en,s.category?.zh,s.category?.en,
      ...tags.flatMap(c=>[c.name,c.en,c.keywords,c.slug]),...(s.products?.zh||[]),...(s.products?.en||[]),
      ...String(keywords[s.id]||'').split(' '),keywords[s.id]].filter(Boolean).map(fold)};
  });
}
export function readFilters(params,data){
  const stage=params.get('stage'),category=params.get('category'),city=params.get('projectCity');
  return {
    q:String(params.get('q')||'').trim().slice(0,100),
    stage:['fit','open','run'].includes(stage)?stage:'all',
    category:data.categories.find(c=>c.slug===category||c.name===category)?.slug||'',
    city:data.cities.find(c=>c.zh===city)?.zh||''
  };
}
export function filterSuppliers(index,filters){
  const terms=filters.q.split(/[\s，、,]+/).map(fold).filter(Boolean);
  return index.filter(s=>
    (filters.stage==='all'||s.stages.includes(filters.stage))&&
    (!filters.category||s.categorySlugs.includes(filters.category))&&
    terms.every(term=>s.search.some(text=>text.includes(term)))
  );
}
export function enquiryLink(data,filters,supplier){
  const selected=data.categories.find(c=>c.slug===filters.category&&(!supplier||supplier.categorySlugs.includes(c.slug)));
  const category=selected?.name||supplier?.categoryName;
  const params=new URLSearchParams({view:'request'});
  if(category)params.set('category',category);
  if(supplier)params.set('vendor',supplier.id);
  if(filters.city)params.set('projectCity',filters.city);
  return '/hotel?'+params.toString()+'#lead';
}
