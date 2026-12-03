(function() {
                'use strict';
    ['copy', 'cut', 'dragstart', 'contextmenu'].forEach(function(type) {
        document.addEventListener(type, function(event) {
            event.preventDefault();
        });
    });
    document.addEventListener('click', function(event) {
        var link = event.target.closest('a[href]');
        if (link && link.querySelector('img') && !link.textContent.trim())
            event.preventDefault();
    }, true);
    document.querySelectorAll('img').forEach(function(image) {
        image.draggable = false;
    });

                var header = document.getElementById('siteHeader');
                var headerScrolled = null;
                var headerQueued = false;
                function applyHeader() {
                    headerQueued = false;
                    var next = window.scrollY > 10;
                    if (next === headerScrolled)
                        return;
                    headerScrolled = next;
                    header.classList.toggle('is-scrolled', next);
                }
                function onScroll() {
                    if (headerQueued)
                        return;
                    headerQueued = true;
                    requestAnimationFrame(applyHeader);
                }
                applyHeader();
                window.addEventListener('scroll', onScroll, {
                    passive: true
                });

                var toggle = document.getElementById('navToggle');
                var nav = document.getElementById('nav');
                var mobile = window.matchMedia('(max-width: 900px)');
                var outsideNav = [document.querySelector('main'), document.querySelector('footer'), document.querySelector('.float-wa'), document.querySelector('.mobile-enquiry')];
                function setNav(open, restoreFocus) {
                    document.body.classList.toggle('nav-open', open);
                    toggle.setAttribute('aria-expanded', String(open));
                    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
                    nav.inert = mobile.matches && !open;
                    outsideNav.forEach(function(el) {
                        if (el)
                            el.inert = open;
                    });
                    if (open)
                        nav.querySelector('a').focus();
                    else if (restoreFocus)
                        toggle.focus();
                }
                toggle.addEventListener('click', function() {
                    setNav(toggle.getAttribute('aria-expanded') !== 'true', true);
                });
                header.querySelector('.logo').addEventListener('click', function() {
                    if (toggle.getAttribute('aria-expanded') === 'true')
                        setNav(false, false);
                });
                nav.addEventListener('click', function(event) {
                    var link = event.target.closest('a');
                    if (!link || !mobile.matches)
                        return;
                    setNav(false, true);
                    var href = link.getAttribute('href');
                    if (href.charAt(0) === '#') {
                        var target = document.querySelector(href);
                        if (target) {
                            target.setAttribute('tabindex', '-1');
                            target.focus({
                                preventScroll: true
                            });
                        }
                    }
                });
                document.addEventListener('keydown', function(event) {
                    if (toggle.getAttribute('aria-expanded') !== 'true')
                        return;
                    if (event.key === 'Escape') {
                        setNav(false, true);
                        return;
                    }
                    if (event.key !== 'Tab')
                        return;
                    var links = Array.from(nav.querySelectorAll('a'));
                    var focusable = links.concat(toggle);
                    var index = focusable.indexOf(document.activeElement);
                    event.preventDefault();
                    focusable[(index + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length].focus();
                });
                function syncNav() {
                    setNav(false, false);
                }
                mobile.addEventListener('change', syncNav);
                syncNav();

                var emailButton = document.querySelector('.cta-btns .btn-outline[href^="mailto:"]');
                if (emailButton) {
                    var emailLabel = emailButton.querySelector('[data-email-label]');
                    if (emailLabel) {
                        var emailResetTimer;
                        var defaultEmailLabel = emailLabel.textContent;
                        emailButton.addEventListener('click', function(event) {
                            event.preventDefault();
                            window.clearTimeout(emailResetTimer);
                            emailLabel.textContent = emailButton.href.replace(/^mailto:/i, '');
                            emailResetTimer = window.setTimeout(function() {
                                emailLabel.textContent = defaultEmailLabel;
                            }, 6500);
                        });
                    }
                }

                /* Lazy art announces itself once decoded; anything already cached is opaque
     from the first frame, so a second visit never flickers. */
                var mediaImages = document.querySelectorAll('.card-media .art');
                if (mediaImages.length) {
                    document.documentElement.classList.add('js-media');
                    mediaImages.forEach(function(image) {
                        function markLoaded() {
                            image.classList.add('is-loaded');
                        }
                        if (image.complete && image.naturalWidth)
                            markLoaded();
                        else {
                            image.addEventListener('load', markLoaded, {
                                once: true
                            });
                            image.addEventListener('error', markLoaded, {
                                once: true
                            });
                        }
                    });
                }

                /* Prepare offscreen text before arrival; never move collection images. */
                var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
                var entranceObserver;
                var activeEntrances = new Map();
                var revealedElements = new WeakSet();
                var entranceElements = document.querySelectorAll('.hero-copy > *, .showcase, .trust > li, .collection-intro, .card-body, ' + '.collection-help, #how .section-head, .step, #included .section-head, ' + '.feature, #faq .section-head, .faq details, .cta');
                function revealElement(el, immediate, delay) {
                    if (entranceObserver)
                        entranceObserver.unobserve(el);
                    revealedElements.add(el);
                    if (immediate) {
                        el.classList.remove('motion-pending');
                        if (activeEntrances.has(el))
                            activeEntrances.get(el).cancel();
                        return;
                    }
                    var animation = el.animate([{
                        translate: '0 14px',
                        opacity: 0
                    }, {
                        translate: '0 0',
                        opacity: 1
                    }], {
                        duration: 560,
                        delay: delay || 0,
                        fill: 'backwards',
                        easing: 'cubic-bezier(.22,.61,.36,1)'
                    });
                    el.classList.remove('motion-pending');
                    activeEntrances.set(el, animation);
                    function clearAnimation() {
                        activeEntrances.delete(el);
                    }
                    animation.onfinish = clearAnimation;
                    animation.oncancel = clearAnimation;
                }
                function syncMotion() {
                    if (entranceObserver)
                        entranceObserver.disconnect();
                    if (motionPreference.matches) {
                        activeEntrances.forEach(function(animation) {
                            animation.cancel();
                        });
                        activeEntrances.clear();
                        entranceElements.forEach(function(el) {
                            el.classList.remove('motion-pending');
                        });
                        return;
                    }
                    if (!('IntersectionObserver' in window) || !Element.prototype.animate)
                        return;
                    entranceObserver = new IntersectionObserver(function(entries) {
                        var arriving = entries.filter(function(entry) {
                            return entry.isIntersecting && !revealedElements.has(entry.target);
                        });
                        arriving.forEach(function(entry) {
                            revealElement(entry.target, false, 130);
                        });
                    }
                    ,{
                        threshold: 0,
                        rootMargin: '0px 0px 100px 0px'
                    });
                    // Read positions together before changing styles to avoid repeated layout work.
                    var offscreenElements = Array.from(entranceElements).filter(function(el) {
                        if (revealedElements.has(el))
                            return false;
                        if (el.getBoundingClientRect().top < window.innerHeight) {
                            revealedElements.add(el);
                            return false;
                        }
                        return true;
                    });
                    offscreenElements.forEach(function(el) {
                        el.classList.add('motion-pending');
                        entranceObserver.observe(el);
                    });
                }
                // Focused content settles immediately for keyboard navigation.
                document.addEventListener('focusin', function(event) {
                    entranceElements.forEach(function(el) {
                        if (el.contains(event.target))
                            revealElement(el, true);
                    });
                });
                motionPreference.addEventListener('change', syncMotion);
                syncMotion();

                document.getElementById('year').textContent = new Date().getFullYear();
            }
            )();
