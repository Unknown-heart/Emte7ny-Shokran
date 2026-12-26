/* Mobile dock behaviour, rebuilt against the WhatsApp bar reference (b5.png).
   The bar is static markup in index.html: one pill, three items, and a single
   .dock-bubble element marking the active item. The bubble's resting place is
   pure CSS, driven by data-i on the dock, so it is right even before this
   script runs; the script only keeps data-i in step with the active item and
   takes over while a finger drags along the bar. */
(function(){
  'use strict';

  var dock = document.querySelector('.mobile-dock');
  if (!dock) return;
  var bubble = dock.querySelector('.dock-bubble');
  var items = Array.prototype.slice.call(dock.querySelectorAll('button'));
  if (!bubble || !items.length) return;

  function activeItem(){
    for (var i = 0; i < items.length; i++) {
      if (items[i].classList.contains('is-active')) return items[i];
    }
    return null;
  }

  function show(index){
    if (index === null || index < 0) {
      dock.removeAttribute('data-i');
      bubble.style.opacity = '0';
      return;
    }
    bubble.style.opacity = '1';
    dock.setAttribute('data-i', String(index));
  }

  /* Public hook: app.js calls this after every render of the dock. */
  window.dockSync = function(){
    var current = activeItem();
    show(current ? items.indexOf(current) : null);
  };

  var hold = null;

  function pointerX(event){
    var box = dock.getBoundingClientRect();
    return event.clientX - box.left;
  }

  function nearest(x){
    var box = dock.getBoundingClientRect();
    var style = getComputedStyle(dock);
    var padLeft = parseFloat(style.paddingLeft) || 0;
    var padRight = parseFloat(style.paddingRight) || 0;
    var slot = (box.width - padLeft - padRight) / items.length;
    var index = Math.floor((x - padLeft) / slot);
    if (index < 0) index = 0;
    if (index > items.length - 1) index = items.length - 1;
    return index;
  }

  function dragTo(x){
    bubble.style.transition = 'none';
    bubble.style.left = x + 'px';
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
    bubble.style.opacity = '1';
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
    bubble.style.left = '';
    if (cancel || !moved) { window.dockSync(); return; }
    var index = nearest(pointerX(event));
    var target = items[index];
    if (target) {
      dock.setAttribute('data-i', String(index));
      target.click();
      window.dockSync();
    }
  }

  dock.addEventListener('pointerup', function(event){ finish(event, false); });
  dock.addEventListener('pointercancel', function(event){ finish(event, true); });

  window.dockSync();
})();
