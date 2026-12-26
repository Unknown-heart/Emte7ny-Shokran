/* Mobile dock: one icon + one label per item, no decorative lens.
   The old version guessed an icon from the label and drew a glass circle over
   the pressed item; with three real items the guess fell back to the "more"
   dots for two of them and the circle covered the icon. */
(()=>{
  const dock=document.querySelector('.mobile-dock');
  if(!dock||dock.dataset.dockReady==='v2')return;
  dock.dataset.dockReady='v2';
  const g=inner=>'<g transform="translate(12,3)" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+inner+'</g>';
  const wrap=inner=>'<svg viewBox="0 0 48 30" aria-hidden="true"><rect class="dock-bubble" x="0" y="0" width="48" height="30" rx="15" fill="currentColor" opacity="0"></rect>'+g(inner)+'</svg>';
  const ICONS={
    exams:wrap('<path d="M7 3h7l4 4v14H7z"></path><path d="M14 3v4h4"></path><path d="m9.6 13.6 2 2 3.6-3.6"></path>'),
    settings:wrap('<circle cx="12" cy="12" r="3.1"></circle><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.9-1.4-2-3.5-2.2.9a7.7 7.7 0 0 0-2.6-1.5L14.1 2H9.9l-.4 2.1a7.7 7.7 0 0 0-2.6 1.5l-2.2-.9-2 3.5 1.9 1.4a7.7 7.7 0 0 0 0 3l-1.9 1.4 2 3.5 2.2-.9a7.7 7.7 0 0 0 2.6 1.5l.4 2.1h4.2l.4-2.1a7.7 7.7 0 0 0 2.6-1.5l2.2.9 2-3.5z"></path>'),
    more:wrap('<circle cx="5" cy="12" r="1.9"></circle><circle cx="12" cy="12" r="1.9"></circle><circle cx="19" cy="12" r="1.9"></circle>')
  };
  dock.querySelectorAll('button').forEach(button=>{
    if(button.dataset.dockReady)return;
    const label=button.textContent.replace(/<[^>]*>/g,'').trim();
    const key=button.dataset.icon||'more';
    button.innerHTML='<span class="dock-icon">'+(ICONS[key]||ICONS.more)+'</span><span class="dock-label">'+label+'</span>';
    button.dataset.dockReady='1';
  });
  dock.querySelectorAll('.mobile-dock-glass').forEach(el=>el.remove());
})();
