(function () {
  'use strict';

  var manifest = window.PHOTO_MANIFEST || { groups: [] };
  var groups = manifest.groups || [];
  if (!groups.length) {
    var host = document.getElementById('week-groups');
    if (host) {
      host.innerHTML = '<p style="padding:40px;text-align:center;color:#8b8272;">照片清单尚未生成，请先运行 tools/process-photos.ps1。</p>';
    }
    return;
  }

  // 每个分组的手写说明（可自行修改）
  var CAPTIONS = {
    'day1': '第一天。从校门到黄昏，快门第一次认真追着光走。',
    'day2': '第二天。把课间、走廊和下午四点的光都装进取景器。',
    'day3': '第三天。拍得最密的一天，也最舍不得放下相机。',
    'day4': '第四天。只有两帧，安静也很好。',
    'day5': '第五天。一周的尾声，夜色替我们收尾。',
    'extra-may': '五月：清晨与深夜之间。',
    'extra-sep': '夏末秋初：开学前后的晨光。',
    'extra-nov': '十一月末：随手拍下的一些瞬间。',
    'extra-other': '未标注日期的照片。'
  };

  var weekHost = document.getElementById('week-groups');
  var extraHost = document.getElementById('extra-groups');
  var chipsHost = document.getElementById('day-chips');
  var heroHost = document.getElementById('hero-slides');
  var heroCount = document.getElementById('hero-count');

  var weekGroups = groups.filter(function (g) { return g.id.indexOf('day') === 0; });
  var extraGroups = groups.filter(function (g) { return g.id.indexOf('day') !== 0; });

  // 统计
  var total = 0;
  groups.forEach(function (g) { total += g.photos.length; });
  if (heroCount) heroCount.textContent = String(total);

  // 首屏轮播：每天第一张
  if (heroHost && weekGroups.length) {
    var slides = [];
    weekGroups.forEach(function (g) {
      if (g.photos.length) slides.push(g.photos[0].src);
    });
    slides.forEach(function (src, i) {
      var div = document.createElement('div');
      div.className = 'slide' + (i === 0 ? ' active' : '');
      div.style.backgroundImage = 'url("' + src + '")';
      heroHost.appendChild(div);
    });
    if (slides.length > 1) {
      var current = 0;
      setInterval(function () {
        var all = heroHost.children;
        all[current].classList.remove('active');
        current = (current + 1) % all.length;
        all[current].classList.add('active');
      }, 5000);
    }
  }

  // 渲染分组
  function captionOf(id) {
    return CAPTIONS[id] || '';
  }

  function makePhotoFigure(p, label) {
    var fig = document.createElement('figure');
    fig.className = 'photo';
    fig.dataset.src = p.src;
    var captionParts = [label];
    if (p.time) captionParts.push(p.time);
    fig.dataset.caption = captionParts.join(' · ');
    var img = document.createElement('img');
    img.src = p.thumb;
    img.alt = label + ' ' + (p.time || '');
    img.loading = 'lazy';
    img.addEventListener('load', function () { img.classList.add('loaded'); });
    if (img.complete) img.classList.add('loaded');
    var cap = document.createElement('figcaption');
    cap.textContent = p.time || '';
    fig.appendChild(img);
    fig.appendChild(cap);
    return fig;
  }

  function photoRatio(p) {
    return (p.w > 0 && p.h > 0) ? (p.w / p.h) : 1;
  }

  // Google 相册式两端对齐排版：保持原始比例、不裁切
  function layoutPhotos(container, photos, label) {
    container.innerHTML = '';
    if (!photos.length) return;
    var style = getComputedStyle(container);
    var gap = parseFloat(style.getPropertyValue('--grid-gap')) || 18;
    var target = parseFloat(style.getPropertyValue('--row-target')) || 240;
    var width = container.clientWidth || container.parentElement.clientWidth || 1200;

    var rows = [];
    var row = [];
    var aspectSum = 0;
    photos.forEach(function (p) {
      var ar = photoRatio(p);
      var n = row.length + 1;
      var h = (width - gap * (n - 1)) / (aspectSum + ar);
      if (row.length > 0 && h < target) {
        rows.push(row);
        row = [];
        aspectSum = 0;
      }
      row.push(p);
      aspectSum += ar;
    });
    if (row.length) rows.push(row);

    rows.forEach(function (items, ri) {
      var isLast = ri === rows.length - 1;
      var rowEl = document.createElement('div');
      rowEl.className = 'photo-row';
      var sum = 0;
      items.forEach(function (p) { sum += photoRatio(p); });
      var h = isLast ? target : (width - gap * (items.length - 1)) / sum;
      items.forEach(function (p) {
        var w = h * photoRatio(p);
        var fig = makePhotoFigure(p, label);
        fig.style.width = w.toFixed(2) + 'px';
        fig.style.height = h.toFixed(2) + 'px';
        rowEl.appendChild(fig);
      });
      container.appendChild(rowEl);
    });
    container._photos = photos;
    container._label = label;
  }

  function buildSection(g, index) {
    var article = document.createElement('article');
    article.className = 'day-section reveal';
    article.id = 'g-' + g.id;

    var head = document.createElement('div');
    head.className = 'day-head';

    var idx = document.createElement('div');
    idx.className = 'day-index';
    idx.textContent = String(index + 1).padStart(2, '0');

    var info = document.createElement('div');
    info.className = 'day-info';
    var h2 = document.createElement('h2');
    h2.appendChild(document.createTextNode(g.label + ' '));
    var date = document.createElement('span');
    date.className = 'day-date';
    date.textContent = g.date || '';
    h2.appendChild(date);
    var caption = document.createElement('p');
    caption.className = 'day-caption';
    caption.textContent = captionOf(g.id);
    info.appendChild(h2);
    info.appendChild(caption);

    head.appendChild(idx);
    head.appendChild(info);
    article.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'grid';
    article.appendChild(grid);
    return article;
  }

  weekGroups.forEach(function (g, i) {
    var article = buildSection(g, i);
    weekHost.appendChild(article);
    layoutPhotos(article.querySelector('.grid'), g.photos, g.label);
  });

  // 星期导航
  if (chipsHost && weekGroups.length) {
    weekGroups.forEach(function (g) {
      var a = document.createElement('a');
      a.href = '#g-' + g.id;
      a.textContent = g.label;
      chipsHost.appendChild(a);
    });
  }

  // 番外分组
  extraGroups.forEach(function (g) {
    var wrap = document.createElement('div');
    wrap.className = 'extra-group reveal';
    var head = document.createElement('div');
    head.className = 'extra-group-head';
    var h3 = document.createElement('h3');
    h3.textContent = g.label;
    var span = document.createElement('span');
    span.textContent = g.date || '';
    head.appendChild(h3);
    head.appendChild(span);
    wrap.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'grid';
    wrap.appendChild(grid);
    extraHost.appendChild(wrap);
    layoutPhotos(grid, g.photos, g.label);
  });

  // 灯箱
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCaption = document.getElementById('lb-caption');
  var lbIndex = -1;
  var lbScale = 1, lbTx = 0, lbTy = 0;

  function applyLbTransform() {
    lbImg.style.transform = 'translate(' + lbTx + 'px,' + lbTy + 'px) scale(' + lbScale + ')';
  }
  function resetLbZoom() {
    lbScale = 1; lbTx = 0; lbTy = 0;
    lbImg.classList.remove('zoomed', 'dragging');
    applyLbTransform();
  }
  function setLbZoom(scale) {
    lbScale = Math.min(4, Math.max(1, scale));
    if (lbScale > 1.01) lbImg.classList.add('zoomed'); else lbImg.classList.remove('zoomed');
    applyLbTransform();
  }
  function toggleLbZoom() {
    if (lbScale > 1.01) resetLbZoom();
    else setLbZoom(2.5);
  }

  function currentPhotos() {
    return Array.prototype.slice.call(document.querySelectorAll('.photo'));
  }

  function showAt(i) {
    var list = currentPhotos();
    if (i < 0 || i >= list.length) return;
    lbIndex = i;
    var fig = list[i];
    resetLbZoom();
    lbImg.src = fig.dataset.src;
    lbImg.alt = fig.dataset.caption || '';
    lbCaption.textContent = fig.dataset.caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    resetLbZoom();
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
  }

  function stepLightbox(delta) {
    if (lbIndex < 0) return;
    var list = currentPhotos();
    showAt((lbIndex + delta + list.length) % list.length);
  }

  document.addEventListener('click', function (e) {
    var fig = e.target.closest('.photo');
    if (fig) showAt(currentPhotos().indexOf(fig));
  });
  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  document.getElementById('lb-prev').addEventListener('click', function () { stepLightbox(-1); });
  document.getElementById('lb-next').addEventListener('click', function () { stepLightbox(1); });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  // 触摸滑动
  var touchX = 0;
  lightbox.addEventListener('touchstart', function (e) {
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (lbScale > 1.01) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 46) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });

  // 图片缩放：点击切换、滚轮缩放、拖动平移、双击复原
  var lbClickTimer = null;
  lbImg.addEventListener('click', function (e) {
    e.stopPropagation();
    if (lbClickTimer) { clearTimeout(lbClickTimer); lbClickTimer = null; return; }
    lbClickTimer = setTimeout(function () { lbClickTimer = null; toggleLbZoom(); }, 240);
  });
  lbImg.addEventListener('dblclick', function (e) {
    e.preventDefault();
    if (lbClickTimer) { clearTimeout(lbClickTimer); lbClickTimer = null; }
    resetLbZoom();
  });
  lbImg.addEventListener('wheel', function (e) {
    e.preventDefault();
    var factor = e.deltaY < 0 ? 1.15 : (1 / 1.15);
    setLbZoom(lbScale * factor);
  }, { passive: false });

  var lbDragging = false, lbStartX = 0, lbStartY = 0, lbStartTx = 0, lbStartTy = 0;
  lbImg.addEventListener('pointerdown', function (e) {
    if (lbScale <= 1.01) return;
    lbDragging = true;
    lbStartX = e.clientX; lbStartY = e.clientY;
    lbStartTx = lbTx; lbStartTy = lbTy;
    lbImg.classList.add('dragging');
    lbImg.setPointerCapture(e.pointerId);
  });
  lbImg.addEventListener('pointermove', function (e) {
    if (!lbDragging) return;
    lbTx = lbStartTx + (e.clientX - lbStartX);
    lbTy = lbStartTy + (e.clientY - lbStartY);
    applyLbTransform();
  });
  function endLbDrag() {
    if (lbDragging) { lbDragging = false; lbImg.classList.remove('dragging'); }
  }
  lbImg.addEventListener('pointerup', endLbDrag);
  lbImg.addEventListener('pointercancel', endLbDrag);

  // 窗口尺寸变化时重新排版
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      document.querySelectorAll('.grid').forEach(function (el) {
        if (el._photos) layoutPhotos(el, el._photos, el._label);
      });
    }, 150);
  });

  // 滚动显现
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.06 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }
})();
