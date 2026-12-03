/* HomeMathPro — Consent Mode v2, Analytics, AdSense & Affiliate Telemetry */
(function () {
  'use strict';

  var CONSENT_KEY = 'hmp_consent_v1';
  var EVENT_LOG_KEY = 'hmp_event_log_v1';
  var MAX_EVENTS = 50;

  var cfg = window.__HOMEMATH_CONFIG__ || {
    basePath: '',
    tracking: {},
    monetization: {},
  };

  var loaded = {
    ga4: false,
    clarity: false,
    goatcounter: false,
    adsense: false,
  };

  // 1. Initialize Google Consent Mode v2 default state (denied until explicit consent)
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    wait_for_update: 500,
  });

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (_) {
      // Ignore storage quota or private mode failures
    }
  }

  function safeStorageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_) {
      // Ignore
    }
  }

  function getConsent() {
    var saved = safeStorageGet(CONSENT_KEY);
    if (saved === 'granted' || saved === 'denied') return saved;
    return 'unset';
  }

  function getEventLog() {
    try {
      var raw = safeStorageGet(EVENT_LOG_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function clearEventLog() {
    safeStorageRemove(EVENT_LOG_KEY);
    window.dispatchEvent(new CustomEvent('hmp:eventlog'));
  }

  function appendEventLog(name, params, dispatchedToGa4) {
    var log = getEventLog();
    log.unshift({
      ts: new Date().toISOString(),
      event: name,
      params: params || {},
      path: window.location.pathname,
      ga4Sent: Boolean(dispatchedToGa4),
      consent: getConsent(),
    });
    if (log.length > MAX_EVENTS) log.length = MAX_EVENTS;
    safeStorageSet(EVENT_LOG_KEY, JSON.stringify(log));
    window.dispatchEvent(new CustomEvent('hmp:eventlog'));
  }

  function injectScript(src, attrs) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        s.setAttribute(k, attrs[k]);
      });
    }
    document.head.appendChild(s);
    return s;
  }

  function loadGa4() {
    var id = cfg.tracking && cfg.tracking.ga4MeasurementId;
    if (!id || loaded.ga4) return;
    loaded.ga4 = true;
    injectScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id));
    gtag('js', new Date());
    gtag('config', id, { anonymize_ip: true });
  }

  function loadClarity() {
    var id = cfg.tracking && cfg.tracking.clarityProjectId;
    if (!id || loaded.clarity) return;
    loaded.clarity = true;
    window.clarity =
      window.clarity ||
      function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
    injectScript('https://www.clarity.ms/tag/' + encodeURIComponent(id));
  }

  function loadGoatCounter() {
    var site = cfg.tracking && cfg.tracking.goatcounterSite;
    if (!site || loaded.goatcounter) return;
    loaded.goatcounter = true;
    var endpoint = site.indexOf('http') === 0 ? site : 'https://' + site + '.goatcounter.com/count';
    injectScript('https://gc.zgo.at/count.js', { 'data-goatcounter': endpoint });
  }

  var isEmbedMode = /[?&]embed=1(?:&|$)/.test(window.location.search);
  if (isEmbedMode && document.documentElement) {
    document.documentElement.classList.add('embed-mode');
  }

  function activateAdSlots() {
    if (isEmbedMode) return;
    var pubId = cfg.monetization && cfg.monetization.adsensePublisherId;
    if (!pubId) return;

    var slots = document.querySelectorAll('.ad-slot');
    if (!slots.length) return;

    slots.forEach(function (slot) {
      slot.hidden = false;
      slot.classList.add('ad-slot-active');
      if (!slot.querySelector('ins.adsbygoogle')) {
        var ins = document.createElement('ins');
        ins.className = 'adsbygoogle';
        ins.style.display = 'block';
        ins.setAttribute('data-ad-client', pubId);
        ins.setAttribute('data-ad-format', 'auto');
        ins.setAttribute('data-full-width-responsive', 'true');
        slot.appendChild(ins);
      }
    });

    if (!loaded.adsense) {
      loaded.adsense = true;
      var s = injectScript(
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
          encodeURIComponent(pubId),
        { crossorigin: 'anonymous' }
      );
      s.addEventListener('load', function () {
        document.querySelectorAll('ins.adsbygoogle').forEach(function (ins) {
          if (!ins.getAttribute('data-adsbygoogle-status')) {
            try {
              (window.adsbygoogle = window.adsbygoogle || []).push({});
            } catch (_) {
              // Ignore push error if ad blocker active
            }
          }
        });
      });
    }
  }

  function applyConsent(choice) {
    if (choice === 'granted') {
      gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted',
      });
      loadGa4();
      loadClarity();
      loadGoatCounter();
      activateAdSlots();
    } else {
      gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied',
      });
    }
    window.dispatchEvent(new CustomEvent('hmp:consent', { detail: { state: choice } }));
  }

  function setConsent(choice) {
    if (choice !== 'granted' && choice !== 'denied') return;
    safeStorageSet(CONSENT_KEY, choice);
    applyConsent(choice);
    var banner = document.getElementById('hmp-consent-banner');
    if (banner) banner.hidden = true;
  }

  function resetConsent() {
    safeStorageRemove(CONSENT_KEY);
    applyConsent('denied');
    var banner = document.getElementById('hmp-consent-banner');
    if (banner) banner.hidden = false;
  }

  function track(eventName, params) {
    var payload = params && typeof params === 'object' ? params : {};
    var sent = false;
    if (getConsent() === 'granted' && cfg.tracking && cfg.tracking.ga4MeasurementId) {
      gtag('event', eventName, payload);
      sent = true;
    }
    appendEventLog(eventName, payload, sent);
  }

  // Click delegation for affiliate tracking & consent controls
  document.addEventListener('click', function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest('[data-affiliate-partner]') : null;
    if (target) {
      track('affiliate_click', {
        partner: target.getAttribute('data-affiliate-partner') || 'unknown',
        item: target.getAttribute('data-affiliate-item') || target.textContent.trim().slice(0, 60),
        page: window.location.pathname,
      });
    }
  });

  function initDom() {
    if (isEmbedMode && document.body) {
      document.body.classList.add('embed-mode');
    }

    var current = getConsent();
    var banner = document.getElementById('hmp-consent-banner');

    if (isEmbedMode) {
      if (banner) banner.hidden = true;
    } else if (current === 'granted') {
      applyConsent('granted');
      if (banner) banner.hidden = true;
    } else if (current === 'denied') {
      applyConsent('denied');
      if (banner) banner.hidden = true;
    } else {
      if (banner) banner.hidden = false;
    }

    var acceptBtn = document.getElementById('hmp-consent-accept');
    var declineBtn = document.getElementById('hmp-consent-decline');
    if (acceptBtn) {
      acceptBtn.addEventListener('click', function () {
        setConsent('granted');
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener('click', function () {
        setConsent('denied');
      });
    }

    document.querySelectorAll('[data-reset-consent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        resetConsent();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDom);
  } else {
    initDom();
  }

  window.HomeMathTrack = {
    track: track,
    getConsent: getConsent,
    setConsent: setConsent,
    resetConsent: resetConsent,
    getEventLog: getEventLog,
    clearEventLog: clearEventLog,
    getConfig: function () {
      return cfg;
    },
    isLoaded: function () {
      return Object.assign({}, loaded);
    },
  };
})();
