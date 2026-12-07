/* The studio: camera parallax, draggable objects, glass panels. */

(function () {
    'use strict';

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var room = document.querySelector('[data-room3d]');
    var inner = document.querySelector('[data-room-inner]');
    var light = document.querySelector('[data-light3d]');
    var objects = Array.prototype.slice.call(document.querySelectorAll('.obj'));

    /* ---------- camera follows the pointer ---------- */

    if (room && inner && !reduce.matches) {
        var rx = 0, ry = 0, trx = 0, try_ = 0;

        room.addEventListener('pointermove', function (e) {
            var r = room.getBoundingClientRect();
            var px = (e.clientX - r.left) / r.width;
            var py = (e.clientY - r.top) / r.height;

            trx = (py - 0.5) * -8;
            try_ = (px - 0.5) * 11;

            if (light) {
                light.style.opacity = '1';
                light.style.left = (e.clientX - r.left) + 'px';
                light.style.top = (e.clientY - r.top) + 'px';
                light.style.margin = '0';
                light.style.transform = 'translate(-50%, -50%)';
            }

            objects.forEach(function (o) {
                var d = (px - 0.5) * 26;
                o.style.setProperty('--lx', d.toFixed(1) + 'px');
            });
        }, { passive: true });

        room.addEventListener('pointerleave', function () {
            trx = 0; try_ = 0;
            if (light) light.style.opacity = '0';
        });

        (function frame() {
            rx += (trx - rx) * 0.08;
            ry += (try_ - ry) * 0.08;
            inner.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
            requestAnimationFrame(frame);
        })();
    }

    /* ---------- drag the objects ---------- */

    objects.forEach(function (obj) {
        var dragging = false;
        var startX = 0, startY = 0, dx = 0, dy = 0, moved = false;

        obj.addEventListener('pointerdown', function (e) {
            if (e.button !== undefined && e.button !== 0) return;
            dragging = true;
            moved = false;
            startX = e.clientX;
            startY = e.clientY;
            dx = 0; dy = 0;
            obj.classList.add('is-dragging');
            try { obj.setPointerCapture(e.pointerId); } catch (err) {}
        });

        obj.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            dx = e.clientX - startX;
            dy = e.clientY - startY;
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
            obj.style.setProperty('--dx', dx.toFixed(1) + 'px');
            obj.style.setProperty('--dy', dy.toFixed(1) + 'px');
        });

        function release() {
            if (!dragging) return;
            dragging = false;
            obj.classList.remove('is-dragging');
            // spring back to where the object lives in the room
            obj.style.setProperty('--dx', '0px');
            obj.style.setProperty('--dy', '0px');
        }

        obj.addEventListener('pointerup', release);
        obj.addEventListener('pointercancel', release);

        obj.addEventListener('click', function (e) {
            if (moved) {
                e.preventDefault();
                e.stopPropagation();
                moved = false;
            }
        });
    });

    /* ---------- panels ---------- */

    var panelsWrap = document.querySelector('[data-panels]');
    var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
    var lastTrigger = null;

    if (panelsWrap && panels.length) {
        document.body.classList.add('panels-js');

        function closeAll() {
            panelsWrap.classList.remove('is-open');
            panels.forEach(function (p) { p.classList.remove('is-open'); });
            if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
        }

        function open(id, trigger) {
            var panel = document.getElementById(id);
            if (!panel) return;
            lastTrigger = trigger || null;
            panels.forEach(function (p) { p.classList.toggle('is-open', p === panel); });
            panelsWrap.classList.add('is-open');

            var close = panel.querySelector('[data-close]');
            if (close) close.focus({ preventScroll: true });

            if (window.RanaSound) {
                window.RanaSound.tick(id === 'panel-gallery' ? 'shutter' : 'page');
            }
        }

        Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                open(btn.getAttribute('data-open'), btn);
            });
        });

        Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (btn) {
            btn.addEventListener('click', closeAll);
        });

        panelsWrap.addEventListener('click', function (e) {
            if (e.target === panelsWrap) closeAll();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && panelsWrap.classList.contains('is-open')) closeAll();
        });
    }

    /* ---------- screenshot helper: ?open=panel-gallery ---------- */

    var params = new URLSearchParams(window.location.search);
    var openId = params.get('open');
    if (openId) {
        var panel = document.getElementById(openId);
        if (panel && panelsWrap) {
            panels.forEach(function (p) { p.classList.toggle('is-open', p === panel); });
            panelsWrap.classList.add('is-open');
        }
    }
})();
