import {roomSettings,estimatePart,projectUnits,readRoomSettings,saveRoomSettings} from './room-planning.js?v=51';

export function setupRoom(api){
  const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
  const host=$('room51'),root=$('main'),quantity=$('roomQuantity'),count=$('roomNumber'),par=$('roomPar'),hint=$('roomHint');
  const add=host.querySelector('[data-act="add"]'),secondary=host.querySelector('[data-act="secondary"]');
  const query=new URL(location.href).searchParams;
  const initial=readRoomSettings(),settings=roomSettings({...initial,...Object.fromEntries(['rooms','beds','par'].filter(k=>query.has(k)).map(k=>[k,query.get(k)]))});
  const edits=new Map(),confirmed=new Map();
  const change=(node,s)=>{if(node.textContent!==s)node.textContent=s;};
  const bi=(z,e)=>api.en()?e:z;
  const buttons=all('.room-bed button'),products=all('#roomModels button');
  const selected=()=>api.id();
  const mode=()=>api.chapter();
  let sku=query.get('model')==='y8'?'y8':'y5',busy=false,sceneType='pending',labels=true,lastKey='',lastUnit='',lastMode=-1;
  const camera={top:false,night:false,focus:false};
  count.value=String(settings.rooms);par.value=String(settings.par);
  const calc=(en=api.en())=>estimatePart(selected(),settings,{en,model:sku});
  const identity=line=>line.productId||line.slug;
  const validRooms=()=>count.validity.valid&&count.value!=='';
  let presetQty=Number(query.get('qty'));
  if(mode()!==1){
    const row=calc();
    if(row&&Number.isInteger(presetQty)&&presetQty>0&&presetQty<=row.max)edits.set(identity(row),String(presetQty));
  }
  function updateHint(){
    change(hint,mode()===0?(sceneType==='tour'?bi('轻量视图 · 点标注或下方部件进行选配。','Lite view · Tap a label or choose an item below.'):
      bi('左右拖动旋转，点标注选品。模型仅供选型参考。','Drag to rotate. Select a label to plan. Illustrative model.')):
      mode()===1?bi('选择项目所在城市，登记需求时自动带入。','Choose the project city for your enquiry.'):
      bi('调节参数预览效果，点击“回到客房”继续选配。','Adjust the preview. Use “Room view” to return to the suite.'));
  }
  function updateCamera(patch){
    Object.assign(camera,patch);if(typeof patch.labels==='boolean')labels=patch.labels;
    for(const b of all('#roomViews [data-view]')){
      const type=b.dataset.view;
      if(type==='reset')continue;
      b.setAttribute('aria-pressed',String(type==='top'?camera.top:type==='evening'?camera.night:type==='focus'?camera.focus:type==='labels'?labels:api.frame()>=614&&api.frame()<945));
    }
  }
  function issue(text){
    $('roomWarning').hidden=!text;change($('roomWarning'),text||'');
  }
  function valid(row){
    const bad=!validRooms(),invalid=quantity.value===''||!Number.isInteger(quantity.valueAsNumber)||quantity.valueAsNumber<1||quantity.valueAsNumber>row.max;
    count.setAttribute('aria-invalid',String(bad));quantity.setAttribute('aria-invalid',String(invalid));
    add.disabled=busy||bad||invalid;
    issue(bad?bi('请输入 1 至 2000 间客房。','Enter 1 to 2,000 rooms.'):invalid?bi('请输入 1 至 '+row.max+' 的整数，可分批加入。','Enter a whole number between 1 and '+row.max+'.'):'');
    return !bad&&!invalid;
  }
  function note(row,en){
    const id=selected(),settingsLine=(en?'Room plan · ':'客房选配 · ')+(row.kind==='bed'?row.basis:
      settings.rooms+(en?' rooms':' 间')+' · '+(settings.beds===2?(en?'Twin':'双床'):(en?'Double':'大床')));
    const chosen=api.partLabel(id,en);
    let spec='';
    if(api.detail(id)&&['light','smart','projection'].includes(id)){
      const [_,zh,english,format]=api.detail(id);
      spec=' · '+(en?english:zh)+' '+format(api.level(id));
    }
    if(id==='projection')spec+=' · '+(sku==='y5'?'Y5-lite':'Y8-BLOCK III');
    if(id==='wash')spec+=' · '+row.basis;
    const item=(en?'Selected for enquiry':'意向配置')+' · '+chosen+spec;
    return settingsLine+'\n'+item+'\n'+row.hint;
  }
  function values(){
    const row=calc();
    if(!row)return null;
    return {...row,qty:quantity.valueAsNumber,notes:{zh:note(calc(false),false),en:note(calc(true),true)}};
  }
  function selectAction(){
    const entries=api.rows();
    change($('roomCount'),String(entries.length));
    if(mode()===1)return;
    const row=values();if(!row)return;
    const existing=entries.find(r=>row.productId?r.productId===row.productId:r.categorySlug===row.slug&&!r.productId);
    const same=existing&&existing.qty===row.qty&&confirmed.get(identity(row))===row.notes.zh;
    add.toggleAttribute('data-picked',!!same);
    change($('stAdd'),same?bi('查看采购清单','View list'):existing?bi('更新清单','Update list'):bi('加入采购清单','Add to list'));
    const sampleable=['linen','light','wash','wallpanel','stone','art','glass','pipes'].includes(row.slug);
    change($('stAlt'),sampleable?bi('申请寄样','Samples'):bi('查看供应商','Supplier'));
    secondary.dataset.kind=sampleable?'sample':'profile';
  }
  function totals(){
    const row=calc();if(!row)return;
    const n=quantity.valueAsNumber,ok=valid(row);
    const units=projectUnits(row.unit,n,api.en());
    change($('roomUnit'),units);
    const total=ok?n+' '+units:bi('请核对','Check');
    const summary=settings.rooms+bi(' 间',' rooms')+' · '+(settings.beds===2?bi('双床','Twin'):bi('大床','Double'))+' · '+total;
    change($('tourSummary'),summary);
    $('tourEstimate').setAttribute('aria-label',bi('调整数量','Edit quantities')+' · '+summary);
    $('roomRestore').hidden=!edits.has(identity(row));
    change($('roomBasis'),ok&&Number(quantity.value)!==row.qty?bi('已手动修改 · 估算 '+row.qty+' '+row.unit,'Manual · estimate '+row.qty+' '+projectUnits(row.unit,row.qty,true)):row.basis);
    for(const b of all('[data-room-step]'))b.disabled=ok&&(b.dataset.roomStep==='1'?n>=row.max:n<=1);
    const product=api.products.find(p=>p.id===row.productId);
    const price=product?.marketPrice;
    $('roomPrice').hidden=!ok||!Number.isFinite(price);
    if(Number.isFinite(price)&&ok){
      const fmt=v=>'¥'+v.toLocaleString('en-US');
      change($('roomPrice'),bi('参考小计 ','Estimated subtotal ')+fmt(price*n)+' · '+fmt(price)+' × '+n);
    }
    selectAction();
  }
  function paint(force=false){
    const city=mode()===1,detail=mode()===2;
    $('tourEstimate').hidden=city;$('roomViews').hidden=city||detail;$('roomSettings').hidden=city;
    $('roomEstimate').hidden=city;$('roomCityInfo').hidden=!city;
    if(lastMode!==mode()){
      lastMode=mode();sceneType='pending';labels=true;
      updateCamera({top:false,focus:false,night:false});
    }
    change($('roomMode'),city?bi('项目所在地','Project location'):bi('按房量估算 · 数量可调整','Edit the suggested quantities'));
    change($('roomName'),city?bi('项目城市','Project city'):bi('客房选配','Room planner'));
    updateHint();
    if(city){add.disabled=false;issue('');selectAction();return;}
    const row=calc(),key=identity(row);
    if(lastKey!==key||force){
      lastKey=key;quantity.max=String(row.max);
      quantity.value=edits.has(key)?edits.get(key):String(row.qty);
      lastUnit=row.unit;
    }
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(+btn.dataset.beds===settings.beds));
    $('parWrap').hidden=row.kind!=='bed';$('roomSettings').classList.toggle('no-par',row.kind!=='bed');
    $('roomModels').hidden=row.kind!=='screen';
    for(const btn of products)btn.setAttribute('aria-pressed',String(sku===btn.dataset.model));
    change($('roomExplain'),row.hint);
    $('roomDetail').hidden=!api.detail(row.slug);
    change($('roomDetail'),detail?bi('回到客房','Room view'):bi('体验产品细节','Product preview'));
    totals();
  }
  function refreshProject(){
    if(validRooms())settings.rooms=count.valueAsNumber;
    settings.par=Number(par.value)||3;
    saveRoomSettings(settings);paint(true);api.redraw();api.persist();
  }
  function adjust(n){
    if(mode()===1)return;
    const row=calc();
    if(n==null){edits.delete(identity(row));quantity.value=String(row.qty);}
    else{quantity.value=String(n);edits.set(identity(row),quantity.value);}
    totals();api.persist();
  }
  function changeMode(){
    sceneType='pending';labels=true;updateCamera({top:false,focus:false,night:false});
  }
  for(const field of [count,par])field.addEventListener('input',refreshProject);
  par.addEventListener('change',refreshProject);
  quantity.addEventListener('input',()=>{edits.set(lastKey,quantity.value);totals();api.persist();});
  for(const btn of buttons)btn.onclick=()=>{settings.beds=Number(btn.dataset.beds);refreshProject()};
  for(const btn of products)btn.onclick=()=>{sku=btn.dataset.model;paint(true);api.persist()};
  for(const btn of all('[data-room-step]'))btn.onclick=()=>adjust(Math.max(1,Math.min(calc().max,(quantity.valueAsNumber||0)+Number(btn.dataset.roomStep))));
  $('roomRestore').onclick=()=>adjust(null);
  $('roomDetail').onclick=()=>api.toDetail(selected());
  $('roomViews').addEventListener('click',e=>{
    const b=e.target.closest('[data-view]');if(!b)return;
    api.pause();
    let key=b.dataset.view;
    if(key==='layers'){
      api.seek(b.getAttribute('aria-pressed')==='true'?0:817);
      if(camera.top||camera.focus)api.view('overview');
    }else if(key==='labels'){labels=!labels;api.view('labels');}
    else if(key==='reset'){api.seek(0);if(!labels){labels=true;api.view('labels');}api.view('reset');}
    else if(key==='top'){api.seek(0);api.view(camera.top?'overview':'top');}
    else api.view(key);
    updateCamera({});
  });
  async function attach(){
    if(busy)return;
    if(add.hasAttribute('data-picked')){api.openList();return}
    const row=values();if(!row||!valid(row))return;
    busy=true;add.disabled=true;add.setAttribute('aria-busy','true');
    try{
      let result=await api.put(row,false)||{state:'unavailable'};
      if(result.state==='conflict'){
        if(!confirm(bi('清单中已有 '+result.previous+' '+row.unit+'，改为 '+row.qty+' '+row.unit+'？','Replace '+result.previous+' with '+row.qty+' in your list?')))return;
        result=await api.put(row,true);
      }
      if(result.state==='saved'){
        confirmed.set(identity(row),row.notes.zh);
        api.show(()=>api.partLabel(row.slug,api.en())+' × '+row.qty+' '+projectUnits(row.unit,row.qty,api.en())+bi(' 已保存到清单',' saved to your list'));
      }else api.show(bi('未能保存，请检查数量和浏览器存储。','Could not save. Check the quantity and device storage.'));
    }catch{api.show(bi('未能加入清单，请保持本页并重试。','Could not save. Keep this page open and retry.'))}
    finally{busy=false;add.removeAttribute('aria-busy');paint();}
  }
  return {settings,paint,attach,values,selectAction,changeMode,updateCamera,
    setMode(key){sceneType=key;updateHint();},onFrame(){if(mode()===0)updateCamera({})},
    params(u){
      for(const [k,n] of Object.entries(settings))u.searchParams.set(k,String(n));
      if(mode()!==1){const row=calc();if(row?.kind==='screen')u.searchParams.set('model',sku);else u.searchParams.delete('model');
      if(row&&edits.has(identity(row))&&quantity.validity.valid)u.searchParams.set('qty',quantity.value);else u.searchParams.delete('qty');}
      return u;
    }
  };
}
