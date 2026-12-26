/* Progressive, once-only editorial movement from the Ashburn demo.
 * This script never hides sections or mutates hero imagery. Content has its
 * final layout on the first paint, even if this script never loads. */
(function () {
  'use strict';
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || typeof Element.prototype.animate !== 'function') return;

  const ease = 'cubic-bezier(.22,1,.36,1)';
  const active = new Map();
  let observer = null;
  let scrollRaf = 0;
  const highlights = [];

  function cancel(el) {
    const a = active.get(el);
    if (a) { a.cancel(); active.delete(el); }
    el.removeAttribute('data-editorial-animated');
  }

  function reveal(el, opts = {}) {
    if (preference.matches || !el || !el.getClientRects().length || el.matches('.seo-sr-only, [aria-hidden="true"]') || el.contains(document.activeElement) || el.closest('astro-island[ssr]')) return;
    const heading = /^H[1-3]$/.test(el.tagName);
    const heroHeading = opts.hero && heading;
    const motion = [{ opacity: heroHeading ? .95 : (opts.hero ? .72 : .45), transform: `translateY(${heading ? (opts.hero ? 8 : 16) : 12}px)` }, { opacity: 1, transform: 'translateY(0)' }];
    // Hero heading starts immediately and never becomes invisible; neither
    // background media nor its LCP image is held or animated.
    const timing = { duration: heading ? 700 : 520, delay: heroHeading ? 0 : (opts.delay || 0), easing: ease, fill: 'backwards' };
    el.setAttribute('data-editorial-animated', 'true');
    const a = el.animate(motion, timing);
    active.set(el, a);
    a.finished.then(() => {
      if (active.get(el) === a) {
        active.delete(el);
        el.removeAttribute('data-editorial-animated');
      }
    }).catch(() => {});
  }

  function blocks(root, hero = false) {
    const candidates = [...root.children].flatMap(el =>
      el.matches('.hero-actions,.showcase-actions') ? [...el.children] :
      el.matches('h1,h2,h3,p,.eyebrow,.btn') ? [el] : []);
    // Keep the highlight paragraph's scroll-driven color separate from fade.
    const visible = candidates.filter(el => !el.matches('[data-motion-highlight]'));
    if (hero) {
      let after = 0;
      for (const el of visible) {
        if (el.tagName === 'H1') reveal(el, {hero: true});
        else if (el.matches('.eyebrow,.breadcrumb')) reveal(el, {hero: true, delay: 40});
        else reveal(el, {hero: true, delay: 80 + Math.min(after++, 4) * 60});
      }
    } else {
      visible.forEach((el, i) => reveal(el, {delay: Math.min(i, 5) * 60}));
    }
  }

  const hero = document.querySelector('.hero-inner, .project-showcase-hero .showcase-copy');
  // Don't animate a deep link or a restored scroll position.
  if (hero && scrollY < 60 && !location.hash) blocks(hero, true);

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target.matches('h2,h3')) reveal(entry.target);
        else blocks(entry.target);
      }
    }, {threshold: .08, rootMargin: '0px 0px -5% 0px'});
    const selectors = [
      '.section-head', '.split-body', '.showcase-row .showcase-copy',
      '.ashburn-window', '.ashburn-detail > div:first-child', '.cta-inner > div',
      '.feature', '.step', 'h2:not(.seo-sr-only)', 'h3'
    ].map(selector => 'main ' + selector).join(',');
    const groupList = [...document.querySelectorAll(selectors)];
    for (const el of groupList) {
      // Only animate sections below the initial fold, not text the user
      // already sees; nested groups are handled by their outer group.
      if (el.closest('.hero-inner,.project-showcase-hero,a,button,[aria-hidden="true"]') ||
          groupList.some(parent => parent !== el && parent.contains(el)) ||
          el.getBoundingClientRect().top < innerHeight * .95) continue;
      observer.observe(el);
    }
  }

  // The demo's word-highlight: scroll from a readable muted ink to full ink,
  // using 85% / 45% viewport positions and 160ms color transitions. These
  // selected paragraphs keep whitespace and semantic markup intact.
  function splitWords(el) {
    const texts = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walk.nextNode())) {
      if (node.parentElement.closest('a,button,[aria-hidden="true"]') || !node.textContent.trim()) continue;
      texts.push(node);
    }
    const words = [];
    for (const text of texts) {
      const fragment = document.createDocumentFragment();
      for (const piece of text.textContent.split(/(\s+)/)) {
        if (!piece) continue;
        if (/^\s+$/.test(piece)) fragment.append(piece);
        else {
          const span = document.createElement('span');
          span.className = 'editorial-word';
          span.textContent = piece;
          fragment.append(span); words.push(span);
        }
      }
      text.replaceWith(fragment);
    }
    return words;
  }
  for (const el of document.querySelectorAll('[data-motion-highlight]')) {
    const words = splitWords(el);
    if (!words.length) continue;
    el.classList.add('editorial-highlight');
    highlights.push({el,words,last:-1});
  }

  function updateHighlights() {
    scrollRaf = 0;
    if (preference.matches) return;
    const vh = innerHeight, start = vh * .85, end = vh * .45;
    for (const item of highlights) {
      const r = item.el.getBoundingClientRect();
      const atEnd = scrollY + vh >= document.documentElement.scrollHeight - 2;
      const progress = Math.max(0, Math.min(1, (start - r.top) / Math.max(1, (start - end) + r.height)));
      const count = atEnd ? item.words.length : Math.round(progress * item.words.length);
      if (count === item.last) continue;
      item.last = count;
      item.words.forEach((word, index) => word.classList.toggle('is-ink', index < count));
    }
  }
  function scheduleHighlight() {
    if (!scrollRaf && !preference.matches) scrollRaf = requestAnimationFrame(updateHighlights);
  }
  if (highlights.length) {
    updateHighlights();
    addEventListener('scroll', scheduleHighlight, {passive: true});
    addEventListener('resize', scheduleHighlight);
  }

  // Focus immediately cancels the animation of the focused element / parent,
  // and changing OS motion settings cancels all motion without a reload.
  document.addEventListener('focusin', event => {
    for (const el of active.keys()) if (el === event.target || el.contains(event.target)) cancel(el);
  });
  function stopMotion() {
    if (!preference.matches) return;
    observer?.disconnect();
    for (const el of active.keys()) cancel(el);
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    removeEventListener('scroll', scheduleHighlight);
    removeEventListener('resize', scheduleHighlight);
    for (const {el,words} of highlights) {
      el.classList.remove('editorial-highlight');
      words.forEach(word => word.classList.add('is-ink'));
    }
  }
  preference.addEventListener?.('change', stopMotion);
  addEventListener('pagehide', () => {
    observer?.disconnect();
    for (const el of active.keys()) cancel(el);
  });
})();
