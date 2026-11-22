/* Happiness: order dock, photo loading states, the scroll-driven display case, pointer tilt and the gallery lightbox.
   No network, no storage, no libraries. Everything here is an enhancement: without it the page is a plain photo grid. */
(function () {
    'use strict';

    var root = document.documentElement;
    var rtl = getComputedStyle(root).direction === 'rtl';
    var hasTimelines = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
    var motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');
    /* The display case needs room to pin: a very short screen (a phone on its side) keeps the grid. */
    var caseOk = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 540px)');

    root.classList.add('js', hasTimelines ? 'sda' : 'no-sda');

    function byId(id) { return document.getElementById(id); }
    function clamp(value, low, high) { return Math.min(high, Math.max(low, value)); }
    function listen(query, handler) {
        if (query.addEventListener) { query.addEventListener('change', handler); } else { query.addListener(handler); }
    }

    /* ---- Order dock: shown on phones once the hero buttons scroll away, hidden once the contact block (same buttons) comes into view ---- */
    var dock = byId('dock');
    var watched = [byId('heroCta'), byId('contact')].filter(Boolean);
    if (dock && watched.length && 'IntersectionObserver' in window) {
        var inView = new Set();
        var seen = false;
        var dockWatch = new IntersectionObserver(function (entries) {
            seen = true;
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { inView.add(entry.target); } else { inView.delete(entry.target); }
            });
            dock.toggleAttribute('data-on', seen && inView.size === 0);
        });
        watched.forEach(function (el) { dockWatch.observe(el); });
    }

    /* ---- Menu jumps glide; ordinary scrolling is left exactly as the browser does it ---- */
    var glideTimer = 0;
    function endGlide() { clearTimeout(glideTimer); root.classList.remove('gliding'); }
    document.addEventListener('click', function (event) {
        var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
        if (!link || !motionOk.matches) { return; }
        root.classList.add('gliding');
        clearTimeout(glideTimer);
        glideTimer = setTimeout(endGlide, 1600);
    });
    window.addEventListener('scrollend', endGlide);

    /* ---- Reveal fallback for browsers without scroll timelines: lift each block once as it enters ---- */
    if (!hasTimelines && 'IntersectionObserver' in window) {
        var fold = window.innerHeight;
        var reveal = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { entry.target.classList.add('is-in'); reveal.unobserve(entry.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        Array.prototype.forEach.call(document.querySelectorAll('.title:not(.hero__title), .about__lead, .head__sub, .menu__item, .quote, .contact__sub, .contact__act'), function (el) {
            if (el.getBoundingClientRect().top < fold) { return; } /* already on screen: leave it where it is */
            el.classList.add('rv');
            reveal.observe(el);
        });
    }

    /* ---- Gallery photos fade in over their own-colour placeholder ---- */
    var links = Array.prototype.slice.call(document.querySelectorAll('#shots .shot__link'));
    var thumbs = links.map(function (link) { return link.querySelector('img'); });
    thumbs.forEach(function (thumb) {
        function arrived() { thumb.classList.add('is-in'); }
        if (thumb.complete) { arrived(); } else { thumb.addEventListener('load', arrived); thumb.addEventListener('error', arrived); }
    });

    /* ---- Pointer tilt: a photo leans a few degrees toward the mouse, or toward a finger resting on it ---- */
    var tiltFrame = 0;
    function tilt(el, event) {
        var box = el.getBoundingClientRect();
        var x = clamp((event.clientX - box.left) / box.width - 0.5, -0.5, 0.5);
        var y = clamp((event.clientY - box.top) / box.height - 0.5, -0.5, 0.5);
        cancelAnimationFrame(tiltFrame);
        tiltFrame = requestAnimationFrame(function () {
            el.classList.add('is-tilting');
            el.style.setProperty('--ty', (x * 9).toFixed(2) + 'deg');
            el.style.setProperty('--tx', (y * -7).toFixed(2) + 'deg');
        });
    }
    function untilt(el) {
        cancelAnimationFrame(tiltFrame);
        el.classList.remove('is-tilting');
        el.style.removeProperty('--tx');
        el.style.removeProperty('--ty');
    }
    function tiltable(el, allowed) {
        function move(event) { if (motionOk.matches && allowed()) { tilt(el, event); } else { untilt(el); } }
        function rest() { untilt(el); }
        el.addEventListener('pointerdown', move);
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', rest);
        el.addEventListener('pointerup', function (event) { if (event.pointerType !== 'mouse') { rest(); } });
        el.addEventListener('pointercancel', rest);
    }
    Array.prototype.forEach.call(document.querySelectorAll('.tilt'), function (el) { tiltable(el, function () { return true; }); });

    /* ---- Display case: five photos on one scroll-driven number ----
       p = which photo is in front (0..4, fractional in between) = how far the page has scrolled through the tall
       track, nothing else. With scroll timelines the browser animates --p itself (css/site.css) and this code only
       reads p for the counter and the buttons; without them it also writes --p. Buttons, swipes and keyboard focus
       all work by scrolling the page to a photo's position, so there is one source of truth and no scroll-jacking. */
    var track = byId('vit');
    var stageIn = byId('vitIn');
    var ring = byId('shots');
    var nowEl = byId('vitNow');
    var prevBtn = byId('vitPrev');
    var nextBtn = byId('vitNext');
    var count = links.length;
    var last = count - 1;
    var cssDriven = hasTimelines && !root.hasAttribute('data-case-js');
    var caseOn = false;
    var front = 0;
    var queued = false;
    var drag = null;
    var draggedAt = 0;

    function span() {
        var box = track.getBoundingClientRect();
        return { top: box.top + window.scrollY, length: box.height - root.clientHeight };
    }
    function progress() {
        var s = span();
        return s.length > 0 ? clamp((window.scrollY - s.top) / s.length, 0, 1) * last : 0;
    }
    function scrollToPhoto(p, behavior) {
        var s = span();
        var top = Math.round(s.top + s.length * clamp(p, 0, last) / last);
        try { window.scrollTo({ top: top, behavior: behavior || 'smooth' }); } catch (ignore) { window.scrollTo(0, top); }
    }
    function paint() {
        queued = false;
        if (!caseOn) { return; }
        var p = progress();
        if (!cssDriven) { stageIn.style.setProperty('--p', p.toFixed(4)); }
        var i = Math.round(p);
        if (i !== front || !nowEl.dataset.set) {
            front = i;
            nowEl.dataset.set = '1';
            nowEl.textContent = String(i + 1);
            prevBtn.setAttribute('aria-disabled', String(i === 0));
            nextBtn.setAttribute('aria-disabled', String(i === last));
            announce(i);
        }
    }
    /* Tell screen readers which photo came to the front, once it has settled there. */
    var sayEl = byId('vitSay');
    var sayTimer = 0;
    var said = 0;
    function announce(i) {
        clearTimeout(sayTimer);
        if (!sayEl) { return; }
        sayTimer = setTimeout(function () {
            if (i === said) { return; }
            said = i;
            var label = links[i].querySelector('.shot__cap');
            sayEl.textContent = 'עוגה ' + (i + 1) + ' מתוך ' + count + (label ? ': ' + label.textContent.trim() : '');
        }, 500);
    }
    function queue() {
        if (!queued) { queued = true; requestAnimationFrame(paint); }
    }
    function setCase() {
        caseOn = caseOk.matches && !!track && count > 1;
        root.classList.toggle('vitrine', caseOn);
        if (!caseOn && stageIn) {
            drag = null;
            stageIn.classList.remove('is-drag');
            stageIn.style.removeProperty('--p');
            stageIn.style.removeProperty('--drag');
        }
        if (caseOn) { paint(); }
    }

    if (track && stageIn && ring && nowEl && prevBtn && nextBtn && count > 1) {
        setCase();
        listen(caseOk, setCase);
        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue);

        prevBtn.addEventListener('click', function () { if (front > 0) { scrollToPhoto(front - 1); } });
        nextBtn.addEventListener('click', function () { if (front < last) { scrollToPhoto(front + 1); } });

        /* Photos near the case are fetched before they turn into view. */
        if ('IntersectionObserver' in window) {
            var near = new IntersectionObserver(function (entries) {
                if (!entries.some(function (entry) { return entry.isIntersecting; })) { return; }
                thumbs.forEach(function (thumb) { thumb.loading = 'eager'; });
                near.disconnect();
            }, { rootMargin: '900px 0px' });
            near.observe(track);
        }

        /* Keyboard: Tab or the arrow keys move between photos, and the focused photo turns to the front. */
        links.forEach(function (link, i) {
            link.addEventListener('focus', function () {
                if (caseOn && !restoring && link.matches(':focus-visible')) { scrollToPhoto(i); }
            });
        });
        ring.addEventListener('keydown', function (event) {
            var at = links.indexOf(document.activeElement);
            if (!caseOn || at < 0 || event.altKey || event.ctrlKey || event.metaKey) { return; }
            var forward = rtl ? 'ArrowLeft' : 'ArrowRight';
            var back = rtl ? 'ArrowRight' : 'ArrowLeft';
            var to = event.key === forward ? at + 1 : event.key === back ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
            if (to < 0 || to > last) { return; }
            event.preventDefault();
            links[to].focus();
        });

        /* Swipe or drag sideways: the photos follow the finger, then the page scrolls to the photo they land on.
           In a right-to-left page the next photo waits on the left, so dragging right brings it in. */
        ring.addEventListener('pointerdown', function (event) {
            if (!caseOn || event.button > 0 || drag || event.isPrimary === false) { return; }
            drag = { id: event.pointerId, x: event.clientX, from: progress(), by: 0, moving: false };
        });
        ring.addEventListener('pointermove', function (event) {
            if (!drag || event.pointerId !== drag.id) { return; }
            var dx = event.clientX - drag.x;
            if (!drag.moving) {
                if (Math.abs(dx) < 8) { return; }
                drag.moving = true;
                stageIn.classList.add('is-drag');
                try { ring.setPointerCapture(drag.id); } catch (ignore) { /* the pointer is already gone */ }
            }
            var unit = Math.max(180, ring.clientWidth * 0.5);
            drag.by = clamp((rtl ? 1 : -1) * dx / unit, -drag.from - 0.3, last - drag.from + 0.3);
            stageIn.style.setProperty('--drag', drag.by.toFixed(4));
        });
        function drop(event) {
            if (!drag || (event && event.pointerId !== drag.id)) { return; }
            var d = drag;
            drag = null;
            if (!d.moving || !caseOn) { return; }
            draggedAt = Date.now();
            var landed = d.from + d.by;
            /* a drag of about a fifth of the way already commits to the neighbouring photo */
            var target = clamp(Math.round(landed + (d.by > 0 ? 0.32 : -0.32)), 0, last);
            /* hand the offset over to the scroll position in one frame, so nothing jumps */
            scrollToPhoto(landed, 'instant');
            stageIn.style.setProperty('--drag', (landed - clamp(landed, 0, last)).toFixed(4));
            paint();
            requestAnimationFrame(function () {
                stageIn.classList.remove('is-drag');
                stageIn.style.setProperty('--drag', '0');
                scrollToPhoto(target);
            });
        }
        ring.addEventListener('dragstart', function (event) { event.preventDefault(); });
        ring.addEventListener('pointerup', drop);
        ring.addEventListener('pointercancel', drop);

        /* the photo in front leans toward the pointer */
        links.forEach(function (link, i) {
            tiltable(link.querySelector('.shot__frame'), function () { return caseOn && i === front && !drag; });
            link.querySelector('.shot__frame').classList.add('tilt');
        });
    }

    /* ---- Lightbox ---- */
    var dialog = byId('lightbox');
    if (!dialog || typeof dialog.showModal !== 'function' || !links.length) { return; }

    var img = byId('lbImg');
    var counter = byId('lbCount');
    var cap = byId('lbCap');
    var stage = byId('lbStage');
    var index = 0;
    var restoring = false;
    var expected = false;
    var busy = false;

    var items = links.map(function (link, i) {
        var label = link.querySelector('.shot__cap');
        return {
            src: link.getAttribute('data-full') || link.getAttribute('href'),
            w: Number(link.getAttribute('data-w')) || thumbs[i].naturalWidth,
            h: Number(link.getAttribute('data-h')) || thumbs[i].naturalHeight,
            alt: thumbs[i].getAttribute('alt') || '',
            label: label ? label.textContent.trim() : ''
        };
    });

    function wrap(i) { return (i + items.length) % items.length; }

    function show(i, swap) {
        index = wrap(i);
        var item = items[index];
        img.classList.remove('is-swap');
        img.width = item.w;
        img.height = item.h;
        img.alt = item.alt;
        img.src = item.src;
        if (swap) {
            void img.offsetWidth; /* restart the fade */
            img.classList.add('is-swap');
        }
        counter.textContent = (index + 1) + ' / ' + items.length;
        cap.textContent = item.label;
        var next = new Image();
        next.src = items[wrap(index + 1)].src;
    }

    /* Resolve once the full photo is decoded, or after a short wait: the open never hangs on the network. */
    function ready(i) {
        return new Promise(function (resolve) {
            var probe = new Image();
            var timer = setTimeout(resolve, 350);
            function done() { clearTimeout(timer); resolve(); }
            probe.src = items[i].src;
            if (probe.decode) { probe.decode().then(done, done); } else { probe.onload = done; probe.onerror = done; }
        });
    }

    /* Run a change as a View Transition that morphs `from` into `to` (the tapped photo into the large one, and back). */
    function morph(from, to, change) {
        if (!document.startViewTransition || !motionOk.matches) { change(); return Promise.resolve(); }
        from.style.viewTransitionName = 'shot';
        var transition = document.startViewTransition(function () {
            from.style.viewTransitionName = '';
            change();
            to.style.viewTransitionName = 'shot';
        });
        function clear() { from.style.viewTransitionName = ''; to.style.viewTransitionName = ''; }
        return transition.finished.then(clear, clear);
    }

    function open(i) {
        if (busy || dialog.open) { return; }
        busy = true;
        ready(i).then(function () {
            return morph(thumbs[i], img, function () { show(i, false); dialog.showModal(); });
        }).then(function () { busy = false; }, function () { busy = false; });
    }

    function close() {
        if (busy || !dialog.open) { return; }
        busy = true;
        var i = index;
        function shut() {
            restoring = true;
            expected = true;
            dialog.close();
            links[i].focus({ preventScroll: true }); /* focus returns to the photo last viewed */
            restoring = false;
        }
        /* the display case turns to the photo last viewed, so the large photo lands back on its own thumbnail */
        if (caseOn && i !== front) { scrollToPhoto(i, 'instant'); paint(); }
        morph(img, thumbs[i], shut).then(function () { busy = false; }, function () { busy = false; });
    }

    links.forEach(function (link, i) {
        link.addEventListener('click', function (event) {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) { return; }
            event.preventDefault();
            if (Date.now() - draggedAt < 350) { return; } /* the end of a swipe is not a tap */
            /* a tap on a photo waiting at the side brings it to the front; a tap on the front photo enlarges it */
            if (caseOn && i !== front && event.detail > 0) { scrollToPhoto(i); return; }
            open(i);
        });
    });

    byId('lbClose').addEventListener('click', close);
    byId('lbNext').addEventListener('click', function () { show(index + 1, true); });
    byId('lbPrev').addEventListener('click', function () { show(index - 1, true); });
    dialog.addEventListener('cancel', function (event) { event.preventDefault(); close(); }); /* Escape */
    /* A close this code did not start (the browser lets a repeated Escape through): still land on the photo last viewed. */
    dialog.addEventListener('close', function () {
        if (expected) { expected = false; return; }
        busy = false;
        if (caseOn && index !== front) { scrollToPhoto(index, 'instant'); paint(); }
        restoring = true;
        links[index].focus({ preventScroll: true });
        restoring = false;
    });

    /* In a right-to-left page the next photo lies to the left. */
    dialog.addEventListener('keydown', function (event) {
        if (event.altKey || event.ctrlKey || event.metaKey) { return; }
        var forward = rtl ? 'ArrowLeft' : 'ArrowRight';
        var back = rtl ? 'ArrowRight' : 'ArrowLeft';
        if (event.key === forward) { event.preventDefault(); show(index + 1, true); }
        else if (event.key === back) { event.preventDefault(); show(index - 1, true); }
        else if (event.key === 'Home') { event.preventDefault(); show(0, true); }
        else if (event.key === 'End') { event.preventDefault(); show(items.length - 1, true); }
        else if (event.key === 'Tab') { keepFocusInside(event); }
    });

    /* The native dialog lets Tab leave to the browser toolbar; keep it cycling over the dialog's own controls. */
    function keepFocusInside(event) {
        var controls = Array.prototype.slice.call(dialog.querySelectorAll('button, a[href]'));
        var first = controls[0];
        var final = controls[controls.length - 1];
        var active = document.activeElement;
        if (event.shiftKey && (active === first || !dialog.contains(active))) { event.preventDefault(); final.focus(); }
        else if (!event.shiftKey && (active === final || !dialog.contains(active))) { event.preventDefault(); first.focus(); }
    }

    /* Close when a press both starts and ends on the empty area around the photo. */
    var pressedOutside = false;
    var swiped = false;
    function isOutside(target) { return target === dialog || target === stage; }
    dialog.addEventListener('pointerdown', function (event) { pressedOutside = isOutside(event.target); });
    dialog.addEventListener('click', function (event) {
        if (pressedOutside && isOutside(event.target) && !swiped) { close(); }
        pressedOutside = false;
    });

    /* Swipe: dragging the photo toward the reading-start side brings the next one, as in native RTL galleries. */
    var startX = null;
    var startY = 0;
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
        show(index + (towardStart ? 1 : -1), true);
    });
    stage.addEventListener('pointercancel', function () { startX = null; });
}());
