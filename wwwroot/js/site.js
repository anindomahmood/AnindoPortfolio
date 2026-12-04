// =========================================================
// site.js: theme switch, mobile menu, filters, focus picker,
// results chart, scroll reveal and number count-up.
// Plain JavaScript, no libraries.
// =========================================================
(function () {
    'use strict';

    const root = document.documentElement;

    // ---------- 1. Theme (dark / light) ----------
    const themeBtn = document.getElementById('themeBtn');

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        if (themeBtn) {
            const next = theme === 'light' ? 'dark' : 'light';
            themeBtn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
            themeBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
        }
    }

    applyTheme(root.getAttribute('data-theme') || 'dark');

    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            applyTheme(next);
            try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
        });
    }

    // ---------- 2. Mobile menu ----------
    const menuBtn = document.getElementById('menuBtn');
    const navLinks = document.getElementById('navLinks');

    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', function () {
            const open = navLinks.classList.toggle('is-open');
            menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });
        navLinks.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function () {
                navLinks.classList.remove('is-open');
                menuBtn.setAttribute('aria-expanded', 'false');
                menuBtn.setAttribute('aria-label', 'Open menu');
            });
        });
    }

    // Helper: mark one button in a group as active
    function setActive(buttons, activeBtn) {
        buttons.forEach(function (b) {
            const on = b === activeBtn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    // ---------- 3. Filters (papers, projects, timeline) ----------
    const filterTargets = {
        papers: 'papers',
        projects: 'projects-list',
        timeline: 'timeline-list'
    };

    // A sliding highlight that glides to the selected button
    function addGlider(group, buttons) {
        const glider = document.createElement('span');
        glider.className = 'filter-glider';
        glider.setAttribute('aria-hidden', 'true');
        group.classList.add('has-glider');
        group.prepend(glider);

        function move(animate) {
            const active = buttons.find(function (b) { return b.classList.contains('is-active'); });
            if (!active) { glider.style.opacity = '0'; return; }
            if (!animate) glider.style.transition = 'none';
            glider.style.opacity = '1';
            glider.style.width = active.offsetWidth + 'px';
            glider.style.height = active.offsetHeight + 'px';
            glider.style.transform = 'translate(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px)';
            if (!animate) { void glider.offsetWidth; glider.style.transition = ''; }
        }
        move(false);
        window.addEventListener('resize', function () { move(false); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { move(false); });
        return move;
    }

    document.querySelectorAll('[data-filter-group]').forEach(function (group) {
        const list = document.getElementById(filterTargets[group.dataset.filterGroup]);
        if (!list) return;
        const buttons = Array.from(group.querySelectorAll('[data-filter]'));
        const moveGlider = addGlider(group, buttons);
        let timer = null;

        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (btn.classList.contains('is-active')) return;
                setActive(buttons, btn);
                moveGlider(true);
                const value = btn.dataset.filter;
                const items = Array.from(list.children);

                // 1) fade out what is showing now
                items.forEach(function (item) {
                    if (!item.hidden) item.classList.add('filter-out');
                });

                // 2) then swap and fade the new items in, one after another.
                //    The list's height glides to its new size, so the page
                //    below does not jump.
                clearTimeout(timer);
                timer = setTimeout(function () {
                    const fromH = list.offsetHeight;
                    list.style.height = fromH + 'px';
                    let n = 0;
                    items.forEach(function (item) {
                        item.classList.remove('filter-out', 'filter-in');
                        item.style.animationDelay = '';
                        const show = value === 'all' || item.dataset.key === value;
                        item.hidden = !show;
                        if (show) {
                            void item.offsetWidth;   // restart the animation
                            item.style.animationDelay = Math.min(n, 6) * 45 + 'ms';
                            item.classList.add('filter-in');
                            n++;
                        }
                    });
                    list.style.height = 'auto';
                    const toH = list.offsetHeight;
                    list.style.height = fromH + 'px';
                    void list.offsetHeight;
                    list.classList.add('filter-resizing');
                    list.style.height = toH + 'px';
                    setTimeout(function () {
                        list.classList.remove('filter-resizing');
                        list.style.height = '';
                    }, 420);
                }, 180);
            });
        });
    });

    // ---------- 4. Research focus picker ----------
    const focusButtons = Array.from(document.querySelectorAll('[data-focus-title]'));
    const focusTitle = document.getElementById('focusTitle');
    const focusBody = document.getElementById('focusBody');
    const focusLink = document.getElementById('focusLink');

    focusButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            setActive(focusButtons, btn);
            focusTitle.textContent = btn.dataset.focusTitle;
            focusBody.textContent = btn.dataset.focusBody;
            focusLink.textContent = btn.dataset.focusLink;
            [focusTitle, focusBody, focusLink].forEach(function (el) {
                el.classList.remove('fade-swap');
                void el.offsetWidth;            // restart the animation
                el.classList.add('fade-swap');
            });
        });
    });

    // ---------- 5. Results chart (heart disease models) ----------
    const dotRows = Array.from(document.querySelectorAll('.dot-row'));
    const modelName = document.getElementById('modelName');
    const modelAcc = document.getElementById('modelAcc');
    const modelNote = document.getElementById('modelNote');

    dotRows.forEach(function (row) {
        row.addEventListener('click', function () {
            setActive(dotRows, row);
            modelName.textContent = row.dataset.name;
            modelAcc.textContent = row.dataset.acc + '%';
            modelNote.textContent = row.dataset.note;
        });
    });

    // ---------- 6. Scroll reveal + count-up ----------
    function countUp(el) {
        const target = parseFloat(el.dataset.count);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const start = performance.now();
        const duration = 1000;
        function tick(now) {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = (target * eased).toFixed(decimals);
            if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    const revealEls = document.querySelectorAll('.reveal, .dot-chart, .journey');
    const counters = document.querySelectorAll('[data-count]');

    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                if (entry.target.dataset.count) countUp(entry.target);
                io.unobserve(entry.target);
            });
        }, { threshold: 0.15 });
        revealEls.forEach(function (el) { io.observe(el); });
        counters.forEach(function (el) { io.observe(el); });
    } else {
        revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }

    // ---------- 7. Navbar: highlight the section you are on ----------
    const navItems = Array.from(document.querySelectorAll('.nav-links > a[href*="#"]:not(.btn)'));

    function setCurrent(id) {
        navItems.forEach(function (a) {
            const on = id !== null && a.getAttribute('href').split('#')[1] === id;
            a.classList.toggle('is-current', on);
            if (on) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
        });
    }

    // A research detail page (/research/...) belongs to "Research"
    if (/^\/research\//i.test(location.pathname)) setCurrent('research');

    const sections = navItems
        .map(function (a) { return document.getElementById(a.getAttribute('href').split('#')[1]); })
        .filter(Boolean);

    if (sections.length && 'IntersectionObserver' in window) {
        const visible = new Map();
        const spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { visible.set(e.target.id, e.isIntersecting); });
            // The first section (top to bottom) that crosses the middle band of the screen
            const current = sections.find(function (sec) { return visible.get(sec.id); });
            if (current) setCurrent(current.id);
            else if (window.scrollY + window.innerHeight * 0.4 < sections[0].offsetTop) setCurrent(null);   // back at the top
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(function (sec) { spy.observe(sec); });

        // Scrolled to the very bottom: the last section (Contact) is the one on screen
        window.addEventListener('scroll', function () {
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
                setCurrent(sections[sections.length - 1].id);
            }
        }, { passive: true });
    }
})();
