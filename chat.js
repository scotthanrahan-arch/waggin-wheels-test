// tawk.to live chat, opened from a Chat button (bottom bar, or the booking page's "Chat with us").
// tawk's own bubble and greeting stay hidden so they can't cover "Book a groom" or the MoeGo form.
// The bubble shows only while a chat is going on, so the customer sees replies.
// Before the first chat, our own short form asks for name, cell phone and home town (tawk's form can't be
// edited), and says right away whether we serve that town.

// Towns we serve. "some" means only part of it. Keep in step with the lists on index.html and faq.html.
var TOWNS = [
  { name: 'Beacon' }, { name: 'Fishkill' }, { name: 'Wappingers', also: ['Wappingers Falls', 'Wappinger', 'Wappinger Falls'] },
  { name: 'Newburgh' }, { name: 'New Windsor' }, { name: 'Cold Spring' }, { name: 'Marlboro', also: ['Marlborough'] }, { name: 'New Hamburg' },
  { name: 'Hopewell', some: 'southwestern Hopewell', also: ['Hopewell Junction', 'Hopewell Jct', 'East Fishkill'] },
  { name: 'Poughkeepsie', some: 'parts of southern Poughkeepsie', also: ['Pokipsie'] }
];
// Finds the closest town, forgiving typos: "Fishkil NY" is Fishkill. Returns null when nothing is close.
function findTown(typed) {
  var tidy = function (s) { return s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\b(town|city|village) of\b/, ' ').replace(/\s+(ny|n y|new york)\s*$/, '').replace(/\s+/g, ''); };
  var edits = function (a, b) {
    var row = [], i, j, diag, up; for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) { diag = row[0]; row[0] = i; for (j = 1; j <= b.length; j++) { up = row[j]; row[j] = Math.min(up + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1)); diag = up; } }
    return row[b.length];
  };
  var t = tidy(typed), best = null, least = 99;
  if (t.length < 4) return null;
  TOWNS.forEach(function (town) { [town.name].concat(town.also || []).forEach(function (n) {
    var d = edits(t, tidy(n)); if (d < least && d <= (n.length < 7 ? 1 : n.length < 12 ? 2 : 3)) { least = d; best = town; }
  }); });
  return best;
}

var Tawk_API = window.Tawk_API || {}, Tawk_LoadStart = new Date();
(function () {
  var open = document.getElementById('chat'), bar = document.querySelector('nav[aria-label="Quick actions"]'), box, asked = false;
  try { asked = sessionStorage.getItem('ww-chat') === '1'; } catch (e) {}
  Tawk_API.customStyle = { visibility: {
    desktop: { position: 'br', xOffset: 20, yOffset: 20 },
    mobile: { position: 'br', xOffset: 12, yOffset: bar ? bar.offsetHeight + 12 : 12 }
  } };
  if (!open) return;
  var hide = function () { if (!Tawk_API.isChatOngoing()) Tawk_API.hideWidget(); };
  var show = function () { Tawk_API.showWidget(); Tawk_API.maximize(); };
  Tawk_API.onLoad = function () { hide(); open.hidden = false; if (bar) bar.style.gridTemplateColumns = 'minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)'; };
  Tawk_API.onChatMinimized = hide;
  Tawk_API.onChatEnded = function () { if (!Tawk_API.isChatMaximized()) Tawk_API.hideWidget(); };

  function build() {
    var css = document.createElement('style');
    css.textContent = '#ask{box-sizing:border-box;width:100%;max-width:480px;max-height:100%;margin:auto auto 0;padding:20px 20px 24px;border:0;border-radius:16px 16px 0 0;background:#ffffff;color:#10262a;font-family:Figtree,system-ui,sans-serif;font-size:17px;line-height:1.4}'
      + '#ask::backdrop{background:rgba(16,38,42,.6)}@media(min-width:600px){#ask{margin:auto;border-radius:16px}}'
      + '#ask form{display:grid;gap:14px}#ask h2{margin:0;font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:28px;line-height:1.1}'
      + '#ask label{display:grid;gap:6px;font-weight:800}#ask input{box-sizing:border-box;width:100%;min-height:52px;padding:10px 14px;border:2px solid #7d9a9d;border-radius:8px;background:#ffffff;color:#10262a;font:inherit;font-weight:400}'
      + '#ask input:focus-visible,#ask button:focus-visible{outline:3px solid #f5a623;outline-offset:2px}'
      + '#ask p{margin:0}#ask p:empty{display:none}#ask .town{box-sizing:border-box;min-height:72px;display:flex;align-items:center;padding:12px 14px;border-radius:8px;background:#d9eeef;font-weight:600}#ask .bad{color:#a3211a;font-weight:600}'
      + '#ask .go{min-height:56px;border:0;border-radius:8px;background:#f5a623;color:#10262a;font:inherit;font-weight:800;font-size:19px;cursor:pointer}'
      + '#ask .top{display:flex;justify-content:space-between;align-items:center;gap:12px}#ask .x{min-width:48px;min-height:48px;margin:-6px -10px -6px 0;border:0;background:none;color:#10262a;font:inherit;font-weight:800;text-decoration:underline;text-underline-offset:4px;cursor:pointer}';
    document.head.appendChild(css);
    box = document.createElement('dialog'); box.id = 'ask'; box.setAttribute('aria-labelledby', 'ask-title');
    box.innerHTML = '<form novalidate><div class="top"><h2 id="ask-title">Chat with us</h2><button type="button" class="x">Close</button></div>'
      + '<p>So we can text you if we get cut off.</p>'
      + '<label>Name<input name="name" autocomplete="name" maxlength="80" required></label>'
      + '<label>Cell phone<input name="cell" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required></label>'
      + '<label>Home Town<input name="town" autocomplete="address-level2" maxlength="60" required></label>'
      + '<p class="town" role="status">We\u2019ll check if we serve your town.</p><p class="bad" role="alert"></p><button class="go">Start chat</button></form>';
    document.body.appendChild(box);
    var f = box.querySelector('form'), says = box.querySelector('.town'), bad = box.querySelector('.bad'), wait;
    var el = f.elements, val = function (k) { return el[k].value.trim(); };
    var HINT = says.textContent;
    var reply = function (sure) {
      var typed = val('town'), t = findTown(typed);
      says.textContent = t ? 'I see you live in ' + t.name + (t.some ? '. We serve ' + t.some + ', so send us your street and we\u2019ll check.' : ', we serve you!')
        : sure && typed ? 'I\u2019m not sure if we get to ' + typed + '. Ask us and we\u2019ll check.' : HINT;
    };
    f.addEventListener('input', function () { bad.textContent = ''; });
    el.town.addEventListener('input', function () { clearTimeout(wait); says.textContent = HINT; wait = setTimeout(reply, 500); });
    el.town.addEventListener('change', function () { clearTimeout(wait); reply(true); });
    box.querySelector('.x').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); clearTimeout(wait); reply(true);
      var d = val('cell').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), miss = !val('name') ? ['name', 'Please add your name.'] : d.length !== 10 ? ['cell', 'Please add a 10-digit cell phone number.'] : !val('town') ? ['town', 'Please add your home town.'] : null;
      bad.textContent = miss ? miss[1] : ''; if (miss) { el[miss[0]].focus(); return; }
      var t = findTown(val('town')), cell = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6), town = t ? t.name : val('town');
      var facts = { 'customer-name': val('name'), 'cell-phone': cell, 'home-town': val('town'), 'we-serve-it': t ? (t.some ? 'Partly: ' + t.some : 'Yes: ' + t.name) : 'Not sure, please check' };
      var ok = function (err) { if (err && window.console) console.warn('chat details not saved', err); };
      // Details go to Scott three ways: on the visitor's record, in the chat's history, and in the message box ready to send.
      Tawk_API.setAttributes(facts, ok); Tawk_API.addEvent('chat-form', facts, ok);
      asked = true; try { sessionStorage.setItem('ww-chat', '1'); } catch (e2) {}
      // Hold for a moment so the "we serve you" line is seen even when the phone filled in the form.
      var go = box.querySelector('.go'); go.disabled = true; go.textContent = 'Opening chat\u2026';
      setTimeout(function () { box.close(); show(); }, 1500);
      if (Tawk_API.setChatInputMessage) setTimeout(function () { Tawk_API.setChatInputMessage('Hi, it\u2019s ' + val('name') + ' in ' + town + '. My cell is ' + cell + '. ', ok); }, 2300);
    });
  }
  open.addEventListener('click', function () {
    if (asked || Tawk_API.isChatOngoing() || !window.HTMLDialogElement) return show();
    if (!box) build(); box.showModal();
  });
  var s = document.createElement('script'); s.async = true; s.src = 'https://embed.tawk.to/6b3263503c805f445392515c/1kaud7sp7'; s.charset = 'UTF-8'; s.setAttribute('crossorigin', '*'); document.head.appendChild(s);
})();
