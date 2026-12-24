/**
 * Wedding Packages progressive disclosure and mobile tier tabs.
 */
(function () {
  'use strict';

  var COLLAPSED_LABEL = 'Compare all features';
  var EXPANDED_LABEL = 'Hide full comparison';
  var COLLAPSED_ARROW = '↓';
  var EXPANDED_ARROW = '↑';

  function qsa(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function setExpanded(root, expanded) {
    var panel = root.querySelector('[data-wedding-compare]');
    var triggers = qsa('[data-wedding-disclose]', root);
    root.classList.toggle('is-expanded', expanded);
    if (panel) {
      if (expanded) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    }
    triggers.forEach(function (trigger) {
      trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      var label = trigger.querySelector('[data-wedding-disclose-label]');
      var arrow = trigger.querySelector('[data-wedding-disclose-arrow]');
      if (label)
        label.textContent = expanded ? EXPANDED_LABEL : COLLAPSED_LABEL;
      if (arrow)
        arrow.textContent = expanded ? EXPANDED_ARROW : COLLAPSED_ARROW;
    });
  }

  function selectTab(root, tab) {
    var tabs = qsa('[role="tab"]', root);
    var panels = qsa('[role="tabpanel"]', root);
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', selected ? 'true' : 'false');
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel) {
      var match = panel.getAttribute('aria-labelledby') === tab.id;
      if (match) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
  }

  function bindTabs(root) {
    var tablist = root.querySelector('[role="tablist"]');
    if (!tablist) return;
    var tabs = qsa('[role="tab"]', tablist);

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        selectTab(root, tab);
        tab.focus();
      });
      tab.addEventListener('keydown', function (event) {
        var index = tabs.indexOf(tab);
        var next = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          next = (index + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          next = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          next = 0;
        } else if (event.key === 'End') {
          next = tabs.length - 1;
        }
        if (next < 0) return;
        event.preventDefault();
        selectTab(root, tabs[next]);
        tabs[next].focus();
      });
    });
  }

  function initRoot(root) {
    if (!root || root.getAttribute('data-wedding-packages-ready') === 'true') {
      return;
    }
    root.setAttribute('data-wedding-packages-ready', 'true');
    setExpanded(root, false);

    qsa('[data-wedding-disclose]', root).forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var expanded = trigger.getAttribute('aria-expanded') === 'true';
        setExpanded(root, !expanded);
      });
    });

    bindTabs(root);
  }

  function init() {
    qsa('[data-wedding-packages]').forEach(initRoot);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
