// Happiness — page behaviour. No libraries, no network requests.
//  1. WhatsApp links: every <a data-wa="text"> gets its message encoded into the link.
//  2. Order builder: the form's choices become one WhatsApp message, and drive the 3D cake.
//  3. Phone order bar: steps aside while the builder's own send button is on screen.
//  4. Hero: the photo leans toward a mouse pointer (never on touch, never with reduced motion).
(function () {
  'use strict';
  var PHONE = '972507842532';
  var SHORT_NOTICE_DAYS = 3;

  /** @param {string} text @returns {string} */
  function waLink(text) {
    var safe = typeof text.toWellFormed === 'function' ? text.toWellFormed() : text.replace(/[\uD800-\uDFFF]/g, '');
    return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(safe);
  }
  /** @param {Date} d @returns {string} yyyy-mm-dd in local time */
  function isoDay(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  /** @param {number} days @returns {string} */
  function dayFromNow(days) { var d = new Date(); d.setDate(d.getDate() + days); return isoDay(d); }

  /**
   * The order as a WhatsApp message. Pure: same choices in, same text out.
   * Ranges use a plain hyphen: between digits it keeps its order in a right-to-left chat, an en dash does not.
   * @param {{sizeName:string, cm:string, serves:string, base:string, fill:string, date:string, label:string, idea:string}} o
   * @param {string} today yyyy-mm-dd
   * @param {string} comfortable first yyyy-mm-dd that is not short notice
   * @returns {string}
   */
  function buildMessage(o, today, comfortable) {
    var date = 'עוד לא נקבע, נתאם';
    if (/^\d{4}-\d{2}-\d{2}$/.test(o.date) && o.date >= today) {
      date = o.date.split('-').reverse().join('.') + (o.date < comfortable ? ' (התראה קצרה, אשמח לבדוק אם אפשר)' : '');
    }
    var lines = [
      'היי! אשמח להזמין עוגת בנטו',
      'גודל: ' + o.sizeName + ' (' + o.cm + ' ס״מ, ' + o.serves.replace('–', '-') + ' מנות)',
      'טעם: ' + o.base,
      'מילוי: ' + o.fill,
      'תאריך איסוף: ' + date
    ];
    if (o.label) lines.push('כיתוב על העוגה: ״' + o.label + '״');
    lines.push('רעיון לעיצוב: ' + (o.idea || 'אשלח תמונה'));
    return lines.join('\n');
  }
  window.HappinessOrder = { buildMessage: buildMessage, waLink: waLink };

  // 1. WhatsApp links
  document.querySelectorAll('a[data-wa]').forEach(function (a) { a.href = waLink(a.getAttribute('data-wa')); });

  // 2. Order builder
  var form = document.getElementById('order');
  var cake = document.getElementById('cake');
  var send = document.getElementById('send');
  var bubble = document.getElementById('message');
  var pill = document.getElementById('pill');
  var dockWa = document.getElementById('dockWa');
  var turn = document.getElementById('turn');
  if (form && send && bubble) {
    var dateInput = form.elements.date;
    dateInput.min = dayFromNow(0);
    var dateTip = document.getElementById('date-tip');
    var datePast = document.getElementById('date-past');
    var dockWaText = document.getElementById('dockWaText');
    var touched = false;
    var read = function () {
      var size = form.querySelector('input[name="size"]:checked');
      var base = form.querySelector('input[name="base"]:checked');
      var fill = form.querySelector('input[name="fill"]:checked');
      return {
        sizeKey: size.value, sizeName: size.dataset.name, cm: size.dataset.cm, serves: size.dataset.serves,
        base: base.value, baseColor: base.dataset.color, fill: fill.value, fillColor: fill.dataset.color,
        date: dateInput.value, label: form.elements.label.value.trim(), idea: form.elements.idea.value.trim()
      };
    };
    var render = function () {
      var o = read();
      var text = buildMessage(o, dayFromNow(0), dayFromNow(SHORT_NOTICE_DAYS));
      bubble.textContent = text;
      send.href = waLink(text);
      var past = Boolean(o.date) && o.date < dayFromNow(0);
      if (dateTip && datePast) { dateTip.hidden = past; datePast.hidden = !past; }
      if (touched && dockWa) { dockWa.href = send.href; if (dockWaText) dockWaText.textContent = 'שלחו הזמנה'; }
      var summary = o.sizeName + ' · ' + o.base + ' · ' + o.fill;
      if (pill) pill.textContent = summary;
      if (cake) {
        cake.setAttribute('size', o.sizeKey);
        cake.setAttribute('sponge', o.baseColor);
        cake.setAttribute('filling', o.fillColor);
        cake.setAttribute('label', o.label);
        var canvas = cake.querySelector('canvas');
        if (canvas) canvas.setAttribute('aria-label', 'הדמיה של עוגה חתוכה: ' + [o.sizeName, o.base, o.fill].join(', ') + (o.label ? ', עם הכיתוב ' + o.label : ''));
      }
    };
    form.addEventListener('input', function () { touched = true; render(); });
    form.addEventListener('change', function () { touched = true; render(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    render();

    if (cake && turn) {
      cake.addEventListener('cake3d:ready', function () { turn.hidden = false; });
      cake.addEventListener('cake3d:failed', function () { turn.hidden = true; });
      turn.addEventListener('click', function (e) {
        var b = e.target.closest('[data-turn]');
        if (b && typeof cake.turn === 'function') cake.turn(Number(b.dataset.turn));
      });
    }
  }

  // 3. Phone order bar
  var dock = document.getElementById('dock');
  if (dock && send && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      dock.classList.toggle('is-away', entries[entries.length - 1].isIntersecting);
    }, { threshold: 0.6 }).observe(send);
  }

  // 4. Hero lean
  var hero = document.getElementById('hero');
  if (hero && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      hero.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      hero.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      hero.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
      hero.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      ['--mx', '--my', '--rx', '--ry'].forEach(function (p) { hero.style.removeProperty(p); });
    });
  }
})();
