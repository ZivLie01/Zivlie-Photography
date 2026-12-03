(function () {
  'use strict';

  // 主题：优先使用用户选择，其次跟随系统偏好
  var savedTheme = localStorage.getItem('zivlie-theme');
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
  document.documentElement.dataset.theme = initialTheme;
  document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('zivlie-theme', next);
    });
  });

  var manifest = window.PHOTO_MANIFEST || { groups: [] };
  var groups = manifest.groups || [];
  var collections = window.PHOTO_COLLECTIONS || [];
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
    'day5': '第五天。走廊里的光线，和一周的最后几帧。'
  };

  // 手工编排每日照片：按光线、色彩和画面节奏浏览，而不是按文件名排序
  var PHOTO_ORDERS = {
    day1: ['IMG_0647', 'IMG_0713', 'IMG_0784', 'IMG_0787', 'IMG_0649', 'IMG_0792', 'IMG_0795', 'IMG_0796', 'IMG_0806', 'IMG_0814', 'IMG_0838', 'IMG_0822', 'IMG_0824', 'IMG_0837', 'IMG_0779', 'IMG_0769', 'IMG_0789', 'IMG_0865', 'IMG_0827', 'IMG_0895'],
    day2: ['IMG_0950', 'IMG_0954', 'IMG_1072', 'IMG_1105', 'IMG_1164', 'IMG_1194', 'IMG_1114', 'IMG_1191', 'IMG_1178', 'IMG_1199--2', 'IMG_1175', 'IMG_1186', 'IMG_1187', 'IMG_1235', 'IMG_1200', 'MG_1193'],
    day3: ['IMG_1361', 'IMG_1514', 'IMG_1464', 'IMG_1465', 'IMG_1518', 'MG_1555', 'MG_1556', 'IMG_1558', 'IMG_1517', 'MG_1600', 'MG_1603', 'MG_1605'],
    day4: ['IMG_1728', 'IMG_1731'],
    day5: ['IMG_1737', 'IMG_1739', 'IMG_1736', 'IMG_1791'],
    park: ['IMG_0034', 'IMG_0037', 'IMG_0035', 'IMG_0032', 'IMG_0036', 'IMG_0038', 'IMG_0033'],
    coast: ['376db3f9870b4ef7f079113459304dd1', '54df5b9fb1b4f211cba031c7e9609040', '559e663f56e8e0c812dc3fb290ec2b84', '6ced87615006444fcc4402357bcf2b17', 'a451b4a9f2ffdf74d22e909ceab9d4f0', '9b2049bff63022ac9240f29f002403fb', '129959f58eda92b327de5b0780dc8813', 'f100099a72fa77096e369f15b7084515', 'f73a274f51eca8e0b0e9498e0ffd20fb', 'e837847ebc967f80def503eb5e77779d', '9c2f276fa1d4fa37219b4125f08c2f4c', '9e5ee7861f65a199be50e8b27447788a', 'a2cf9344fe25b11585571b57406868ea', 'fbd349a3a640529414efab148bf05101']
  };

  groups.forEach(function (group) {
    var order = PHOTO_ORDERS[group.id];
    if (!order) return;
    var byName = Object.create(null);
    group.photos.forEach(function (photo) { byName[photo.name] = photo; });
    group.photos = order.map(function (name) { return byName[name]; }).filter(Boolean);
  });
  collections.forEach(function (collection) {
    var order = PHOTO_ORDERS[collection.id];
    if (!order) return;
    var byName = Object.create(null);
    collection.photos.forEach(function (photo) { byName[photo.name] = photo; });
    collection.photos = order.map(function (name) { return byName[name]; }).filter(Boolean);
  });

  var weekHost = document.getElementById('week-groups');
  var collectionNav = document.getElementById('collection-nav');
  var heroHost = document.getElementById('hero-slides');
  var heroCount = document.getElementById('hero-count');

  var weekGroups = groups.filter(function (g) { return g.id.indexOf('day') === 0; });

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
    collections.forEach(function (collection) {
      if (collection.photos.length) slides.push(collection.photos[0].src);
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

  // 首屏轻微视差：增加空间感，但限制幅度避免晕动
  var hero = document.querySelector('.hero');
  var heroContent = document.querySelector('.hero-content');
  if (hero && window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var rect = hero.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
      var y = ((e.clientY - rect.top) / rect.height - 0.5) * 7;
      hero.style.setProperty('--hero-x', x.toFixed(2) + 'px');
      hero.style.setProperty('--hero-y', y.toFixed(2) + 'px');
      if (heroContent) heroContent.style.transform = 'translate(' + (-x * 0.25).toFixed(2) + 'px,' + (-y * 0.25).toFixed(2) + 'px)';
    });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--hero-x', '0px');
      hero.style.setProperty('--hero-y', '0px');
      if (heroContent) heroContent.style.transform = '';
    });
  }

  // 渲染分组
  function captionOf(id) {
    return CAPTIONS[id] || '';
  }

  function makePhotoFigure(p, label, framed) {
    var fig = document.createElement('figure');
    fig.className = 'photo' + (framed ? ' matte-photo' : '');
    if (framed) fig.dataset.frame = 'mat';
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
    fig.appendChild(img);
    return fig;
  }

  function photoRatio(p) {
    return (p.w > 0 && p.h > 0) ? (p.w / p.h) : 1;
  }

  // Google 相册式两端对齐排版：保持原始比例、不裁切
  function layoutPhotos(container, photos, label, framed) {
    container.innerHTML = '';
    if (!photos.length) return;
    var style = getComputedStyle(container);
    var gap = parseFloat(style.getPropertyValue('--grid-gap')) || 18;
    var target = parseFloat(style.getPropertyValue('--row-target')) || 240;
    var width = container.clientWidth || container.parentElement.clientWidth || 1200;
    width -= (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);

    var rows = [];
    var row = [];
    var aspectSum = 0;
    photos.forEach(function (p) {
      var ar = photoRatio(p);
      var n = row.length + 1;
      var h = (width - gap * (n - 1)) / (aspectSum + ar);
      // 仅当当前行至少有两张照片时才收行，避免竖幅照片被孤立后撑得过高
      if (row.length > 1 && h < target) {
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
        var fig = makePhotoFigure(p, label, framed);
        fig.style.width = w.toFixed(2) + 'px';
        fig.style.height = h.toFixed(2) + 'px';
        if (framed) fig.style.setProperty('--mat-size', Math.min(22, Math.max(6, Math.min(w, h) * 0.07)).toFixed(1) + 'px');
        rowEl.appendChild(fig);
      });
      container.appendChild(rowEl);
    });
    container._photos = photos;
    container._label = label;
    container._framed = framed;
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
    layoutPhotos(article.querySelector('.grid'), g.photos, g.label, true);
  });

  collections.forEach(function (collection) {
    var host = document.getElementById('portfolio-collections');
    if (!host) return;
    var section = document.createElement('section');
    section.className = 'collection-section reveal';
    section.id = collection.id;
    var head = document.createElement('div');
    head.className = 'section-head';
    var title = document.createElement('h2');
    title.className = 'section-title';
    title.textContent = collection.label;
    var subtitle = document.createElement('p');
    subtitle.className = 'section-sub';
    subtitle.textContent = [collection.date, collection.subtitle].filter(Boolean).join(' · ');
    head.appendChild(title);
    head.appendChild(subtitle);
    var gallery = document.createElement('div');
    gallery.className = 'collection-gallery grid';
    section.appendChild(head);
    section.appendChild(gallery);
    host.appendChild(section);
    layoutPhotos(gallery, collection.photos, collection.label, collection.matte === true);
    var link = document.createElement('a');
    link.href = '#' + collection.id;
    link.dataset.collectionLink = collection.id;
    link.textContent = collection.label;
    collectionNav.appendChild(link);
  });

  // 顶部导航收缩、悬浮底栏隐藏与当前章节高亮
  var siteNav = document.querySelector('.site-nav');
  var dock = document.querySelector('.floating-dock');
  var lastScrollY = window.scrollY;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (siteNav) siteNav.classList.toggle('compact', y > 90);
    if (dock) dock.classList.toggle('hidden', y > lastScrollY && y > 260);
    lastScrollY = y;
  }, { passive: true });

  var dockLinks = Array.prototype.slice.call(document.querySelectorAll('[data-dock-link]'));
  var sectionTargets = [document.getElementById('top'), document.getElementById('week')]
    .concat(collections.map(function (collection) { return document.getElementById(collection.id); }))
    .concat([document.getElementById('about')]).filter(Boolean);
  if ('IntersectionObserver' in window && sectionTargets.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var activeSection = collections.some(function (collection) { return collection.id === entry.target.id; }) ? 'week' : entry.target.id;
        dockLinks.forEach(function (link) { link.classList.toggle('active', link.dataset.dockLink === activeSection); });
      });
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0 });
    sectionTargets.forEach(function (section) { sectionObserver.observe(section); });
  }

  // 作品导航跟随当前合集
  var collectionLinks = collectionNav ? Array.prototype.slice.call(collectionNav.querySelectorAll('a')) : [];
  var collectionNavStep = 3;
  function centerCollectionLink(link) {
    if (!collectionNav || !link) return;
    var left = link.offsetLeft - (collectionNav.clientWidth - link.offsetWidth) / 2;
    collectionNav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }
  function stepCollectionNav(direction) {
    var activeIndex = collectionLinks.findIndex(function (link) { return link.classList.contains('active'); });
    var targetIndex = Math.max(0, Math.min(collectionLinks.length - 1, (activeIndex < 0 ? 0 : activeIndex) + direction * collectionNavStep));
    if (collectionLinks[targetIndex]) centerCollectionLink(collectionLinks[targetIndex]);
  }
  function addCollectionNavStep(direction, label, symbol) {
    if (!collectionNav) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'collection-nav-step ' + (direction < 0 ? 'step-back' : 'step-forward');
    button.setAttribute('aria-label', label);
    button.textContent = symbol;
    button.addEventListener('click', function (event) {
      event.stopPropagation();
      stepCollectionNav(direction);
    });
    if (direction < 0) collectionNav.insertBefore(button, collectionNav.firstChild);
    else collectionNav.appendChild(button);
  }
  addCollectionNavStep(-1, '向前浏览三个合集', '‹');
  addCollectionNavStep(1, '向后浏览三个合集', '›');
  function setActiveCollection(id) {
    var next = collectionLinks.find(function (link) { return link.dataset.collectionLink === id; });
    if (!next || next.classList.contains('active')) return;
    collectionLinks.forEach(function (link) { link.classList.toggle('active', link === next); });
    centerCollectionLink(next);
  }
  if (collectionNav) {
    var navDragging = false, navMoved = false, navStartX = 0, navStartY = 0, navStartScroll = 0, suppressNavClick = false, navClickTimer;
    collectionNav.addEventListener('pointerdown', function (event) {
      if (event.target.closest('button')) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      navDragging = true; navMoved = false; navStartX = event.clientX; navStartY = event.clientY; navStartScroll = collectionNav.scrollLeft;
      collectionNav.setPointerCapture(event.pointerId);
    });
    collectionNav.addEventListener('pointermove', function (event) {
      if (!navDragging) return;
      var deltaX = event.clientX - navStartX;
      var deltaY = event.clientY - navStartY;
      if (!navMoved && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
        navMoved = true;
        collectionNav.classList.add('is-dragging');
      }
      if (navMoved) {
        if (event.cancelable) event.preventDefault();
        collectionNav.scrollLeft = navStartScroll - deltaX;
      }
    });
    function endCollectionDrag(event) {
      if (!navDragging) return;
      navDragging = false;
      collectionNav.classList.remove('is-dragging');
      if (navMoved) {
        suppressNavClick = true;
        window.clearTimeout(navClickTimer);
        navClickTimer = window.setTimeout(function () { suppressNavClick = false; }, 500);
      }
      if (event && collectionNav.hasPointerCapture(event.pointerId)) collectionNav.releasePointerCapture(event.pointerId);
    }
    collectionNav.addEventListener('pointerup', endCollectionDrag);
    collectionNav.addEventListener('pointercancel', endCollectionDrag);
    collectionNav.addEventListener('click', function (event) {
      if (suppressNavClick) { event.preventDefault(); event.stopPropagation(); suppressNavClick = false; window.clearTimeout(navClickTimer); }
    }, true);
    collectionNav.addEventListener('wheel', function (event) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      var max = collectionNav.scrollWidth - collectionNav.clientWidth;
      var next = Math.max(0, Math.min(max, collectionNav.scrollLeft + event.deltaY));
      if (next !== collectionNav.scrollLeft) { collectionNav.scrollLeft = next; event.preventDefault(); }
    }, { passive: false });
  }
  var portfolioSections = [document.getElementById('week')]
    .concat(Array.prototype.slice.call(weekHost.querySelectorAll('.day-section')))
    .concat(collections.map(function (collection) { return document.getElementById(collection.id); }))
    .filter(Boolean);
  if ('IntersectionObserver' in window && collectionLinks.length) {
    var collectionObserver = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; });
      if (!visible.length) return;
      visible.sort(function (a, b) {
        return Math.abs(a.boundingClientRect.top - window.innerHeight * 0.32) - Math.abs(b.boundingClientRect.top - window.innerHeight * 0.32);
      });
      var target = visible[0].target;
      setActiveCollection(target.id.indexOf('g-day') === 0 ? 'week' : target.id);
    }, { rootMargin: '-20% 0px -58% 0px', threshold: 0 });
    portfolioSections.forEach(function (section) { collectionObserver.observe(section); });
  }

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
    lbImg.classList.toggle('photo-mat', fig.dataset.frame === 'mat');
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
        if (el._photos) layoutPhotos(el, el._photos, el._label, el._framed);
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
