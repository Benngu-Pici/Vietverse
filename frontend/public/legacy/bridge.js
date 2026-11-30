(function () {
  var ROUTE_MAP = {
    'index.html': '/',
    'explore.html': '/explore',
    'library.html': '/library',
    'profile.html': '/profile',
    'ar.html': '/ar',
    'minigame.html': '/minigame',
    'create.html': '/create',
    'play.html': '/play',
    'chat-tem.html': '/chat',
    'admin.html': '/admin',
    'admin-ar.html': '/admin/ar',
    'admin-explore.html': '/admin/explore',
    'admin-minigame.html': '/admin/minigame',
    'admin-thuvien.html': '/admin/library',
  };

  function mapUrlToRoute(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    if (/^(https?:|mailto:|tel:|javascript:|#)/i.test(rawUrl)) return null;
    var clean = rawUrl.replace(/^\.?\//, '');
    var hashIdx = clean.indexOf('#');
    var hash = '';
    if (hashIdx !== -1) {
      hash = clean.slice(hashIdx);
      clean = clean.slice(0, hashIdx);
    }
    var qIdx = clean.indexOf('?');
    var search = '';
    if (qIdx !== -1) {
      search = clean.slice(qIdx);
      clean = clean.slice(0, qIdx);
    }
    var mapped = ROUTE_MAP[clean.toLowerCase()];
    if (!mapped) return null;
    return mapped + search + hash;
  }

  window.__vvNav = function (rawUrl) {
    var target = mapUrlToRoute(rawUrl);
    if (target && window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'VV_NAVIGATE', to: target }, '*');
      return;
    }
    window.location.href = target || rawUrl;
  };

  document.addEventListener(
    'click',
    function (e) {
      var anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      var href = anchor.getAttribute('href');
      var target = mapUrlToRoute(href);
      if (!target) return;
      if (anchor.getAttribute('target') === '_blank') {
        anchor.setAttribute('href', target);
        return;
      }
      if (window.parent && window.parent !== window) {
        e.preventDefault();
        window.parent.postMessage({ type: 'VV_NAVIGATE', to: target }, '*');
      }
    },
    true
  );

  window.addEventListener('DOMContentLoaded', function () {
    if (window.parent && window.parent !== window && document.title) {
      window.parent.postMessage({ type: 'VV_TITLE', title: document.title }, '*');
    }
  });
})();
