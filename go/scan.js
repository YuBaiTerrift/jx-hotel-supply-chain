(()=>{
 const q=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
 const lang=q('#qLang'),copy=q('#qCopy'),native=q('#qNative'),status=q('.status'),manual=q('#qManual'),input=q('#qManual input');
 const base=input.value.split('?')[0];
 let en=document.documentElement.lang==='en',version=0;
 const label=(a,b)=>en?b:a;
 const reset=()=>{manual.hidden=true;status.textContent=''};
 const manualCopy=()=>{manual.hidden=false;input.focus();input.select();status.textContent=label('长按链接即可复制','Select the link to copy it.')};
 copy.hidden=false;
 copy.onclick=async()=>{
   reset();const v=version;
   try{await navigator.clipboard.writeText(input.value);if(v===version)status.textContent=label('官网链接已复制','Link copied.')}
   catch{if(v===version)manualCopy()}
 };
 native.hidden=typeof navigator.share!=='function';
 native.onclick=async()=>{
   reset();const v=version;
   try{await navigator.share({title:q('.brand').innerText,url:input.value})}catch(e){if(v===version&&e.name!=='AbortError')manualCopy()}
 };
 lang.onclick=e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   e.preventDefault();
   const particles=window.JXInk48;
   let old;try{old=particles?.prepareLanguage()}catch{}
   en=!en;version++;reset();
   document.documentElement.lang=en?'en':'zh-CN';
   document.title=label('官网二维码 · 江西酒店供应链服务中心','Website QR code · Jiangxi Hotel Supply Chain');
   try{history.replaceState(null,'',lang.href);document.cookie='jx_site_lang='+label('zh','en')+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure'}catch{}
   lang.lang=label('en','zh');lang.textContent=label('English','简体中文');lang.href='?lang='+lang.lang;
   input.value=base+label('','?lang=en');
   for(const node of all('[data-zh]'))node.textContent=label(node.dataset.zh,node.dataset.en);
   for(const a of all('[data-qsite]'))a.href=input.value;
   for(const a of all('[data-download]'))a.href='/jx-hotel-supply-chain/go/assets/qr/mobile/'+a.dataset.download+label('','-en')+(a.download.endsWith('svg')?'.svg':'.png');
   q('#qPDF').download='Jiangxi-Hotel-QR-A4'+label('','-en')+'.pdf';
   q('#qPDF').href='/jx-hotel-supply-chain/go/assets/qr/mobile/'+q('#qPDF').download;
   const image=q('.matrix'),previous=image.src;
   image.src=image.dataset.alternate||q('a[data-download="site-qr"]').href;
   image.dataset.alternate=previous;
   const canonical=q('link[rel=canonical]');if(canonical)canonical.href=location.href;
   q('meta[name=description]').content=label('扫码直达江西酒店供应链服务中心官网首页，下载中英文二维码与打印立牌。','Open the Jiangxi Hotel Supply Chain website or download its QR code, poster or A4 sign.');
   q('.matrix').alt=label('江西酒店供应链官网二维码','Website QR code');
   try{particles?.finishLanguage(old)}catch{}
 };
})();
