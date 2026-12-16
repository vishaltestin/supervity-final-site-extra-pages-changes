/* Supervity website behavior: mobile menu, tabs, maturity assessment, stub forms.
   No dependencies. Forms are stubs: they validate, show a thank-you state and emit
   a "supervity:form-submit" event with the form data so a CRM can be wired later. */
(function () {
  'use strict';

  // Mobile menu
  var toggle = document.querySelector('[data-menu-toggle]');
  var menu = document.getElementById('mnav');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.hasAttribute('hidden');
      if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hasAttribute('hidden')) {
        menu.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  // Tabs
  function selectTab(group, key) {
    document.querySelectorAll('[data-tab-group="' + group + '"]').forEach(function (b) {
      var on = b.getAttribute('data-tab') === key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    document.querySelectorAll('[data-tab-panel="' + group + '"]').forEach(function (p) {
      if (p.getAttribute('data-tab') === key) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
  }
  document.querySelectorAll('[data-tab-group]').forEach(function (b) {
    if (!b.classList.contains('on')) b.setAttribute('tabindex', '-1');
    b.addEventListener('click', function () {
      selectTab(b.getAttribute('data-tab-group'), b.getAttribute('data-tab'));
    });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var all = Array.prototype.slice.call(document.querySelectorAll('[data-tab-group="' + b.getAttribute('data-tab-group') + '"]'));
      var i = all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1);
      var next = all[(i + all.length) % all.length];
      next.focus();
      next.click();
    });
  });

  // Maturity assessment
  var opts = document.querySelectorAll('.opt[data-q]');
  if (opts.length) {
    var answers = {};
    var total = 0;
    opts.forEach(function (o) { total = Math.max(total, Number(o.getAttribute('data-q')) + 1); });
    var show = function (name, on) {
      document.querySelectorAll('[data-show="' + name + '"]').forEach(function (el) {
        if (on) el.removeAttribute('hidden'); else el.setAttribute('hidden', '');
      });
    };
    var render = function () {
      var answered = 0, score = 0;
      Object.keys(answers).forEach(function (q) { answered += 1; score += answers[q]; });
      document.querySelectorAll('[data-answered]').forEach(function (el) { el.textContent = answered; });
      document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = total; });
      document.querySelectorAll('[data-progress]').forEach(function (el) { el.style.width = Math.round(answered / total * 100) + '%'; });
      var done = answered === total;
      var level = done ? Math.min(5, Math.max(1, 1 + Math.round((score - total) / (3 * total) * 4))) : 0;
      show('notDone', !done);
      show('done', done);
      for (var l = 1; l <= 5; l++) show('isL' + l, level === l);
      opts.forEach(function (o) {
        var on = answers[o.getAttribute('data-q')] === Number(o.getAttribute('data-a'));
        o.classList.toggle('on', on);
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    opts.forEach(function (o) {
      o.addEventListener('click', function () {
        answers[o.getAttribute('data-q')] = Number(o.getAttribute('data-a'));
        render();
      });
    });
    document.querySelectorAll('[data-reset]').forEach(function (b) {
      b.addEventListener('click', function () { answers = {}; render(); });
    });
    render();
  }

  // Stub forms
  document.querySelectorAll('form[data-stub-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      document.dispatchEvent(new CustomEvent('supervity:form-submit', { detail: { form: form.getAttribute('data-form-name'), data: data } }));
      var scope = form.closest('.card') || form.parentElement;
      var thanks = scope.querySelector('[data-thanks]');
      form.setAttribute('hidden', '');
      if (thanks) { thanks.removeAttribute('hidden'); thanks.setAttribute('tabindex', '-1'); thanks.focus(); }
    });
  });
})();

/* reveal on scroll, and the Auto Loop card stack */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = [].slice.call(document.querySelectorAll('[data-rv]'));
  if (els.length && 'IntersectionObserver' in window && !reduce) {
    document.documentElement.classList.add('rv-on');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }
  var cards = [].slice.call(document.querySelectorAll('.al-card'));
  if (!cards.length || reduce) return;
  var wide = window.matchMedia('(min-width: 1025px)');
  function frame() {
    if (!wide.matches) { cards.forEach(function (c) { c.style.transform = ''; c.style.filter = ''; }); return; }
    cards.forEach(function (c, i) {
      var next = cards[i + 1]; if (!next) { c.style.transform = ''; c.style.filter = ''; return; }
      var a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      /* how far the next card has slid over this one, 0 to 1 */
      var t = Math.max(0, Math.min(1, (a.bottom - b.top) / a.height));
      var under = cards.length - 1 - i;
      c.style.transform = 'scale(' + (1 - t * 0.035 * Math.min(under, 2)).toFixed(4) + ')';
      c.style.filter = 'brightness(' + (1 - t * 0.04).toFixed(3) + ')';
    });
  }
  var raf = 0;
  function onScroll() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; frame(); }); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();
})();
