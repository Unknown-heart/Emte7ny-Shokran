/* Mobile dock behaviour — written alongside the smoked-glass bar.

   The bar is static markup in index.html: one pill, a single .dock-blob that
   marks the active item, and four buttons (Home, Exams, Settings, More). This
   script does three things: snap the item columns to whole pixels (a
   fractional edge shows as a 1px seam inside the translucent fill), put the
   blob on the active item, and let a finger drag along the bar.

   The frost itself is pure CSS (mobile-dock-glass.css) — a backdrop blur plus a
   dark tint, the way the WhatsApp bar the user sent does it. No filter node, no
   canvas, nothing to rebuild on resize.
*/
(function () {
  'use strict';

  var dock = document.querySelector('.mobile-dock');
  if (!dock) return;
  var blob = dock.querySelector('.dock-blob');
  var items = Array.prototype.slice.call(dock.querySelectorAll('.dock-pill > button'));
  if (!blob || !items.length) return;

  function measure() {
    var box = dock.getBoundingClientRect();
    var style = getComputedStyle(dock);
    var pill = dock.querySelector('.dock-pill');
    var padLeft = pill ? pill.getBoundingClientRect().left - box.left + 1 : 0;
    var padRight = padLeft;
    var inner = box.width - padLeft - padRight;
    return {
      padLeft: padLeft,
      inner: inner,
      column: Math.max(1, Math.floor(inner / items.length))
    };
  }

  function layout() {
    var m = measure();
    dock.style.setProperty('--dock-col', m.column + 'px');
    return m;
  }

  function activeItem() {
    for (var i = 0; i < items.length; i++) {
      if (items[i].classList.contains('is-active')) return items[i];
    }
    return null;
  }

  /* No item is active on views that are not in the bar (results, admin, a bug
     report and so on), and then the blob stays hidden rather than sitting on a
     tab the page is not on. */
  function place(item) {
    if (!item) {
      dock.classList.remove('dock-live');
      return;
    }
    dock.style.setProperty('--blob-x', (item.offsetLeft + item.offsetWidth / 2) + 'px');
    dock.classList.add('dock-live');
  }

  /* app.js calls this after every render of the bar. */
  window.dockSync = function () {
    layout();
    place(activeItem());
  };

  var hold = null;

  function pointerX(event) {
    return event.clientX - dock.getBoundingClientRect().left;
  }

  function nearest(x) {
    var m = measure();
    var index = Math.floor((x - m.padLeft) / m.column);
    if (index < 0) index = 0;
    if (index > items.length - 1) index = items.length - 1;
    return index;
  }

  dock.addEventListener('pointerdown', function (event) {
    if (event.button !== undefined && event.button !== 0) return;
    hold = { id: event.pointerId, startX: event.clientX, moved: false };
    try { dock.setPointerCapture(event.pointerId); } catch (e) {}
  });

  dock.addEventListener('pointermove', function (event) {
    if (!hold || event.pointerId !== hold.id) return;
    if (!hold.moved && Math.abs(event.clientX - hold.startX) < 6) return;
    hold.moved = true;
    dock.classList.add('dock-dragging', 'dock-live');
    dock.style.setProperty('--blob-x', pointerX(event) + 'px');
    var index = nearest(pointerX(event));
    items.forEach(function (item, i) {
      item.classList.toggle('is-pressing', i === index);
    });
  });

  function finish(event, cancel) {
    if (!hold) return;
    var moved = hold.moved;
    hold = null;
    dock.classList.remove('dock-dragging');
    items.forEach(function (item) { item.classList.remove('is-pressing'); });
    try { dock.releasePointerCapture(event.pointerId); } catch (e) {}
    if (cancel || !moved) { window.dockSync(); return; }
    var target = items[nearest(pointerX(event))];
    if (target) {
      target.click();
      window.dockSync();
    }
  }

  dock.addEventListener('pointerup', function (event) { finish(event, false); });
  dock.addEventListener('pointercancel', function (event) { finish(event, true); });

  window.addEventListener('resize', function () { window.dockSync(); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { window.dockSync(); }, 140);
  });

  window.dockSync();
})();
