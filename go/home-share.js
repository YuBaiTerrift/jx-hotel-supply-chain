// Keep the ordinary link as a fallback, including for middle / modified clicks.
(()=>{
  'use strict';
  const sheet=document.getElementById('homeShare');
  if(!sheet)return;
  const get=key=>sheet.querySelector('[data-hs="'+key+'"]');
  const image=sheet.querySelector('.hs-qr'),message=sheet.querySelector('[role=status]');
  const language=get('language'),field=get('url'),download=get('download'),poster=get('poster');
  const native=get('native'),close=get('close');
  const words={
    zh:{brand:'江西酒店供应链服务中心',heading:'扫码直达官网首页',help:'微信或手机相机扫码，也可长按保存',link:'复制官网链接',save:'保存二维码',poster:'海报与打印',share:'系统分享',alt:'中文官网首页二维码',url:'官网网址',close:'关闭',success:'官网链接已复制',manual:'请长按网址或按 Ctrl+C 复制',hold:'也可长按上方二维码保存到相册'},
    en:{brand:'Jiangxi Hotel Supply Chain',heading:'Scan to open the homepage',help:'Use your camera or press and hold to save.',link:'Copy link',save:'Save QR',poster:'Poster & print',share:'Share',alt:'English homepage QR code',url:'Website link',close:'Close',success:'Link copied.',manual:'Press and hold the link or use Ctrl+C to copy it.',hold:'You can also press and hold the QR code to save it.'}
  };
  let source,returnFocus,labels,shade,rev=0;
  function reset(){
    rev++;
    field.hidden=true;
    message.textContent='';
  }
  function fill(lang){
    reset();
    labels=words[lang];
    const en=lang==='en';
    sheet.lang=en?'en':'zh-CN';
    for(const el of sheet.querySelectorAll('[data-copy]'))el.textContent=labels[el.dataset.copy];
    close.setAttribute('aria-label',labels.close);
    language.lang=en?'zh-CN':'en';
    language.textContent=en?'中文':'English';
    field.value=sheet.dataset.home+(en?'?lang=en':'');
    field.setAttribute('aria-label',labels.url);
    image.alt=labels.alt;
    image.src=en?image.dataset.enCode:image.dataset.zhCode;
    download.href=image.src;
    download.download='Jiangxi-Hotel-QR'+(en?'-en':'')+'.png';
    native.hidden=typeof navigator.share!=='function';
    const target=new URL(source.href);
    target.searchParams.set('lang',lang);
    poster.href=target.href;
  }
  function manual(){
    field.hidden=false;
    message.textContent=labels.manual;
    field.focus({preventScroll:true});
    field.select();
    field.setSelectionRange(0,field.value.length);
    field.scrollIntoView({block:'nearest'});
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const link=event.target.closest?.('a[data-open-home-share]');
    if(!link||link.target&&link.target!=='_self'||typeof sheet.showModal!=='function')return;
    if(!sheet.open){
      source=link;
      returnFocus=link.closest('details')?.querySelector('summary')||link;
      // An older webview may expose showModal but not implement it.
      try{
        fill(document.documentElement.lang==='en'?'en':'zh');
        sheet.showModal();
      }catch{return}
    }
    if(!sheet.open)return;
    event.preventDefault();
    // The embedded browser fallback has no native ::backdrop. Capture taps
    // outside the card so they cannot activate a link underneath the sheet.
    if(sheet.hasAttribute('data-classic-modal')&&!shade){
      shade=document.createElement('div');
      shade.className='hs-shade';
      shade.setAttribute('aria-hidden','true');
      shade.addEventListener('click',()=>sheet.close());
      sheet.before(shade);
    }
    sheet.scrollTop=0;
    document.documentElement.classList.add('hs-active');
  });
  close.addEventListener('click',()=>sheet.close());
  sheet.addEventListener('click',event=>{if(event.target===sheet)sheet.close()});
  sheet.addEventListener('close',()=>{
    if(sheet.open)return;
    shade?.remove();shade=null;
    document.documentElement.classList.remove('hs-active');
    reset();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  });
  language.addEventListener('click',()=>fill(sheet.lang==='en'?'zh':'en'));
  get('copy').addEventListener('click',async()=>{
    reset();const ticket=rev;
    try{
      await navigator.clipboard.writeText(field.value);
      if(ticket===rev&&sheet.open)message.textContent=labels.success;
    }catch{if(ticket===rev&&sheet.open)manual()}
  });
  field.addEventListener('click',()=>field.select());
  native.addEventListener('click',async()=>{
    reset();const ticket=rev;
    try{await navigator.share({title:labels.brand,url:field.value})}
    catch(error){if(error?.name!=='AbortError'&&ticket===rev&&sheet.open)manual()}
  });
  download.addEventListener('click',event=>{
    reset();
    // In-app browsers may not implement the HTML download attribute.
    if(!('download' in download))event.preventDefault();
    if(navigator.maxTouchPoints)message.textContent=labels.hold;
  });
  window.addEventListener('pagehide',()=>{if(sheet.open)sheet.close();document.documentElement.classList.remove('hs-active')});
})();
