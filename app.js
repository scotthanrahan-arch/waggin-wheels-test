// Test version: answers stay in this browser tab. Nothing is sent anywhere, and the openings are made up.
(function () {
  var page = document.body.dataset.page;
  if (page !== 'Review' && page.indexOf('Ask') !== 0) return;
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  var d = JSON.parse(sessionStorage.getItem('req') || '{}');
  var save = function () { try { sessionStorage.setItem('req', JSON.stringify(d)); } catch (e) { delete d.photo; sessionStorage.setItem('req', JSON.stringify(d)); } };
  var el = function (tag, css, text) { var x = document.createElement(tag); if (css) x.style.cssText = css; if (text != null) x.textContent = text; return x; };

  // ---- Prices ----
  function quote(d) {
    var cat = d.kind === 'Cat', w = parseFloat(d.wt), curly = /doodle|poo/i.test(d.breed || '');
    var size = !(w > 0) || w >= 100 ? -1 : w < 20 ? 0 : w < 40 ? 1 : w < 65 ? 2 : 3;
    var bath = [100, 110, 125, 140], groom = [130, 140, 150, 170];
    var opts = cat ? { 'Single area trim, dry bath': 150, 'Haircut, dry bath': 165, 'Wet bath, no haircut': 175, 'Wet bath and haircut': 195 }
      : { 'Bath only': size < 0 ? 0 : bath[size], 'Full groom': size < 0 ? 0 : groom[size] + (curly ? 15 : 0) };
    var addon = !cat && curly && d.svc === 'Full groom';
    return { cat: cat, opts: opts, price: opts[d.svc] || 0, addon: addon, size: size < 0 ? '' : ['Small', 'Medium', 'Large', 'XL'][size], mins: d.svc === 'Bath only' ? 75 : size === 3 ? 105 : 90 };
  }
  var q = quote(d);

  // ---- Openings (made up, always relative to today) ----
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function openings() {
    var out = [], now = new Date(), add = function (o, m, len) {
      var t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + o, 0, m);
      out.push({ off: o, t: t, len: len, key: String(t.getTime()) });
    };
    add(3, 615, 105); add(5, 900, 120); add(6, 555, 105);
    var plan = [[[555, 120], [810, 105]], [[675, 105]], [[780, 120], [915, 105]], [], [[600, 75], [870, 120]]];
    for (var o = 8; o < 36; o++) plan[(o * 2) % 5].forEach(function (x) { add(o, x[0], x[1]); });
    return out;
  }
  function fits(s) {
    var days = d.days || [], part = d.part || [];
    return (!days.length || days.indexOf(DAYS[s.t.getDay()]) > -1) && (!part.length || part.indexOf(s.t.getHours() < 12 ? 'Morning' : 'Afternoon') > -1);
  }
  function offer() {
    var all = openings().filter(function (s) { return s.len >= q.mins; }), yes = all.filter(fits), sooner = [];
    // First match more than a week away (or no match): also offer the closest sooner time.
    if (!yes.length || yes[0].off > 7) {
      var lim = yes.length ? yes[0].off : 99, days = d.days || [], part = d.part || [];
      var miss = function (s) { return (part.length && part.indexOf(s.t.getHours() < 12 ? 'Morning' : 'Afternoon') < 0 ? 1 : 0) + (days.length && days.indexOf(DAYS[s.t.getDay()]) < 0 ? 1 : 0); };
      sooner = all.filter(function (s) { return !fits(s) && s.off < lim; }).sort(function (a, b) { return miss(a) - miss(b) || a.off - b.off; }).slice(0, yes.length ? 1 : 4);
      sooner.sort(function (a, b) { return a.t - b.t; });
    }
    return { yes: yes, sooner: sooner };
  }
  var day = function (t) { return t.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }); };
  var hour = function (t) { return t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  var picks = function () { return (d.picks || []).map(function (k) { return new Date(+k); }).sort(function (a, b) { return a - b; }); };

  // ---- Service step ----
  if (page === 'AskService') {
    var all = $$('input[name=svc]'), first = all[0].closest('label'), last = all[all.length - 1].closest('label'), box = first.parentNode;
    Object.keys(q.opts).forEach(function (n) {
      var l = first.cloneNode(true), sp = $$('span', l);
      sp[0].textContent = n; sp[1].textContent = q.opts[n] ? 'from $' + q.opts[n] : ''; box.insertBefore(l, last);
    });
    all.forEach(function (r) { var l = r.closest('label'); if (l !== last) l.remove(); });
    if (q.cat) $$('p', box).forEach(function (p) { if (/full groom is/.test(p.textContent)) p.remove(); });
  }

  // ---- Pick times step ----
  if (page === 'AskPick') {
    var o = offer(), wrap = $('#slots'), shown = 4, picked = {};
    var valid = {}; o.yes.concat(o.sooner).forEach(function (s) { valid[s.key] = 1; });
    (d.picks || []).forEach(function (k) { if (valid[k]) picked[k] = 1; });
    var keep = function () { d.picks = Object.keys(picked); save(); if (d.picks.length || d.none) $('#need').hidden = true; };
    var card = function (s) {
      var l = el('label'); l.className = 'tick'; var i = el('input'); i.type = 'checkbox'; i.checked = !!picked[s.key];
      var tx = el('span', 'flex: 1; line-height: 1.35'); tx.append(el('span', 'display: block; font-weight: 800', day(s.t)), el('span', 'display: block', 'Around ' + hour(s.t)));
      i.addEventListener('change', function () { if (i.checked) picked[s.key] = 1; else delete picked[s.key]; if (i.checked && d.none) { d.none = false; noneBox.checked = false; other.hidden = true; } keep(); });
      l.append(i, tx); return l;
    };
    var head = function (t) { return el('h2', 'margin: 6px 0 0; font-size: 18px; font-weight: 800', t); };
    var none = el('label'), noneBox = el('input'), other = el('textarea');
    none.className = 'tick'; noneBox.type = 'checkbox'; noneBox.checked = !!d.none; none.append(noneBox, el('span', 'font-weight: 800', 'None of these work'));
    other.rows = 3; other.placeholder = 'What would work instead?'; other.setAttribute('aria-label', 'What would work instead?'); other.value = d.other || ''; other.hidden = !d.none;
    other.style.cssText = 'box-sizing: border-box; width: 100%; padding: 12px 14px; border: 2px solid #7d9a9d; border-radius: 8px; font: inherit; font-size: 18px';
    other.addEventListener('input', function () { d.other = other.value.trim(); save(); });
    var draw = function () {
      wrap.textContent = '';
      if (o.yes.length) { wrap.append(head((d.days || []).length || (d.part || []).length ? 'Fits what you asked for' : 'Open times')); o.yes.slice(0, shown).forEach(function (s) { wrap.append(card(s)); }); }
      if (o.yes.length > shown) { var m = el('button', '', 'Show more times'); m.type = 'button'; m.className = 'link'; m.addEventListener('click', function () { shown += 5; draw(); }); wrap.append(m); }
      if (o.sooner.length) { wrap.append(head(o.yes.length ? 'Sooner, if you can be flexible' : 'Nothing open at those times, but we have these')); o.sooner.forEach(function (s) { wrap.append(card(s)); }); }
      wrap.append(none, other);
    };
    noneBox.addEventListener('change', function () { d.none = noneBox.checked; other.hidden = !d.none; if (d.none) { picked = {}; draw(); other.focus(); } keep(); });
    // Show enough rows that times ticked earlier stay visible.
    o.yes.forEach(function (s, i) { if (picked[s.key] && i >= shown) shown = i + 1; });
    draw(); keep();
    $('a[href="request-7.html"]').addEventListener('click', function (e) { if (!d.picks.length && !d.none) { e.preventDefault(); var n = $('#need'); n.hidden = false; n.scrollIntoView({ block: 'center' }); } });
  }

  // ---- Contact step ----
  if (page === 'AskContact') {
    var b = $$('main div').filter(function (x) { return x.children.length === 3 && /Starting at/.test(x.textContent); })[0];
    b.children[0].textContent = (d.pname || 'Your pet') + (d.svc && !/Not sure/.test(d.svc) ? ', ' + d.svc.charAt(0).toLowerCase() + d.svc.slice(1) : '');
    b.children[1].textContent = q.price ? 'Starting at $' + q.price : "We'll text you a price";
    b.children[2].textContent = (q.price && !q.cat ? q.size + ' dog $' + (q.price - (q.addon ? 15 : 0)) + (q.addon ? ', doodle coat $15. ' : '. ') : '') + 'Scott confirms the price before you book.';
  }

  // ---- Pet's name ----
  if (page !== 'AskContact' && page !== 'Review') {
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) if (/Biscuit/.test(n.data) && !/SCRIPT|STYLE/.test(n.parentNode.nodeName)) n.data = n.data.replace(/Biscuit/g, d.pname || 'your pet').replace(/^y/, 'Y');
  }

  // ---- Sent ----
  if (page === 'AskDone') {
    var h = $('#picked'), ps = picks();
    if (ps.length) { h.append(el('div', 'font-weight: 800; padding-bottom: 6px', ps.length === 1 ? 'The time you picked' : 'The times you picked')); ps.forEach(function (t) { h.append(el('div', 'padding: 8px 0; border-top: 1px solid #4f9fa7', day(t) + ', around ' + hour(t))); }); }
    else $('main p').textContent = "Scott will text you to find a time. You're not booked until you get that text.";
    var a = el('a', 'color: #ffffff; font-weight: 800', 'See what Scott gets'); a.href = 'review.html';
    var tst = el('p', 'margin: 0', 'Test version: nothing was sent. '); tst.append(a); h.after(tst);
  }

  // ---- Scott's page ----
  if (page === 'Review') {
    var real = !!(d.pname || d.nm || (d.picks || []).length), r = d;
    if (!real) {
            r = { pname: 'Biscuit', nm: 'Jane Smith', ph: '(845) 555-0100', addr: '12 Example St, Beacon', kind: 'Dog', breed: 'Goldendoodle', wt: '45', age: '3 years', svc: 'Full groom', notes: 'Hates the dryer', days: ['Mon', 'Wed'], part: ['Afternoon'] };
      d = r; d.picks = openings().filter(function (s) { return s.len >= 90 && fits(s); }).slice(0, 3).map(function (s) { return s.key; });
    }
    var z = quote(r), pet = r.pname || 'Pet', who = (r.nm || 'Customer').split(' ')[0];
    $('#r-tag').textContent = real ? 'New request, from your test' : 'New request, example data';
    $('#r-pet').textContent = pet; $('#r-name').textContent = r.nm || 'No name given'; $('#r-phone').textContent = r.ph || 'No number given'; $('#r-addr').textContent = r.addr || 'No address given';
    $('#r-notes').textContent = r.notes || 'none';
    $('#r-pref').textContent = 'Asked for: ' + ((r.days || []).join(', ') || 'any day') + '; ' + ((r.part || []).join(' or ').toLowerCase() || 'any time') + '.';
    if (real) { var ph = $('#r-photo'); if (r.photo) { $('img', ph).src = r.photo; $('img', ph).alt = 'Photo the customer added'; } else ph.replaceChildren(el('div', 'padding: 18px; background: #d9eeef; border-radius: 8px', 'No photo added')); }
    [['e1', r.breed], ['e2', r.wt ? r.wt + ' lbs' : ''], ['e3', r.age], ['e4', (r.svc || '') + (z.size && !z.cat ? ', ' + z.size : '')], ['e5', z.addon ? 'Doodle coat, $15' : 'None'], ['e6', z.price ? '$' + z.price : '']].forEach(function (x) { $('#' + x[0]).value = x[1] || ''; });
    var nb = [['Pat, Max', 'Full groom, Medium', 'Fishkill', 16, 'Sam, Luna', 'Bath, XL', 'Wappingers Falls', 14], ['Lee, Coco', 'Full groom, Small', 'Beacon', 6, 'Ana, Moose', 'Full groom, Large', 'Beacon', 7], ['Kim, Teddy', 'Bath, Medium', 'Newburgh', 18, 'Jo, Olive', 'Full groom, Small', 'Cold Spring', 17]];
    var ts = picks(), best = -1, chosen = 0, info = ts.map(function (t, i) { var m = nb[i % 3]; if (best < 0 || m[3] + m[7] < info0(best)) best = i; return m; });
    function info0(i) { var m = nb[i % 3]; return m[3] + m[7]; }
    var clock = function (t, add) { return hour(new Date(t.getTime() + add * 60000)); };
    var stop = function (tag, when, a1, a2, a3, on) {
      var c = el('div', 'background: ' + (on ? '#f5a623' : '#ffffff') + '; border: 2px solid ' + (on ? '#10262a' : '#b9cfd1') + '; border-radius: 8px; padding: 12px 16px'), tp = el('div', 'display: flex; justify-content: space-between; gap: 12px; font-weight: 800');
      tp.append(el('span', '', tag), el('span', '', when)); c.append(tp, el('div', 'font-weight: 600', a1), el('div', '', a2), el('div', '', a3)); return c;
    };
    var show = function () {
      var t = ts[chosen], m = info[chosen], v = $('#r-day'); v.textContent = '';
      var dr = function (x) { return el('div', 'padding: 6px 16px; font-weight: 800; color: #0b5c63', x + ' min drive'); };
      var at = t.getHours() * 60 + t.getMinutes(), end = at + z.mins + m[7] + 105;
      v.append(at - m[3] - 105 < 540 ? stop('Before', '', 'First stop of the day', '', '') : stop('Before (example)', clock(t, -m[3] - 105) + ' to ' + clock(t, -m[3] - 15), m[0], m[1], m[2]), dr(m[3]), stop(pet, hour(t) + ' to ' + clock(t, z.mins), r.nm || '', $('#e4').value, r.addr || '', true), dr(m[7]), end > 1050 ? stop('After', '', 'Last stop of the day', '', '') : stop('After (example)', clock(t, z.mins + m[7] + 15) + ' to ' + clock(t, z.mins + m[7] + 105), m[4], m[5], m[6]));
      $('#r-text').textContent = 'Hi ' + who + '! ' + pet + ' is booked with Waggin Wheels for ' + day(t) + ', around ' + hour(t) + ($('#e6').value ? ', starting at ' + $('#e6').value : '') + '. See you then! Scott';
      $('#r-go').textContent = 'OK go, book ' + t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ' at ' + hour(t); $('#r-done').hidden = true;
    };
    if (ts.length) {
      ts.forEach(function (t, i) {
        var l = el('label'), x = el('input'), tx = el('span', 'flex: 1; line-height: 1.35'); l.className = 'tick'; x.type = 'radio'; x.name = 'slot'; x.checked = i === best;
        tx.append(el('span', 'display: block; font-weight: 800', day(t) + ', ' + hour(t)), el('span', 'display: block', info0(i) + ' min of driving' + (i === best && ts.length > 1 ? ', the least' : '')));
        x.addEventListener('change', function () { chosen = i; show(); }); l.append(x, tx); $('#r-slots').append(l);
      });
      chosen = best; show(); $('#e6').addEventListener('input', show);
      $('#r-go').addEventListener('click', function () { var k = $('#r-done'); k.textContent = 'In line for MoeGo: client, pet and appointment. (Test version: nothing was booked or sent.)'; k.hidden = false; });
    } else {
      $('#r-slots').append(el('p', 'margin: 0; font-weight: 800', 'None of the offered times worked.' + (r.other ? ' They said: "' + r.other + '"' : '')));
      $('#r-text').textContent = 'No text yet. Call or text ' + who + ' to find a time.'; $('#r-go').hidden = true;
    }
    return;
  }

  // ---- Remember answers ----
  $$('input:not([type=file]), textarea').forEach(function (e) {
    if (page === 'AskPick') return;
    if (e.type === 'checkbox') {
      e.checked = (d[e.name] || []).indexOf(e.value) > -1;
      e.addEventListener('change', function () { d[e.name] = $$('input[name=' + e.name + ']:checked').map(function (x) { return x.value; }); save(); }); return;
    }
    var radio = e.type === 'radio', key = radio ? e.name : e.id, val = radio ? $('span', e.closest('label')).textContent : null;
    if (radio) e.checked = d[key] === val; else if (d[key]) e.value = d[key];
    e.addEventListener('input', function () { d[key] = radio ? val : e.value.trim(); save(); });
  });
  var file = $('input[type=file]');
  if (file) {
    var lab = file.closest('label'), look = function (u) { lab.style.background = 'center / cover url(' + u + ')'; $$('span', lab).forEach(function (x) { x.style.display = 'none'; }); };
    if (d.photo) look(d.photo);
    file.addEventListener('change', function () {
      if (!file.files[0]) return; var im = new Image();
      im.onload = function () { var k = Math.min(1, 700 / Math.max(im.width, im.height)), c = el('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); d.photo = c.toDataURL('image/jpeg', 0.8); save(); look(d.photo || im.src); };
      im.src = URL.createObjectURL(file.files[0]);
    });
  }
})();
