/* Happiness — Bento Cake Bakery — Main JS (v2) */

(function () {
    'use strict';

    // --- Focus Trap Utility ---
    function createFocusTrap(container) {
        var focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
        function handler(e) {
            if (e.key !== 'Tab') return;
            var focusable = container.querySelectorAll(focusableSelector);
            if (focusable.length === 0) return;
            var first = focusable[0];
            var last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
        return {
            activate: function () { container.addEventListener('keydown', handler); },
            deactivate: function () { container.removeEventListener('keydown', handler); }
        };
    }

    // --- Sticky Nav + Active Section Tracking (optimized) ---
    var nav = document.getElementById('nav');
    var navLinksAll = document.querySelectorAll('.nav-links a[data-section]');
    var sections = document.querySelectorAll('section[id], footer[id]');
    var sectionCache = [];
    var scrollTicking = false;

    function cacheSectionPositions() {
        sectionCache = [];
        sections.forEach(function (section) {
            sectionCache.push({
                id: section.getAttribute('id'),
                top: section.offsetTop,
                height: section.offsetHeight
            });
        });
    }

    function handleScroll() {
        nav.classList.toggle('scrolled', window.scrollY > 50);
        var scrollPos = window.scrollY + 120;
        for (var i = 0; i < sectionCache.length; i++) {
            var s = sectionCache[i];
            if (scrollPos >= s.top && scrollPos < s.top + s.height) {
                navLinksAll.forEach(function (link) {
                    link.classList.toggle('active', link.getAttribute('data-section') === s.id);
                });
                break;
            }
        }
        scrollTicking = false;
    }

    function onScroll() {
        if (!scrollTicking) {
            requestAnimationFrame(handleScroll);
            scrollTicking = true;
        }
    }

    cacheSectionPositions();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', cacheSectionPositions);
    handleScroll();

    // --- Mobile Menu ---
    var toggle = document.getElementById('navToggle');
    var links = document.getElementById('navLinks');
    var backdrop = document.getElementById('navBackdrop');
    var menuTrap = createFocusTrap(links);

    function openMenu() {
        toggle.classList.add('active');
        toggle.setAttribute('aria-expanded', 'true');
        links.classList.add('open');
        backdrop.classList.add('visible');
        document.body.style.overflow = 'hidden';
        menuTrap.activate();
        links.querySelector('a').focus();
    }

    function closeMenu() {
        toggle.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
        links.classList.remove('open');
        backdrop.classList.remove('visible');
        document.body.style.overflow = '';
        menuTrap.deactivate();
    }

    toggle.addEventListener('click', function () {
        if (links.classList.contains('open')) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    backdrop.addEventListener('click', closeMenu);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && links.classList.contains('open')) {
            closeMenu();
            toggle.focus();
        }
    });

    links.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeMenu);
    });

    // --- Scroll Animations with Stagger ---
    var animatedElements = document.querySelectorAll('.animate-on-scroll');

    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -30px 0px'
        });

        animatedElements.forEach(function (el) {
            observer.observe(el);
        });
    } else {
        animatedElements.forEach(function (el) {
            el.classList.add('visible');
        });
    }

    // --- Gallery Lightbox ---
    var lightbox = document.getElementById('lightbox');
    var lightboxImg = document.getElementById('lightboxImg');
    var lightboxCounter = document.getElementById('lightboxCounter');
    var galleryItems = document.querySelectorAll('.gallery-item');
    var currentIndex = 0;

    var images = [];
    var alts = [];
    galleryItems.forEach(function (item) {
        var img = item.querySelector('img');
        if (img) {
            images.push(img);
            alts.push(img.alt);
        }
    });

    // Resolve the file at open time: lazy images have no currentSrc until they
    // load, and reading it at startup made the lightbox fetch the PNG fallback.
    function bestSrc(img) {
        if (img.currentSrc) return img.currentSrc;
        var source = img.parentNode.querySelector('source[type="image/webp"]');
        return source ? source.getAttribute('srcset') : img.src;
    }

    function updateCounter() {
        lightboxCounter.textContent = (currentIndex + 1) + ' / ' + images.length;
    }

    function openLightbox(index) {
        currentIndex = index;
        lightboxImg.src = bestSrc(images[currentIndex]);
        lightboxImg.alt = alts[currentIndex];
        lightboxImg.style.opacity = '1';
        updateCounter();
        if (typeof lightbox.showModal === 'function') {
            lightbox.showModal();
            // Stop the page behind the dialog from scrolling.
            document.documentElement.classList.add('lightbox-open');
            document.querySelector('.lightbox-close').focus();
        }
    }

    function closeLightbox() {
        if (lightbox.open) lightbox.close();
    }

    // Runs for every way of closing (button, backdrop, Escape).
    lightbox.addEventListener('close', function () {
        document.documentElement.classList.remove('lightbox-open');
        lightboxImg.removeAttribute('src');
    });

    function navigate(direction) {
        currentIndex = (currentIndex + direction + images.length) % images.length;
        lightboxImg.style.opacity = '0';
        var newSrc = bestSrc(images[currentIndex]);
        var tempImg = new Image();
        tempImg.onload = function () {
            if (!lightbox.open) return; // closed while the next image was loading
            lightboxImg.src = newSrc;
            lightboxImg.alt = alts[currentIndex];
            lightboxImg.style.opacity = '1';
        };
        tempImg.src = newSrc;
        updateCounter();
    }

    galleryItems.forEach(function (item) {
        item.addEventListener('click', function () {
            var idx = parseInt(item.getAttribute('data-index'), 10);
            openLightbox(idx);
        });
    });

    galleryItems.forEach(function (item) {
        item.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                var idx = parseInt(item.getAttribute('data-index'), 10);
                openLightbox(idx);
            }
        });
    });

    document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    document.querySelector('.lightbox-prev').addEventListener('click', function () { navigate(-1); });
    document.querySelector('.lightbox-next').addEventListener('click', function () { navigate(1); });

    lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
    });

    // Touch swipe support for lightbox
    var touchStartX = 0;
    lightbox.addEventListener('touchstart', function (e) {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
        var diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 50) {
            // RTL: swipe right = prev, swipe left = next
            navigate(diff > 0 ? -1 : 1);
        }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
        if (!lightbox.open) return;
        if (e.key === 'Escape') closeLightbox();
        // RTL: ArrowRight = visually previous, ArrowLeft = visually next
        if (e.key === 'ArrowRight') navigate(-1);
        if (e.key === 'ArrowLeft') navigate(1);
    });

    // --- Floating WhatsApp Button (show after scroll) ---
    var fab = document.getElementById('fabWhatsapp');
    var fabObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            // Show FAB when hero is NOT in view
            fab.classList.toggle('visible', !entry.isIntersecting);
        });
    }, { threshold: 0.3 });

    fabObserver.observe(document.getElementById('hero'));

    // --- Dynamic Copyright Year ---
    var yearEl = document.querySelector('.footer-bottom p');
    if (yearEl) {
        yearEl.textContent = yearEl.textContent.replace(/\d{4}/, new Date().getFullYear());
    }
})();
