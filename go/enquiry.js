// An identical retry in this tab reuses the same request key. Only the digest
// and a random token are saved, never a second copy of contact details.
(()=>{
  'use strict';
  const key='jx-enquiry-retry-49',receiptKey='jx-receipt-49';
  let memory={};
  function read(name){try{return JSON.parse(sessionStorage.getItem(name)||'null')}catch{return null}}
  function write(name,data){try{sessionStorage.setItem(name,JSON.stringify(data));}catch{}}
  function hex(buffer){return Array.from(new Uint8Array(buffer),byte=>byte.toString(16).padStart(2,'0')).join('')}
  async function stamp(payload){
    if(!window.crypto?.subtle||typeof TextEncoder==='undefined')return payload;
    const hash=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))));
    const recent=read(key)||memory;
    const source=String(payload.source||'lead'),entry=recent[source];
    if(!entry||entry.hash!==hash||Math.abs(Date.now()-entry.time)>1800000){
      recent[source]={hash,time:Date.now(),token:hex(crypto.getRandomValues(new Uint8Array(16)))};
    }
    memory=recent;write(key,recent);
    return {...payload,requestKey:recent[source].token};
  }
  function save(id,source){
    if(!/^REC[A-Z0-9]{8,40}$/.test(id))return;
    const records=read(receiptKey)||[];
    write(receiptKey,[{id,time:Date.now(),source},...(Array.isArray(records)?records:[]).filter(r=>r.id!==id)].slice(0,8));
    render();
  }
  function render(){
    const el=document.getElementById('visitReceipts');
    if(!el)return;
    const records=read(receiptKey),en=document.documentElement.lang==='en';
    const rows=Array.isArray(records)?records.filter(r=>r&&/^REC[A-Z0-9]{8,40}$/.test(r.id)&&Number.isFinite(r.time)):[];
    el.hidden=!rows.length;
    if(!rows.length)return;
    const list=el.querySelector('ul');list.replaceChildren();
    for(const r of rows){
      const item=document.createElement('li'),name=document.createElement('span'),code=document.createElement('code');
      const label=r.source==='sample'?(en?'Sample':'寄样'):r.source==='mall'?(en?'Product enquiry':'商品询价'):(en?'Enquiry':'采购需求');
      name.textContent=label+' · '+new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(r.time);
      code.textContent=r.id;item.append(name,code);list.append(item);
    }
  }
  // Accept the same mainland number from mobile autofill, with an optional
  // country prefix and separators. Never truncate unrecognised pasted text.
  function clean(input){
    const original=input.value;
    const digits=original.normalize('NFKC').trim().replace(/[\s()–—-]+/g,'').replace(/^(?:\+86|0086|86)(?=1[3-9]\d{9}$)/,'');
    if(/^(?:\+?\d{0,15})$/.test(digits)&&digits!==original)input.value=digits;
  }
  document.addEventListener('input',event=>{
    if(event.isComposing)return;
    const input=event.target;
    if(input.matches?.('#lfPhone,#ofPhone,#sampleFormV35 [name=phone],#join-form [name=phone],.s2-formcard input[type=tel]'))clean(input);
  },true);
  window.JXEnquiries={stamp,save};
  document.addEventListener('jx:languagechange',render);window.addEventListener('pageshow',render);render();
})();
