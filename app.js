// Test version: answers stay in this browser tab. Nothing is sent anywhere, and the openings are made up.
(function () {
  var page = document.body.dataset.page;
  if (page !== 'Review' && page.indexOf('Ask') !== 0) return;
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var $$ = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  var d = JSON.parse(sessionStorage.getItem('req') || '{}');
  var save = function () { try { sessionStorage.setItem('req', JSON.stringify(d)); } catch (e) { delete d.photo; (d.pets || []).forEach(function (p) { delete p.photo; }); sessionStorage.setItem('req', JSON.stringify(d)); } };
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
  // Every pet on this request: ones already added (d.pets), then the one being typed in now (kept on d itself).
  var PET = ['kind', 'pname', 'breed', 'wt', 'age', 'svc', 'photo'];
  var typed = function () { return !!(d.pname || d.breed || d.wt); };
  var herd, qs, mins, total;
  var count = function () {
    herd = (d.pets || []).concat(typed() || !(d.pets || []).length ? [d] : []); qs = herd.map(quote);
    mins = qs.reduce(function (a, z) { return a + z.mins; }, 0);
    total = qs.every(function (z) { return z.price; }) ? qs.reduce(function (a, z) { return a + z.price; }, 0) : 0;
  };
  count();
  var join = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var names = function () { return join(herd.map(function (p, i) { return p.pname || (i ? 'your other pet' : 'your pet'); })); };
  var up = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }, low = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };

  // ---- Openings (made up, always relative to today) ----
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function openings() {
    var out = [], now = new Date(), add = function (o, m, len) {
      var t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + o, 0, m);
      out.push({ off: o, t: t, len: len, key: String(t.getTime()) });
    };
    add(3, 615, 105); add(5, 900, 120); add(6, 555, 105);
    var plan = [[[555, 200], [810, 105]], [[675, 105]], [[780, 270], [915, 105]], [], [[600, 75], [870, 120]]];
    for (var o = 8; o < 36; o++) plan[(o * 2) % 5].forEach(function (x) { add(o, x[0], x[1]); });
    return out;
  }
  function fits(s) {
    var days = d.days || [], part = d.part || [];
    return (!days.length || days.indexOf(DAYS[s.t.getDay()]) > -1) && (!part.length || part.indexOf(s.t.getHours() < 12 ? 'Morning' : 'Afternoon') > -1);
  }
  function offer() {
    var all = openings().filter(function (s) { return s.len >= Math.min(mins, 270); }), yes = all.filter(fits), sooner = [];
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

  // ---- Step counter. Returning customers skip the pet and photo steps. ----
  function steps() {
    var all = ['AskAddress', 'AskPet', 'AskPhoto', 'AskService', 'AskTimes', 'AskPick', 'AskContact'], short = d.who === 'back' && !d.addnew && (d.known || page === 'AskAddress');
    var path = short ? all.filter(function (x) { return x !== 'AskPet' && x !== 'AskPhoto'; }) : all, n = path.indexOf(page); if (n < 0) return;
    $('header span').textContent = (n + 1) + ' of ' + path.length;
    var dots = $('header [aria-hidden]'), one = dots.children[0]; dots.replaceChildren.apply(dots, path.map(function (x, i) { var c = one.cloneNode(); c.style.background = i <= n ? '#f5a623' : '#4f9fa7'; return c; }));
    if (short && page === 'AskService') $('header a').href = 'request-1.html';
  }
  steps();

  // ---- Address step ----
  // Towns we always accept, by ZIP: Scott's list, then towns whose center is a 25 minute drive or less.
  var OKZIP = '12508 12590 12533 12524 10516 12542 12550 12551 12552 12555 12553 ' + '12527 12512 12537 12584 12543 12518 12520 12586 12575 12549 12577 12547 10953 12511';
  var OKTOWN = /(^|[\s,])(beacon|wappingers( falls)?|hopewell( junction| jct)?|fishkill|cold spring|marlboro|newburgh|new windsor|glenham|chelsea|hughsonville|vails gate|maybrook|cornwall([ -]on[ -]hudson)?|walden|rock tavern|montgomery|salisbury mills|milton|mountainville)[\s,]*(ny|n\.y\.|new york)?[\s,]*$/i;
  var LIMIT = 25, FROM = '-73.9696,41.5048'; // Beacon City Hall stands in for the real starting point on this public test page.
  var okZip = function (z) { return !!z && OKZIP.indexOf(z) > -1; };
  function getJSON(u) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 7000);
    return fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(function () { clearTimeout(t); });
  }
  // Post office town names, so 12533 reads Hopewell Junction instead of East Fishkill.
  var POST = { 12508: 'Beacon', 12590: 'Wappingers Falls', 12533: 'Hopewell Junction', 12524: 'Fishkill', 10516: 'Cold Spring', 12542: 'Marlboro', 12550: 'Newburgh', 12553: 'New Windsor', 12518: 'Cornwall', 12586: 'Walden', 12589: 'Wallkill', 12582: 'Stormville', 12601: 'Poughkeepsie', 12603: 'Poughkeepsie', 10524: 'Garrison' };
  var PLAIN = /^(st|street|ave|avenue|rd|road|dr|drive|ln|lane|ct|court|pl|place|way|blvd|cir|circle|ter|terrace|new|north|south|east|west|the|n|s|e|w)$/i;
  function lookup(text) {
    var words = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim().split(/\s+/).slice(1).filter(function (w, i) { return !PLAIN.test(w) && (i === 0 || w.length > 2); });
    var alike = function (st) { return !words.length || st.toLowerCase().split(/[^a-z0-9]+/).some(function (x) { return x && words.some(function (w) { var n = Math.min(4, w.length); return x.slice(0, n) === w.slice(0, n); }); }); };
    var num = (text.match(/^\s*(\d+[a-z]?)\s+\S/i) || [])[1];
    return getJSON('https://photon.komoot.io/api/?limit=10&lang=en&countrycode=US&lat=41.505&lon=-73.965&q=' + encodeURIComponent(text)).then(function (j) {
      var seen = {}, out = [];
      j.features.forEach(function (f) {
        var p = f.properties, st = p.street || (p.type === 'street' || p.osm_key === 'highway' ? p.name : ''), exact = p.housenumber && (!num || p.housenumber.toLowerCase() === num.toLowerCase());
        if (!st || !(p.housenumber || num) || !alike(st)) return;
        // The map knows the street but not every house number, so keep the number the customer typed.
        var a = { line: (exact ? p.housenumber : num) + ' ' + st, city: POST[(p.postcode || '').slice(0, 5)] || p.city || p.town || p.village || p.district || p.county || '', state: p.state === 'New York' ? 'NY' : p.state || '', zip: (p.postcode || '').slice(0, 5), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], exact: !!exact };
        a.label = a.line + ', ' + [a.city, (a.state + ' ' + a.zip).trim()].filter(Boolean).join(', ');
        var k = (a.line + a.zip).toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(a); }
      });
      // Nearby matches first; far ones only when nothing nearby fits.
      var near = out.filter(function (a) { return Math.abs(a.lat - 41.505) < 0.6 && Math.abs(a.lon + 73.965) < 0.8; });
      return (near.length ? near : out).sort(function (a, b) { return b.exact - a.exact; }).slice(0, 5);
    });
  }
  // Answers { ok, why }. A failed drive check never turns a customer away; Scott sees a note instead.
  function serves(a) {
    if (okZip(a.zip)) return Promise.resolve({ ok: true, why: '' });
    if (a.lon == null) return Promise.resolve({ ok: true, why: 'Check the drive, we could not measure it' });
    return getJSON('https://router.project-osrm.org/route/v1/driving/' + FROM + ';' + a.lon + ',' + a.lat + '?overview=false').then(function (j) {
      if (j.code !== 'Ok') throw new Error(j.code);
      var m = Math.round(j.routes[0].duration / 60); return { ok: m <= LIMIT, why: m + ' min drive', min: m };
    }).catch(function () { return { ok: true, why: 'Check the drive, we could not measure it' }; });
  }
  // Names on file are often nicknames, misspelled, or a town in place of a last name. So the phone number finds
  // the customer, and the typed name only has to resemble one part of the name on file.
  var NICK = 'elizabeth liz beth lizzie betsy eliza|william bill will billy liam|robert bob rob bobby|richard rick rich dick|michael mike mikey|katherine kathy kate katie cathy catherine kathryn katherine|margaret maggie peggy meg|james jim jimmy jamie|john jack johnny jon jonathan|joseph joe joey|christopher chris topher|christine christina chris tina chrissy|jennifer jen jenny|patricia pat patty trish tricia|patrick pat|susan sue susie suzanne|deborah deb debbie debra|barbara barb|steven steve stephen|anthony tony|thomas tom tommy|daniel dan danny|david dave|matthew matt|andrew drew andy|edward ed eddie ted|theodore ted theo|alexander alex|alexandra alex sandra lexi|samantha sam|samuel sam|nicholas nick|nicole nikki|rebecca becky becca|victoria vicky tori|kimberly kim|pamela pam|cynthia cindy|jacqueline jackie|jessica jess|melissa missy mel|timothy tim|gregory greg|kenneth ken|ronald ron|donald don|charles charlie chuck|lawrence larry|gerald jerry|abigail abby|amanda mandy|theresa terry teresa tess|virginia ginny|dorothy dot|francis frank fran|frances fran|benjamin ben|joshua josh|zachary zach zack|vincent vinny vince'.split('|').map(function (x) { return x.split(' '); });
  var PLACES = /^(beacon|newburgh|fishkill|wappingers|falls|hopewell|junction|poughkeepsie|wallkill|cold|spring|marlboro|windsor|new|stormville|garrison|cornwall|walden)$/;
  var parts = function (n) { return (n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019.]/g, '').split(/[^a-z]+/).filter(function (w) { return w.length > 1; }); };
  function edits(a, b) {
    var row = [], i, j; for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) { var diag = row[0]; row[0] = i; for (j = 1; j <= b.length; j++) { var up1 = row[j]; row[j] = Math.min(up1 + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1)); diag = up1; } }
    return row[b.length];
  }
  function near(a, b) {
    if (a === b) return true; var s = Math.min(a.length, b.length);
    if (s >= 3 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return true;
    if (NICK.some(function (g) { return g.indexOf(a) > -1 && g.indexOf(b) > -1; })) return true;
    return s >= 4 && edits(a, b) <= (s >= 7 ? 2 : 1);
  }
  function nameFits(typedName, onFile) {
    var f = parts(onFile), real = f.filter(function (w) { return !PLACES.test(w); });
    return parts(typedName).some(function (a) { return (real.length ? real : f).some(function (b) { return near(a, b); }); });
  }
  var byPhone = function (p) { p = (p || '').replace(/\D/g, '').slice(-10); return FAKE.filter(function (x) { return x.ph === p; })[0]; };
  // Made-up customers for the test page. The real list is never put in this file.
  var FAKE = [
    { ph: '8455550142', nm: 'Jane Sample', town: 'Beacon', addr: '12 Example St, Beacon, NY 12508', pets: [{ kind: 'Dog', pname: 'Biscuit', breed: 'Goldendoodle', wt: '45', age: '4 years', svc: 'Full groom', last: 'Full groom in October' }, { kind: 'Cat', pname: 'Olive', breed: 'Maine Coon', wt: '14', age: '7 years', svc: 'Wet bath and haircut', last: 'Wet bath and haircut in August' }] },
    { ph: '8455550163', nm: 'Morgan Fishkill', town: 'Poughkeepsie', addr: '9 Sample Rd, Poughkeepsie, NY 12603', pets: [{ kind: 'Dog', pname: 'Moose', breed: 'Bernese Mountain Dog', wt: '90', age: '3 years', svc: 'Bath only', last: 'Bath in November' }] }
  ];
  if (page === 'AskAddress') {
    var inp = $('#addr'), hits = $('#hits'), msg = $('#amsg'), next = $('a[href="request-2.html"]'), list = [], at = -1, timer, turn = 0, busy = false;
    var say = function (t) { msg.textContent = t || ''; msg.hidden = !t; if (t) msg.scrollIntoView({ block: 'center' }); };
    var shut = function () { hits.hidden = true; at = -1; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
    var mark = function (i) { at = i; $$('li[role=option]', hits).forEach(function (l, k) { l.setAttribute('aria-selected', String(k === i)); }); inp.setAttribute('aria-activedescendant', 'hit' + i); };
    var refuse = function (r) { say("Sorry, we do not serve that address." + (r && r.min ? ' It is about ' + r.min + ' minutes from us, and we stay within ' + LIMIT + '.' : '') + ' Already a customer? Tap "Find me" below and we will keep coming to you.'); };
    var judge = function (a) { var me = ++turn; return serves(a).then(function (r) { if (me !== turn) return null; if (d.maybe) r.ok = true; d.area = r.why; d.place.ok = r.ok; save(); if (r.ok) say(''); else refuse(r); return r; }); };
    var choose = function (a) { turn++; inp.value = d.addr = a.label; d.place = a; save(); shut(); return judge(a); };
    var draw = function () {
      hits.textContent = ''; if (!list.length) { shut(); return; }
      list.forEach(function (a, i) {
        var l = el('li'); l.id = 'hit' + i; l.setAttribute('role', 'option'); l.setAttribute('aria-selected', 'false');
        l.append(el('span', 'display: block; font-weight: 800', a.line), el('span', 'display: block', a.label.slice(a.line.length + 2)));
        l.addEventListener('mousedown', function (e) { e.preventDefault(); }); l.addEventListener('click', function () { choose(a); }); hits.append(l);
      });
      var n = el('li', '', 'Addresses from OpenStreetMap'); n.className = 'note'; n.setAttribute('role', 'presentation'); hits.append(n);
      hits.hidden = false; at = -1; inp.setAttribute('aria-expanded', 'true');
    };
    inp.value = d.known ? '' : d.addr || '';
    inp.addEventListener('input', function () {
      var t = inp.value.trim(), me = ++turn; d.addr = t; delete d.place; delete d.area; save(); say(''); clearTimeout(timer);
      if (t.length < 5) { list = []; shut(); return; }
      timer = setTimeout(function () { lookup(t).then(function (r) { if (me === turn) { list = r; draw(); } }).catch(function () { if (me === turn) { list = []; shut(); } }); }, 250);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') shut();
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !hits.hidden) { e.preventDefault(); mark((at + (e.key === 'ArrowDown' ? 1 : -1) + list.length + (at < 0 && e.key === 'ArrowUp' ? 1 : 0)) % list.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (at > -1 && !hits.hidden) choose(list[at]); else next.click(); }
    });
    inp.addEventListener('blur', function () { setTimeout(shut, 150); });
    next.addEventListener('click', function (e) {
      e.preventDefault(); if (busy) return;
      var go = function (p) { location.href = p; };
      if (d.known) { if (!d.addnew && !(d.pets || []).length) { say('Pick at least one pet.'); return; } go(d.addnew ? 'request-2.html' : 'request-4.html'); return; }
      var t = inp.value.trim(), zip = (t.match(/\b(\d{5})(-\d{4})?$/) || [])[1], job;
      if (!/^\d+\S*\s+\S+/.test(t)) { say('Type your street address, starting with the house number.'); inp.focus(); return; }
      if (d.place) job = 'ok' in d.place ? Promise.resolve({ ok: d.place.ok, why: d.area, min: parseInt(d.area, 10) || 0 }) : judge(d.place);
      else if (okZip(zip) || (!zip && OKTOWN.test(t))) job = Promise.resolve({ ok: true, why: '' });
      else if (zip && !/^(10[5-9]|12[4-7])/.test(zip)) job = Promise.resolve({ ok: false });
      else if (zip) job = lookup(t).catch(function () { return []; }).then(function (r) { return serves(r.filter(function (a) { return a.zip === zip; })[0] || {}); });
      else { say('Tap your address in the list, or add your town and ZIP code.'); inp.focus(); return; }
      busy = true; next.setAttribute('aria-busy', 'true'); var was = next.textContent; next.textContent = 'Checking your address...';
      job.then(function (r) { busy = false; next.removeAttribute('aria-busy'); next.textContent = was; if (!r) return; if (d.maybe) r.ok = true; d.area = r.why; save(); if (r.ok) go('request-2.html'); else refuse(r); });
    });

    // Current customers
    var hello = $('#hello'), clear = function () { ['known', 'addnew', 'maybe', 'pets', 'nm', 'ph', 'addr', 'place', 'area'].concat(PET).forEach(function (k) { delete d[k]; }); save(); };
    var mode = function (m) {
      var back = m === 'back', found = !!d.known; d.who = m; save();
      $('#known').hidden = !back || found; $('#newaddr').hidden = $('#toback').hidden = back; hello.hidden = !found; next.hidden = back && !found;
      $('h1').textContent = back ? 'Welcome back! Let\u2019s find you' : 'Where should the van go?'; say(''); steps();
    };
    var welcome = function () {
      var c = FAKE.filter(function (x) { return x.ph === d.known; })[0]; if (!c) { delete d.known; save(); return; }
      mode('back'); $('h1').textContent = 'Welcome back, ' + up(d.nm.split(' ')[0]) + '!'; hello.textContent = ''; hello.style.cssText = 'display: flex; flex-direction: column; gap: 10px'; say('');
      hello.append(el('p', 'margin: 0', 'We have your address in ' + c.town + '. Who are we grooming? Pick all that apply.'));
      c.pets.concat([null]).forEach(function (p) {
        var l = el('label'), i = el('input'), tx = el('span', 'flex: 1; line-height: 1.35'); l.className = 'tick'; i.type = 'checkbox'; i.name = 'mypet'; var mine = function (x) { return x.file && x.pname === p.pname; }; i.checked = p ? (d.pets || []).some(mine) : !!d.addnew;
        tx.append(el('span', 'display: block; font-weight: 800', p ? p.pname : 'A new pet')); if (p) tx.append(el('span', 'display: block', p.breed + '. Last time: ' + p.last.charAt(0).toLowerCase() + p.last.slice(1)));
        i.addEventListener('change', function () {
          if (!p) { d.addnew = i.checked; if (!i.checked) PET.forEach(function (k) { delete d[k]; }); }
          else { d.pets = (d.pets || []).filter(function (x) { return !mine(x); }); if (i.checked) { var y = { file: true }; Object.keys(p).forEach(function (k) { y[k] = p[k]; }); d.pets.push(y); } }
          say(''); save(); steps();
        });
        l.append(i, tx); hello.append(l);
      });
      var no = el('button', '', 'Not you, or did you move? Start over'); no.type = 'button'; no.className = 'link'; no.addEventListener('click', function () { clear(); inp.value = ''; mode('new'); }); hello.append(no);
    };
    $('#toback').addEventListener('click', function () { delete d.maybe; mode('back'); $('#kph').focus(); });
    $('#tonew').addEventListener('click', function () { mode('new'); inp.focus(); });
    $('#kmsg').textContent = 'Test version: try (845) 555-0142 with Jane Sample. Or (845) 555-0163 with Morgan Lee, who is saved as Morgan Fishkill.';
    var find = function () {
      var p = $('#kph').value.replace(/\D/g, '').slice(-10), n = $('#kfn').value.trim().replace(/\s+/g, ' '), c = byPhone(p);
      if (p.length < 10 || parts(n).length < 2) { $('#kmsg').textContent = 'Enter your mobile number and your first and last name.'; return; }
      if (!c) { $('#kmsg').textContent = "We couldn't find that number. Try another number you may have given us, or enter your address instead."; return; }
      if (n === n.toLowerCase() || n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s'-])[a-z]/g, function (x) { return x.toUpperCase(); });
      clear(); d.nm = n; d.ph = '(' + p.slice(0, 3) + ') ' + p.slice(3, 6) + '-' + p.slice(6);
      if (nameFits(n, c.nm)) { d.known = c.ph; d.addr = c.addr; save(); welcome(); return; }
      // Right number, very different name: show nothing on file, carry on, and let Scott sort it out.
      d.maybe = c.ph; save(); inp.value = ''; mode('new'); say('We need a little more to match you up. Enter your address and tell us about your pet, and Scott will connect it to your account.');
    };
    $('#kfind').addEventListener('click', find);
    ['#kph', '#kfn'].forEach(function (x) { $(x).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); find(); } }); });
    // The booking page links here with #new or #back.
    var tag = location.hash.slice(1); if (tag) history.replaceState(null, '', location.pathname + location.search);
    if (tag === 'new' && (d.known || d.maybe)) { clear(); inp.value = ''; }
    if (d.known) welcome(); else mode(tag || d.who || 'new');
    return;
  }

  // ---- Pet's name ----
  if (page !== 'AskContact' && page !== 'Review') {
    var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) if (/Biscuit/.test(n.data) && !/SCRIPT|STYLE/.test(n.parentNode.nodeName)) n.data = up(n.data.replace(/Biscuit( is)?/g, function (m, is) { return names() + (is ? (herd.length > 1 ? ' are' : ' is') : ''); }));
  }

  // ---- Service step ----
  if (page === 'AskService') {
    var all = $$('input[name=svc]'), first = all[0].closest('label'), last = all[all.length - 1].closest('label'), box = first.parentNode, many = herd.length > 1;
    herd.forEach(function (p, i) {
      var g = el('div', 'display: flex; flex-direction: column; gap: 10px' + (many && i ? '; padding-top: 10px' : '')), z = qs[i]; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', p.pname || 'Your pet');
      if (many) g.append(el('h2', 'margin: 0; font-size: 20px; font-weight: 800', p.pname || 'Your other pet'));
      Object.keys(z.opts).concat([null]).forEach(function (n) {
        var l = (n ? first : last).cloneNode(true), sp = $$('span', l), r = $('input', l);
        if (n) { sp[0].textContent = n; sp[1].textContent = z.opts[n] ? 'from $' + z.opts[n] : ''; }
        var v = sp[0].textContent; r.name = 'svc' + i; r.dataset.own = 1; r.checked = p.svc === v; r.addEventListener('change', function () { p.svc = v; save(); }); g.append(l);
      });
      box.insertBefore(g, first);
    });
    all.forEach(function (r) { r.closest('label').remove(); });
    $('h1').textContent = d.known && !d.addnew ? 'Same as last time?' : many ? 'What does each pet need?' : $('h1').textContent;
    if (qs.every(function (z) { return z.cat; })) $$('p', box).forEach(function (p) { if (/full groom is/.test(p.textContent)) p.remove(); });
  }

  // ---- Pet step: more than one pet ----
  if (page === 'AskPet') {
    var added = $('#added'), list2 = function () {
      var ps = d.pets || []; added.textContent = ''; added.hidden = !ps.length; if (!ps.length) return;
      added.style.cssText = 'background: #d9eeef; border-radius: 8px; padding: 12px 16px'; added.append(el('div', 'font-weight: 800', 'Also on this visit'));
      ps.forEach(function (p, i) {
        var r = el('div', 'display: flex; justify-content: space-between; align-items: center; gap: 12px'), x = el('button', '', 'Remove'); x.type = 'button'; x.className = 'link'; x.setAttribute('aria-label', 'Remove ' + (p.pname || 'this pet'));
        x.addEventListener('click', function () { ps.splice(i, 1); save(); list2(); }); r.append(el('span', '', (p.pname || 'Pet') + (p.breed ? ', ' + p.breed : '')), x); added.append(r);
      });
    };
    list2();
    $('#another').addEventListener('click', function (e) {
      e.preventDefault(); if (!d.pname) { $('#pname').focus(); return; }
      var p = {}; PET.forEach(function (k) { if (d[k]) p[k] = d[k]; delete d[k]; }); (d.pets = d.pets || []).push(p); save(); location.reload(); scrollTo(0, 0);
    });
  }

  // ---- Pick times step ----
  if (page === 'AskPick') {
    var o = offer(), wrap = $('#slots'), shown = 4, picked = {};
    var valid = {}; o.yes.concat(o.sooner).forEach(function (s) { valid[s.key] = 1; });
    (d.picks || []).forEach(function (k) { if (valid[k]) picked[k] = 1; });
    var nextBtn = $('a[href="request-7.html"]'), bar = nextBtn.parentNode, tally = el('p', 'margin: 0; font-weight: 800; text-align: center'); tally.id = 'tally'; tally.setAttribute('role', 'status'); bar.prepend(tally);
    bar.style.cssText += '; position: sticky; bottom: 0; background: #ffffff; border-top: 2px solid #d9eeef; padding-top: 12px; padding-bottom: 16px';
    var keep = function () { d.picks = Object.keys(picked); var c = d.picks.length;
      tally.textContent = d.none ? 'Tell us what would work instead' : !c ? 'Pick 2 or more if you can' : c === 1 ? '1 time picked. Can you add a backup?' : c + ' times picked. Scott will book one.';
      nextBtn.textContent = c > 1 ? 'Next with ' + c + ' times' : c ? 'Next with 1 time' : 'Next'; save(); if (d.picks.length || d.none) $('#need').hidden = true; };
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
      if (!o.yes.length && !o.sooner.length) wrap.append(el('p', 'margin: 0', 'That is a long visit, so Scott will find times for you.'));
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
    var one = herd[0], z1 = qs[0], many2 = herd.length > 1;
    b.children[0].textContent = up(names()) + (!many2 && one.svc && !/Not sure/.test(one.svc) ? ', ' + low(one.svc) : '');
    if (d.known) $('h1').textContent = 'Is this still the best number?';
    b.children[1].textContent = total ? 'Starting at $' + total : "We'll text you a price";
    b.children[2].textContent = (many2 ? join(herd.map(function (p, i) { return (p.pname || 'Your other pet') + (qs[i].price ? ' $' + qs[i].price : ' to be priced'); })) + '. ' : total && !z1.cat ? z1.size + ' dog $' + (z1.price - (z1.addon ? 15 : 0)) + (z1.addon ? ', doodle coat $15. ' : '. ') : '') + 'Scott confirms the price before you book.';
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
    var real = !!(d.pname || (d.pets || []).length || d.nm || (d.picks || []).length), r = d;
    if (!real) {
            r = { pname: 'Biscuit', nm: 'Jane Smith', ph: '(845) 555-0100', addr: '12 Example St, Beacon', kind: 'Dog', breed: 'Goldendoodle', wt: '45', age: '3 years', svc: 'Full groom', notes: 'Hates the dryer', days: ['Mon', 'Wed'], part: ['Afternoon'] };
      d = r; d.picks = openings().filter(function (s) { return s.len >= 90 && fits(s); }).slice(0, 3).map(function (s) { return s.key; });
    }
    count(); var pet = up(names()), are = herd.length > 1 ? ' are' : ' is', svcs = herd.map(function (p, i) { return (herd.length > 1 ? (p.pname || 'Pet') + ': ' : '') + (p.svc || 'Not sure') + (qs[i].size && !qs[i].cat ? ', ' + qs[i].size : ''); }).join('; '), who = (r.nm || 'Customer').split(' ')[0];
    $('#r-tag').textContent = real && d.known ? 'Current client, from your test' : real && byPhone(d.ph) ? 'Possible current client, from your test' : real ? 'New client, from your test' : 'New request, example data';
    $('#r-pet').textContent = pet; $('#r-name').textContent = r.nm || 'No name given'; $('#r-phone').textContent = r.ph || 'No number given'; $('#r-addr').textContent = (r.addr || 'No address given') + (r.area ? ' (' + r.area + ')' : '');
    $('#r-notes').textContent = r.notes || 'none';
    // What the customer typed next to what is on file, whichever button they started with.
    var file = real && byPhone(r.ph) || real && byPhone(r.known), flat = function (x) { return parts(x).join(' '); }, diff = [];
    if (file) {
      if (flat(file.nm) !== flat(r.nm)) diff.push(['Name', r.nm || 'nothing', file.nm]);
      if (file.ph !== (r.ph || '').replace(/\D/g, '').slice(-10)) diff.push(['Phone', r.ph || 'nothing', '(' + file.ph.slice(0, 3) + ') ' + file.ph.slice(3, 6) + '-' + file.ph.slice(6)]);
      if (!r.known && r.addr) diff.push(['Address', r.addr, file.addr]);
    }
    if (diff.length) {
      var dbox = $('#r-diff'); dbox.hidden = false;
      dbox.append(el('div', 'font-weight: 800', r.known ? 'Different from MoeGo' : 'This phone number is already in MoeGo. Same person?'));
      diff.forEach(function (x) { var p = el('div', 'padding-top: 8px'); p.append(el('div', 'font-weight: 800', x[0]), el('div', '', 'They typed: ' + x[1]), el('div', '', 'MoeGo has: ' + x[2])); dbox.append(p); });
    }
    $('#r-pref').textContent = 'Asked for: ' + ((r.days || []).join(', ') || 'any day') + '; ' + ((r.part || []).join(' or ').toLowerCase() || 'any time') + '.';
    if (real) {
      var ph = $('#r-photo'), proto = $('img', ph), shots = herd.filter(function (p) { return p.photo; }); ph.textContent = ''; ph.style.cssText = 'display: flex; flex-direction: column; gap: 8px';
      shots.forEach(function (p) { var m = proto.cloneNode(); m.src = p.photo; m.alt = 'Photo of ' + (p.pname || 'the pet'); ph.append(m); });
      if (!shots.length) ph.append(el('div', 'padding: 18px; background: #d9eeef; border-radius: 8px', 'No photo added'));
    }
    var fields = $('#r-fields'), blank = fields.cloneNode(true); fields.textContent = '';
    herd.forEach(function (p, i) {
      var g = blank.cloneNode(true), z = qs[i]; g.removeAttribute('id');
      if (herd.length > 1) g.prepend(el('h3', 'margin: ' + (i ? 10 : 0) + 'px 0 0; font-size: 19px; font-weight: 800', (p.pname || 'Pet') + (p.last ? ' (last time: ' + low(p.last) + ')' : '')));
      [p.breed, p.wt ? p.wt + ' lbs' : '', p.age, (p.svc || '') + (z.size && !z.cat ? ', ' + z.size : ''), z.addon ? 'Doodle coat, $15' : 'None'].forEach(function (v, k) { var f = $('#e' + (k + 1), g); f.value = v || ''; f.id += '-' + i; $('label[for=e' + (k + 1) + ']', g).htmlFor = f.id; });
      fields.append(g);
    });
    $('#e6').value = total ? '$' + total : '';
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
      var at = t.getHours() * 60 + t.getMinutes(), end = at + mins + m[7] + 105;
      v.append(at - m[3] - 105 < 540 ? stop('Before', '', 'First stop of the day', '', '') : stop('Before (example)', clock(t, -m[3] - 105) + ' to ' + clock(t, -m[3] - 15), m[0], m[1], m[2]), dr(m[3]), stop(pet, hour(t) + ' to ' + clock(t, mins), r.nm || '', svcs, r.addr || '', true), dr(m[7]), end > 1050 ? stop('After', '', 'Last stop of the day', '', '') : stop('After (example)', clock(t, mins + m[7] + 15) + ' to ' + clock(t, mins + m[7] + 105), m[4], m[5], m[6]));
      $('#r-text').textContent = 'Hi ' + who + '! ' + pet + are + ' booked with Waggin Wheels for ' + day(t) + ', around ' + hour(t) + ($('#e6').value ? ', starting at ' + $('#e6').value : '') + '. See you then! Scott';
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
    if (page === 'AskPick' || e.dataset.own) return;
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
    var base = file.closest('label'), spare = base.cloneNode(true), want = herd.filter(function (p) { return !p.file; }); if (!want.length) want = herd;
    if (want.length > 1) $('h1').textContent = 'Show us those faces';
    want.forEach(function (p, i) {
      var lab = i ? spare.cloneNode(true) : base, f = $('input', lab); if (i) base.parentNode.append(lab);
      if (want.length > 1) { $('span', lab).textContent = 'Add a photo of ' + (p.pname || 'your other pet'); lab.style.minHeight = '180px'; }
      var look = function (u) { lab.style.background = 'center / cover url(' + u + ')'; $$('span', lab).forEach(function (x) { x.style.display = 'none'; }); };
      if (p.photo) look(p.photo);
      f.addEventListener('change', function () {
        if (!f.files[0]) return; var im = new Image();
        im.onload = function () { var k = Math.min(1, 700 / Math.max(im.width, im.height)), c = el('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var u = c.toDataURL('image/jpeg', 0.8); p.photo = u; save(); look(u); };
        im.src = URL.createObjectURL(f.files[0]);
      });
    });
  }
})();
