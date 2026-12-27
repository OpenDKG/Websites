/* LockTier Engineering Guides — CSP-safe category filter, reading progress & active TOC */
(function () {
  /* 1. Guides Hub Category Filter */
  var bar = document.querySelector('[data-guide-filters]');
  if (bar) {
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('[data-filter]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-guide-card]'));
    var featured = document.querySelector('[data-guide-featured]');
    var emptyNote = document.querySelector('[data-guide-empty]');
    var sectionHead = document.querySelector('.guides-section-heading');

    function applyFilter(category) {
      var visible = 0;
      var visibleGrid = 0;
      buttons.forEach(function (btn) {
        var active = btn.getAttribute('data-filter') === category;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (featured) {
        var fCat = featured.getAttribute('data-category') || '';
        var showFeatured = category === 'all' || fCat === category;
        featured.hidden = !showFeatured;
        if (showFeatured) visible += 1;
      }

      cards.forEach(function (card) {
        var cCat = card.getAttribute('data-category') || '';
        var show = category === 'all' || cCat === category;
        card.hidden = !show;
        if (show) {
          visible += 1;
          visibleGrid += 1;
        }
      });

      if (sectionHead) sectionHead.hidden = visibleGrid === 0;
      if (emptyNote) emptyNote.hidden = visible > 0;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter') || 'all');
      });
    });
  }

  /* 2. Editorial Reading Progress Bar for Guides & Legal Articles */
  var article = document.querySelector('.guide-main, .guide-body');
  if (article) {
    var progressWrap = document.createElement('div');
    progressWrap.className = 'guide-progress';
    progressWrap.setAttribute('aria-hidden', 'true');
    var progressBar = document.createElement('span');
    progressBar.className = 'guide-progress-bar';
    progressWrap.appendChild(progressBar);
    document.body.appendChild(progressWrap);

    var ticking = false;
    var updateProgress = function () {
      ticking = false;
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65);
      var scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.2));
      progressBar.style.width = ((scrolled / total) * 100).toFixed(1) + '%';
    };
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateProgress);
      }
    }, { passive: true });
    updateProgress();
  }

  /* 3. Sticky TOC Scroll-Spy Highlight */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.guide-toc a[href^="#"]'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var sections = tocLinks
      .map(function (a) {
        var target = document.getElementById(a.getAttribute('href').slice(1));
        return target ? { link: a, target: target } : null;
      })
      .filter(Boolean);

    if (sections.length) {
      var setActive = function (id) {
        sections.forEach(function (s) {
          s.link.classList.toggle('is-active', s.target.id === id);
        });
      };
      setActive(sections[0].target.id);

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });

      sections.forEach(function (s) { observer.observe(s.target); });
    }
  }
})();
