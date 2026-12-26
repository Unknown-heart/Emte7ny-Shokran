/* Mobile dock: one glass pill, bare icons, and a single circular bubble that
   marks the active item. The bubble slides between items with a spring curve
   and follows the finger while the bar is held. */
(()=>{
  const dock=document.querySelector('.mobile-dock');
  if(!dock)return;
  const ICONS={
    exams:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="m9.6 13.6 2 2 3.6-3.6"/></svg>',
    settings:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.9-1.4-2-3.5-2.2.9a7.7 7.7 0 0 0-2.6-1.5L14.1 2H9.9l-.4 2.1a7.7 7.7 0 0 0-2.6 1.5l-2.2-.9-2 3.5 1.9 1.4a7.7 7.7 0 0 0 0 3l-1.9 1.4 2 3.5 2.2-.9a7.7 7.7 0 0 0 2.6 1.5l.4 2.1h4.2l.4-2.1a7.7 7.7 0 0 0 2.6-1.5l2.2.9 2-3.5z"/></svg>',
    more:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>'
  };

  if(!dock.querySelector('.dock-glider')){
    const glider=document.createElement('span');
    glider.className='dock-glider';
    glider.setAttribute('aria-hidden','true');
    dock.insertBefore(glider,dock.firstChild);
  }

  dock.querySelectorAll('button').forEach(button=>{
    if(button.dataset.dockReady)return;
    const label=button.textContent.replace(/<[^>]*>/g,'').trim();
    const key=button.dataset.icon||'more';
    button.innerHTML='<span class="dock-icon">'+(ICONS[key]||ICONS.more)+'</span><span class="dock-label">'+label+'</span>';
    button.dataset.dockReady='1';
  });

  const glider=dock.querySelector('.dock-glider');
  const buttons=()=>[...dock.querySelectorAll('button')];
  const iconOf=b=>b.querySelector('.dock-icon')||b;

  /* Centre point of an item's icon, in dock coordinates. The bubble is
     centred on the icon, not on the whole button. */
  function centerOf(el){
    const r=el.getBoundingClientRect(),d=dock.getBoundingClientRect();
    return {x:r.left-d.left+r.width/2,y:r.top-d.top+r.height/2};
  }

  function place(pt,animate){
    if(!glider)return;
    const w=glider.offsetWidth||48,h=glider.offsetHeight||48;
    if(animate===false)glider.style.transition='none';
    glider.style.transform='translate3d('+(pt.x-w/2)+'px,'+(pt.y-h/2)+'px,0)';
    if(animate===false){void glider.offsetWidth;glider.style.transition='';}
  }

  let current=null;
  window.dockSync=function(view,animate){
    const target=buttons().find(b=>b.classList.contains('is-active'));
    if(!target){
      if(glider)glider.style.opacity='0';
      current=null;
      return;
    }
    if(glider)glider.style.opacity='1';
    current=target;
    place(centerOf(iconOf(target)),animate!==false);
  };

  let drag=null;
  const nearest=x=>{
    const list=buttons();
    let best=list[0],bestD=Infinity;
    list.forEach(b=>{const d=Math.abs(centerOf(iconOf(b)).x-x);if(d<bestD){bestD=d;best=b}});
    return best;
  };
  dock.addEventListener('pointerdown',e=>{
    if(e.button!==undefined&&e.button!==0)return;
    const list=buttons();
    if(!list.length)return;
    const first=centerOf(iconOf(list[0])).x,last=centerOf(iconOf(list[list.length-1])).x;
    drag={started:false,first,last,x:e.clientX};
    dock.classList.add('dock-dragging');
    try{dock.setPointerCapture(e.pointerId)}catch(_){}
  });
  dock.addEventListener('pointermove',e=>{
    if(!drag)return;
    const d=dock.getBoundingClientRect();
    const x=Math.max(drag.first,Math.min(drag.last,e.clientX-d.left));
    if(!drag.started&&Math.abs(e.clientX-drag.x)<6)return;
    drag.started=true;
    if(glider)glider.style.opacity='1';
    const icon=iconOf(nearest(x));
    place(centerOf(icon),false);
    const b=nearest(x);
    buttons().forEach(el=>el.classList.toggle('is-pressing',el===b));
  });
  const endDrag=e=>{
    if(!drag)return;
    const wasDrag=drag.started;
    dock.classList.remove('dock-dragging');
    buttons().forEach(b=>b.classList.remove('is-pressing'));
    if(wasDrag){
      const d=dock.getBoundingClientRect();
      const x=Math.max(drag.first,Math.min(drag.last,e.clientX-d.left));
      const b=nearest(x);
      drag=null;
      if(b){b.click()}
    }else{
      drag=null;
      if(current)place(centerOf(iconOf(current)),true);
    }
  };
  dock.addEventListener('pointerup',endDrag);
  dock.addEventListener('pointercancel',()=>{
    if(!drag)return;
    drag=null;dock.classList.remove('dock-dragging');
    buttons().forEach(b=>b.classList.remove('is-pressing'));
    if(current)place(centerOf(iconOf(current)),true);
  });
  addEventListener('resize',()=>{if(current)place(centerOf(iconOf(current)),false)},{passive:true});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(current)place(centerOf(iconOf(current)),false)});
})();
