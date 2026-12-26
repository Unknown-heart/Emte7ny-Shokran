/* Mobile dock behaviour, rebuilt against the WhatsApp bar reference (b5.png).
   The bar is static markup in index.html: one pill, three items, and a single
   .dock-bubble element marking the active item.

   The bubble is placed from the active item's own box (--dock-x) and the item
   columns are snapped to whole pixels (--dock-col), because a fractional edge
   inside the translucent fill paints a 1px seam. Both are recomputed whenever
   the bar resizes or the active item changes; while a finger drags along the
   bar the bubble follows the finger instead. */
(function(){
  'use strict';

  var dock = document.querySelector('.mobile-dock');
  if (!dock) return;
  var bubble = dock.querySelector('.dock-bubble');
  var items = Array.prototype.slice.call(dock.querySelectorAll('button'));
  if (!bubble || !items.length) return;

  function metrics(){
    var box = dock.getBoundingClientRect();
    var style = getComputedStyle(dock);
    var padLeft = parseFloat(style.paddingLeft) || 0;
    var padRight = parseFloat(style.paddingRight) || 0;
    var inner = box.width - padLeft - padRight;
    var column = Math.max(1, Math.floor(inner / items.length));
    return { box: box, padLeft: padLeft, padRight: padRight, inner: inner, column: column };
  }

  function layout(){
    var m = metrics();
    dock.style.setProperty('--dock-col', m.column + 'px');
    return m;
  }

  function activeItem(){
    for (var i = 0; i < items.length; i++) {
      if (items[i].classList.contains('is-active')) return items[i];
    }
    return null;
  }

  function centreOf(item){
    return item.offsetLeft + item.offsetWidth / 2;
  }

  /* No dock item is active on some views (the home page is not one of the
     three), and then there is nothing for the bubble to mark: it stays hidden
     rather than sitting on a tab the page is not on. */
  function place(item){
    if (!item) {
      dock.classList.remove('dock-live');
      bubble.style.opacity = '';
      return;
    }
    dock.style.setProperty('--dock-x', centreOf(item) + 'px');
    dock.classList.add('dock-live');
    bubble.style.opacity = '';
  }

  /* Public hook: app.js calls this after every render of the dock. */
  window.dockSync = function(){
    layout();
    place(activeItem());
  };

  var hold = null;

  function pointerX(event){
    return event.clientX - dock.getBoundingClientRect().left;
  }

  function nearest(x){
    var m = metrics();
    var index = Math.floor((x - m.padLeft) / m.column);
    if (index < 0) index = 0;
    if (index > items.length - 1) index = items.length - 1;
    return index;
  }

  function dragTo(x){
    bubble.style.transition = 'none';
    dock.style.setProperty('--dock-x', x + 'px');
  }

  dock.addEventListener('pointerdown', function(event){
    if (event.button !== undefined && event.button !== 0) return;
    hold = { id: event.pointerId, startX: event.clientX, moved: false };
    try { dock.setPointerCapture(event.pointerId); } catch (e) {}
  });

  dock.addEventListener('pointermove', function(event){
    if (!hold || event.pointerId !== hold.id) return;
    if (!hold.moved && Math.abs(event.clientX - hold.startX) < 6) return;
    hold.moved = true;
    dock.classList.add('dock-dragging');
    dock.classList.add('dock-live');
    dragTo(pointerX(event));
    var index = nearest(pointerX(event));
    items.forEach(function(item, i){
      item.classList.toggle('is-pressing', i === index);
    });
  });

  function finish(event, cancel){
    if (!hold) return;
    var moved = hold.moved;
    hold = null;
    dock.classList.remove('dock-dragging');
    items.forEach(function(item){ item.classList.remove('is-pressing'); });
    try { dock.releasePointerCapture(event.pointerId); } catch (e) {}
    bubble.style.transition = '';
    if (cancel || !moved) { window.dockSync(); return; }
    var index = nearest(pointerX(event));
    var target = items[index];
    if (target) {
      target.click();
      window.dockSync();
    }
  }

  dock.addEventListener('pointerup', function(event){ finish(event, false); });
  dock.addEventListener('pointercancel', function(event){ finish(event, true); });

  window.addEventListener('resize', function(){ window.dockSync(); });
  window.addEventListener('orientationchange', function(){ setTimeout(window.dockSync, 120); });

  window.dockSync();
})();
