// 江西酒店供应链服务中心 — 核心业务数据（真实行业语境，无冗余备注）
window.JX_DATA = {
  brand: {
    name: "江西酒店供应链服务中心",
    shortName: "江西酒店供应链",
    tagline: "省内头部源头厂商严选 · 同类优推 · 本地 2 小时响应",
    phoneDisplay: "187 0705 0052",
    phoneRaw: "18707050052",
    contactPerson: "杨秘书长",
    contactRole: "采购对接 · 方案比选 · 交付跟进",
    publicUrl: "https://yubaiterrift.github.io/jx-hotel-supply-chain/",
    officialDomainText: "jxhotelsca.com/hotel"
  },

  metrics: [
    { value: 60, suffix: "+", label: "全省入库优选厂商", desc: "覆盖工程、筹开、运营主流品类" },
    { value: 17, suffix: "家", label: "重点严选头部厂商", desc: "省内同业实力靠前，一类一优推" },
    { value: 2, suffix: "小时", label: "省内服务响应圈", desc: "11 个设区市本地团队快速到场" },
    { value: 3000, suffix: "+", label: "累计服务酒店门店", desc: "涵盖连锁加盟、单体酒店与民宿" }
  ],

  pillars: [
    {
      icon: "shield",
      title: "同业实力严选",
      desc: "综合考察工厂产能、酒店实装案例与履约口碑，优先推荐省内排名前列的成熟厂商。"
    },
    {
      icon: "target",
      title: "少走弯路比价",
      desc: "成熟品类直接对接主力源头厂，特殊定制规格从 60 余家备选库按需匹配，省去盲目跑厂。"
    },
    {
      icon: "bolt",
      title: "省内 2 小时响应",
      desc: "立足南昌辐射全省 11 地市，看样、勘察、安装调试与日常维保均由本地团队跟进。"
    },
    {
      icon: "handshake",
      title: "全流程协同把关",
      desc: "客户经理协助核对清单、交期与合同条款，履约过程出现质量或工期偏差由中心出面协调。"
    }
  ],

  stages: [
    {
      id: "build",
      name: "筹建施工期",
      shortName: "筹建施工",
      badge: "25 大工程品类",
      bannerImg: "https://jxhotelsca.com/assets/jx/mobile/deco.webp",
      summary: "面向新建酒店与老店翻新，涵盖隐蔽管线、机电暖通、公区客房硬装及弱电智能化，配合工程进度协同排期。",
      featured: [
        { cat: "装饰装修总包", supplierId: "jiuxiao", supplier: "久霄装饰", img: "https://jxhotelsca.com/assets/jx/deco.jpg", tag: "主力严选" },
        { cat: "弱电智能化", supplierId: "saicheng", supplier: "赛诚智能", img: "https://jxhotelsca.com/assets/jx/smart/daxing-hilton-garden.webp", tag: "主力严选" },
        { cat: "给排水管材", supplierId: "maosu", supplier: "茂塑建材（日丰管材）", img: "https://jxhotelsca.com/assets/jx/pipes/product-cover-v2.webp", tag: "主力严选" },
        { cat: "公区及客房石材", supplierId: "hongyi", supplier: "泓一石业", img: "https://jxhotelsca.com/assets/jx/stone-hotel-v2.webp", tag: "主力严选" },
        { cat: "商用电梯与维保", supplierId: "haobo", supplier: "皓博电梯", img: "https://jxhotelsca.com/assets/jx/elevator/retrofit-projects-grid.webp", tag: "主力严选" },
        { cat: "酒店专业照明", supplierId: "xidun", supplier: "西顿照明", img: "https://jxhotelsca.com/assets/jx/light-hotel-v2.webp", tag: "主力严选" },
        { cat: "节能商用热水", supplierId: "qianfeng-water", supplier: "乾风暖通", img: "https://jxhotelsca.com/assets/jx/energy-hot-water-v2.webp", tag: "主力严选" },
        { cat: "阻燃护墙板材", supplierId: "hongjing", supplier: "宏晶建材", img: "https://jxhotelsca.com/assets/jx/wallpanel-v1.webp", tag: "主力严选" },
        { cat: "中央暖通空调", supplierId: "qianfeng-hvac", supplier: "乾风暖通", img: "https://jxhotelsca.com/assets/jx/hvac-hotel-v2.webp", tag: "主力严选" },
        { cat: "安防监控系统", supplierId: "saicheng-cctv", supplier: "赛诚智能", img: "https://jxhotelsca.com/assets/jx/cctv.jpg", tag: "主力严选" },
        { cat: "机电安装工程", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/mobile/mep.webp", tag: "按需匹配" },
        { cat: "玻璃与不锈钢", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/glass.jpg", tag: "按需匹配" },
        { cat: "消防改造与报验", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/fire.jpg", tag: "按需匹配" },
        { cat: "酒店卫浴洁具", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/bath.jpg", tag: "按需匹配" }
      ],
      moreCategories: [
        "酒店空间设计", "大板瓷砖与岩板", "墙布与艺术涂料", "静音木地板与地毯",
        "隔音门窗与木门", "卫浴及屋面防水", "保温管网系统", "楼体发光字与导视牌",
        "庭院园林景观", "汤泉水疗康乐设备", "商用洗衣房成套设备"
      ]
    },
    {
      id: "open",
      name: "开业筹备期",
      shortName: "开业筹备",
      badge: "20 大筹开品类",
      bannerImg: "https://jxhotelsca.com/assets/jx/mobile/linen.webp",
      summary: "围绕硬装收尾后的物资进场与系统联调，集中配齐床品布草、商用后厨、PMS 系统、视听大屏及客房家具。",
      featured: [
        { cat: "客房床品与巾类", supplierId: "jinhudie", supplier: "巾蝴蝶布草", img: "https://jxhotelsca.com/assets/jx/linen/bedding-suite.webp", tag: "主力严选" },
        { cat: "商用厨房设备", supplierId: "weimengda", supplier: "威猛达厨具", img: "https://jxhotelsca.com/assets/jx/kitchen/cover-commercial-kitchen.webp", tag: "主力严选" },
        { cat: "酒店管理系统", supplierId: "lvyun", supplier: "绿云科技 PMS", img: "https://jxhotelsca.com/assets/jx/pms/smart-front-desk.webp", tag: "主力严选" },
        { cat: "送物服务机器人", supplierId: "zhiling", supplier: "智领未来", img: "https://jxhotelsca.com/assets/jx/robot/yunji-gege-hotel-lobby-v1.webp", tag: "主力严选" },
        { cat: "商用智能电视", supplierId: "skyworth", supplier: "创维商用显示", img: "https://jxhotelsca.com/assets/jx/smart-tv-hotel-v2.webp", tag: "品牌直供" },
        { cat: "客房巨幕投影", supplierId: "zhengying", supplier: "携程臻影", img: "https://jxhotelsca.com/assets/jx/projection-zhengying-ctrip-v2.webp", tag: "明码专案" },
        { cat: "固装与活动家具", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/furniture.jpg", tag: "按需匹配" },
        { cat: "商用护脊床垫", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/mattress.jpg", tag: "按需匹配" },
        { cat: "自助早餐厅器皿", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/tableware-hotel-v2.webp", tag: "按需匹配" },
        { cat: "联网智能门锁", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/smart-lock-hotel-v2.webp", tag: "按需匹配" },
        { cat: "高遮光窗帘软装", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/curtain.jpg", tag: "按需匹配" },
        { cat: "客房与走廊挂画", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/art.jpg", tag: "按需匹配" }
      ],
      moreCategories: [
        "大堂及宴会厅家具", "会议室音响大屏", "客房电水壶与吹风机", "前台收银与办公电脑",
        "商用跑步机健身器材", "雨伞架与行李车", "前厅客房定制工装", "房卡套与宣传印刷品"
      ]
    },
    {
      id: "operate",
      name: "日常运营期",
      shortName: "日常运营",
      badge: "13 大高频品类",
      bannerImg: "https://jxhotelsca.com/assets/jx/wash-stage-mobile-v1.webp",
      summary: "满足开业后高频消耗补货、布草收发洗涤、客房空气治理与设施焕新，稳定单房运营成本与住客体验。",
      featured: [
        { cat: "客房洗护用品", supplierId: "xuelingfei", supplier: "雪玲妃洗护", img: "https://jxhotelsca.com/assets/jx/wash.jpg", tag: "主力严选" },
        { cat: "布草洗涤与租赁", supplierId: "youlike", supplier: "优利柯洗涤", img: "https://jxhotelsca.com/assets/jx/laundry/factory-fleet.webp", tag: "主力严选" },
        { cat: "客房空气净化", supplierId: "bohuer", supplier: "博护尔净化", img: "https://jxhotelsca.com/assets/jx/air-purifier-hotel-v2.webp", tag: "主力严选" },
        { cat: "易耗品与空间香氛", supplierId: "xilixili", supplier: "洗哩洗哩用品", img: "https://jxhotelsca.com/assets/jx/amenities-bathroom-v2.webp", tag: "稳定直供" },
        { cat: "清洁设备与药剂", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/wash-stage-mobile-v1.webp", tag: "按需匹配" },
        { cat: "早餐食材冷链配送", supplierId: null, supplier: "优选库定向匹配", img: "https://jxhotelsca.com/assets/jx/kitchen.jpg", tag: "按需匹配" }
      ],
      moreCategories: [
        "客房茶包与挂耳咖啡", "迷你吧饮品零食", "定期虫控消杀服务",
        "大堂绿植鲜花养护", "大堂新风扩香设备", "日常工程维修五金", "餐厨垃圾合规清运"
      ]
    }
  ],

  suppliers: [
    {
      id: "jiuxiao",
      initial: "久",
      name: "久霄装饰",
      category: "装饰装修总包",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/deco.jpg",
      badges: ["省内实力厂商", "酒店工装专精", "本地驻场"],
      summary: "专注中高端连锁与精品单体酒店公区、客房深化施工，熟悉酒店隔音、防水与快速工期管控标准。",
      scope: ["大堂与早餐厅精装施工", "标准客房样板间先行打样", "老旧酒店局部停业翻新改造"],
      hotelTypes: "商务连锁、中端精品酒店、老店焕新工程",
      servicePromise: "南昌及周边快速勘察量房，按施工节点透明核算工程量。"
    },
    {
      id: "saicheng",
      initial: "赛",
      name: "赛诚智能",
      category: "弱电智能化 · 安防监控",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/smart/daxing-hilton-garden.webp",
      badges: ["希尔顿花园等案例", "客控全套集成", "2小时响应"],
      summary: "深耕酒店弱电综合布线、全屋智能客控（RCU）、无线 Wi-Fi 漫游覆盖及高清安防监控系统集成。",
      scope: ["客房智能灯光窗帘语音客控", "酒店万兆主干网与无缝 Wi-Fi", "公区无死角安防监控与机房建设"],
      hotelTypes: "中高星级酒店、连锁品牌酒店、智慧民宿",
      servicePromise: "提供从弱电图纸深化、隐蔽预埋指导到开业联调的全周期驻场支持。"
    },
    {
      id: "maosu",
      initial: "茂",
      name: "茂塑建材",
      category: "日丰管材 · 酒店给排水",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/pipes/product-cover-v2.webp",
      badges: ["品牌源头直批", "现货仓储充足", "打压质保"],
      summary: "立足江西大型管材仓储基地，直供日丰等国标级酒店冷热水 PPR 管、静音排水管及消防穿线管件。",
      scope: ["酒店客房冷热水循环主干管网", "同层静音排水管材与配件", "强弱电阻燃穿线管一站配齐"],
      hotelTypes: "新建单体酒店、连锁加盟店、大型宾馆改造",
      servicePromise: "仓库常备全规格现货，支持工地分批急配补货，杜绝暗装管材渗漏返工。"
    },
    {
      id: "hongyi",
      initial: "泓",
      name: "泓一石业",
      category: "大堂石材 · 卫浴台面",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/stone-hotel-v2.webp",
      badges: ["源头荒料加工", "红外线精裁", "成品包安装"],
      summary: "自有石材深加工产线，承接酒店大堂背景墙、电梯门套、前台接待台及客房洗漱台面批量定制与铺贴。",
      scope: ["大堂地面水刀拼花与背景大板", "客房双盆/单盆洗漱台批量定制", "电梯门套与窗台石标准化加工"],
      hotelTypes: "中高端商务酒店、度假酒店、康养中心",
      servicePromise: "工厂预排版编号出厂，减少工地现场切割粉尘与损耗。"
    },
    {
      id: "haobo",
      initial: "皓",
      name: "皓博电梯",
      category: "商用电梯销售 · 维保",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/elevator/retrofit-projects-grid.webp",
      badges: ["梯控无缝对接", "旧楼加装改造", "特种维保资质"],
      summary: "提供酒店客梯、货梯选型安装及老旧物业电梯轿厢焕新服务，原生支持刷卡梯控与送物机器人协议对接。",
      scope: ["酒店静音高速乘客电梯与杂物梯", "机器人自动乘梯协议联调", "年度特种设备定检与应急维保"],
      hotelTypes: "独栋酒店、综合体酒店、存量翻新物业",
      servicePromise: "全省多网点持证维保技师驻守，全天候故障应急响应。"
    },
    {
      id: "xidun",
      initial: "西",
      name: "西顿照明",
      category: "酒店专业光学照明",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/light-hotel-v2.webp",
      badges: ["高显指防眩光", "高星酒店同款", "深化配光方案"],
      summary: "针对酒店大堂、走廊、客房睡眠区与洗漱区提供高显色防眩射灯、磁吸轨道灯及智能调光驱动方案。",
      scope: ["客房 2700K-3500K 舒适防眩射灯", "走廊洗墙灯与隐藏式线性灯带", "大堂及宴会厅场景调光系统"],
      hotelTypes: "艺术设计酒店、中高端连锁、精品民宿",
      servicePromise: "免费配合室内设计图输出照度计算与灯具点位配光清单。"
    },
    {
      id: "qianfeng-water",
      initial: "乾",
      name: "江西乾风暖通",
      category: "空气能热水 · 中央空调",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/energy-hot-water-v2.webp",
      badges: ["3秒即热回水", "一级能效降耗", "暖通机电双资质"],
      summary: "专注江西本地酒店中央空调（氟机/水机/风管机）与空气能恒温热水工程，按满房峰值用水量精准选型。",
      scope: ["空气能热泵机组与不锈钢保温水箱", "客房即开即热变频恒压回水系统", "多联机及新风排风系统安装"],
      hotelTypes: "经济型百元店、中高端商务酒店、温泉民宿",
      servicePromise: "实地核算配电容量与屋面承重，提供初装成本与五年电费综合测算对比。"
    },
    {
      id: "hongjing",
      initial: "宏",
      name: "宏晶建材",
      category: "阻燃木饰面 · 碳晶护墙板",
      stage: "build",
      img: "https://jxhotelsca.com/assets/jx/wallpanel-v1.webp",
      badges: ["消防阻燃达标", "ENF级低醛环保", "干法快装省工期"],
      summary: "源头工厂直供酒店走廊防撞板、竹木纤维护墙板与高定木饰面，模块化锁扣上墙，大幅缩短装修散味周期。",
      scope: ["客房背景墙与全屋木饰面快装板", "公区走廊耐刮擦阻燃防撞墙板", "同色系隐形门及收口线条配套"],
      hotelTypes: "快翻新酒店、连锁标准店、新建商务酒店",
      servicePromise: "支持按连锁品牌色卡定制压纹，工厂直发工地，有效压缩墙面施工周期。"
    },
    {
      id: "jinhudie",
      initial: "巾",
      name: "巾蝴蝶",
      category: "酒店布草 · 床品与巾类",
      stage: "open",
      img: "https://jxhotelsca.com/assets/jx/linen/bedding-suite.webp",
      badges: ["近20年织造经验", "中国布草30强", "耐工业水洗"],
      summary: "江苏巾坤纺织旗下酒店专业品牌，主营 60S-80S 全棉贡缎床品、高克重螺旋浴巾地巾及柔软羽丝绒芯类。",
      scope: ["60S/80S 全棉床单、被套、枕套定制", "高吸水性五洲边浴巾、面巾、地巾与浴袍", "抗菌被芯、高低枕芯及防水保护垫"],
      hotelTypes: "连锁品牌酒店、高星级酒店、温泉康养度假村",
      servicePromise: "支持免费寄送面料小样与酒店专属 Logo 刺绣打样，耐氯漂耐洗涤。"
    },
    {
      id: "weimengda",
      initial: "威",
      name: "威猛达",
      category: "商用厨房成套设备",
      stage: "open",
      img: "https://jxhotelsca.com/assets/jx/kitchen/cover-commercial-kitchen.webp",
      badges: ["后厨动线深化", "商用不锈钢定制", "油烟净化达标"],
      summary: "面向酒店自助早餐厅、明档面点间与宴会中厨，提供商用电磁/燃气灶具、四门冷柜、洗碗机及排烟工程。",
      scope: ["自助早餐保温餐台与明档煮面煎烤台", "商用冷链冰柜、制冰机与消毒洗消间", "高效静音油烟净化与新风补风工程"],
      hotelTypes: "含早商务酒店、全服务餐饮酒店、企事业接待中心",
      servicePromise: "结合消防与卫生动线要求出具厨房平面布局图及水电预留点位图。"
    },
    {
      id: "lvyun",
      initial: "绿",
      name: "绿云科技",
      category: "酒店 PMS 数字化管理系统",
      stage: "open",
      img: "https://jxhotelsca.com/assets/jx/pms/smart-front-desk.webp",
      badges: ["OTA直连控房", "门锁梯控打通", "云端财务报表"],
      summary: "国内成熟云 PMS 服务商，实现携程、美团等主流 OTA 房价库存实时直连，无缝对接公安旅业、门锁与电子发票。",
      scope: ["云端前台接待、房态房价直连系统", "自助入住机、微信订房小程序与会员储值", "多店集团化夜审与营收日清报表"],
      hotelTypes: "单体精品酒店、区域连锁酒管、大型度假村",
      servicePromise: "开业前提供前台收银及客房部实操培训，7×24 小时在线技术值守。"
    },
    {
      id: "zhiling",
      initial: "智",
      name: "智领未来",
      category: "客房配送服务机器人",
      stage: "open",
      img: "https://jxhotelsca.com/assets/jx/robot/yunji-gege-hotel-lobby-v1.webp",
      badges: ["可租可买灵活", "自主乘梯避障", "外卖夜班减负"],
      summary: "部署成熟商用酒店送物机器人，自动拨打客房电话通知取物，解决夜间外卖上楼安全隐患并减轻前台跑腿压力。",
      scope: ["双仓密封客房外卖与易耗品自动送达", "主流品牌电梯梯控硬件无损加装", "按月租赁或整机买断双模式可选"],
      hotelTypes: "80间房以上商务酒店、智慧酒店、连锁门店",
      servicePromise: "工程师现场建图联调梯控，运行期间远程监控与省内备机保障。"
    },
    {
      id: "zhengying",
      initial: "臻",
      name: "携程臻影",
      category: "酒店商用巨幕投影",
      stage: "open",
      img: "https://jxhotelsca.com/assets/jx/projection-zhengying-ctrip-v2.webp",
      badges: ["全封闭防尘光机", "正版院线片源", "含幕布支架安装"],
      summary: "专为酒店影音房研发的全封闭光机商用投影方案，自动对焦避障，整套包干含抗光幕布、吊架与上门安装。",
      scope: ["臻影 Y5-lite 实用影音房整套方案", "臻影 Y8-BLOCK III 高亮自适应升级款", "酒店专属定制桌面与扫码防窥投屏"],
      hotelTypes: "电竞影音酒店、年轻化商务酒店、老店溢价房型改造",
      servicePromise: "支持先装 1 间样板房实测画质与音效，满意后再批量排期安装。"
    },
    {
      id: "xuelingfei",
      initial: "雪",
      name: "雪玲妃",
      category: "客房洗护 · 山茶花系列",
      stage: "operate",
      img: "https://jxhotelsca.com/assets/jx/wash.jpg",
      badges: ["江西本土知名美妆", "壁挂大瓶降本", "温和植萃留香"],
      summary: "源自江西本土实力个人护理品牌，针对酒店场景推出山茶花植萃洗发水、沐浴露与护发素，兼顾住客体验与控本。",
      scope: ["客房防盗壁挂式大瓶装洗沐护三件套", "精品小瓶装及定制酒店专属标贴", "公区洗手液与补充桶装直供"],
      hotelTypes: "精品连锁酒店、舒适型商务酒店、特色民宿",
      servicePromise: "妆字号合规备案齐全，省内工厂直发，日常补货周期短、起订灵活。"
    },
    {
      id: "youlike",
      initial: "优",
      name: "优利柯洗涤",
      category: "酒店布草洗涤 · 芯片租赁",
      stage: "operate",
      img: "https://jxhotelsca.com/assets/jx/laundry/factory-fleet.webp",
      badges: ["隧道龙自动化洗消", "RFID芯片清点", "自有车队准点收发"],
      summary: "标准化大型现代洗涤工厂，采用软水隧道仓高温主洗与杀菌烘干，支持纯洗涤外包及带芯片布草以租代买。",
      scope: ["酒店床品与巾类每日定时收发洗涤", "RFID 芯片布草免人工清点租赁服务", "pH 值中和监测与破损返洗品控"],
      hotelTypes: "南昌及周边大中型商务酒店、连锁门店",
      servicePromise: "自有物流车队旺季保供不断档，洁净度与白度按批次留样抽检。"
    },
    {
      id: "bohuer",
      initial: "博",
      name: "博护尔",
      category: "商用空气净化 · 森林氧吧房",
      stage: "operate",
      img: "https://jxhotelsca.com/assets/jx/air-purifier-hotel-v2.webp",
      badges: ["除烟味除甲醛", "静音睡眠运行", "特色氧吧房升级"],
      summary: "专注酒店无烟房净味、新装修客房除醛及高负氧离子康养房打造，帮助存量客房低成本升级健康溢价房型。",
      scope: ["商用大风量除醛除二手烟空气净化器", "负氧离子健康睡眠房整体配套", "滤网耗材定期更换与空气质量检测"],
      hotelTypes: "新开业急除味酒店、高端商务房、康养主题房",
      servicePromise: "提供样机进房实测除味效果，合作模式支持设备直采或项目分成。"
    },
    {
      id: "xilixili",
      initial: "洗",
      name: "洗哩洗哩用品",
      category: "客房一次性用品 · 香氛小电器",
      stage: "operate",
      img: "https://jxhotelsca.com/assets/jx/amenities-bathroom-v2.webp",
      badges: ["环保可降解材质", "全套印刷定制", "一件代发补货"],
      summary: "集成供应酒店六小件易耗品、轻奢托盘收纳盒、大堂香氛精油及吹风机电水壶，方便门店日常集中补货。",
      scope: ["软毛牙具、木梳、剃须刀及环保纸盒定制", "客房皮质/亚克力洗漱托盘与纸巾盒", "白茶/蓝风铃大堂香氛机与补充液"],
      hotelTypes: "单体酒店、连锁加盟店、民宿客栈",
      servicePromise: "常备通用款现货当天发车，定制专版免费设计排版并代管安全库存。"
    }
  ],

  mallProducts: [
    {
      id: "zy-y5",
      title: "臻影 Y5-lite 商用影音房整套方案",
      category: "影音智能",
      supplier: "携程臻影",
      img: "https://jxhotelsca.com/assets/jx/projector-y5-device-v3.webp",
      priceType: "public",
      priceText: "¥1,980",
      unit: "/ 套（含装）",
      specs: "原生 1080P · 全封闭防尘光机 · 自动对焦与六向梯形校正 · 含幕布、吊架与上门安装",
      highlights: ["明码直采价", "对公专票", "可先装样板房"]
    },
    {
      id: "zy-y8",
      title: "臻影 Y8-BLOCK III 旗舰自适应套装",
      category: "影音智能",
      supplier: "携程臻影",
      img: "https://jxhotelsca.com/assets/jx/projector-y8-device-v3.webp",
      priceType: "public",
      priceText: "¥2,180",
      unit: "/ 套（含装）",
      specs: "1.3:1 黄金投射比 · 自动避障与幕布自适应对齐 · 双 5W 立体声腔 · 含幕布、吊架与安装",
      highlights: ["明码直采价", "高溢价房型优选", "整店质保跟进"]
    },
    {
      id: "xlf-wash",
      title: "雪玲妃山茶花酒店洗护系列",
      category: "布草洗护",
      supplier: "雪玲妃 · 源头厂",
      img: "https://jxhotelsca.com/assets/jx/wash.jpg",
      priceType: "quote",
      priceText: "按规格阶梯报价",
      unit: "",
      specs: "洗发水 / 沐浴露 / 护发素 / 洗手液 · 支持 300ml-500ml 防盗壁挂装与补充大桶装",
      highlights: ["免费寄送样品", "省内极速补货", "妆字号备案齐全"]
    },
    {
      id: "jhd-linen",
      title: "60S / 80S 贡缎全棉酒店床品套件",
      category: "布草洗护",
      supplier: "巾蝴蝶 · 源头厂",
      img: "https://jxhotelsca.com/assets/jx/linen.jpg",
      priceType: "quote",
      priceText: "按床型支数报价",
      unit: "",
      specs: "床单 / 被套 / 枕套 / 高克重螺旋巾类 · 耐工业高温氯漂洗涤，支持门店专属绣标",
      highlights: ["免费寄布样", "定制尺寸纹样", "大厂稳定交期"]
    },
    {
      id: "wmd-kitchen",
      title: "酒店早餐厅及商用后厨成套设备",
      category: "机电厨房",
      supplier: "威猛达厨具",
      img: "https://jxhotelsca.com/assets/jx/kitchen.jpg",
      priceType: "quote",
      priceText: "按后厨图纸核算",
      unit: "",
      specs: "商用电磁灶 / 保温自助餐台 / 四门冷柜 / 高效静音排烟净化，含深化排布与安装维保",
      highlights: ["免费深化动线图", "国标加厚不锈钢", "本地上门维保"]
    },
    {
      id: "qf-water",
      title: "空气能恒温节能热水系统",
      category: "机电厨房",
      supplier: "江西乾风暖通",
      img: "https://jxhotelsca.com/assets/jx/energy-hot-water-v2.webp",
      priceType: "quote",
      priceText: "按客房数核算方案",
      unit: "",
      specs: "商用低温空气能热泵 + 承压保温水箱 + 变频恒压回水，满房高峰期 3 秒出热水",
      highlights: ["免费上门勘察", "显著降低吨水电费", "全套交钥匙工程"]
    },
    {
      id: "zl-robot",
      title: "梯控联动客房送物机器人",
      category: "影音智能",
      supplier: "智领未来",
      img: "https://jxhotelsca.com/assets/jx/robot/yunji-gege-hotel-lobby-v1.webp",
      priceType: "quote",
      priceText: "支持月租 / 买断",
      unit: "",
      specs: "双密封舱卫生防尘 · 自动乘梯拨打分机 · 自主回充避障，含现场建图与梯控改装",
      highlights: ["租买灵活选择", "减轻夜班人力", "驻场建图调试"]
    },
    {
      id: "hj-wall",
      title: "酒店阻燃竹木纤维护墙板与木饰面",
      category: "机电厨房",
      supplier: "宏晶建材",
      img: "https://jxhotelsca.com/assets/jx/wallpanel-v1.webp",
      priceType: "quote",
      priceText: "按平方集采直供",
      unit: "",
      specs: "防火阻燃达标 · ENF 级环保无异味 · 锁扣式毛坯直装，适配客房背景墙与公区走廊",
      highlights: ["免费寄色卡样块", "工期缩短约40%", "翻新即装即住"]
    }
  ],

  steps: [
    {
      num: "01",
      title: "提交采购范围",
      desc: "勾选所需品类、客房规模与计划进场时间，客户经理半日内电话响应并协助梳理技术规格。"
    },
    {
      num: "02",
      title: "精准匹配源头厂",
      desc: "成熟品类直连省内主力严选厂商，非标或细分品类从 60 余家备选库定向调取合适厂家。"
    },
    {
      num: "03",
      title: "寄样勘察与比价",
      desc: "安排实物寄样、样板房试装或工程师上门量房，横向对比材质工艺、含税总价与维保年限。"
    },
    {
      num: "04",
      title: "签约履约与售后",
      desc: "支持对公结算开票，按节点跟进排产发货与现场验收；使用期间售后响应由中心协同督办。"
    }
  ],

  clientBrands: [
    { name: "全季酒店", img: "https://jxhotelsca.com/assets/jx/hb5.jpg" },
    { name: "亚朵酒店", img: "https://jxhotelsca.com/assets/jx/hb8.jpg" },
    { name: "维也纳酒店", img: "https://jxhotelsca.com/assets/jx/hb3.jpg" },
    { name: "麗枫酒店", img: "https://jxhotelsca.com/assets/jx/hb7.jpg" },
    { name: "汉庭酒店", img: "https://jxhotelsca.com/assets/jx/hb2.jpg" },
    { name: "如家酒店", img: "https://jxhotelsca.com/assets/jx/hb6.jpg" },
    { name: "锦江之星", img: "https://jxhotelsca.com/assets/jx/hb1.jpg" },
    { name: "格林豪泰", img: "https://jxhotelsca.com/assets/jx/hb4.jpg" },
    { name: "尚客优酒店", img: "https://jxhotelsca.com/assets/jx/hb10.jpg" },
    { name: "城市便捷", img: "https://jxhotelsca.com/assets/jx/hb11.jpg" },
    { name: "7天酒店", img: "https://jxhotelsca.com/assets/jx/hb9.jpg" }
  ],

  quickFormTags: [
    "装饰装修", "阻燃护墙板", "中央空调", "节能热水", "日丰管材", "弱电客控",
    "商用电梯", "大堂石材", "专业照明", "消防工程", "卫浴洁具", "隔音木门",
    "酒店布草", "客房床垫", "固装家具", "商用厨具", "智能电视", "巨幕投影",
    "PMS系统", "送物机器人", "智能门锁", "客房洗护", "布草洗涤", "一次性易耗品"
  ],

  cities: [
    "南昌市", "赣州市", "九江市", "上饶市", "宜春市", "吉安市",
    "抚州市", "景德镇市", "萍乡市", "新余市", "鹰潭市", "周边省份"
  ],

  ecosystemTabs: [
    {
      id: "coop",
      label: "物业转让与合作",
      title: "江西酒店物业流转 · 转租 · 合作撮合",
      desc: "面向省内存量酒店业主与投资人，提供在营酒店整体转让、独栋物业招租及老店联合翻新信息核验对接，核心财务数据与业主联系方式严格实行意向核实后定向开放。",
      cards: [
        { badge: "存量盘活", title: "在营门店低调转让", detail: "不公开具体店名与门牌号，避免影响在住客源与员工稳定；核实接盘方资金与酒店从业背景后一对一引荐。" },
        { badge: "优质物业", title: "适改酒店独栋物业招租", detail: "重点筛选南昌、赣州、九江、上饶等交通枢纽及景区周边 3000-8000㎡ 物业，提前初筛消防双疏散与产权合规性。" },
        { badge: "翻新升级", title: "老旧酒店低成本焕新方案", detail: "结合供应链源头建材、暖通与软装集采优势，协助投资人测算单房翻新回本周期，把控改造成本。" }
      ],
      ctaText: "登记物业转让或寻店意向",
      presetNote: "【经营合作咨询】希望了解或登记酒店转让/物业招租/翻新合作信息"
    },
    {
      id: "talent",
      label: "店长与人才对接",
      title: "酒店职业经理人 · 核心岗位精准寻访",
      desc: "连接江西本地经验丰富的驻店总经理、工程筹建总监与一线部门主管，求职履历与招聘门店双向核实，电话号码加密保护，杜绝无关骚扰。",
      cards: [
        { badge: "核心高管", title: "筹开店长 / 驻店总经理", detail: "匹配具备连锁品牌或高营收单体店实操经验的店长，覆盖前期筹开建制、OTA 运营调价与团队带教。" },
        { badge: "技术骨干", title: "酒店工程总监 / 万能工", detail: "熟悉暖通空调、高低压配电、弱电客控及给排水日常维保，保障酒店设备稳定运行、降低外修开支。" },
        { badge: "部门主管", title: "前厅经理 / 客房领班 / 厨师长", detail: "针对新店开业集中招人与日常岗位补缺，定向推荐省内同城稳定从业人员。" }
      ],
      ctaText: "发布岗位需求或自荐登记",
      presetNote: "【酒店人才对接】需要招聘酒店店长/核心岗位（或职业经理人求职登记）"
    },
    {
      id: "vendor",
      label: "源头厂商入驻",
      title: "优秀源头厂商入驻 · 空缺品类开放席位",
      desc: "中心坚持每个细分品类优先深度合作 1 家省内综合实力靠前的头部厂商。目前卫浴洁具、客房家具、商用床垫、静音门窗、消防工程等 20 余个细分席位开放审核中。",
      cards: [
        { badge: "准入标准", title: "工厂实勘与酒店案例核验", detail: "需具备自有生产基地或省级总代仓储实力，提供至少 5 家江西本地真实酒店交付案例与售后响应承诺。" },
        { badge: "席位保护", title: "同类优推与客户报备留痕", detail: "入驻后享有品类排他重点推荐、官方实地探厂专访背书及会员间项目信息互通共享机制。" },
        { badge: "急招空缺", title: "当前优先开放审核品类", detail: "商用床垫、固装家具、卫浴洁具、联网门锁、静音木门、客房地毯、消防工程、景观亮化等。" }
      ],
      ctaText: "申请源头厂商入驻审核",
      presetNote: "【供应商入驻申请】希望申请空缺品类严选厂商席位审核"
    }
  ]
};
