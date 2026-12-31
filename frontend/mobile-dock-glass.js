/* Mobile dock behaviour — written alongside the liquid-glass bar.

   The bar is static markup in index.html: one pill, a single .dock-lens that
   marks the active item, and four buttons (Home, Exams, Settings, More). This script does three things:
   snap the item columns to whole pixels (a fractional edge shows as a 1px
   seam inside the translucent fill), put the lens on the active item, and let
   a finger drag along the bar.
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
     report and so on), and then the lens stays hidden rather than sitting on a
     tab the page is not on. */
  function place(item) {
    if (!item) {
      dock.classList.remove('dock-live');
      return;
    }
    dock.style.setProperty('--blob-x', (item.offsetLeft + item.offsetWidth / 2) + 'px');
    dock.classList.add('dock-live');
  }

  /* ---- the lens ----------------------------------------------------------
     The bar refracts the page behind it instead of frosting it. Chrome can run
     an SVG filter as a backdrop-filter, so the bar gets a displacement map:
     a radial field that pulls each pixel slightly toward the centre (a gentle
     magnification) and bends it harder near the rim, where a thick glass edge
     would. The map is drawn on a canvas at the bar's exact pixel size and fed
     to feImage, which is why it is rebuilt whenever that size changes.
     Browsers without SVG backdrop filters (Safari) never get the CSS variable
     and keep the plain translucent glass. */

  var LENS_SCALE = 40;          // feDisplacementMap scale, in px
  var LENS_ZOOM = 0.14;         // uniform magnification (14%)
  var LENS_EDGE_X = 5;          // extra bend at the left/right rim, px
  var LENS_EDGE_Y = 4;          // extra bend at the top/bottom rim, px
  var lensSvg = null;
  var lensSize = '';

  function lensSupported() {
    return !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#x)'));
  }

  function lensMap(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    var ctx = c.getContext('2d');
    if (!ctx || !ctx.createImageData) return '';
    var img = ctx.createImageData(c.width, c.height);
    var cx = c.width / 2;
    var cy = c.height / 2;
    var hx = c.width / 2 || 1;
    var hy = c.height / 2 || 1;
    for (var y = 0; y < c.height; y++) {
      for (var x = 0; x < c.width; x++) {
        var nx = (x - cx) / hx;
        var ny = (y - cy) / hy;
        /* pull each pixel toward the centre: that is the magnification. The
           cubic term adds a little more bend at the rim only, and because it
           grows from zero in the middle it never crushes the page into a
           smear band the way a hard rim ramp does. */
        var dx = -(x - cx) * LENS_ZOOM - nx * nx * nx * LENS_EDGE_X;
        var dy = -(y - cy) * LENS_ZOOM - ny * ny * ny * LENS_EDGE_Y;
        var i = (y * c.width + x) * 4;
        img.data[i] = Math.round(255 * (0.5 + dx / LENS_SCALE));
        img.data[i + 1] = Math.round(255 * (0.5 + dy / LENS_SCALE));
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function buildLens() {
    if (!lensSupported()) return;
    var panel = dock.querySelector('.dock-panel');
    if (!panel) return;
    var box = panel.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) return;
    var size = Math.round(box.width) + 'x' + Math.round(box.height);
    if (size === lensSize && lensSvg && lensSvg.parentNode) return;
    var map = lensMap(box.width, box.height);
    if (!map) return;
    lensSize = size;
    if (!lensSvg || !lensSvg.parentNode) {
      lensSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      lensSvg.setAttribute('aria-hidden', 'true');
      lensSvg.setAttribute('width', '0');
      lensSvg.setAttribute('height', '0');
      lensSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      document.body.appendChild(lensSvg);
    }
    /* feImage with no geometry of its own lands at the element's origin at the
       map's own pixel size, so the field lines up with the bar exactly */
    lensSvg.innerHTML =
      '<filter id="dock-lens-filter" x="-10%" y="-10%" width="120%" height="120%" ' +
        'color-interpolation-filters="sRGB">' +
        '<feImage href="' + map + '" result="lensmap"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="lensmap" scale="' + LENS_SCALE + '" ' +
          'xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>';
    dock.style.setProperty('--dock-lens-panel', 'url(#dock-lens-filter)');
  }

  /* app.js calls this after every render of the bar. */
  window.dockSync = function () {
    layout();
    place(activeItem());
    buildLens();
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

  window.addEventListener('resize', function () { lensSize = ''; window.dockSync(); });
  window.addEventListener('orientationchange', function () {
    lensSize = '';
    setTimeout(function () { window.dockSync(); }, 140);
  });

  window.dockSync();
})();
