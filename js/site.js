/* Happiness: order dock + gallery lightbox. No network, no storage. */
(function () {
    'use strict';

    document.documentElement.classList.add('js');

    /* ---- Order dock: shown on phones once the hero buttons scroll away, hidden once the contact block (same buttons) comes into view ---- */
    var dock = document.getElementById('dock');
    var watched = [document.getElementById('heroCta'), document.getElementById('contact')].filter(Boolean);
    if (dock && watched.length && 'IntersectionObserver' in window) {
        var inView = new Set();
        var seen = false;
        var io = new IntersectionObserver(function (entries) {
            seen = true;
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { inView.add(entry.target); } else { inView.delete(entry.target); }
            });
            dock.toggleAttribute('data-on', seen && inView.size === 0);
        });
        watched.forEach(function (el) { io.observe(el); });
    }

    /* ---- Lightbox ---- */
    var dialog = document.getElementById('lightbox');
    var links = Array.prototype.slice.call(document.querySelectorAll('#shots .shot__link'));
    if (!dialog || typeof dialog.showModal !== 'function' || !links.length) { return; }

    var img = document.getElementById('lbImg');
    var count = document.getElementById('lbCount');
    var cap = document.getElementById('lbCap');
    var stage = document.getElementById('lbStage');
    var rtl = getComputedStyle(document.documentElement).direction === 'rtl';
    var index = 0;

    var items = links.map(function (link) {
        var thumb = link.querySelector('img');
        var label = link.querySelector('.shot__cap');
        return {
            src: link.getAttribute('data-full') || link.getAttribute('href'),
            w: Number(link.getAttribute('data-w')) || thumb.naturalWidth,
            h: Number(link.getAttribute('data-h')) || thumb.naturalHeight,
            alt: thumb.getAttribute('alt') || '',
            label: label ? label.textContent.trim() : ''
        };
    });

    function wrap(i) { return (i + items.length) % items.length; }

    function show(i) {
        index = wrap(i);
        var item = items[index];
        img.style.animation = 'none';
        img.width = item.w;
        img.height = item.h;
        img.alt = item.alt;
        img.src = item.src;
        void img.offsetWidth; /* restart the fade */
        img.style.animation = '';
        count.textContent = (index + 1) + ' / ' + items.length;
        cap.textContent = item.label;
        var next = new Image();
        next.src = items[wrap(index + 1)].src;
    }

    function open(i) {
        show(i);
        if (!dialog.open) { dialog.showModal(); }
    }

    links.forEach(function (link, i) {
        link.addEventListener('click', function (event) {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) { return; }
            event.preventDefault();
            open(i);
        });
    });

    document.getElementById('lbClose').addEventListener('click', function () { dialog.close(); });
    document.getElementById('lbNext').addEventListener('click', function () { show(index + 1); });
    document.getElementById('lbPrev').addEventListener('click', function () { show(index - 1); });

    /* In a right-to-left page the next photo lies to the left. */
    dialog.addEventListener('keydown', function (event) {
        var forward = rtl ? 'ArrowLeft' : 'ArrowRight';
        var back = rtl ? 'ArrowRight' : 'ArrowLeft';
        if (event.key === forward) { event.preventDefault(); show(index + 1); }
        else if (event.key === back) { event.preventDefault(); show(index - 1); }
        else if (event.key === 'Home') { event.preventDefault(); show(0); }
        else if (event.key === 'End') { event.preventDefault(); show(items.length - 1); }
        else if (event.key === 'Tab') { keepFocusInside(event); }
    });

    /* The native dialog lets Tab leave to the browser toolbar; keep it cycling over the three controls. */
    function keepFocusInside(event) {
        var controls = Array.prototype.slice.call(dialog.querySelectorAll('button'));
        var first = controls[0];
        var last = controls[controls.length - 1];
        var active = document.activeElement;
        if (event.shiftKey && (active === first || !dialog.contains(active))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (active === last || !dialog.contains(active))) { event.preventDefault(); first.focus(); }
    }

    /* Close when a press both starts and ends on the empty area around the photo. */
    var pressedOutside = false;
    function isOutside(target) { return target === dialog || target === stage; }
    dialog.addEventListener('pointerdown', function (event) { pressedOutside = isOutside(event.target); });
    dialog.addEventListener('click', function (event) {
        if (pressedOutside && isOutside(event.target) && !swiped) { dialog.close(); }
        pressedOutside = false;
    });

    /* Swipe: dragging the photo toward the reading-start side brings the next one, as in native RTL galleries. */
    var startX = null;
    var startY = 0;
    var swiped = false;
    stage.addEventListener('pointerdown', function (event) {
        if (event.target.closest('button')) { startX = null; return; }
        startX = event.clientX;
        startY = event.clientY;
        swiped = false;
    });
    stage.addEventListener('pointerup', function (event) {
        if (startX === null) { return; }
        var dx = event.clientX - startX;
        var dy = event.clientY - startY;
        startX = null;
        if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.5) { return; }
        swiped = true;
        var towardStart = rtl ? dx > 0 : dx < 0;
        show(index + (towardStart ? 1 : -1));
    });
    stage.addEventListener('pointercancel', function () { startX = null; });
}());
