import {sceneNote} from './studio-story.js?v=58';
import {setupRoom} from './room-controls.js?v=60';
import {connectScroll} from './studio-scrub.js?v=61';
import {directory,projectLink} from './studio-links.js?v=52';

import {modules,cities,details,phases,chapterDurations,phaseAt,parseView,shareURL,stepFrame,limitFrame,LAST,speedFor} from './studio-core.js?v=58';
const loadScene=[
 ()=>import('./studio-suite.js?v=60'),
 ()=>import('./studio-region.js?v=58'),
 ()=>import('./studio-craft.js?v=58')
];
function startStudio(){
 const get=id=>document.getElementById(id),root=get('main'),host=get('stHost'),layout=root.querySelector('.st-layout');
 const act=a=>root.querySelector('[data-act="'+a+'"]');
 const play=act('play'),range=get('stFrame'),meter=get('stReadout'),slider=get('stLevel');
 const settings=matchMedia('(prefers-reduced-motion: reduce)');
 const catalog=JSON.parse(get('referenceContractsV32').textContent);
 const suppliers=new Map(catalog.suppliers.concat(catalog.supplementalSuppliers).map(s=>[s.id,s]));
 // The module can execute before deferred classic scripts. Read the list at interaction time.
 const procurement=()=>window.JXProcurementV35;
 const draftKey='jx-procurement-draft-v2';
 const initial=parseView(location.href);
 // An incoming fragment can focus a tab without keyboard input. Show focus
 // rings again as soon as the keyboard is used, including switch devices.
 const keyboard=event=>{if(event.key==='Tab'||event.key.startsWith('Arrow'))root.classList.add('st-keys');};
 window.addEventListener('keydown',keyboard,{capture:true});
 root.addEventListener('pointerdown',()=>root.classList.remove('st-keys'),{passive:true});
 let en=document.documentElement.lang==='en', chapter=initial.chapter, picks=initial.picks;
 const levels=Object.fromEntries(Object.entries(details).map(([k,v])=>[k,v[0]]));
 levels[picks[2]]=initial.level;
 const say=(zh,english)=>en?english:zh;
 const positions=[0,0,0];positions[chapter]=initial.frame;
 const setLabels=(el,txt)=>{
  el.title=txt;
  if(el.id==='stProfile'||el.dataset.act==='speed')el.removeAttribute('aria-label');
  else el.setAttribute('aria-label',txt);
};
 let list=[],phase=-1,scene=null,generation=0,cursor=initial.frame,playing=false,visible=true,pausedByModal=false;
 let rate=1,tickId=0,lastTime=0,resizeId=0,noticeId=0;
 let phaseButtons=[],scrub=null;
 const query=new URL(location.href).searchParams;
 let isTour=query.get('tour')!=='0';
 const cached=new Map();
 const stepLines=[...get('stMeter').children];
 const chapterNo=get('stPartIndex'),modeButton=get('stTour');
 let lastStep=-1,swapId=0,saveTimer=0,gliding=false,storyAction='',chapterTimer=0;
 const clock=get('stClock'),story=get('stStory');
 const formatTime=secs=>Math.floor(secs/60)+':'+String(Math.floor(secs%60)).padStart(2,'0');
 function updateClock(f){
   const total=chapterDurations[chapter]/1000;
   const value=formatTime(f/LAST*total)+' / '+formatTime(total);
   if(clock.textContent!==value)clock.textContent=value;
 }
 const motionBudget=!!(navigator.connection?.saveData||navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2||navigator.deviceMemory&&navigator.deviceMemory<=2);
 root.classList.toggle('st-practical',!isTour);
 root.classList.toggle('st-tour',isTour);
 const compactSite=!!window.JXPublicMobile;
 let chosenCity=cities.find(c=>c[0]===query.get('projectCity'))?.[0]||'';
 if(query.has('city')&&initial.chapter===1)chosenCity=picks[1];
 if(initial.chapter===0&&details[picks[0]]&&!query.has('detail'))picks[2]=picks[0];
 if(chosenCity)picks[1]=chosenCity;
 const active=()=>picks[chapter];
 const phaseKey=()=>chapter===0?'suite':chapter===1?'region':active();
 const prefersStill=()=>settings.matches||navigator.connection?.saveData===true;
 const current=()=>list.find(o=>o.id===active());
 let feedback=null;
 function clearNotice(){
   clearTimeout(noticeId);feedback=null;
   const el=get('stMessage');el.hidden=true;el.textContent='';
 }
 const show=(s)=>{
   const el=get('stMessage');clearTimeout(noticeId);
   feedback=typeof s==='function'?s:null;
   el.textContent=feedback?feedback():s;el.hidden=false;
   noticeId=setTimeout(clearNotice,2400);
 };
 function animateIn(el){
   if(!prefersStill()&&el.animate)el.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.21,.78,.25,1)'});
 }
 function makeList(){
   if(chapter===1)return cities.map(([id,b])=>({id,label:say(id,b)}));
   const rows=chapter===0?modules:Object.keys(details).map(id=>modules.find(item=>item[0]===id));
   return rows.map(([id,a,b])=>({id,label:say(a,b),brand:suppliers.get(id)?.brand?.[en?'en':'zh']||suppliers.get(id)?.name||a}));
 }
 function where(){return chapter===1?active():chosenCity;}
 function sync(){scrub?.sync(...pos());}
 function pos(){return [chapter,positions[chapter]];}
 function pauseMotion(){scrub?.stop();stop();}
 function goToBeat(f){
   if(isTour&&scrub&&!prefersStill()){scrub.animate(chapter,limitFrame(f));}
   else seek(f);
 }
 const links=directory(suppliers,{
   active,select,pick,pause:pauseMotion,en:()=>en,chapter:()=>chapter,city:where,still:prefersStill,
   location:id=>{chosenCity=id;if(id)picks[1]=id;updateInfo();links.focus();draw();}
 });
 const controls=setupRoom({
   chapter:()=>chapter,id:active,en:()=>en,frame:()=>positions[chapter],level:id=>levels[id],detail:id=>details[id],
   products:catalog.mallItems||[],partLabel:(id,english)=>modules.find(m=>m[0]===id)?.[english?2:1]||id,
   redraw:draw,view:key=>scene?.setView?.(key),pause:pauseMotion,seek,show,persist:saveView,
   rows:()=>procurement()?.getRows?.()||[],openList:()=>procurement()?.openRFQ(),
   put:(row,confirmed)=>procurement()?.putRoomItem(row,confirmed),
   toDetail:id=>{
     if(chapter===2){picks[0]=id;switchScene(0);}
     else if(details[id]){picks[2]=id;switchScene(2);}
     if(!isTour)root.querySelector('.st-top').scrollIntoView({behavior:'instant',block:'start'});
   }
 });
 function pick(id,el){
   if(!list.some(item=>item.id===id))return;
   pauseMotion();select(id,false);
   if(chapter===1){chosenCity=id;}
   else if(chapter===2&&el?.classList?.contains('sc44-brand'))links.open(id,el||get('stProfile'));
   saveView();
 }
 function pageLink(currentOrigin=false){
   const u=new URL(shareURL(location.origin,en?'en':'zh',chapter,picks,positions[chapter],levels));
   if(chosenCity&&chapter!==1)u.searchParams.set('projectCity',chosenCity);
   if(!isTour)u.searchParams.set('tour','0');
   if(compactSite)u.pathname=location.pathname;
   controls.params(u);
   if(!currentOrigin){
     const target=new URL('https://yubaiterrift.github.io/jx-hotel-supply-chain/go/room.html');
     target.search=u.search;target.hash=u.hash;
     return target;
   }
   return u;
 }
 function saveView(){
   if(list.length&&current()){
     const url=pageLink(true);
     try{history.replaceState(history.state,'',url.pathname+url.search+url.hash);}catch{}
   }
 }
 function readDraft(){
   try{const d=JSON.parse(sessionStorage.getItem(draftKey)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}catch{return {};}
 }
 function picked(){
   return chapter===1?readDraft().city===active():!!procurement()?.getRows().some(row=>row.categorySlug===active());
 }
 function refreshChoice(){
   if(chapter!==1){controls.selectAction();return;}
   const yes=picked();
   act('add').toggleAttribute('data-picked',yes);
   get('stAdd').textContent=chapter===1?(yes?say('已设项目城市','City selected'):say('设为项目城市','Set project city')):yes?say('查看采购清单','View list'):say('加入采购清单','Add to list');
 }
 function setCity(line=''){
   const d=readDraft();
   const city=active();
   if(d.city&&d.city!==city&&!confirm(say('将草稿中的项目地点改为','Change the project location in your draft to ')+current().label+say('？','?')))return false;
   let note=String(d.note||'');
   if(line&&!note.split('\n').includes(line))note+=(note?'\n':'')+line;
   if(note.length>1500){show(say('项目备注已满，请先精简原有内容。','Shorten the existing project notes first.'));return false;}
   try{sessionStorage.setItem(draftKey,JSON.stringify({...d,city,note}));}catch{show(say('浏览器无法保存，请在需求页填写。','Storage unavailable. Enter the city on the request form.'));return false;}
   refreshChoice();return true;
 }
 function attach(){
   if(chapter===1){chosenCity=active();if(setCity())show(()=>current().label+say('已设为项目城市。',' selected.'));return;}
   controls.attach();
 }
 function updateLevel(){
   if(chapter!==2)return;
   const val=levels[active()];
   slider.value=String(val);slider.style.setProperty('--progress',val+'%');
   get('stValue').textContent=details[active()][3](val);
   slider.setAttribute('aria-valuetext',get('stValue').textContent);
 }
 function updateInfo(){
   const item=current(),id=item.id;
   get('stSelection').textContent=item.label;
   const title=say(['挑选客房部件','选择项目城市','选择体验项目'][chapter],['Choose a component','Choose a city','Choose a product'][chapter]);
   get('stPickTitle').textContent=title;
   setLabels(act('choose'),title+' · '+item.label);
   const pad=x=>String(x).padStart(2,'0');
   get('stNumber').textContent=pad(list.indexOf(item)+1)+' / '+pad(list.length);
   get('stParameter').hidden=chapter!==2;
   const profile=get('stProfile');
   profile.href=links.url(id);
   profile.querySelector('small').textContent=chapter===1?say('项目选品','Project sourcing'):say('供应商','Supplier');
   get('stRequest').href=window.JXI18n.link(projectLink('/hotel?view=request#lead',where(),en));
   get('stAlt').textContent=chapter===1?say('登记需求','Enquire'):say('申请寄样','Request sample');
   if(chapter!==1){
     const s=suppliers.get(id),brand=s?.brand?.[en?'en':'zh']||s?.name||item.label;
     get('stBrand').textContent=brand;
     get('stProfile').querySelector('img').src=s?.image||'/jx-hotel-supply-chain/go/assets/sourcing/brand.webp';
     setLabels(get('stProfile'),say('查看供应商','Supplier')+' · '+brand);

     if(chapter===2){get('stParam').textContent=details[id][en?2:1];updateLevel();}
   }else {
     get('stBrand').textContent=say('供应商名录','Supplier directory');
     profile.querySelector('img').src='/jx-hotel-supply-chain/go/assets/sourcing/brand.webp';
     setLabels(profile,item.label+say(' · 项目选品',' · Project sourcing'));
   }
   controls.paint();refreshChoice();
 }
 function updatePhase(frame,force=false){
   const i=phaseAt(phaseKey(),frame);
   if(i===phase&&!force)return;
   phase=i;
   const note=sceneNote(chapter,i,active(),en);
   storyAction=note.key;
   get('stBeatNo').textContent=String(i+1).padStart(2,'0');
   get('stBeat').textContent=note.title;
   get('stInsight').textContent=note.note;
   get('stDoLabel').textContent=note.action;
   setLabels(get('stDo'),note.action+' · '+note.title);
   root.dataset.beat=String(i);
   if(!force&&!prefersStill()&&story.animate)story.animate([{opacity:.62,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
   if(!force)document.dispatchEvent(new CustomEvent('jx:roomstep',{detail:{chapter,step:i}}));
   phaseButtons.forEach((b,index)=>{
     if(i===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
   });

 }
 function timeline(){
   phaseButtons=phases[phaseKey()].map(([start,zh,b,land])=>{
     const button=document.createElement('button');
     button.type='button';button.textContent=say(zh,b);
     button.addEventListener('click',()=>goToBeat(land??start));
     return button;
   });
   get('stPhases').replaceChildren(...phaseButtons);
   updatePhase(positions[chapter],true);
 }
 function updateTitle(){
   get('stTitle').textContent=say(['探索样板间','江西交付','产品细节'][chapter],['Inside the suite','Local delivery','Product details'][chapter]);
   layout.dataset.section=String(chapter);
   root.querySelectorAll('[data-ch]').forEach(a=>{if(+a.dataset.ch===chapter)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
   for(const el of root.querySelectorAll('[data-t-zh]'))el.textContent=en?el.dataset.tEn:el.dataset.tZh;
   for(const el of root.querySelectorAll('[data-a-zh]'))setLabels(el,en?el.dataset.aEn:el.dataset.aZh);
   for(const a of root.querySelectorAll('[data-st-route]'))a.href=window.JXI18n?.link(a.href)||a.href;
   document.title=say('探索样板间 · 江西酒店供应链服务中心','Interactive suite · Jiangxi Hotel Supply Chain');
   updateExpandLabel();
   modeButton.textContent=isTour?say('自由选配','Planner'):say('滑动播放','Scroll tour');
   chapterNo.textContent='0'+(chapter+1)+' / 03';
   root.setAttribute('data-chapter',String(chapter+1));
   for(let i=0;i<stepLines.length;i++){
     stepLines[i].classList.toggle('current',i===chapter);
     stepLines[i].style.transform=i<chapter?'scaleX(1)':'scaleX(0)';
   }
   lastStep=-1;
   setLabels(get('stTour'),get('stTour').textContent);
   get('stTour').setAttribute('aria-pressed',String(isTour));
 }
 meter.textContent='';
 function draw(){
   const frame=positions[chapter];
   if(scene)scene.render(frame,active(),{level:levels[active()]??50,beds:controls.settings.beds});
   if(chapter===0)controls.onFrame();
   const pct=Math.round(frame/LAST*1000);
   if(pct!==lastStep){
     stepLines[chapter].style.transform='scaleX('+(.035+.965*pct/1000)+')';
     lastStep=pct;
   }
   range.setAttribute('aria-valuetext',Math.round(frame/LAST*100)+'%');
   range.value=String(frame+1);range.style.setProperty('--progress',frame/LAST*100+'%');
   meter.dataset.frame=String(frame+1).padStart(4,'0');
   updatePhase(frame);updateClock(frame);
 }
 function updatePlay(){
   const running=playing||gliding;
   play.toggleAttribute('data-playing',running);
   root.toggleAttribute('data-st-running',running);
   setLabels(play,running?say('暂停','Pause'):isTour?say('连续播放','Play tour'):say('播放本段','Play chapter'));
 }
 function stop(){
   clearTimeout(chapterTimer);chapterTimer=0;
   if(!playing&&!tickId)return;
   playing=false;cancelAnimationFrame(tickId);tickId=0;lastTime=0;updatePlay();
 }
 function canTick(){return playing&&!chapterTimer&&visible&&!document.hidden&&!pausedByModal&&!!scene;}
 function schedule(){
   if(!canTick()){cancelAnimationFrame(tickId);lastTime=0;tickId=0;return;}
   if(!tickId)tickId=requestAnimationFrame(tick);
 }
 function tick(now){
   tickId=0;
   if(!canTick()){lastTime=0;return;}
   if(lastTime)cursor=stepFrame(cursor,now-lastTime,speedFor(chapter===2?active():'',levels[active()]??50,rate)*12000/chapterDurations[chapter]);
   lastTime=now;
   const n=Math.floor(cursor);
   if(n!==positions[chapter]){positions[chapter]=n;draw();}
   if(n>=LAST){
     if(isTour&&chapter<2&&!prefersStill()){
       lastTime=0;const held=chapter;
       chapterTimer=setTimeout(()=>{
         chapterTimer=0;
         if(!playing||held!==chapter)return;
         if(pausedByModal||document.hidden){stop();sync();return;}
         advanceChapter();
       },540/rate);
     }else{stop();sync();saveView();}
   }else schedule();
 }
 function advanceChapter(){
   stop();chapter=(chapter+1)%3;positions[chapter]=0;cursor=0;
   replaceChapter();mount(true,true);sync();saveView();
 }
 function run(replay=false){
   scrub?.stop();clearTimeout(chapterTimer);chapterTimer=0;
   if(isTour&&!replay&&positions[chapter]>=LAST&&!prefersStill()){advanceChapter();return;}
   if(replay||positions[chapter]>=LAST){positions[chapter]=0;draw();}
   cursor=positions[chapter];lastTime=0;playing=true;updatePlay();schedule();
 }
 function seek(n){pauseMotion();cursor=positions[chapter]=limitFrame(n);draw();sync();saveView();}
 function select(id,align=true){
   if(!list.some(o=>o.id===id))return;
   const changed=id!==active();pauseMotion();picks[chapter]=id;
   if(chapter===1)chosenCity=id;
   if(chapter===0&&details[id])picks[2]=id;
   if(chapter===2&&changed){positions[chapter]=0;timeline();}
   updateInfo();draw();links.focus();
   if(changed)animateIn(get('stBrand'));
   if(align&&chapter===2)sync();saveView();
 }
 function resize(){
   cancelAnimationFrame(resizeId);
   resizeId=requestAnimationFrame(()=>{scene?.resize();if(scene)draw();});
 }
 async function mount(auto=false,continuous=false){
   const version=++generation,section=chapter;
   const existing=cached.get(section);
   stop();scene=null;controls.changeMode();
   for(const [i,item] of cached)item.container.hidden=i!==section;
   list=makeList();updateTitle();timeline();updateInfo();updatePlay();draw();links.track(list);links.focus(true);
   get('stLoading').hidden=!!existing;get('stFallback').hidden=true;
   try{
     let rec=existing;
     if(!rec){
       const mod=await loadScene[section]();
       if(generation!==version)return;
       const container=document.createElement('div');
       container.className='st-mount';container.dataset.scene=String(section);
       host.append(container);
       rec={container,lang:en,mode:'pending',view:{}};
       try{
         rec.api=mod.createScene(container,{en,items:list,select:pick,href:id=>links.url(id),seek,interrupt:pauseMotion,
           reduced:settings.matches,lightweight:motionBudget,tour:()=>isTour,
           view:state=>{Object.assign(rec.view,state);if(chapter===section)controls.updateCamera(state);},
           mode:kind=>{rec.mode=kind;if(chapter===section)controls.setMode(kind);}});
         cached.set(section,rec);
       }catch(e){container.remove();throw e;}
     }
     if(generation!==version)return;
     rec.container.hidden=false;
     scene=rec.api;
     if(rec.lang!==en){scene.setLanguage?.(en,list);rec.lang=en;}
     controls.setMode(rec.mode);controls.updateCamera(rec.view);
     scene.resize();draw();
     if(!prefersStill()&&rec.container.animate)rec.container.animate([{opacity:.68,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.19,.74,.23,1)'});
     document.dispatchEvent(new CustomEvent('jx:roomstep',{detail:{chapter,step:phase}}));
     if((auto&&!prefersStill())||playing)run();
   }catch(err){
     if(generation!==version)return;
     const bad=cached.get(section);
     if(bad){bad.api?.destroy?.();bad.container.remove();cached.delete(section);}
     scene=null;stop();console.warn('Room view unavailable',err);
     get('stFallback').hidden=false;
   }finally{if(generation===version)get('stLoading').hidden=true;}
 }
 function replaceChapter(){
   const u=new URL(location.href);
   for(const key of ['part','city','detail','level','frame','vendors','projectCity'])u.searchParams.delete(key);
   u.hash='theatre-ch'+(chapter+1);
   if(chapter===2)u.searchParams.set('detail',picks[2]);
   history.replaceState(history.state,'',u.pathname+u.search+u.hash);
 }
 function stream(index,f){
   const next=Math.min(2,index);
   if(next!==chapter){
     clearNotice();chapter=next;positions[next]=f;replaceChapter();mount(false,true);
   }else if(positions[chapter]!==f){positions[chapter]=f;draw();}
   clearTimeout(saveTimer);saveTimer=window.setTimeout(saveView,175);
 }
 function bindTour(){
   if(!isTour||scrub)return;
   scrub=connectScroll(get('stJourney'),{
     frame:stream,read:pos,still:prefersStill,pause:stop,count:3,
     full:()=>document.body.classList.contains('st-expanded'),
     blocked:()=>pausedByModal,
     pace:()=>rate,
     prepare:(i,f)=>cached.get(i)?.api?.prepare?.(f),
     moving:on=>{gliding=on;updatePlay();},
     done:()=>{clearTimeout(saveTimer);saveView();},
     landmarks:()=>[
       [0,247,478,817,LAST],[124,540,944],
       [...new Set([...phases[picks[2]].map(a=>a[3]??a[0]),LAST])].sort((a,b)=>a-b)
     ]
   });
 }
 function changeMode(next,edit=false){
   if(next===isTour)return;
   clearNotice();pauseMotion();clearTimeout(saveTimer);
   if(scrub){scrub.destroy();scrub=null;}
   isTour=next;
   root.classList.toggle('st-practical',!isTour);
   root.classList.toggle('st-tour',isTour);
   updateTitle();updateInfo();updatePlay();draw();
   const stage=root.querySelector('.st-studio'),wide=document.body.classList.contains('st-expanded');
   if(!wide)window.scrollTo({top:0,behavior:'instant'});else stage.scrollTop=0;
   if(isTour)bindTour();
   saveView();resize();
   cancelAnimationFrame(swapId);
   swapId=requestAnimationFrame(()=>{
     if(edit&&!isTour&&innerWidth<=900){
       const panel=get('room51');
       panel.scrollIntoView({block:'start',behavior:'instant'});
     }
     if(edit&&!isTour){if(!matchMedia('(pointer:coarse)').matches)get('roomNumber').focus({preventScroll:true});}
     else if(!edit)modeButton.focus({preventScroll:true});
   });
 }
 function switchScene(index,record=true){
   clearNotice();pauseMotion();
   if(index!==chapter||!scene){
     chapter=index;
     if(record)positions[chapter]=0;
     mount(false);
   }
   if(record)replaceChapter();
   saveView();sync();
 }
 function optionList(){
   const dialog=get('stPick'),top=get('stOptions').scrollTop;
   get('stOptions').replaceChildren(...list.map(o=>{
     const b=document.createElement('button');
     b.setAttribute('aria-pressed',String(active()===o.id));
     const p=suppliers.get(o.id);
     if(p?.image){const img=new Image();img.src=p.image;img.alt='';b.append(img);}
     b.append(document.createTextNode(o.label));
     b.onclick=()=>{dialog.close();select(o.id);};
     return b;
   }));
   get('stOptions').scrollTop=top;
 }
 function chooser(){
   pauseMotion();optionList();
   const dialog=get('stPick');
   dialog.showModal();dialog.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 }
 function share(){
   pauseMotion();
   const shared=pageLink(false);
   const link=shared.href;
   const dialog=get('stShare'),i=dialog.querySelector('input');i.value=link;
   if(navigator.share&&matchMedia('(pointer:coarse)').matches){
     navigator.share({title:document.title,url:link}).catch(error=>{if(error.name!=='AbortError')dialog.showModal();});
   }else{dialog.showModal();i.select();}
 }
 async function copy(){
   const dialog=get('stShare'),i=dialog.querySelector('input');
   try{await navigator.clipboard.writeText(i.value);dialog.close();show(say('链接已复制。','Copied.'));}
   catch{i.focus();i.select();act('copy').textContent=say('请长按上方链接复制','Select and copy the link above');}
 }
 function updateExpandLabel(){
   const wide=document.body.classList.contains('st-expanded');
   setLabels(act('expand'),wide?say('退出演示','Exit presentation'):say('展开演示','Expand presentation'));
 }
 function expand(){
   const wide=document.body.classList.toggle('st-expanded');
   for(const el of document.querySelectorAll('.jl-bar,.st-support,.jl-footer,.jl-skip'))el.inert=wide;
   if(wide)root.querySelector('.st-studio').scrollTop=0;
   updateExpandLabel();resize();if(!wide)requestAnimationFrame(()=>scrub?.refresh());else sync();
 }
 function inspectBeat(){
   pauseMotion();
   if(storyAction==='layout'){changeMode(false,true);return;}
   if(storyAction==='linen'){select('linen');changeMode(false,true);return;}
   if(storyAction==='light'){picks[2]='light';switchScene(2);return;}
   if(storyAction==='mep'){links.open('mep',get('stDo'));return;}
   if(storyAction==='list'){procurement()?.openRFQ();return;}
   if(storyAction==='city'){chooser();return;}
   if(storyAction==='directory'){links.show(where());return;}
   if(storyAction==='request'){actions.secondary();return;}
   links.open(active(),get('stDo'));
 }
 const actions={
   inspect:inspectBeat,
   tour:()=>changeMode(!isTour),
   edit:()=>changeMode(false,true),
   play:()=>{if(playing||gliding){pauseMotion();sync();saveView();}else run();},reset:()=>run(true),expand,share,copy,
   browse:()=>{if(chapter!==1)chooser();else links.show(where());},forward:()=>links.forward(),
   speed:()=>{rate=rate===1?1.5:rate===1.5?2:rate===2 ? .5 : 1;act('speed').textContent=rate+'×';},
   choose:chooser,close:()=>root.querySelector('dialog[open]')?.close(),retry:()=>mount(false),
   prev:()=>select(list[(list.indexOf(current())+list.length-1)%list.length].id),
   next:()=>select(list[(list.indexOf(current())+1)%list.length].id),
   add:()=>{pauseMotion();attach();},
   secondary:()=>{pauseMotion();if(chapter===1){if(setCity()){location.assign(window.JXI18n.link(projectLink('/hotel?view=request#lead',active(),en)));}}
      else if(get('stAlt').dataset.kind==='profile')links.open(active(),get('stAlt'));
      else procurement()?.openSample({categoryId:active(),supplierId:active(),city:where(),suggestion:controls.values()?.notes[en?'en':'zh']});}
 };
 root.addEventListener('click',e=>{
   const tab=e.target.closest('[data-ch]');
   if(tab&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();switchScene(+tab.dataset.ch);return;}
   const button=e.target.closest('button[data-act]');
   if(button)actions[button.dataset.act]?.();
   if(e.target.matches('.st-dialog')){
     const r=e.target.getBoundingClientRect();
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
   }
 });
 range.addEventListener('pointerdown',pauseMotion);
 range.addEventListener('input',()=>seek(Number(range.value)-1));
 slider.addEventListener('input',()=>{levels[active()]=Number(slider.value);updateLevel();draw();controls.selectAction();saveView();});
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'&&document.body.classList.contains('st-expanded')){expand();return;}
   if(e.target.closest('button,input,a,select,textarea,summary,[contenteditable]')||!visible)return;
   if(e.code==='Space'){e.preventDefault();actions.play();}
   else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(positions[chapter]+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?45:1));}
 });
 document.addEventListener('jx:languagechange',e=>{
   const next=e.detail.language==='en';
   if(next===en)return;
   en=next;
   if(feedback)get('stMessage').textContent=feedback();else clearNotice();
   list=makeList();
   if(get('stPick').open)optionList();
   links.refresh();
   if(get('stShare').open){
     const i=get('stShare').querySelector('input');
     const u=new URL(i.value,location.href);u.searchParams.set('lang',en?'en':'zh');i.value=u.href;
   }
   if(!scene?.setLanguage){mount(playing,true);return;}
   updateTitle();timeline();updateInfo();updatePlay();links.track(list);links.focus(true);
   scene.setLanguage(en,list);
   if(cached.has(chapter))cached.get(chapter).lang=en;
   scene.resize();draw();
   // Remeasure once after localization, preserving the current camera and frame.
   if(!document.body.classList.contains('st-expanded'))scrub?.refresh();
   if(playing)lastTime=0;
 });
 document.addEventListener('visibilitychange',schedule);
 const onRoute=()=>{const p=parseView(location.href);if(p.manual){picks[p.chapter]=p.picks[p.chapter];positions[p.chapter]=p.frame;levels[p.picks[2]]=p.level;}switchScene(p.chapter,false);};
 window.addEventListener('popstate',onRoute);window.addEventListener('hashchange',onRoute);
 for(const ev of ['storage','jx:cart-change','pageshow','jx:rfq-units-change'])window.addEventListener(ev,refreshChoice);
 settings.addEventListener?.('change',()=>mount(false));
 const modalChanged=()=>{pausedByModal=!!document.querySelector('dialog[open]');if(pausedByModal)pauseMotion();schedule();refreshChoice();};
 const observer=new MutationObserver(modalChanged);
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 if('ResizeObserver'in window)new ResizeObserver(resize).observe(host);else window.addEventListener('resize',resize);
 if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();},{threshold:.04}).observe(host);
 window.addEventListener('pagehide',()=>{pauseMotion();visible=false;schedule();});
 window.addEventListener('pageshow',()=>{visible=true;resize();schedule();});
 mount(false);
 // Load the other scenes' small controllers ahead of the first scroll.
 // WebGL and product photography are still requested only when selected.
 if(!motionBudget){
   const warm=()=>{for(const [i,load] of loadScene.entries())if(i!==chapter)load().catch(()=>{});};
   if('requestIdleCallback' in window)window.requestIdleCallback(warm,{timeout:1100});
   else window.setTimeout(warm,600);
 }
 bindTour();
 window.addEventListener('pagehide',e=>{
   clearTimeout(saveTimer);cancelAnimationFrame(swapId);
   if(e.persisted)return;
   clearTimeout(chapterTimer);generation++;scrub?.destroy();scrub=null;observer.disconnect();
   cached.forEach(rec=>rec.api?.destroy?.());cached.clear();
 });
 if(query.get('vendors')==='1'&&chapter===1)links.show(active());
 saveView();
}
if(document.readyState!=='complete'&&!window.JXProcurementV35)document.addEventListener('DOMContentLoaded',startStudio,{once:true});else startStudio();

