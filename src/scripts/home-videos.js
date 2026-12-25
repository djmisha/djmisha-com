/**
 * Homepage video gallery: mobile Show more / Show fewer disclosure.
 */
(function () {
  'use strict';

  var COLLAPSED_LABEL = 'Show more videos';
  var EXPANDED_LABEL = 'Show fewer';
  var COLLAPSED_ARROW = '↓';
  var EXPANDED_ARROW = '↑';

  function setExpanded(root, expanded) {
    var toggle = root.querySelector('[data-home-videos-toggle]');
    root.classList.toggle('is-expanded', expanded);
    if (toggle) {
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      var label = toggle.querySelector('[data-home-videos-label]');
      var arrow = toggle.querySelector('[data-home-videos-arrow]');
      if (label)
        label.textContent = expanded ? EXPANDED_LABEL : COLLAPSED_LABEL;
      if (arrow)
        arrow.textContent = expanded ? EXPANDED_ARROW : COLLAPSED_ARROW;
    }
  }

  function initRoot(root) {
    var toggle = root.querySelector('[data-home-videos-toggle]');
    if (!toggle) return;
    setExpanded(root, false);
    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      setExpanded(root, !expanded);
    });
  }

  function init() {
    var roots = document.querySelectorAll('[data-home-videos]');
    Array.prototype.forEach.call(roots, initRoot);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
