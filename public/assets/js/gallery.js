// Project gallery: one card per project opens an in-page viewer with
// arrows, swipe, thumbnails and a draggable before/after comparison.
(function () {
  var openers = document.querySelectorAll('.pcard-open');
  if (!openers.length) return;

  // Card covers: on a mouse, the before/after split follows the pointer.
  // Touch screens keep the plain after photo.
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  Array.prototype.forEach.call(document.querySelectorAll('.pcard'), function (card) {
    var media = card.querySelector('.pcard-cmp');
    if (!media) return;
    var easeTimer = null;
    function ease() {
      media.classList.add('is-easing');
      clearTimeout(easeTimer);
      easeTimer = setTimeout(function () { media.classList.remove('is-easing'); }, 300);
    }
    function reset() {
      if (!media.classList.contains('is-comparing')) return;
      ease();
      media.classList.remove('is-comparing');
      media.style.setProperty('--pos', '0%');
    }
    card.addEventListener('pointermove', function (e) {
      if (!finePointer.matches || e.pointerType !== 'mouse') return;
      var r = media.getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientY < r.top) { reset(); return; }
      if (!media.classList.contains('is-comparing')) { ease(); media.classList.add('is-comparing'); }
      var p = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
      media.style.setProperty('--pos', p.toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', reset);
  });

  var dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.setAttribute('aria-labelledby', 'lb-title');
  dlg.innerHTML =
    '<div class="lb-shell">' +
      '<div class="lb-head">' +
        '<p class="lb-title" id="lb-title"></p>' +
        '<p class="lb-count" aria-live="polite"></p>' +
        '<button type="button" class="lb-close" aria-label="Close gallery"><span aria-hidden="true">&times;</span></button>' +
      '</div>' +
      '<div class="lb-stage">' +
        '<button type="button" class="lb-nav lb-prev" aria-label="Previous photo"><span aria-hidden="true">&#8249;</span></button>' +
        '<div class="lb-slide"></div>' +
        '<button type="button" class="lb-nav lb-next" aria-label="Next photo"><span aria-hidden="true">&#8250;</span></button>' +
      '</div>' +
      '<div class="lb-thumbs" role="list"></div>' +
    '</div>';
  document.body.appendChild(dlg);

  var titleEl = dlg.querySelector('.lb-title');
  var countEl = dlg.querySelector('.lb-count');
  var slideEl = dlg.querySelector('.lb-slide');
  var thumbsEl = dlg.querySelector('.lb-thumbs');
  var prevBtn = dlg.querySelector('.lb-prev');
  var nextBtn = dlg.querySelector('.lb-next');
  var state = { slides: [], index: 0, opener: null, title: '' };

  function picture(img, alt, extraClass) {
    var p = document.createElement('picture');
    if (img.srcset) {
      var s = document.createElement('source');
      s.type = 'image/webp';
      s.srcset = img.srcset;
      s.sizes = '(max-width: 860px) 100vw, 1100px';
      p.appendChild(s);
    }
    var i = document.createElement('img');
    i.src = img.src;
    i.alt = alt;
    i.width = img.w;
    i.height = img.h;
    i.decoding = 'async';
    i.draggable = false;
    if (extraClass) i.className = extraClass;
    p.appendChild(i);
    return p;
  }

  function compare(slide, n) {
    var box = document.createElement('div');
    box.className = 'cmp';
    box.style.setProperty('--ratio', slide.after.w + ' / ' + slide.after.h);
    box.style.setProperty('--rn', String(slide.after.w / slide.after.h));
    box.style.setProperty('--pos', '50%');
    var before = picture(slide.before, state.title + ', before view ' + n);
    var afterWrap = document.createElement('div');
    afterWrap.className = 'cmp-after';
    afterWrap.appendChild(picture(slide.after, state.title + ', after view ' + n));
    var handle = document.createElement('div');
    handle.className = 'cmp-handle';
    handle.setAttribute('aria-hidden', 'true');
    handle.innerHTML = '<span class="cmp-knob">&#8249;&#8203;&#8250;</span>';
    var range = document.createElement('input');
    range.type = 'range';
    range.min = '0';
    range.max = '100';
    range.value = '50';
    range.className = 'cmp-range';
    range.setAttribute('aria-label', 'Slide to compare before and after');
    range.addEventListener('input', function () {
      box.style.setProperty('--pos', range.value + '%');
    });
    var tagB = document.createElement('span');
    tagB.className = 'cmp-tag cmp-tag-before';
    tagB.textContent = 'Before';
    var tagA = document.createElement('span');
    tagA.className = 'cmp-tag cmp-tag-after';
    tagA.textContent = 'After';
    box.append(before, afterWrap, handle, tagB, tagA, range);
    return box;
  }

  function render() {
    var slide = state.slides[state.index];
    var total = state.slides.length;
    slideEl.textContent = '';
    var n = 0;
    for (var k = 0; k <= state.index; k++) if (state.slides[k].type === 'compare') n++;
    if (slide.type === 'compare') {
      slideEl.appendChild(compare(slide, n));
    } else {
      var fig = document.createElement('div');
      fig.className = 'lb-photo';
      fig.appendChild(picture(slide.img, state.title + ', photo ' + (state.index + 1)));
      slideEl.appendChild(fig);
    }
    countEl.textContent = (state.index + 1) + ' / ' + total;
    prevBtn.hidden = nextBtn.hidden = total < 2;
    thumbsEl.hidden = total < 2;
    Array.prototype.forEach.call(thumbsEl.children, function (t, i) {
      var on = i === state.index;
      t.firstChild.setAttribute('aria-current', on ? 'true' : 'false');
      if (on && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    [state.index - 1, state.index + 1].forEach(function (j) {
      var s = state.slides[(j + total) % total];
      [s.img, s.before, s.after].forEach(function (im) { if (im) { var x = new Image(); x.src = im.src; } });
    });
  }

  function go(step) {
    var total = state.slides.length;
    if (total < 2) return;
    state.index = (state.index + step + total) % total;
    render();
  }

  function buildThumbs() {
    thumbsEl.textContent = '';
    state.slides.forEach(function (s, i) {
      var li = document.createElement('div');
      li.setAttribute('role', 'listitem');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lb-thumb';
      var im = s.type === 'compare' ? s.after : s.img;
      b.setAttribute('aria-label', (s.type === 'compare' ? 'Before and after ' : 'Photo ') + (i + 1));
      var t = document.createElement('img');
      t.src = (im.srcset ? im.srcset.split(',')[0].trim().split(' ')[0] : im.src);
      t.alt = '';
      t.loading = 'lazy';
      b.appendChild(t);
      if (s.type === 'compare') {
        var badge = document.createElement('span');
        badge.className = 'lb-thumb-badge';
        badge.setAttribute('aria-hidden', 'true');
        badge.textContent = 'B/A';
        b.appendChild(badge);
      }
      b.addEventListener('click', function () { state.index = i; render(); });
      li.appendChild(b);
      thumbsEl.appendChild(li);
    });
  }

  function open(btn) {
    var data = JSON.parse(document.getElementById(btn.dataset.gallery).textContent);
    state.slides = data.slides;
    state.title = data.title;
    state.index = 0;
    state.opener = btn;
    titleEl.textContent = data.title;
    buildThumbs();
    render();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    document.documentElement.classList.add('lb-lock');
    dlg.querySelector('.lb-close').focus();
  }

  function close() {
    if (dlg.open && typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }

  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('lb-lock');
    slideEl.textContent = '';
    if (state.opener) state.opener.focus();
  });

  Array.prototype.forEach.call(openers, function (btn) {
    btn.addEventListener('click', function () { open(btn); });
  });
  prevBtn.addEventListener('click', function () { go(-1); });
  nextBtn.addEventListener('click', function () { go(1); });
  dlg.querySelector('.lb-close').addEventListener('click', close);
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) close();
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.target.classList && e.target.classList.contains('cmp-range')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });

  // Swipe between photos; the comparison slider keeps its own drag.
  var sx = null, sy = null;
  slideEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.cmp') || e.pointerType === 'mouse') return;
    sx = e.clientX; sy = e.clientY;
  });
  slideEl.addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  });
  slideEl.addEventListener('pointercancel', function () { sx = sy = null; });
})();
