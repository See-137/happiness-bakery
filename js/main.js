/* Happiness — Bento Cake Bakery — Main JS (v2) */

(function () {
    'use strict';

    // --- Sticky Nav + Active Section Tracking ---
    var nav = document.getElementById('nav');
    var navLinksAll = document.querySelectorAll('.nav-links a[data-section]');
    var sections = document.querySelectorAll('section[id]');

    function handleScroll() {
        nav.classList.toggle('scrolled', window.scrollY > 50);

        // Active nav link based on scroll position
        var scrollPos = window.scrollY + 120;
        sections.forEach(function (section) {
            var top = section.offsetTop;
            var height = section.offsetHeight;
            var id = section.getAttribute('id');
            if (scrollPos >= top && scrollPos < top + height) {
                navLinksAll.forEach(function (link) {
                    link.classList.toggle('active', link.getAttribute('data-section') === id);
                });
            }
        });
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // --- Mobile Menu ---
    var toggle = document.getElementById('navToggle');
    var links = document.getElementById('navLinks');
    var backdrop = document.getElementById('navBackdrop');

    function openMenu() {
        toggle.classList.add('active');
        links.classList.add('open');
        backdrop.classList.add('visible');
        document.body.style.overflow = 'hidden';
    }

    function closeMenu() {
        toggle.classList.remove('active');
        links.classList.remove('open');
        backdrop.classList.remove('visible');
        document.body.style.overflow = '';
    }

    toggle.addEventListener('click', function () {
        if (links.classList.contains('open')) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    backdrop.addEventListener('click', closeMenu);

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
            images.push(img.src);
            alts.push(img.alt);
        }
    });

    function updateCounter() {
        lightboxCounter.textContent = (currentIndex + 1) + ' / ' + images.length;
    }

    function openLightbox(index) {
        currentIndex = index;
        lightboxImg.src = images[currentIndex];
        lightboxImg.alt = alts[currentIndex];
        updateCounter();
        lightbox.showModal();
    }

    function closeLightbox() {
        lightbox.close();
        lightboxImg.src = '';
    }

    function navigate(direction) {
        currentIndex = (currentIndex + direction + images.length) % images.length;
        lightboxImg.src = images[currentIndex];
        lightboxImg.alt = alts[currentIndex];
        updateCounter();
    }

    galleryItems.forEach(function (item) {
        item.addEventListener('click', function () {
            var idx = parseInt(item.getAttribute('data-index'), 10);
            openLightbox(idx);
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
            // RTL: swipe right = next, swipe left = prev
            navigate(diff > 0 ? 1 : -1);
        }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
        if (!lightbox.open) return;
        if (e.key === 'Escape') closeLightbox();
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
    var copyrightEl = document.querySelector('.footer-bottom p');
    if (copyrightEl) {
        copyrightEl.textContent = '\u00A9 ' + new Date().getFullYear() + ' Happiness. כל הזכויות שמורות.';
    }
})();
