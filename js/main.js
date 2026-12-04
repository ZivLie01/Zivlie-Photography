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

  // 每一行是一张跨页或一组并排阅读的照片。
  var spreads = {
    "trip-xm-2024-0814": [["DSCF0810"], ["DSCF0598", "DSCF0697"], ["DSCF0748", "DSCF0667"], ["DSCF0790"], ["DSCF0829"]],
    "trip-wh-2025-0112": [["DSCF2263"], ["DSCF2052", "DSCF1986"], ["DSCF2072", "DSCF2332"], ["DSCF2039", "DSCF2060"], ["DSCF2237", "DSCF2278"], ["DSCF2304", "DSCF2365"], ["DSCF2182"]],
    "trip-yc-2025-0202": [["DSCF2465"], ["DSCF2466", "DSCF2468"], ["DSCF2517", "DSCF2523"]],
    "trip-hk-2025-0210": [["DSCF2853"], ["DSCF2850", "DSCF2882"], ["DSCF2912", "DSCF2913"], ["DSCF2914", "DSCF2919"], ["DSCF2933", "DSCF2937"], ["DSCF2944", "DSCF2954"], ["DSCF3080", "DSCF3082"], ["DSCF3084", "DSCF3085"], ["DSCF3089", "DSCF3091"], ["DSCF3090"]],
    "trip-gz-2025-0214": [["DSCF3117"], ["DSCF3106", "DSCF3144"], ["DSCF3154", "DSCF3176"], ["DSCF3127", "DSCF3165"], ["DSCF3187", "DSCF3197"]],
    "trip-gz-2025-0810": [["DSCF5017"], ["DSCF5042", "DSCF4964"], ["DSCF5057", "DSCF5089"], ["DSCF5159", "DSCF5133"], ["DSCF5145"]],
    "trip-hk-2025-0825": [["DSCF5883"], ["DSCF5636", "DSCF5777"], ["DSCF5849"], ["DSCF5483", "DSCF5513"]],
    "trip-zq-2025-0923": [["2025-9-23-晚霞-3"], ["2025-9-23-晚霞-4", "2025-9-23-晚霞-5"]],
    "trip-zq-2025-0927": [["2025-09-27-晚霞-5"], ["2025-09-27-晚霞-3", "2025-09-27-晚霞-4"], ["2025-09-27-晚霞-2", "2025-09-27-晚霞-11"], ["2025-09-27-晚霞-6"]],
    "trip-gz-2025-1008": [["DSC_0569"], ["DSC_0577", "DSC_0614"], ["DSC_0626", "DSC_0553"], ["DSC_0541", "DSC_0589"], ["DSC_0529"]],
    "trip-zq-2025-1018": [["DSC_0071"], ["DSC_0012", "DSC_0030"], ["DSC_0103", "DSC_0040"], ["DSC_0061", "DSC_0086"]],
    "park": [["IMG_0032"], ["IMG_0034", "IMG_0035"], ["IMG_0037", "IMG_0038"], ["IMG_0033", "IMG_0036"]],
    "coast": [["376db3f9870b4ef7f079113459304dd1"], ["54df5b9fb1b4f211cba031c7e9609040", "6ced87615006444fcc4402357bcf2b17"], ["9c2f276fa1d4fa37219b4125f08c2f4c"], ["9e5ee7861f65a199be50e8b27447788a", "129959f58eda92b327de5b0780dc8813"], ["e837847ebc967f80def503eb5e77779d", "a2cf9344fe25b11585571b57406868ea"], ["f100099a72fa77096e369f15b7084515", "f73a274f51eca8e0b0e9498e0ffd20fb"], ["fbd349a3a640529414efab148bf05101", "9b2049bff63022ac9240f29f002403fb"], ["a451b4a9f2ffdf74d22e909ceab9d4f0", "559e663f56e8e0c812dc3fb290ec2b84"]],
    "day1": [["IMG_0647"], ["IMG_0713", "IMG_0784"], ["IMG_0787", "IMG_0649"], ["IMG_0792", "IMG_0795"], ["IMG_0796", "IMG_0806"], ["IMG_0814", "IMG_0838"], ["IMG_0822", "IMG_0824"], ["IMG_0837", "IMG_0779"], ["IMG_0769", "IMG_0789"], ["IMG_0865", "IMG_0827"], ["IMG_0895"]],
    "day2": [["IMG_0950", "IMG_1072"], ["IMG_0954"], ["IMG_1105", "IMG_1164"], ["IMG_1194", "IMG_1114"], ["IMG_1191", "IMG_1178"], ["IMG_1199--2", "IMG_1175"], ["IMG_1186", "IMG_1187"], ["IMG_1235", "IMG_1200"], ["MG_1193"]],
    "day3": [["IMG_1361", "IMG_1514"], ["IMG_1464", "IMG_1465"], ["IMG_1518"], ["MG_1555", "MG_1556"], ["IMG_1558", "IMG_1517"], ["MG_1600", "MG_1603", "MG_1605"]],
    "day4": [["IMG_1728", "IMG_1731"]],
    "day5": [["IMG_1737", "IMG_1736"], ["IMG_1739"], ["IMG_1791"]]
  };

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
    var slides = [
      [weekGroups[0], 'IMG_0647', '42% 50%'],
      [collections.find(c => c.id === 'trip-gz-2025-0810'), "DSCF5017", '58% 48%'],
      [collections.find(c => c.id === 'trip-zq-2025-0927'), "2025-09-27-\u665a\u971e-6", '50% 38%']
    ].map(([group, name, focus]) => ({ photo: group?.photos.find(p => p.name === name), focus }))
     .filter(slide => slide.photo);
    slides.forEach(function (slide, i) {
      var div = document.createElement('div');
      div.className = 'slide' + (i === 0 ? ' active' : '');
      div.style.backgroundImage = 'url("' + slide.photo.src + '")';
      div.style.setProperty('--mobile-focus', slide.focus);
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
      hero.style.setProperty('--hero-light-x', (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + '%');
      hero.style.setProperty('--hero-light-y', (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + '%');
      if (heroContent) heroContent.style.transform = 'translate(' + (-x * 0.25).toFixed(2) + 'px,' + (-y * 0.25).toFixed(2) + 'px)';
    });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--hero-x', '0px');
      hero.style.setProperty('--hero-y', '0px');
      hero.style.setProperty('--hero-light-x', '50%');
      hero.style.setProperty('--hero-light-y', '42%');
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
    fig.dataset.photoName = p.name;
    var captionParts = [label];
    if (p.location) captionParts.push(p.location);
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

  function layoutPhotos(container, photos, label, framed) {
    var id = container.dataset.album;
    var byName = new Map(photos.map(photo => [photo.name, photo]));
    var rows = (spreads[id] || []).map(names => names.map(name => {
      var photo = byName.get(name);
      byName.delete(name);
      return photo;
    }).filter(Boolean)).filter(row => row.length);
    // 新加入而尚未编排的照片接在末尾。
    byName.forEach(photo => rows.push([photo]));
    var fragment = document.createDocumentFragment();
    var style = getComputedStyle(container);
    var width = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    var gap = parseFloat(style.getPropertyValue('--grid-gap'));
    var mat = framed ? (width < 600 ? 6 : 10) : 0;
    rows.forEach(function (row) {
      var ratio = row.reduce((sum, p) => sum + photoRatio(p), 0);
      var height = Math.min((width - gap * (row.length - 1) - 2 * mat * row.length) / ratio,
        row.length === 1 ? 560 : 400);
      var el = document.createElement('div');
      el.className = 'photo-row';
      row.forEach(function (p) {
        var fig = makePhotoFigure(p, label, framed);
        fig.style.width = (height * photoRatio(p) + 2 * mat) + 'px';
        fig.style.height = (height + 2 * mat) + 'px';
        fig.style.setProperty('--mat-size', mat + 'px');
        el.appendChild(fig);
      });
      fragment.appendChild(el);
    });
    container.replaceChildren(fragment);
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
    grid.dataset.album = g.id;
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
    gallery.dataset.album = collection.id;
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

  var catalogue = document.getElementById('catalogue');
  var catalogueGrid = catalogue.querySelector('nav');
  var entries = [{ id: 'week', label: '高中一周记', date: '2022.03', photos: weekGroups[0].photos }].concat(collections);
  entries.forEach(function (album) {
    var name = spreads[album.id === 'week' ? 'day1' : album.id]?.[0]?.[0];
    var cover = album.photos.find(p => p.name === name) || album.photos[0];
    if (!cover) return;
    var link = document.createElement('a');
    link.href = '#' + album.id;
    var img = document.createElement('img');
    img.src = cover.thumb;
    img.alt = '';
    img.loading = 'lazy';
    var date = document.createElement('small');
    date.textContent = album.date.slice(0, 7);
    link.append(img, document.createTextNode(album.label), date);
    catalogueGrid.appendChild(link);
  });
  document.querySelector('[data-dock-link="week"]').addEventListener('click', () => catalogue.showModal());
  catalogue.querySelector('button').addEventListener('click', () => catalogue.close());
  catalogueGrid.addEventListener('click', event => {
    if (event.target.closest('a')) catalogue.close();
  });

  // 向下阅读时让出画面，回滑或主动导航时恢复。
  var pivotY = window.scrollY;
  var navigating = false;
  var navigationTimer;
  function finishNavigation() {
    navigating = false;
    pivotY = window.scrollY;
    window.clearTimeout(navigationTimer);
  }
  function revealBars() {
    document.body.classList.remove('reading-photos');
    pivotY = window.scrollY;
  }
  document.addEventListener('click', function (event) {
    if (!event.target.closest('a[href^="#"]')) return;
    revealBars();
    navigating = true;
    window.clearTimeout(navigationTimer);
    navigationTimer = window.setTimeout(finishNavigation, 2000);
  }, true);
  document.addEventListener('focusin', function (event) {
    if (event.target.closest('.site-nav, .collection-nav, .floating-dock')) revealBars();
  });
  window.addEventListener('wheel', finishOnInput, { passive: true });
  window.addEventListener('touchstart', finishOnInput, { passive: true });
  function finishOnInput() {
    if (navigating) finishNavigation();
  }
  window.addEventListener('scrollend', finishOnInput);
  window.addEventListener('scroll', function () {
    var y = Math.max(0, window.scrollY);
    var atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (navigating || y < 48 || atBottom) {
      revealBars();
      return;
    }
    var hidden = document.body.classList.contains('reading-photos');
    pivotY = hidden ? Math.max(pivotY, y) : Math.min(pivotY, y);
    if (hidden && pivotY - y >= 14) revealBars();
    if (!hidden && y - pivotY >= 56) {
      document.body.classList.add('reading-photos');
      pivotY = y;
    }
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
  var collectionNavCenterPausedUntil = 0, collectionNavCenterTimer;
  function centerCollectionLink(link) {
    if (!collectionNav || !link) return;
    var left = link.offsetLeft - (collectionNav.clientWidth - link.offsetWidth) / 2;
    left = Math.max(0, Math.min(collectionNav.scrollWidth - collectionNav.clientWidth, left));
    if (Math.abs(collectionNav.scrollLeft - left) > 4) collectionNav.scrollTo({ left: left, behavior: 'smooth' });
  }
  function pauseCollectionNavAutoCenter(duration) {
    collectionNavCenterPausedUntil = Date.now() + duration;
  }
  function centerActiveCollectionIfNeeded() {
    if (Date.now() < collectionNavCenterPausedUntil) return;
    var active = collectionLinks.find(function (link) { return link.classList.contains('active'); });
    if (!active || !collectionNav) return;
    var navRect = collectionNav.getBoundingClientRect();
    var linkRect = active.getBoundingClientRect();
    if (linkRect.left < navRect.left + 34 || linkRect.right > navRect.right - 34) centerCollectionLink(active);
  }
  function queueActiveCollectionCenter(delay) {
    window.clearTimeout(collectionNavCenterTimer);
    collectionNavCenterTimer = window.setTimeout(centerActiveCollectionIfNeeded, delay);
  }
  window.addEventListener('scroll', function () { queueActiveCollectionCenter(500); }, { passive: true });
  window.addEventListener('scrollend', function () { queueActiveCollectionCenter(80); });
  function setActiveCollection(id, center) {
    var next = collectionLinks.find(function (link) { return link.dataset.collectionLink === id; });
    if (!next) return;
    if (!next.classList.contains('active')) collectionLinks.forEach(function (link) { link.classList.toggle('active', link === next); });
    if (center !== false) centerCollectionLink(next);
    else queueActiveCollectionCenter(260);
  }
  if (collectionNav) {
    var navDragging = false, navMoved = false, navStartX = 0, navStartY = 0, navStartScroll = 0, suppressNavClick = false, navClickTimer;
    collectionNav.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      navDragging = true; navMoved = false; navStartX = event.clientX; navStartY = event.clientY; navStartScroll = collectionNav.scrollLeft;
    });
    collectionNav.addEventListener('pointermove', function (event) {
      if (!navDragging) return;
      var deltaX = event.clientX - navStartX;
      var deltaY = event.clientY - navStartY;
      if (!navMoved && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
        navMoved = true;
        collectionNav.classList.add('is-dragging');
        collectionNav.setPointerCapture(event.pointerId);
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
    window.addEventListener('pointerup', endCollectionDrag);
    window.addEventListener('pointercancel', endCollectionDrag);
    collectionNav.addEventListener('click', function (event) {
      if (suppressNavClick) { event.preventDefault(); event.stopPropagation(); suppressNavClick = false; window.clearTimeout(navClickTimer); return; }
      var link = event.target.closest('a[data-collection-link]');
      if (!link || !collectionNav.contains(link)) return;
      var targetSection = document.getElementById(link.dataset.collectionLink);
      if (!targetSection) return;
      event.preventDefault();
      if (window.location.hash !== '#' + link.dataset.collectionLink) window.history.pushState(null, '', '#' + link.dataset.collectionLink);
      pauseCollectionNavAutoCenter(2600);
      setActiveCollection(link.dataset.collectionLink);
      targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      setActiveCollection(target.id.indexOf('g-day') === 0 ? 'week' : target.id, false);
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

  var routes = [
    ['窗里到海边', ['IMG_0647', 'DSCF2039', 'DSCF3187']],
    ['暮色进城', ['2025-09-27-晚霞-5', '2025-09-27-晚霞-6', '2025-9-23-晚霞-3', 'DSCF5483']],
    ['沿岸停一停', ['376db3f9870b4ef7f079113459304dd1', 'DSCF2523', 'DSCF2468', 'DSC_0086', 'DSC_0061']],
    ['一条林荫路', ['IMG_0032', 'IMG_0034', 'DSCF5017', 'DSCF2365']],
    ['红色走上街', ['DSCF3082', 'DSCF0748', 'DSCF5057', 'DSC_0569']],
    ['仰头的线条', ['DSCF5849', 'DSCF0697', 'DSC_0103', 'DSCF5042', 'DSCF2517']],
    ['夜里的一束光', ['DSCF2933', 'DSCF2913', 'DSCF0667', 'DSCF3117']],
    ['街角的反光', ['DSCF3144', 'DSCF5159', 'DSCF5777']],
    ['海面上的船', ['DSCF5883', 'DSCF2853', 'DSCF2263']]
  ];
  var picker = document.getElementById('trail-picker');
  var activeRoute = null;
  var routePosition = 0;
  function showRoutePhoto(position) {
    if (position < 0 || position >= activeRoute[1].length) return;
    routePosition = position;
    var index = currentPhotos().findIndex(fig => fig.dataset.photoName === activeRoute[1][position]);
    showAt(index);
  }
  routes.forEach(function (route) {
    var cover = currentPhotos().find(fig => fig.dataset.photoName === route[1][0]);
    var button = document.createElement('button');
    button.type = 'button';
    var image = document.createElement('img');
    var croppedCovers = ['IMG_0032', '376db3f9870b4ef7f079113459304dd1'];
    image.src = croppedCovers.includes(route[1][0])
      ? 'assets/thumbs/trails/' + route[1][0] + '.jpg'
      : cover.querySelector('img').src;
    image.alt = '';
    var count = document.createElement('small');
    count.textContent = route[1].length + ' 张';
    button.append(image, route[0], count);
    button.addEventListener('click', function () {
      picker.close();
      activeRoute = route;
      showRoutePhoto(0);
      document.getElementById('choose-trail').focus({preventScroll:true});
    });
    picker.querySelector('nav').appendChild(button);
  });
  function chooseRoute() {
    if (lightbox.classList.contains('open')) closeLightbox();
    picker.showModal();
  }
  picker.querySelector('header button').addEventListener('click', () => picker.close());
  document.getElementById('choose-trail').addEventListener('click', chooseRoute);
  document.getElementById('open-trail').addEventListener('click', chooseRoute);
  function renderTrail(fig) {
    var available = routes.some(route => route[1].includes(fig.dataset.photoName));
    document.getElementById('light-trail').hidden = !activeRoute && !available;
    document.getElementById('trail-progress').textContent = activeRoute
      ? activeRoute[0] + ' · ' + (routePosition + 1) + ' / ' + activeRoute[1].length : '循光看';
    document.getElementById('choose-trail').textContent = activeRoute ? '换个起点' : '选择起点';
    document.getElementById('lb-prev').disabled = !!activeRoute && routePosition === 0;
    document.getElementById('lb-next').disabled = !!activeRoute && routePosition === activeRoute[1].length - 1;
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
    renderTrail(fig);
    lbCaption.textContent = fig.dataset.caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    activeRoute = null;
    resetLbZoom();
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
  }

  function stepLightbox(delta) {
    if (activeRoute) return showRoutePhoto(routePosition + delta);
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
