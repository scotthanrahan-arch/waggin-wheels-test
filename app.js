// Test version: answers stay in this browser tab. Nothing is sent anywhere.
(function () {
  var page = document.body.dataset.page, d = JSON.parse(sessionStorage.getItem('req') || '{}');
  var save = function () { sessionStorage.setItem('req', JSON.stringify(d)); };
  if (page === 'Review' || (page.indexOf('Ask') !== 0)) return;
  var cat = d.kind === 'Cat', w = parseFloat(d.wt), curly = /doodle|poo/i.test(d.breed || '');
  var size = !(w > 0) || w >= 100 ? -1 : w < 20 ? 0 : w < 40 ? 1 : w < 65 ? 2 : 3;
  var sizes = ['Small', 'Medium', 'Large', 'XL'], bath = [100, 110, 125, 140], groom = [130, 140, 150, 170];
  var opts = cat ? { 'Single area trim, dry bath': 150, 'Haircut, dry bath': 165, 'Wet bath, no haircut': 175, 'Wet bath and haircut': 195 }
    : { 'Bath only': size < 0 ? 0 : bath[size], 'Full groom': size < 0 ? 0 : groom[size] + (curly ? 15 : 0) };
  if (page === 'AskService') {
    var first = document.querySelector('input[name=svc]').closest('label'), box = first.parentNode, all = box.querySelectorAll('input[name=svc]');
    var last = all[all.length - 1].closest('label');
    Object.keys(opts).forEach(function (n) {
      var l = first.cloneNode(true), sp = l.querySelectorAll('span');
      sp[0].textContent = n; sp[1].textContent = opts[n] ? 'from $' + opts[n] : ''; box.insertBefore(l, last);
    });
    all.forEach(function (r) { var l = r.closest('label'); if (l !== last) l.remove(); });
    if (cat) [].forEach.call(box.querySelectorAll('p'), function (p) { if (/full groom is/.test(p.textContent)) p.remove(); });
  }
  if (page === 'AskContact') {
    var b = [].find.call(document.querySelectorAll('main div'), function (x) { return x.children.length === 3 && /Starting at/.test(x.textContent); }), price = opts[d.svc];
    b.children[0].textContent = (d.pname || 'Your pet') + (d.svc && !/Not sure/.test(d.svc) ? ', ' + d.svc.charAt(0).toLowerCase() + d.svc.slice(1) : '');
    b.children[1].textContent = price ? 'Starting at $' + price : "We'll text you a price";
    b.children[2].textContent = (price && !cat ? sizes[size] + ' dog $' + (d.svc === 'Bath only' ? bath : groom)[size] + (curly && d.svc === 'Full groom' ? ', doodle coat $15. ' : '. ') : '') + 'Scott confirms the price before you book.';
  }
  var t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
  while ((n = t.nextNode())) if (page !== 'AskContact' && /Biscuit/.test(n.data) && !/SCRIPT|STYLE/.test(n.parentNode.nodeName)) n.data = n.data.replace(/Biscuit/g, d.pname || 'your pet');
  if (page === 'AskDone') { var p = document.createElement('p'); p.style.margin = 0; p.textContent = 'Test version: nothing was actually sent.'; document.querySelector('main p').after(p); }
  [].forEach.call(document.querySelectorAll('input:not([type=file]), textarea'), function (e) {
    var radio = e.type === 'radio', key = radio ? e.name : e.id, val = radio ? e.closest('label').querySelector('span').textContent : null;
    if (radio) { e.checked = d[key] === val; } else if (d[key]) e.value = d[key];
    e.addEventListener('input', function () { d[key] = radio ? val : e.value.trim(); save(); });
  });
  var file = document.querySelector('input[type=file]');
  if (file) file.addEventListener('change', function () {
    if (!file.files[0]) return;
    var l = file.closest('label'); l.style.background = 'center / cover url(' + URL.createObjectURL(file.files[0]) + ')';
    [].forEach.call(l.querySelectorAll('span'), function (x) { x.style.display = 'none'; });
  });
})();
