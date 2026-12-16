/**
 * Google Analytics 4 for weaver-yuwono.com.
 * Page views, scrolls, outbound links and PDF downloads come from GA's enhanced measurement;
 * this file adds the interactions that never change the URL.
 * Sends nothing from other hosts (local preview): events are logged with console.debug instead.
 */
(function () {
  var ID = 'G-YYWXSG1B42';
  var live = /^(www\.)?weaver-yuwono\.com$/.test(location.hostname);
  var framed = window.self !== window.top;

  var send;
  if (framed) {
    // The embedded 3D model reports through its case page, so it doesn't count as a second page view.
    send = function (name, params) {
      try { if (window.parent.wyTrack) window.parent.wyTrack(name, params); } catch (e) { /* cross-origin parent */ }
    };
  } else {
    window.dataLayer = window.dataLayer || [];
    var gtag = function () { window.dataLayer.push(arguments); };
    if (live) {
      gtag('js', new Date());
      gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      document.head.appendChild(s);
    }
    send = function (name, params) {
      if (live) gtag('event', name, params);
      else console.debug('[analytics]', name, params);
    };
    window.wyTrack = send;
  }

  function label(node) {
    var img = node.querySelector && node.querySelector('img');
    var text = node.getAttribute('aria-label') || node.textContent.trim() || (img && img.alt) || '';
    return text.replace(/\s+/g, ' ').slice(0, 100);
  }

  // [event name, selector]; first match wins.
  var CLICKS = [
    ['portfolio_click', 'a[href^="https://work.weaver-yuwono.com"]'],
    ['plan_view', '.rp-tab'],
    ['house_tour_view', '.rr-tour button'],
    ['model_control', '.case-model__expand, a.case-model, #cottage-root button, .ctl-bar button'],
    ['image_open', '.case-sheet a, .case-feature a']
  ];
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    for (var i = 0; i < CLICKS.length; i++) {
      var hit = e.target.closest(CLICKS[i][1]);
      if (hit) { send(CLICKS[i][0], { item: label(hit) }); return; }
    }
  }, true);

  // Drags: counted once per page view, on first touch.
  var seen = {};
  function once(name) {
    if (seen[name]) return;
    seen[name] = true;
    send(name, {});
  }
  function engage(e) {
    if (!e.target.closest) return;
    if (e.target.closest('.case-compare__frame')) once('before_after_use');
    else if (e.target.closest('#cottage-root canvas')) once('model_rotate');
  }
  document.addEventListener('pointerdown', engage, true);
  document.addEventListener('keydown', function (e) {
    if (/^(Arrow|Home$|End$|Page)/.test(e.key)) engage(e);
  }, true);
})();
