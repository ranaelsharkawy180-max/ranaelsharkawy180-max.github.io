/* Rana Elsharkawy — main site behaviour
   Small, dependency-free: cursor, room tilt, chapters, quiet sound. */

(function () {
    'use strict';

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var fine = window.matchMedia('(pointer: fine)');
    var root = document.documentElement;

    /* ---------- quiet sound: generated, off until asked for ---------- */

    var Sound = (function () {
        var ctx = null;
        var on = false;

        function ensure() {
            if (ctx) return ctx;
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            return ctx;
        }

        function tick(kind) {
            if (!on) return;
            var c = ensure();
            if (!c) return;
            if (c.state === 'suspended') c.resume();

            var now = c.currentTime;
            var gain = c.createGain();
            gain.connect(c.destination);

            if (kind === 'shutter') {
                // two quick clicks, like a camera shutter
                [0, 0.055].forEach(function (t, i) {
                    var o = c.createOscillator();
                    var g = c.createGain();
                    o.type = 'square';
                    o.frequency.value = i ? 1800 : 1200;
                    g.gain.setValueAtTime(0.0001, now + t);
                    g.gain.exponentialRampToValueAtTime(0.05, now + t + 0.004);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.035);
                    o.connect(g); g.connect(gain);
                    o.start(now + t); o.stop(now + t + 0.05);
                });
                return;
            }

            if (kind === 'page') {
                // a soft page turn: filtered noise sweep
                var len = 0.16;
                var buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
                var data = buf.getChannelData(0);
                for (var i = 0; i < data.length; i++) {
                    var k = i / data.length;
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.2) * 0.6;
                }
                var src = c.createBufferSource();
                src.buffer = buf;
                var bp = c.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(900, now);
                bp.frequency.exponentialRampToValueAtTime(2600, now + len);
                bp.Q.value = 0.9;
                gain.gain.value = 0.35;
                src.connect(bp); bp.connect(gain);
                src.start(now);
                return;
            }

            // default: a very quiet tick
            var osc = c.createOscillator();
            var g2 = c.createGain();
            osc.type = 'triangle';
            osc.frequency.value = 640;
            g2.gain.setValueAtTime(0.0001, now);
            g2.gain.exponentialRampToValueAtTime(0.035, now + 0.005);
            g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            osc.connect(g2); g2.connect(gain);
            osc.start(now); osc.stop(now + 0.1);
        }

        function set(next) {
            on = next;
            if (on) {
                var c = ensure();
                if (c && c.state === 'suspended') c.resume();
                tick('tick');
            }
        }

        return { tick: tick, set: set, isOn: function () { return on; } };
    })();

    window.RanaSound = Sound;

    var toggles = document.querySelectorAll('[data-sound-toggle]');
    Array.prototype.forEach.call(toggles, function (btn) {
        btn.addEventListener('click', function () {
            var next = !Sound.isOn();
            Sound.set(next);
            btn.setAttribute('aria-pressed', next ? 'true' : 'false');
            var label = btn.querySelector('.sound-label');
            if (label) label.textContent = next ? 'Sound on' : 'Sound off';
        });
    });

    /* ---------- custom cursor ---------- */

    var cursor = document.querySelector('.cursor');
    var cursorWord = cursor ? cursor.querySelector('.cursor-word') : null;

    if (cursor && fine.matches) {
        document.body.classList.add('has-cursor');
        var cx = window.innerWidth / 2;
        var cy = window.innerHeight / 2;
        var tx = cx, ty = cy;

        window.addEventListener('pointermove', function (e) {
            tx = e.clientX; ty = e.clientY;
            cursor.classList.add('is-on');
        }, { passive: true });

        window.addEventListener('pointerleave', function () { cursor.classList.remove('is-on'); });

        document.addEventListener('pointerover', function (e) {
            var target = e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
            if (!target) {
                cursor.classList.remove('is-active');
                if (cursorWord) cursorWord.textContent = '';
                return;
            }
            var word = target.getAttribute('data-cursor');
            if (!word) {
                cursor.classList.remove('is-active');
                if (cursorWord) cursorWord.textContent = '';
                return;
            }
            if (cursorWord) cursorWord.textContent = word;
            cursor.classList.add('is-active');
        });

        (function follow() {
            cx += (tx - cx) * 0.18;
            cy += (ty - cy) * 0.18;
            cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
            requestAnimationFrame(follow);
        })();
    }

    /* ---------- the room: camera follows the pointer ---------- */

    var room = document.querySelector('[data-room]');
    var light = document.querySelector('[data-light]');
    var hero = document.querySelector('.hero');
    var tilt = { x: 0, y: 0, tx: 0, ty: 0 };

    if (hero && !reduce.matches) {
        hero.addEventListener('pointermove', function (e) {
            var r = hero.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width;
            var py = (e.clientY - r.top) / r.height;
            tilt.tx = (py - 0.5) * -7;
            tilt.ty = (px - 0.5) * 9;
            if (light) {
                light.style.opacity = '1';
                light.style.left = (e.clientX - r.left) + 'px';
                light.style.top = (e.clientY - r.top) + 'px';
                light.style.margin = '0';
                light.style.transform = 'translate(-50%, -50%)';
            }
        }, { passive: true });

        hero.addEventListener('pointerleave', function () {
            tilt.tx = 0; tilt.ty = 0;
            if (light) light.style.opacity = '0';
        });

        (function frame() {
            tilt.x += (tilt.tx - tilt.x) * 0.08;
            tilt.y += (tilt.ty - tilt.y) * 0.08;
            if (room) {
                room.style.transform = 'rotateX(' + tilt.x.toFixed(2) + 'deg) rotateY(' + tilt.y.toFixed(2) + 'deg)';
            }
            requestAnimationFrame(frame);
        })();
    }

    /* ---------- chapters, progress, reveals ---------- */

    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-chapter]'));
    var chapterName = document.querySelector('.chapter-name');
    var chapterN = document.querySelector('.chapter-n');
    var labels = Array.prototype.slice.call(document.querySelectorAll('.label'));

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var name = entry.target.getAttribute('data-chapter');
                document.body.setAttribute('data-chapter', name);
                if (chapterName) chapterName.textContent = name;
                var idx = sections.indexOf(entry.target) + 2;
                if (chapterN) chapterN.textContent = idx < 10 ? '0' + idx : String(idx);
            });
        }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

        sections.forEach(function (s) { io.observe(s); });
    }

    var revealables = Array.prototype.slice.call(
        document.querySelectorAll('.section h2, .section .label, .section .rows li, .card, .callout, .steps li, .contact, .facts, .portrait-frame, .about-text, .key')
    );

    if ('IntersectionObserver' in window && !reduce.matches) {
        revealables.forEach(function (el) { el.classList.add('reveal'); });
        var ro = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    ro.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });
        revealables.forEach(function (el) { ro.observe(el); });
    }

    /* Safety net: if the observer is missing or the script errors later, show
       everything rather than leaving the page half faded. */
    function revealEverything() {
        Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) {
            el.classList.add('is-in');
        });
    }
    if (!('IntersectionObserver' in window)) { revealEverything(); }
    window.addEventListener('error', revealEverything);

    var ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            var max = document.body.scrollHeight - window.innerHeight;
            var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
            root.style.setProperty('--progress', p.toFixed(4));
            ticking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* quiet ticks on the things that do something */

    document.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('a, button') : null;
        if (!t) return;
        if (t.hasAttribute('data-sound-toggle')) return;
        if (t.tagName === 'A') Sound.tick('page');
        else Sound.tick('tick');
    });

    /* ---------- screenshot helpers: ?cursor=x,y / ?y=px / ?static=1 / ?probe=1 ---------- */

    var params = new URLSearchParams(window.location.search);

    if (params.get('static')) {

        Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) {
            el.style.transition = 'none';
            el.classList.add('is-in');
        });
        document.querySelectorAll('.section, .card, .rows li').forEach(function (el) {
            el.classList.add('is-in');
        });
    }

    if (params.get('probe')) {
        window.addEventListener('load', function () {
            setTimeout(function () {
                document.title = 'H:' + document.documentElement.scrollHeight + ' W:' + window.innerWidth;
            }, 400);
        });
    }

    var scrollToY = params.get('y');
    if (scrollToY) {
        window.addEventListener('load', function () {
            window.scrollTo(0, parseInt(scrollToY, 10) || 0);
        });
    }

    /* cursor parking, for a capture */

    var demo = new URLSearchParams(window.location.search).get('cursor');
    if (demo && cursor) {
        var parts = demo.split(',').map(Number);
        if (parts.length === 2 && !isNaN(parts[0])) {
            cursor.classList.add('is-on');
            cursor.style.transform = 'translate3d(' + parts[0] + 'px,' + parts[1] + 'px,0)';
            var at = document.elementFromPoint(parts[0], parts[1]);
            var hit = at && at.closest ? at.closest('[data-cursor]') : null;
            if (hit && cursorWord) {
                cursorWord.textContent = hit.getAttribute('data-cursor');
                cursor.classList.add('is-active');
            }
        }
    }
})();
