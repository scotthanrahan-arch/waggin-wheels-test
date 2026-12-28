// tawk.to live chat, opened from a Chat button (bottom bar, or the booking page's "Chat with us").
// tawk's own bubble and greeting stay hidden so they can't cover "Book a groom" or the MoeGo form.
// The bubble shows only while a chat is going on, so the customer sees replies.
var Tawk_API = window.Tawk_API || {}, Tawk_LoadStart = new Date();
(function () {
  var open = document.getElementById('chat'), bar = document.querySelector('nav[aria-label="Quick actions"]');
  Tawk_API.customStyle = { visibility: {
    desktop: { position: 'br', xOffset: 20, yOffset: 20 },
    mobile: { position: 'br', xOffset: 12, yOffset: bar ? bar.offsetHeight + 12 : 12 }
  } };
  if (!open) return;
  var tidy = function () { if (!Tawk_API.isChatOngoing()) Tawk_API.hideWidget(); };
  Tawk_API.onLoad = function () { tidy(); open.hidden = false; if (bar) bar.style.gridTemplateColumns = 'minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr)'; };
  Tawk_API.onChatMinimized = tidy;
  Tawk_API.onChatEnded = function () { if (!Tawk_API.isChatMaximized()) Tawk_API.hideWidget(); };
  open.addEventListener('click', function () { Tawk_API.showWidget(); Tawk_API.maximize(); });
  var s = document.createElement('script'); s.async = true; s.src = 'https://embed.tawk.to/6b3263503c805f445392515c/1kaud7sp7'; s.charset = 'UTF-8'; s.setAttribute('crossorigin', '*'); document.head.appendChild(s);
})();
