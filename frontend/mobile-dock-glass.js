/* Mobile dock: glass tiles, one sliding glider, finger-following.
   The glider is a single element positioned behind the tiles; it animates
   between items and follows the finger while the bar is held. */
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
    button.innerHTML='<span class="dock-tile">'+(ICONS[key]||ICONS.more)+'</span><span class="dock-label">'+label+'</span>';
    button.dataset.dockReady='1';
  });

  const glider=dock.querySelector('.dock-glider');
  const buttons=()=>[...dock.querySelectorAll('button')];
  const tileOf=b=>b.querySelector('.dock-tile')||b;
  const centerOf=el=>{const r=el.getBoundingClientRect(),d=dock.getBoundingClientRect();return r.left-d.left+r.width/2};

  function place(x,animate){
    if(!glider)return;
    const t=buttons()[0];if(!t)return;
    const tile=tileOf(t),r=tile.getBoundingClientRect();
    const dockRect=dock.getBoundingClientRect();
    const pad=6;
    glider.style.width=(r.width+pad*2)+'px';
    glider.style.height=(r.height+pad*2)+'px';
    glider.style.transition=animate?'':'none';
    glider.style.transform='translate3d('+(x-r.width/2-pad)+'px,-50%,0)';
    if(!animate)void glider.offsetWidth;
    glider.style.transition='';
  }

  let current=null;
  window.dockSync=function(view,animate){
    const list=buttons();
    let target=list.find(b=>b.classList.contains('is-active'));
    if(!target){
      if(glider)glider.style.opacity='0';
      return;
    }
    if(glider)glider.style.opacity='1';
    current=target;
    place(centerOf(tileOf(target)),animate!==false);
  };

  let drag=null;
  const nearest=x=>{
    const list=buttons();
    let best=list[0],bestD=Infinity;
    list.forEach(b=>{const d=Math.abs(centerOf(tileOf(b))-x);if(d<bestD){bestD=d;best=b}});
    return best;
  };
  dock.addEventListener('pointerdown',e=>{
    if(e.button!==undefined&&e.button!==0)return;
    const list=buttons();
    const first=centerOf(tileOf(list[0])),last=centerOf(tileOf(list[list.length-1]));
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
    place(x,false);
    const b=nearest(x);
    buttons().forEach(x2=>x2.classList.toggle('is-pressing',x2===b));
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
      if(current)place(centerOf(tileOf(current)),true);
    }
  };
  dock.addEventListener('pointerup',endDrag);
  dock.addEventListener('pointercancel',e=>{
    if(!drag)return;
    drag=null;dock.classList.remove('dock-dragging');
    buttons().forEach(b=>b.classList.remove('is-pressing'));
    if(current)place(centerOf(tileOf(current)),true);
  });
  addEventListener('resize',()=>{if(current)place(centerOf(tileOf(current)),false)},{passive:true});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(current)place(centerOf(tileOf(current)),false)});
})();
