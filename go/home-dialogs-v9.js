(function () {
  'use strict';
  var key='jxHomeDialog';
  function viewOf(value) {
    if(!value||typeof value!=='object')return null;
    if(value.id==='mobileMenu'||value.id==='planDialog')return {id:value.id};
    if(value.id==='productDialog'&&typeof value.product==='string'&&value.product)return {id:value.id,product:value.product};
    return null;
  }
  function entry() {
    var record=history.state&&history.state[key],view=record&&viewOf(record.view);
    return view&&record.version===1&&record.path===location.pathname?{version:1,path:record.path,view:view}:null;
  }
  function stateFor(record) {
    var state=Object.assign({},history.state&&typeof history.state==='object'?history.state:{});
    if(record)state[key]=record;else delete state[key];
    return state;
  }
  window.JXHomeDialogs={
    create:function(restore){
      var restoring=false,pending=null,navigationSequence=0;
      function cancelNavigation(event){
        if(event.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key))return;
        navigationSequence++;
      }
      ['pointerdown','wheel','touchmove','keydown'].forEach(function(type){window.addEventListener(type,cancelNavigation,{capture:true,passive:true});});
      window.addEventListener('blur',cancelNavigation);
      window.addEventListener('visibilitychange',cancelNavigation);
      function render(record){
        restoring=true;
        try{restore(record?record.view:null);}finally{restoring=false;}
      }
      function open(value){
        var view=viewOf(value);if(!view||restoring)return;
        if(pending){pending.desired=view;pending.navigation=null;pending.after=null;return;}
        var record=entry(),next={version:1,path:location.pathname,view:view};
        history[record?'replaceState':'pushState'](stateFor(next),'',location.href);
      }
      function close(id){
        if(restoring)return;
        var record=entry();
        if(pending){
          var desired=pending.desired||record&&record.view;
          if(desired&&desired.id===id)pending.desired=null;
          return;
        }
        if(!record||record.view.id!==id)return;
        pending={desired:null,url:location.href,navigation:null,after:null};
        history.back();
      }
      // A real in-page destination replaces the overlay entry. It must not race
      // a native hash navigation or a history.back() already in flight.
      function navigate(url,after){
        if(restoring||!pending&&!entry())return false;
        if(pending){
          var current=navigationSequence;
          pending.desired=null;pending.navigation=url;
          // Preserve the selected destination in history, but never move focus
          // or scroll after the visitor has already started another action.
          pending.after=function(){if(current===navigationSequence)after();};
          return true;
        }
        history.replaceState(stateFor(null),'',url);
        after();return true;
      }
      function replacePendingNavigation(url){
        if(!pending||!pending.navigation)return false;
        // Later edits belong to the queued destination, not the entry that
        // Back is returning to. Returning to that base needs no extra entry.
        pending.navigation=url===pending.url?null:url;
        pending.after=pending.navigation?function(){}:null;
        return true;
      }
      function locationChanged(){if(pending)pending.url=location.href;}
      function restoreView(id){var record=entry();if(!restoring&&!pending&&record&&record.view.id===id)render(record);}
      window.addEventListener('popstate',function(){
        var next=pending;pending=null;
        if(next){
          if(next.url!==location.href)history.replaceState(stateFor(null),'',next.url);
          if(next.navigation){
            history.pushState(stateFor(null),'',next.navigation);
            render(null);
            requestAnimationFrame(function(){if(location.href===next.navigation&&!entry())next.after();});
            return;
          }
          if(next.desired)open(next.desired);
        }
        render(entry());
      });
      window.addEventListener('pagehide',function(){pending=null;navigationSequence++;});
      window.addEventListener('pageshow',function(event){if(event.persisted){pending=null;render(entry());}});
      return {open:open,close:close,navigate:navigate,replacePendingNavigation:replacePendingNavigation,locationChanged:locationChanged,restoreView:restoreView,start:function(){render(entry());}};
    }
  };
})();
