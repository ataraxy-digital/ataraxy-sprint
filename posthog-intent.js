/* Commercial-intent clicks for the PostHog lead funnel.
   Loaded beside the production-only posthog.init snippet. This site has no
   lead forms, so form_start and generate_lead are not sent. capture is a
   no-op when posthog is missing (preview, local, and any host that skips
   init). Properties never include field values, email addresses, or phone
   numbers. */
(function () {
  var TEXT_RE = /\b(book|schedule|demo|contacts?|contactos?|contatos?|agendar|whatsapp|calendly)\b|\btalk to us\b|\bget in touch\b|\blet's talk\b|\bspeak with\b|预约通话|预约|联系|演示|咨询/i;

  function capture(name, props) {
    try {
      var ph = window.posthog;
      if (!ph || typeof ph.capture !== 'function') return;
      ph.capture(name, props);
    } catch (e) {}
  }

  function pagePath() {
    var path = location.pathname || '/';
    return path.charAt(0) === '/' ? path : '/' + path;
  }

  function pageArea() {
    var path = pagePath().replace(/\/index\.html$/i, '/');
    var stripped = path.replace(/^\/(en|es|pt|zh)(?=\/|$)/i, '');
    if (!stripped) stripped = '/';
    if (stripped.length > 1 && stripped.charAt(stripped.length - 1) === '/') {
      stripped = stripped.slice(0, -1);
    }
    if (stripped === '/' || stripped === '') return 'home';
    var parts = stripped.split('/');
    var segs = [];
    var i;
    for (i = 0; i < parts.length; i++) if (parts[i]) segs.push(parts[i]);
    var head = (segs[0] || '').toLowerCase();
    var slug = segs[1] || '';
    if (slug && /^(case-studies|cases|case|work)$/.test(head)) return 'case:' + slug;
    if (slug && /^(services|service)$/.test(head)) return 'service:' + slug;
    if (head === 'demo' || head === 'demos') return 'demo';
    if (head === 'blog') return 'blog';
    return head || 'home';
  }

  function stripSecrets(value) {
    return String(value)
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
      .replace(/\+?\d[\d\s().-]{6,}\d/g, '');
  }

  function safeHref(raw) {
    var href = String(raw || '').replace(/^\s+|\s+$/g, '');
    if (/^mailto:/i.test(href)) return 'mailto:';
    if (/^tel:/i.test(href)) return 'tel:';
    var hashAt = href.indexOf('#');
    var before = hashAt === -1 ? href : href.slice(0, hashAt);
    var hash = hashAt === -1 ? '' : href.slice(hashAt).split('?')[0];
    var base = stripSecrets(before.split('?')[0] + hash);
    return base.length > 300 ? base.slice(0, 300) : base;
  }

  function ctaText(el, href) {
    var raw = el.getAttribute('aria-label') || el.textContent || '';
    var text = stripSecrets(raw).replace(/[→←↓↑]/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (text) return text.slice(0, 120);
    var h = String(href || '').toLowerCase();
    if (h.indexOf('mailto:') === 0) return 'email';
    if (h.indexOf('tel:') === 0) return 'phone';
    if (h.indexOf('whatsapp') !== -1 || h.indexOf('wa.me') !== -1) return 'whatsapp';
    if (h.indexOf('calendly') !== -1) return 'calendly';
    return 'cta';
  }

  function hrefIsIntent(href) {
    var h = String(href || '');
    var lower = h.toLowerCase();
    if (lower.indexOf('mailto:') === 0 || lower.indexOf('tel:') === 0) return true;
    if (lower.indexOf('calendly.com') !== -1) return true;
    if (lower.indexOf('wa.me') !== -1 || lower.indexOf('whatsapp.com') !== -1) return true;
    if (lower.indexOf('meet.ataraxydigital.com') !== -1) return true;
    return /(?:^|[/#])contact(?:-us)?\/?(?:$|[?#])/i.test(h);
  }

  function isCommercial(el) {
    var href = el.getAttribute('href') || '';
    if (hrefIsIntent(href)) return true;
    var label = (el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '');
    if (TEXT_RE.test(label)) return true;
    return !!(el.classList && (el.classList.contains('nav-cta') || el.classList.contains('cta-mail')));
  }

  function onClick(ev) {
    try {
      var target = ev.target;
      if (!target || !target.closest) return;
      if (target.closest('input, textarea, select')) return;
      var el = target.closest('a, button');
      if (!el || !isCommercial(el)) return;
      var href = el.getAttribute('href') || '';
      capture('cta_click', {
        cta_text: ctaText(el, href),
        cta_href: safeHref(href),
        page_area: pageArea(),
        page_path: pagePath()
      });
    } catch (e) {}
  }

  if (document.addEventListener) document.addEventListener('click', onClick, true);
})();
