/* LockTier Engineering Guides — CSP-safe category filter */
(function () {
  var bar = document.querySelector('[data-guide-filters]');
  if (!bar) return;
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

    if (sectionHead) {
      sectionHead.hidden = visibleGrid === 0;
    }

    if (emptyNote) {
      emptyNote.hidden = visible > 0;
    }
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-filter') || 'all');
    });
  });
})();
