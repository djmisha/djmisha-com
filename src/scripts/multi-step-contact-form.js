/**
 * Multi-Step Contact Form — multi-step-contact-form.js
 *
 * Handles: modal open/close, step navigation (5 steps), real-time
 * validation, sessionStorage state persistence, attendance slider
 * bubble, reCAPTCHA Enterprise, and async form submission.
 *
 * Steps:
 *   1 — Name / Email / Phone
 *   2 — Event Type / Venue / Date & Time / Attendance Slider
 *   3 — Mood Selection (9 tiles, multi-select)
 *   4 — Performance Format / Sound / Lighting / Uplighting
 *   5 — Message + Submit
 */
import {
  buildStep5RecapTokens,
  composeServiceSummary,
  composeWeddingServiceSummary,
  customDjPrice,
  formatPrice,
  lightingDefault,
  normalizeEventType,
  normalizeFormat,
  normalizeWeddingAddons,
  normalizeWeddingTier,
  resolvePreselection,
  showsVenueSound,
  soundDefaultForGuests,
  weddingPackageDefaultForGuests,
  weddingTierPreset,
} from './mscf-form-rules.js';

(function () {
  'use strict';

  // ── Constants ────────────────────────────────────────────────────────────
  var STORAGE_KEY = 'mscf_state';
  var TOTAL_STEPS = 5;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\+?1?[\s.\-]?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}$/;
  var RECAPTCHA_SITE_KEY = '';

  var STEP_NAMES = {
    1: 'contact_info',
    2: 'event_details',
    3: 'vibes',
    4: 'service_package',
    5: 'message',
  };
  var openSource = 'unknown';
  var submitted = false;
  var submitting = false;

  function track(name, params) {
    if (typeof window.djmTrack === 'function') window.djmTrack(name, params);
  }

  function originParams() {
    var o =
      typeof window.djmReadOrigin === 'function' ? window.djmReadOrigin() : {};
    return {
      origin_page: o.origin_page || '',
      origin_location: o.origin_location || '',
      origin_label: o.origin_label || '',
    };
  }

  function normalizeService(format, eventType) {
    var normalizedFormat = normalizeFormat(format);
    if (normalizedFormat === 'dj-sax') return 'sax';
    if (normalizedFormat === 'vinyl') return 'vinyl';
    var normalizedEvent = normalizeEventType(eventType);
    if (normalizedEvent === 'wedding') return 'wedding';
    if (normalizedEvent === 'corporate') return 'corporate';
    if (normalizedEvent === 'private') return 'party';
    if (normalizedEvent === 'destination') return 'destination';
    return normalizedFormat || '';
  }

  // ── Default state ────────────────────────────────────────────────────────
  var defaultState = {
    step: 1,
    name: '',
    email: '',
    phone: '',
    event_type: '',
    venue: '',
    date_time: '',
    attendance: '100',
    moods: [],
    format: 'custom-dj',
    sound: 'club',
    lighting: 'none',
    uplighting: false,
    soundManual: false,
    lightingManual: false,
    eventTypeManual: false,
    formatManual: false,
    tierPreset: '',
    weddingPackage: '',
    weddingPackageManual: false,
    weddingAddons: [],
    pageKey: '',
    service: '',
    message: '',
    formLoadedAt: 0,
  };

  var state = {};

  // ── Session-storage helpers ──────────────────────────────────────────────
  function loadState() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        state = Object.assign({}, defaultState, saved);
        return;
      }
    } catch (e) {
      /* ignore */
    }
    state = Object.assign({}, defaultState);
  }

  function saveState() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  }

  function clearState() {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
    state = Object.assign({}, defaultState);
  }

  // ── DOM shortcuts ────────────────────────────────────────────────────────
  function byId(id) {
    return document.getElementById(id);
  }
  function qsa(sel, ctx) {
    return (ctx || document).querySelectorAll(sel);
  }

  function isWeddingMode() {
    return normalizeEventType(state.event_type) === 'wedding';
  }

  function syncServiceSummary() {
    if (isWeddingMode()) {
      state.service = composeWeddingServiceSummary(
        state.weddingPackage || 'essentials',
      );
      return;
    }
    state.service = composeServiceSummary(state.format, state.event_type);
  }

  function applyWeddingPackageDefaults() {
    if (!isWeddingMode()) {
      state.weddingPackage = '';
      state.weddingAddons = [];
      return;
    }

    if (!state.weddingPackageManual) {
      state.weddingPackage = weddingPackageDefaultForGuests(state.attendance);
    } else if (!normalizeWeddingTier(state.weddingPackage)) {
      state.weddingPackage = weddingPackageDefaultForGuests(state.attendance);
      state.weddingPackageManual = false;
    }

    if (state.weddingPackage !== 'essentials') {
      state.weddingAddons = [];
    } else {
      state.weddingAddons = normalizeWeddingAddons(state.weddingAddons);
    }
  }

  function clearWeddingPackageState() {
    state.weddingPackage = '';
    state.weddingPackageManual = false;
    state.weddingAddons = [];
    state.tierPreset = '';
  }

  function applyStep4Defaults(resetManual) {
    if (resetManual) {
      state.soundManual = false;
      state.lightingManual = false;
      state.uplighting = false;
    }

    if (!showsVenueSound(state.event_type) && state.sound === 'venue') {
      state.soundManual = false;
    }

    if (!state.soundManual) {
      state.sound = soundDefaultForGuests(state.attendance);
    }

    if (!state.lightingManual) {
      state.lighting = lightingDefault();
    }

    if (!state.format) {
      state.format = 'custom-dj';
    }

    syncServiceSummary();
  }

  function currentPageKey() {
    return String(location.pathname || '') + String(location.search || '');
  }

  function applyPreselection() {
    var modal = byId('mscf-modal');
    var pageKey = currentPageKey();
    if (state.pageKey && state.pageKey !== pageKey) {
      state.eventTypeManual = false;
      state.formatManual = false;
      state.soundManual = false;
      state.lightingManual = false;
      state.tierPreset = '';
      state.uplighting = false;
      state.weddingPackageManual = false;
      state.weddingAddons = [];
      state.event_type = '';
      clearWeddingPackageState();
    }
    state.pageKey = pageKey;

    var preselect = resolvePreselection({
      search: window.location.search,
      propEventType: modal ? modal.getAttribute('data-event-type') : '',
      propFormat: modal ? modal.getAttribute('data-format') : '',
    });

    if (preselect.eventType && !state.eventTypeManual) {
      if (state.event_type !== preselect.eventType) {
        state.event_type = preselect.eventType;
        applyStep4Defaults(true);
      } else if (!state.event_type) {
        state.event_type = preselect.eventType;
      }
    }

    if (preselect.format && !state.formatManual) {
      state.format = preselect.format;
    } else if (!state.formatManual) {
      state.format = 'custom-dj';
    } else if (!normalizeFormat(state.format)) {
      state.format = 'custom-dj';
    }

    if (!state.event_type) {
      applyStep4Defaults(false);
    } else if (!state.soundManual || !state.lightingManual) {
      applyStep4Defaults(false);
    }

    applyWeddingPackageDefaults();
    syncServiceSummary();
    saveState();
  }

  function applyWeddingTier(tier) {
    var normalized = normalizeWeddingTier(tier);
    if (!normalized) return;

    state.tierPreset = normalized;
    state.event_type = 'wedding';
    state.weddingPackage = normalized;
    state.weddingPackageManual = true;
    state.weddingAddons = [];
    state.eventTypeManual = false;
    applyWeddingPackageDefaults();
    syncServiceSummary();
    saveState();
    setPillSelection('event_type', state.event_type);
    renderStep4();
  }

  function clearWeddingTierPreset() {
    if (!state.tierPreset) return;

    state.tierPreset = '';
    state.weddingPackageManual = false;
    state.weddingAddons = [];
    state.formatManual = false;
    state.soundManual = false;
    state.lightingManual = false;
    state.uplighting = false;
    applyPreselection();
    setPillSelection('event_type', state.event_type);
    renderStep4();
  }

  // ── Validation ───────────────────────────────────────────────────────────
  function nonWs(str) {
    return (str || '').replace(/\s/g, '').length;
  }

  function isStep1Valid() {
    return (
      nonWs(state.name) >= 2 &&
      EMAIL_RE.test((state.email || '').trim()) &&
      PHONE_RE.test((state.phone || '').trim())
    );
  }

  function isStep2Valid() {
    return (
      normalizeEventType(state.event_type) !== '' && nonWs(state.date_time) >= 2
    );
    // attendance slider always carries a value, never empty
  }

  function isStep3Valid() {
    return state.moods.length > 0;
  }

  function isStep4Valid() {
    if (isWeddingMode()) {
      return normalizeWeddingTier(state.weddingPackage) !== '';
    }
    return (normalizeFormat(state.format) || '') !== '';
  }

  function isStep5Valid() {
    return true;
  }

  function isStepValid(n) {
    switch (n) {
      case 1:
        return isStep1Valid();
      case 2:
        return isStep2Valid();
      case 3:
        return isStep3Valid();
      case 4:
        return isStep4Valid();
      case 5:
        return isStep5Valid();
      default:
        return false;
    }
  }

  // ── Error display ────────────────────────────────────────────────────────
  function showFieldError(fieldId, msg) {
    var errEl = byId('mscf-error-' + fieldId);
    var inputEl = byId('mscf-input-' + fieldId);
    if (errEl) {
      errEl.textContent = msg;
      errEl.style.display = 'block';
    }
    if (inputEl) inputEl.classList.add('mscf-input--error');
  }

  function clearFieldError(fieldId) {
    var errEl = byId('mscf-error-' + fieldId);
    var inputEl = byId('mscf-input-' + fieldId);
    if (errEl) {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
    if (inputEl) inputEl.classList.remove('mscf-input--error');
  }

  /** Validate the current step and show inline errors. Returns true if valid. */
  function validateStep(n) {
    var ok = true;

    if (n === 1) {
      if (nonWs(state.name) < 2) {
        showFieldError(
          'name',
          'Please enter your full name (at least 2 characters).',
        );
        ok = false;
      } else {
        clearFieldError('name');
      }

      if (!EMAIL_RE.test((state.email || '').trim())) {
        showFieldError('email', 'Please enter a valid email address.');
        ok = false;
      } else {
        clearFieldError('email');
      }

      if (!PHONE_RE.test((state.phone || '').trim())) {
        showFieldError('phone', 'Please enter a valid US phone number.');
        ok = false;
      } else {
        clearFieldError('phone');
      }
    }

    if (n === 2) {
      if (normalizeEventType(state.event_type) === '') {
        showFieldError('event_type', 'Please select an event type.');
        ok = false;
      } else {
        clearFieldError('event_type');
      }

      if (nonWs(state.date_time) < 2) {
        showFieldError('date_time', 'Please enter your event date and time.');
        ok = false;
      } else {
        clearFieldError('date_time');
      }
    }

    if (n === 3) {
      var moodsErr = byId('mscf-error-vibes');
      if (state.moods.length === 0) {
        if (moodsErr) {
          moodsErr.textContent = 'Please select at least one mood.';
          moodsErr.style.display = 'block';
        }
        ok = false;
      } else {
        if (moodsErr) {
          moodsErr.textContent = '';
          moodsErr.style.display = 'none';
        }
      }
    }

    if (n === 4) {
      var serviceErr = byId('mscf-error-service');
      var step4Ok = isStep4Valid();
      if (!step4Ok) {
        if (serviceErr) {
          serviceErr.textContent = isWeddingMode()
            ? 'Please select a wedding package.'
            : 'Please select a performance format.';
          serviceErr.style.display = 'block';
        }
        ok = false;
      } else {
        if (serviceErr) {
          serviceErr.textContent = '';
          serviceErr.style.display = 'none';
        }
      }
    }

    if (n === 5) {
      clearFieldError('message');
    }

    return ok;
  }

  // ── Progress bar ─────────────────────────────────────────────────────────
  function updateProgress() {
    var fill = byId('mscf-progress-fill');
    var label = byId('mscf-step-label');
    var pct = Math.round((state.step / TOTAL_STEPS) * 100);
    if (fill) fill.style.width = pct + '%';
    if (label) label.textContent = 'Step ' + state.step + ' of ' + TOTAL_STEPS;

    // Dot indicators
    var dots = qsa('.mscf-step-dot');
    for (var i = 0; i < dots.length; i++) {
      var dotN = parseInt(dots[i].getAttribute('data-step'), 10);
      dots[i].classList.toggle('mscf-step-dot--complete', dotN < state.step);
      dots[i].classList.toggle('mscf-step-dot--active', dotN === state.step);
    }
  }

  // ── Back button label ────────────────────────────────────────────────────
  function updateBackButton() {
    var btn = byId('mscf-back-btn');
    if (!btn) return;
    var textEl = btn.querySelector('.mscf-back-label');
    if (state.step === 1) {
      if (textEl) textEl.textContent = 'Close';
      btn.setAttribute('aria-label', 'Close form');
    } else {
      if (textEl) textEl.textContent = 'Back';
      btn.setAttribute('aria-label', 'Go to previous step');
    }
  }

  // ── Next / Submit button state ───────────────────────────────────────────
  function updateActionButtons() {
    var nextBtn = byId('mscf-next-btn');
    var submitBtn = byId('mscf-submit-btn');
    if (!nextBtn || !submitBtn) return;

    var valid = isStepValid(state.step);

    if (state.step < TOTAL_STEPS) {
      nextBtn.style.display = '';
      submitBtn.style.display = 'none';
      nextBtn.disabled = !valid;
    } else {
      nextBtn.style.display = 'none';
      submitBtn.style.display = '';
      submitBtn.disabled = !valid;
    }
  }

  function setPillSelection(name, value) {
    qsa('input[name="' + name + '"]').forEach(function (input) {
      input.checked = input.value === value;
      var pill = input.closest('.mscf-pill');
      if (pill) pill.classList.toggle('is-selected', input.checked);
    });
  }

  function updateCustomDjPrice() {
    var priceEl = byId('mscf-price-custom-dj');
    if (priceEl) priceEl.textContent = customDjPrice(state.event_type);
  }

  function updateVenueSoundVisibility() {
    var venuePill = byId('mscf-sound-venue');
    var soundRow = byId('mscf-sound-row');
    var show = showsVenueSound(state.event_type);
    if (venuePill) {
      if (show) venuePill.removeAttribute('hidden');
      else venuePill.setAttribute('hidden', '');
    }
    if (soundRow) {
      soundRow.classList.toggle('mscf-sound-n4', show);
      soundRow.classList.toggle('mscf-sound-n3', !show);
    }
  }

  function renderWeddingStep4() {
    var weddingStep = byId('mscf-wedding-step4');
    var modularStep = byId('mscf-modular-step4');
    var wedding = isWeddingMode();

    if (weddingStep) {
      if (wedding) weddingStep.removeAttribute('hidden');
      else weddingStep.setAttribute('hidden', '');
    }
    if (modularStep) {
      if (wedding) modularStep.setAttribute('hidden', '');
      else modularStep.removeAttribute('hidden');
    }

    qsa('input[name="mscf-wedding-package"]').forEach(function (r) {
      r.checked = r.value === state.weddingPackage;
      var card = r.closest('.mscf-service-card');
      if (card) card.classList.toggle('mscf-service-card--selected', r.checked);
    });

    var addonsWrap = byId('mscf-wedding-addons');
    var showAddons = wedding && state.weddingPackage === 'essentials';
    if (addonsWrap) {
      if (showAddons) addonsWrap.removeAttribute('hidden');
      else addonsWrap.setAttribute('hidden', '');
    }

    qsa('input[name="mscf-wedding-addon"]').forEach(function (input) {
      input.checked =
        showAddons && state.weddingAddons.indexOf(input.value) !== -1;
      var chip = input.closest('.mscf-chip');
      if (chip) chip.classList.toggle('is-selected', input.checked);
    });
  }

  function renderStep4() {
    applyWeddingPackageDefaults();
    renderWeddingStep4();
    updateCustomDjPrice();
    updateVenueSoundVisibility();

    qsa('input[name="mscf-format"]').forEach(function (r) {
      r.checked = r.value === state.format;
      var card = r.closest('.mscf-service-card');
      if (card) card.classList.toggle('mscf-service-card--selected', r.checked);
    });

    setPillSelection('mscf-sound', state.sound);
    setPillSelection('mscf-lighting', state.lighting);

    var uplight = document.querySelector('input[name="mscf-uplighting"]');
    if (uplight) {
      uplight.checked = !!state.uplighting;
      var chip = uplight.closest('.mscf-chip');
      if (chip) chip.classList.toggle('is-selected', uplight.checked);
    }
  }

  // ── Restore field values from state into DOM ─────────────────────────────
  function restoreFields(n) {
    if (n === 1) {
      setVal('mscf-input-name', state.name);
      setVal('mscf-input-email', state.email);
      setVal('mscf-input-phone', state.phone);
    } else if (n === 2) {
      setPillSelection('event_type', state.event_type);
      setVal('mscf-input-venue', state.venue);
      setVal('mscf-input-date_time', state.date_time);
      var slider = byId('mscf-input-attendance');
      if (slider) {
        slider.value = state.attendance;
        updateSliderBubble();
      }
    } else if (n === 3) {
      qsa('input[name="vibes[]"]').forEach(function (cb) {
        cb.checked = state.moods.indexOf(cb.value) !== -1;
      });
    } else if (n === 4) {
      applyStep4Defaults(false);
      renderStep4();
    } else if (n === 5) {
      setVal('mscf-input-message', state.message);
      renderRecap();
    }
  }

  function renderRecap() {
    var recapEl = byId('mscf-recap-text');
    if (!recapEl) return;

    var tokens = buildStep5RecapTokens({
      eventType: state.event_type,
      attendance: state.attendance,
      format: state.format,
      sound: state.sound,
      lighting: state.lighting,
      uplighting: state.uplighting,
      weddingPackage: state.weddingPackage,
      weddingAddons: state.weddingAddons,
    });

    recapEl.textContent = '';
    tokens.forEach(function (token, index) {
      var span = document.createElement('span');
      span.className = 'mscf-recap-seg';
      span.textContent = token + (index < tokens.length - 1 ? ' · ' : '');
      recapEl.appendChild(span);
    });
  }

  function setVal(id, val) {
    var el = byId(id);
    if (el) el.value = val || '';
  }

  // ── Show a specific step ─────────────────────────────────────────────────
  function showStep(n) {
    var panels = qsa('.mscf-step');
    for (var i = 0; i < panels.length; i++) {
      var step = parseInt(panels[i].getAttribute('data-step'), 10);
      if (step === n) {
        panels[i].removeAttribute('hidden');
      } else {
        panels[i].setAttribute('hidden', '');
      }
    }

    state.step = n;
    saveState();
    updateProgress();
    updateBackButton();
    updateActionButtons();
    restoreFields(n);

    // Scroll body to top on step change
    var body = byId('mscf-modal-body');
    if (body) body.scrollTop = 0;

    // Focus first interactive element in the new step
    var panel = document.querySelector('.mscf-step[data-step="' + n + '"]');
    if (panel) {
      var first = panel.querySelector(
        'input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea',
      );
      if (first) {
        setTimeout(function () {
          first.focus({ preventScroll: true });
        }, 80);
      }
    }
  }

  // ── Attendance slider tooltip ────────────────────────────────────────────
  function updateSliderBubble() {
    var slider = byId('mscf-input-attendance');
    var bubble = byId('mscf-slider-bubble');
    if (!slider || !bubble) return;

    var val = parseInt(slider.value, 10);
    var min = parseInt(slider.min, 10);
    var max = parseInt(slider.max, 10);
    bubble.textContent = val >= max ? max + '+' : String(val);

    // Calculate bubble left position aligned with slider thumb
    var pct = (val - min) / (max - min);
    var thumbR = 12; // half of 24px CSS thumb width
    var width = slider.offsetWidth || 260;
    var leftPx = Math.round(thumbR + pct * (width - thumbR * 2));
    bubble.style.left = leftPx + 'px';
  }

  // ── Modal open / close ───────────────────────────────────────────────────
  function openModal() {
    var modal = byId('mscf-modal');
    if (!modal) return;

    // Stamp load time on first open (used for bot timing check)
    if (!state.formLoadedAt) {
      state.formLoadedAt = Math.floor(Date.now() / 1000);
      saveState();
    }

    modal.classList.add('mscf-modal--open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    showStep(state.step || 1);

    track(
      'form_open',
      Object.assign(
        {
          form_open_source: openSource,
          resumed_step: state.step || 1,
        },
        originParams(),
      ),
    );

    // Move focus into modal for accessibility
    setTimeout(function () {
      var backBtn = byId('mscf-back-btn');
      if (backBtn) backBtn.focus();
    }, 100);
  }

  function closeModal() {
    var modal = byId('mscf-modal');
    if (!modal) return;
    var wasOpen = modal.classList.contains('mscf-modal--open');
    modal.classList.remove('mscf-modal--open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (wasOpen && !submitted) {
      track('form_close', {
        step_number: state.step,
        step_name: STEP_NAMES[state.step],
      });
    }
  }

  // ── Navigation handlers ──────────────────────────────────────────────────
  function handleBackClick() {
    if (state.step <= 1) {
      closeModal();
    } else {
      showStep(state.step - 1);
    }
  }

  function handleNextClick() {
    var step = state.step;
    if (!validateStep(step)) {
      track('form_step_error', {
        step_number: step,
        step_name: STEP_NAMES[step],
      });
      return;
    }
    showStep(step + 1);
    track('form_step_complete', {
      step_number: step,
      step_name: STEP_NAMES[step],
    });
  }

  // ── Field change listeners ───────────────────────────────────────────────
  function bindFieldListeners() {
    // Step 1 — name
    var nameEl = byId('mscf-input-name');
    if (nameEl) {
      nameEl.addEventListener('input', function () {
        state.name = this.value;
        saveState();
        clearFieldError('name');
        updateActionButtons();
      });
      nameEl.addEventListener('blur', function () {
        if (this.value && nonWs(this.value) < 2) {
          showFieldError(
            'name',
            'Please enter your full name (at least 2 characters).',
          );
        }
      });
    }

    // Step 1 — email
    var emailEl = byId('mscf-input-email');
    if (emailEl) {
      emailEl.addEventListener('input', function () {
        state.email = this.value;
        saveState();
        clearFieldError('email');
        updateActionButtons();
      });
      emailEl.addEventListener('blur', function () {
        if (this.value && !EMAIL_RE.test(this.value.trim())) {
          showFieldError('email', 'Please enter a valid email address.');
        }
      });
    }

    // Step 1 — phone
    var phoneEl = byId('mscf-input-phone');
    if (phoneEl) {
      phoneEl.addEventListener('input', function () {
        state.phone = this.value;
        saveState();
        clearFieldError('phone');
        updateActionButtons();
      });
      phoneEl.addEventListener('blur', function () {
        if (this.value && !PHONE_RE.test(this.value.trim())) {
          showFieldError('phone', 'Please enter a valid US phone number.');
        }
      });
    }

    // Step 2 — event type
    qsa('input[name="event_type"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var nextType = normalizeEventType(this.value);
        var changed = state.event_type !== nextType;
        state.event_type = nextType;
        state.eventTypeManual = true;
        if (changed) {
          state.tierPreset = '';
          if (nextType === 'wedding') {
            state.weddingPackageManual = false;
            state.weddingAddons = [];
          } else {
            clearWeddingPackageState();
          }
          applyStep4Defaults(true);
        }
        applyWeddingPackageDefaults();
        saveState();
        setPillSelection('event_type', state.event_type);
        renderStep4();
        clearFieldError('event_type');
        updateActionButtons();
      });
    });

    // Step 2 — venue / location
    var venueEl = byId('mscf-input-venue');
    if (venueEl) {
      venueEl.addEventListener('input', function () {
        state.venue = this.value;
        saveState();
      });
    }

    // Step 2 — date / time
    var dtEl = byId('mscf-input-date_time');
    if (dtEl) {
      dtEl.addEventListener('input', function () {
        state.date_time = this.value;
        saveState();
        clearFieldError('date_time');
        updateActionButtons();
      });
    }

    // Step 2 — attendance slider
    var sliderEl = byId('mscf-input-attendance');
    if (sliderEl) {
      sliderEl.addEventListener('input', function () {
        state.attendance = this.value;
        if (!state.soundManual) {
          state.sound = soundDefaultForGuests(state.attendance);
        }
        applyWeddingPackageDefaults();
        syncServiceSummary();
        saveState();
        updateSliderBubble();
        renderStep4();
        updateActionButtons();
      });
    }

    // Step 3 — mood checkboxes
    qsa('input[name="vibes[]"]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.moods = [];
        qsa('input[name="vibes[]"]:checked').forEach(function (c) {
          state.moods.push(c.value);
        });
        saveState();
        var err = byId('mscf-error-vibes');
        if (err && state.moods.length > 0) {
          err.textContent = '';
          err.style.display = 'none';
        }
        updateActionButtons();
      });
    });

    // Step 4 — performance format
    qsa('input[name="mscf-format"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.format = normalizeFormat(this.value) || 'custom-dj';
        state.formatManual = true;
        state.tierPreset = '';
        syncServiceSummary();
        saveState();
        qsa('#mscf-modular-step4 .mscf-service-card').forEach(function (card) {
          card.classList.remove('mscf-service-card--selected');
        });
        var card = this.closest('.mscf-service-card');
        if (card) card.classList.add('mscf-service-card--selected');
        var err = byId('mscf-error-service');
        if (err) {
          err.textContent = '';
          err.style.display = 'none';
        }
        updateActionButtons();
      });
    });

    // Step 4 — sound
    qsa('input[name="mscf-sound"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.sound = this.value;
        state.soundManual = true;
        state.tierPreset = '';
        if (state.sound === 'venue') {
          state.lighting = 'none';
          state.lightingManual = false;
        }
        saveState();
        renderStep4();
      });
    });

    // Step 4 — lighting
    qsa('input[name="mscf-lighting"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.lighting = this.value;
        state.lightingManual = true;
        state.tierPreset = '';
        saveState();
        setPillSelection('mscf-lighting', state.lighting);
      });
    });

    qsa('input[name="mscf-wedding-package"]').forEach(function (r) {
      r.addEventListener('change', function () {
        state.weddingPackage = normalizeWeddingTier(this.value) || 'essentials';
        state.weddingPackageManual = true;
        state.tierPreset = '';
        if (state.weddingPackage !== 'essentials') {
          state.weddingAddons = [];
        }
        syncServiceSummary();
        saveState();
        renderStep4();
      });
    });

    qsa('input[name="mscf-wedding-addon"]').forEach(function (input) {
      input.addEventListener('change', function () {
        state.weddingAddons = [];
        qsa('input[name="mscf-wedding-addon"]:checked').forEach(function (cb) {
          state.weddingAddons.push(cb.value);
        });
        state.weddingAddons = normalizeWeddingAddons(state.weddingAddons);
        saveState();
        var chip = this.closest('.mscf-chip');
        if (chip) chip.classList.toggle('is-selected', this.checked);
      });
    });

    // Step 4 — architectural uplighting
    var uplightEl = document.querySelector('input[name="mscf-uplighting"]');
    if (uplightEl) {
      uplightEl.addEventListener('change', function () {
        state.uplighting = !!this.checked;
        state.tierPreset = '';
        saveState();
        var chip = this.closest('.mscf-chip');
        if (chip) chip.classList.toggle('is-selected', this.checked);
      });
    }

    var recapEdit = byId('mscf-recap-edit');
    if (recapEdit) {
      recapEdit.addEventListener('click', function () {
        showStep(4);
      });
    }

    // Step 5 — message
    var msgEl = byId('mscf-input-message');
    if (msgEl) {
      msgEl.addEventListener('input', function () {
        state.message = this.value;
        saveState();
        clearFieldError('message');
        updateActionButtons();
      });
    }
  }

  // ── Submit loading state ─────────────────────────────────────────────────
  function setLoading(isLoading) {
    var btn = byId('mscf-submit-btn');
    if (!btn) return;
    btn.disabled = isLoading;
    btn.classList.toggle('mscf-btn--loading', isLoading);
  }

  // ── Error banner ─────────────────────────────────────────────────────────
  function showBanner(msg) {
    var el = byId('mscf-error-banner');
    if (!el) return;
    el.textContent = '';
    el.appendChild(document.createTextNode(msg));
    el.appendChild(document.createElement('br'));
    el.appendChild(document.createElement('br'));
    el.appendChild(document.createTextNode('If you need help, text us at '));
    var phoneLink = document.createElement('a');
    phoneLink.href = 'tel:+16197862664';
    phoneLink.style.color = 'var(--color-accent)';
    phoneLink.setAttribute('data-track-event', 'phone_click');
    phoneLink.setAttribute('data-track-location', 'form_error');
    phoneLink.setAttribute('data-track-label', 'error_phone');
    phoneLink.textContent = '(619) 786-2664';
    el.appendChild(phoneLink);
    el.appendChild(document.createTextNode('.'));
    el.style.display = 'block';
  }

  function hideBanner() {
    var el = byId('mscf-error-banner');
    if (el) el.style.display = 'none';
  }

  // ── Form submission ──────────────────────────────────────────────────────
  function submitForm(token) {
    syncServiceSummary();
    var params = new URLSearchParams();
    params.append('name', state.name);
    params.append('email', state.email);
    params.append('phone', state.phone);
    params.append('event_type', state.event_type);
    params.append('venue', state.venue);
    params.append('date_time', state.date_time);
    params.append('attendance', state.attendance);
    state.moods.forEach(function (mood) {
      params.append('vibes[]', mood);
    });
    if (isWeddingMode()) {
      var weddingPackage = normalizeWeddingTier(state.weddingPackage);
      if (!weddingPackage) {
        submitting = false;
        setLoading(false);
        showBanner('Please select a wedding package.');
        return;
      }
      params.append('wedding_package', weddingPackage);
      if (weddingPackage === 'essentials') {
        normalizeWeddingAddons(state.weddingAddons).forEach(function (addon) {
          params.append('wedding_addons[]', addon);
        });
      }
    } else {
      params.append('format', state.format);
      params.append('format_rate', formatPrice(state.format, state.event_type));
      params.append('sound', state.sound);
      params.append('lighting', state.lighting);
      params.append('uplighting', state.uplighting ? 'yes' : 'no');
    }
    params.append('service', state.service);
    params.append('message', state.message);
    params.append('website', ''); // honeypot — empty for real users
    params.append('form_loaded_at', String(state.formLoadedAt || 0));
    params.append('g-recaptcha-response', token);

    setLoading(true);

    fetch('/php/process-multistep-form.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    })
      .then(function (response) {
        return response.text().then(function (text) {
          try {
            var data = JSON.parse(text);
            return { status: response.status, data: data };
          } catch (e) {
            return { status: response.status, data: null };
          }
        });
      })
      .then(function (result) {
        setLoading(false);
        if (result.data && result.data.success) {
          submitted = true;
          submitting = true;
          track(
            'generate_lead',
            Object.assign(
              {
                service_selected: normalizeService(
                  state.format,
                  state.event_type,
                ),
                lead_path:
                  location.pathname.indexOf('/contact') === 0
                    ? 'contact_page'
                    : 'modal_on_page',
              },
              originParams(),
            ),
          );
          clearState();
          window.location.href = '/thank-you/';
        } else if (result.data && !result.data.success) {
          submitting = false;
          track('form_submit_error', { error_type: 'server' });
          showBanner(
            result.data.message || 'Submission failed. Please try again.',
          );
        } else {
          submitting = false;
          track('form_submit_error', { error_type: 'bad_response' });
          showBanner('Something went wrong. Please try again later.');
        }
      })
      .catch(function () {
        submitting = false;
        setLoading(false);
        track('form_submit_error', { error_type: 'network' });
        showBanner(
          'Connection problem. Please check your internet and try again.',
        );
      });
  }

  function failRecaptcha(message) {
    submitting = false;
    setLoading(false);
    track('form_submit_error', { error_type: 'recaptcha' });
    showBanner(message);
  }

  function requestRecaptchaToken() {
    if (!RECAPTCHA_SITE_KEY) {
      failRecaptcha('reCAPTCHA failed to load. Please refresh and try again.');
      return;
    }

    if (typeof grecaptcha === 'undefined' || !grecaptcha.enterprise) {
      failRecaptcha('reCAPTCHA failed to load. Please refresh and try again.');
      return;
    }

    var settled = false;
    var timeoutId = setTimeout(function () {
      if (settled) return;
      settled = true;
      failRecaptcha('reCAPTCHA failed to load. Please refresh and try again.');
    }, 10000);

    function settleSuccess(token) {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      submitForm(token);
    }

    function settleFailure(message) {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      failRecaptcha(message);
    }

    try {
      grecaptcha.enterprise.ready(function () {
        if (settled) return;
        try {
          var execution = grecaptcha.enterprise.execute(RECAPTCHA_SITE_KEY, {
            action: 'CONTACT_FORM',
          });
          if (!execution || typeof execution.then !== 'function') {
            settleFailure(
              'reCAPTCHA failed to load. Please refresh and try again.',
            );
            return;
          }
          execution
            .then(function (token) {
              settleSuccess(token);
            })
            .catch(function () {
              settleFailure('Verification failed. Please try again.');
            });
        } catch (e) {
          settleFailure(
            'reCAPTCHA failed to load. Please refresh and try again.',
          );
        }
      });
    } catch (e) {
      settleFailure('reCAPTCHA failed to load. Please refresh and try again.');
    }
  }

  function handleSubmit() {
    if (submitting) return;
    if (!validateStep(4) || !validateStep(5)) {
      var step4Ok = isStep4Valid();
      track('form_step_error', {
        step_number: step4Ok ? 5 : 4,
        step_name: step4Ok ? STEP_NAMES[5] : STEP_NAMES[4],
      });
      if (!step4Ok) {
        showBanner(
          isWeddingMode()
            ? 'Please select a wedding package.'
            : 'Please select a performance format.',
        );
      }
      return;
    }
    hideBanner();
    submitting = true;

    // Honeypot check on client side
    var honeypot = byId('mscf-input-website');
    if (honeypot && honeypot.value !== '') {
      clearState();
      window.location.href = '/thank-you/';
      return; // spam trap: never fires generate_lead
    }

    var isLocalDev =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    if (isLocalDev) {
      submitForm('');
    } else {
      requestRecaptchaToken();
    }
  }

  function handleFormSubmit(event) {
    if (event) event.preventDefault();
    if (state.step < TOTAL_STEPS) {
      handleNextClick();
      return;
    }
    handleSubmit();
  }

  // ── Initialization ───────────────────────────────────────────────────────
  function init() {
    // Read reCAPTCHA site key from meta tag (shared with ContactForm if present)
    var metaKey = document.querySelector('meta[name="recaptcha-site-key"]');
    if (metaKey) RECAPTCHA_SITE_KEY = metaKey.getAttribute('content') || '';

    loadState();
    applyPreselection();

    // Trigger button — opens modal
    var triggerBtn = byId('mscf-trigger-btn');
    if (triggerBtn)
      triggerBtn.addEventListener('click', function () {
        openSource = 'contact_trigger';
        clearWeddingTierPreset();
        openModal();
      });

    // Flyout opens the in-page modal when MultiStepContactForm is mounted.
    var flyoutOpener = document.querySelector('.lets-chat .show-form');
    if (flyoutOpener && byId('mscf-modal')) {
      flyoutOpener.setAttribute('data-mscf-open', '');
      flyoutOpener.setAttribute('data-track-target', 'form_modal');
    }

    // Any other button marked as a form opener
    qsa('[data-mscf-open]').forEach(function (opener) {
      opener.addEventListener('click', function (event) {
        if (opener.tagName === 'A') {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button
          ) {
            return;
          }
          event.preventDefault();
        }
        openSource = opener.getAttribute('data-track-location') || 'cta_band';
        var tier = opener.getAttribute('data-mscf-tier');
        if (tier) applyWeddingTier(tier);
        else clearWeddingTierPreset();
        openModal();
      });
    });

    // Back / close button
    var backBtn = byId('mscf-back-btn');
    if (backBtn) backBtn.addEventListener('click', handleBackClick);

    // Next button (steps 1–4)
    var nextBtn = byId('mscf-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', handleNextClick);

    // Submit button (step 5)
    var submitBtn = byId('mscf-submit-btn');
    if (submitBtn) submitBtn.addEventListener('click', handleSubmit);

    var form = byId('mscf-form');
    if (form) form.addEventListener('submit', handleFormSubmit);

    // Close modal when clicking the overlay backdrop
    var modal = byId('mscf-modal');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === this) closeModal();
      });
    }

    // Escape key closes modal
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var m = byId('mscf-modal');
        if (m && m.classList.contains('mscf-modal--open')) closeModal();
      }
    });

    // Field input/change listeners
    bindFieldListeners();

    // Initialize slider bubble on load
    updateSliderBubble();
    renderStep4();
    setPillSelection('event_type', state.event_type);

    // Recalculate slider bubble position on window resize
    window.addEventListener('resize', updateSliderBubble);

    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      var saved = null;
      try {
        saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
      } catch (e) {
        /* ignore */
      }
      if (!saved || !saved.pageKey || saved.pageKey === currentPageKey()) {
        return;
      }
      loadState();
      applyPreselection();
      setPillSelection('event_type', state.event_type);
      renderStep4();
    });
  }

  // ── Boot ─────────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose internals for testing
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      isStep1Valid: isStep1Valid,
      isStep2Valid: isStep2Valid,
      isStep3Valid: isStep3Valid,
      isStep4Valid: isStep4Valid,
      isStep5Valid: isStep5Valid,
      isStepValid: isStepValid,
      EMAIL_RE: EMAIL_RE,
      PHONE_RE: PHONE_RE,
      state: state,
      applyStep4Defaults: applyStep4Defaults,
      applyPreselection: applyPreselection,
      applyWeddingTier: applyWeddingTier,
      clearWeddingTierPreset: clearWeddingTierPreset,
    };
  }
})();
