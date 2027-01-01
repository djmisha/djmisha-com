(function () {
  const STORAGE_KEY = 'pf-state-v6';
  const ALLOWED_TIERS = ['essentials', 'signature', 'luxury'];
  const SLUG_MAX = 40;
  const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const SIGNATURE_WELCOME_LEAD =
    'A few details about your day, so I can bring ideas for your music to our creative call.';
  const ESSENTIALS_WELCOME_LEAD =
    'A few details about your day, so I can put together ideas for your music.';

  const state = {
    currentStep: 0,
    name: '',
    tier: '',
    slug: '',
    data: {},
    valid: false,
  };

  const form = document.getElementById('pf-form');
  const access = document.getElementById('pf-access');
  const success = document.getElementById('pf-success');
  const stepLabel = document.getElementById('pf-step-label');
  const progressFill = document.getElementById('pf-progress-fill');
  const backBtn = document.getElementById('pf-back');
  const nextBtn = document.getElementById('pf-next');
  const submitBtn = document.getElementById('pf-submit');
  const welcomeName = document.getElementById('pf-welcome-name');
  const welcomeLead = document.getElementById('pf-welcome-lead');
  const successName = document.getElementById('pf-success-name');
  const successCopy = document.getElementById('pf-success-copy');
  const callHeading = document.getElementById('pf-call-heading');
  const essentialsHeading = document.getElementById('pf-essentials-heading');
  const callNotesLabel = document.getElementById('pf-call-notes-label');

  function safeTrim(value) {
    return (value || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
  }

  function normalizeName(raw) {
    const cleaned = safeTrim(String(raw || '')).replace(/\s+/g, ' ');
    return cleaned.length > 100 ? cleaned.slice(0, 100) : cleaned;
  }

  function firstNameFrom(name) {
    const cleaned = normalizeName(name);
    if (!cleaned) return '';
    const beforeAmp = cleaned.split('&')[0].trim();
    return beforeAmp.split(/\s+/)[0] || '';
  }

  function normalizeTier(raw) {
    const cleaned = safeTrim(String(raw || '')).toLowerCase();
    return ALLOWED_TIERS.includes(cleaned) ? cleaned : '';
  }

  function normalizeSlug(raw) {
    const cleaned = safeTrim(String(raw || '')).toLowerCase();
    if (!cleaned || cleaned.length > SLUG_MAX) return '';
    return SLUG_PATTERN.test(cleaned) ? cleaned : '';
  }

  function slugFromPath(pathname) {
    const match = String(pathname || '').match(
      /^\/wedding-planning\/([^/]+)\/?$/,
    );
    return match ? normalizeSlug(match[1]) : '';
  }

  function isEssentials() {
    return state.tier === 'essentials';
  }

  function applyHiddenFields() {
    const hiddenName = form.querySelector('[name="name"]');
    const hiddenWebsite = form.querySelector('[name="website"]');
    const hiddenTier = form.querySelector('[name="tier"]');
    const hiddenSlug = form.querySelector('[name="slug"]');
    if (hiddenName) hiddenName.value = state.name;
    if (hiddenWebsite) hiddenWebsite.value = '';
    if (hiddenTier) hiddenTier.value = state.tier;
    if (hiddenSlug) hiddenSlug.value = state.slug;
  }

  async function lookupSlug(slug) {
    try {
      const response = await fetch(
        `/php/wedding-planning-lookup.php?slug=${encodeURIComponent(slug)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        },
      );
      const result = await response.json().catch(() => ({}));
      return {
        name: normalizeName(result.name),
        tier: normalizeTier(result.tier),
      };
    } catch (error) {
      return { name: '', tier: '' };
    }
  }

  async function getInitialState() {
    const pathSlug = slugFromPath(window.location.pathname);

    if (pathSlug) {
      const lookedUp = await lookupSlug(pathSlug);
      if (lookedUp.name) {
        state.name = lookedUp.name;
        state.tier = lookedUp.tier;
        state.slug = pathSlug;
        window.history.replaceState({}, '', '/wedding-planning/');
        return true;
      }

      showAccessMessage();
      return false;
    }

    const saved = readSavedState();
    if (saved && saved.name) {
      state.name = saved.name;
      state.tier = normalizeTier(saved.tier);
      state.slug = normalizeSlug(saved.slug);
      return true;
    }

    showAccessMessage();
    return false;
  }

  function showAccessMessage() {
    form.hidden = true;
    access.hidden = false;
    document.querySelector('.pf-shell').classList.add('pf-shell--blocked');
  }

  function readSavedState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === 'string' && parsed.name) {
        delete parsed.email;
        if (parsed.data && typeof parsed.data === 'object') {
          delete parsed.data.email;
        }
        return parsed;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  function saveState() {
    try {
      const payload = {
        name: state.name,
        tier: state.tier,
        slug: state.slug,
        currentStep: state.currentStep,
        data: state.data,
        savedAt: Date.now(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      // Ignore blocked storage.
    }
  }

  function clearSavedState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Ignore.
    }
  }

  function updateProgress() {
    const maxSteps = getMaxSteps();
    const ratio =
      state.currentStep === 0 ? 0 : (state.currentStep / maxSteps) * 100;
    progressFill.style.width = `${ratio}%`;
    stepLabel.textContent =
      state.currentStep === 0
        ? `Step 1 of ${maxSteps}`
        : `Step ${state.currentStep} of ${maxSteps}`;
    backBtn.hidden = state.currentStep <= 0;
    nextBtn.hidden = state.currentStep >= maxSteps;
    nextBtn.textContent = state.currentStep === 0 ? 'Begin' : 'Continue';
    submitBtn.hidden = state.currentStep < maxSteps;
  }

  function getMaxSteps() {
    return Array.from(document.querySelectorAll('.pf-step')).filter(
      (step) => Number(step.dataset.step) > 0,
    ).length;
  }

  function applyWelcomeText() {
    const firstName = firstNameFrom(state.name);
    welcomeName.textContent = firstName ? `Welcome, ${firstName}.` : 'Welcome.';
    successName.textContent = firstName
      ? `Thank you, ${firstName}.`
      : 'Thank you.';
    if (welcomeLead) {
      welcomeLead.textContent = isEssentials()
        ? ESSENTIALS_WELCOME_LEAD
        : SIGNATURE_WELCOME_LEAD;
    }
  }

  function applyTierUi() {
    const essentials = isEssentials();
    const callCopy = form.querySelector('[data-call-copy]');
    const callPicker = form.querySelector('[data-call-picker]');
    if (callCopy) callCopy.hidden = essentials;
    if (callPicker) callPicker.hidden = essentials;
    if (essentialsHeading) essentialsHeading.hidden = !essentials;
    if (callHeading) callHeading.hidden = essentials;
    if (callNotesLabel) callNotesLabel.hidden = essentials;
    form.querySelectorAll('input[name="meeting_day"]').forEach((input) => {
      input.disabled = essentials;
      if (essentials) input.checked = false;
    });
    applyWelcomeText();
  }

  function goToStep(step) {
    state.currentStep = Math.max(0, Math.min(getMaxSteps(), step));
    const stepEls = Array.from(document.querySelectorAll('.pf-step'));
    stepEls.forEach((el) => {
      el.hidden = el.dataset.step !== String(state.currentStep);
    });

    if (state.currentStep === 0) {
      form.hidden = false;
      access.hidden = true;
      success.hidden = true;
    }

    updateProgress();
    saveState();
    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });

    const firstFocusable = document.querySelector(
      `.pf-step:not([hidden]) input:not([disabled]), .pf-step:not([hidden]) textarea, .pf-step:not([hidden]) button`,
    );
    if (firstFocusable) {
      firstFocusable.focus({ preventScroll: true });
    }
  }

  function showError(field, message) {
    const errorNode = document.querySelector(`[data-error-for="${field}"]`);
    if (errorNode) {
      errorNode.textContent = message;
    }
  }

  function clearErrors() {
    document.querySelectorAll('.pf-error').forEach((node) => {
      node.textContent = '';
    });
  }

  function syncFormDataFromInputs() {
    const allInputs = form.querySelectorAll('input, textarea');
    allInputs.forEach((input) => {
      const rawName = input.name;
      if (!rawName) return;

      if (input.type === 'checkbox') {
        const values = state.data[rawName] || [];
        if (input.checked) {
          if (!values.includes(input.value)) {
            state.data[rawName] = [...values, input.value];
          }
        } else {
          state.data[rawName] = (values || []).filter(
            (value) => value !== input.value,
          );
        }
        return;
      }

      if (input.type === 'radio') {
        if (input.checked) {
          state.data[rawName] = input.value;
        }
        return;
      }

      if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') {
        state.data[rawName] = safeTrim(input.value);
      }
    });
  }

  function restoreInputsFromState() {
    const data = state.data || {};
    Object.keys(data).forEach((fieldName) => {
      const value = data[fieldName];
      const fieldSet = form.querySelectorAll(`[name="${fieldName}"]`);

      if (fieldSet.length === 0) return;

      if (Array.isArray(value)) {
        fieldSet.forEach((input) => {
          input.checked = value.includes(input.value);
        });
        return;
      }

      fieldSet.forEach((input) => {
        if (input.type === 'radio') {
          input.checked = input.value === value;
        }
        if (
          input.tagName === 'TEXTAREA' ||
          input.type === 'text' ||
          input.type === 'tel' ||
          input.type === 'hidden'
        ) {
          input.value = value || '';
        }
      });
    });
  }

  function handleExclusiveSelection(input) {
    const groupName = input.name;
    const sameGroup = form.querySelectorAll(`[name="${groupName}"]`);

    if (input.checked) {
      sameGroup.forEach((member) => {
        if (
          member !== input &&
          (input.dataset.exclusive || member.dataset.exclusive)
        ) {
          member.checked = false;
        }
      });
    }
  }

  function toggleSubFields() {
    const otherToggles = form.querySelectorAll('[data-other-toggle]');
    otherToggles.forEach((input) => {
      const target = document.getElementById(
        `${input.dataset.otherToggle}_wrap`,
      );
      if (!target) return;

      const isButton = input instanceof HTMLButtonElement;
      const enabledField = isButton
        ? form.querySelector(`[name="${input.dataset.otherToggle}_enabled"]`)
        : null;
      const shouldShow = isButton
        ? enabledField.value === 'yes'
        : input.checked;
      target.hidden = !shouldShow;

      if (isButton) {
        input.setAttribute('aria-expanded', String(shouldShow));
      }
    });
  }

  function formatTimelineTime(value) {
    const [hours, minutes] = value.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours % 12 || 12;
    return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`;
  }

  function updateTimelineSections() {
    const selectedParts = new Set(
      Array.from(
        form.querySelectorAll('input[name="parts_of_day[]"]:checked'),
        (input) => input.value,
      ),
    );
    const sectionVisibility = {
      ceremony: selectedParts.has('ceremony'),
      cocktail_hour: selectedParts.has('cocktail_hour'),
      reception_dinner: selectedParts.has('reception'),
      dance_party: selectedParts.has('reception'),
      afterparty: selectedParts.has('afterparty'),
    };

    Object.entries(sectionVisibility).forEach(([section, visible]) => {
      const element = form.querySelector(
        `[data-timeline-section="${section}"]`,
      );
      if (element) element.hidden = !visible;
    });

    form.querySelectorAll('[data-time-display]').forEach((display) => {
      const input = document.getElementById(display.dataset.timeDisplay);
      if (input && /^\d{2}:\d{2}$/.test(input.value)) {
        display.textContent = formatTimelineTime(input.value);
      }
    });
  }

  function adjustTimelineTime(button) {
    const input = document.getElementById(button.dataset.timeField);
    if (!input) return;
    const touchedField = input.name.replace(/_(start|end)$/, '_touched');
    const touchedInput = form.querySelector(`[name="${touchedField}"]`);
    if (touchedInput) touchedInput.value = 'true';
    const [hours, minutes] = input.value.split(':').map(Number);
    const currentMinutes = hours * 60 + minutes;
    const direction = Number(button.dataset.direction);
    const updatedMinutes =
      (currentMinutes + direction * 30 + 24 * 60) % (24 * 60);
    const updatedHours = Math.floor(updatedMinutes / 60);
    const updatedRemainder = updatedMinutes % 60;
    input.value = `${String(updatedHours).padStart(2, '0')}:${String(updatedRemainder).padStart(2, '0')}`;

    if (input.name.endsWith('_end')) {
      const timelineSections = [
        'ceremony',
        'cocktail_hour',
        'reception_dinner',
        'dance_party',
        'afterparty',
      ];
      const currentSection = input.name
        .replace(/^timeline_/, '')
        .replace(/_end$/, '');
      const currentIndex = timelineSections.indexOf(currentSection);
      const nextSection = timelineSections
        .slice(currentIndex + 1)
        .find(
          (section) =>
            !form.querySelector(`[data-timeline-section="${section}"]`).hidden,
        );
      if (nextSection) {
        const nextStart = form.querySelector(
          `[name="timeline_${nextSection}_start"]`,
        );
        if (nextStart) nextStart.value = input.value;
      }
    }

    updateTimelineSections();
    syncFormDataFromInputs();
    saveState();
  }

  function validateCurrentStep() {
    clearErrors();
    const step = state.currentStep;
    const activeStep = document.querySelector(`.pf-step[data-step="${step}"]`);
    const overLimitField = Array.from(
      activeStep?.querySelectorAll('input[maxlength], textarea[maxlength]') ||
        [],
    ).find(
      (field) =>
        !field.closest('[hidden]') &&
        [...field.value].length > Number(field.maxLength),
    );
    if (overLimitField) {
      const fieldName = overLimitField.name.replace(/\[\]$/, '');
      showError(
        fieldName,
        `Please keep this answer to ${overLimitField.maxLength} characters or fewer.`,
      );
      return false;
    }

    if (activeStep?.querySelector('input[name="parts_of_day[]"]')) {
      const selectedParts = form.querySelectorAll(
        'input[name="parts_of_day[]"]:checked',
      );
      if (selectedParts.length < 1) {
        showError(
          'parts_of_day',
          'Please select at least one part of your day.',
        );
        return false;
      }
    }

    if (activeStep?.querySelector('[name="timeline_ceremony_start"]')) {
      const selectedParts = new Set(
        Array.from(
          form.querySelectorAll('input[name="parts_of_day[]"]:checked'),
          (input) => input.value,
        ),
      );
      const timelineSections = {
        ceremony: selectedParts.has('ceremony'),
        cocktail_hour: selectedParts.has('cocktail_hour'),
        reception_dinner: selectedParts.has('reception'),
        dance_party: selectedParts.has('reception'),
        afterparty: selectedParts.has('afterparty'),
      };

      for (const [section, visible] of Object.entries(timelineSections)) {
        if (!visible) continue;

        const start = form.querySelector(
          `[name="timeline_${section}_start"]`,
        ).value;
        const end = form.querySelector(
          `[name="timeline_${section}_end"]`,
        ).value;
        if (start === '' && end === '') continue;
        if (
          !/^(?:[01]\d|2[0-3]):(?:00|30)$/.test(start) ||
          !/^(?:[01]\d|2[0-3]):(?:00|30)$/.test(end)
        ) {
          showError(
            'timeline',
            'Please choose valid timeline times in 30-minute increments.',
          );
          return false;
        }
      }

      return true;
    }

    if (activeStep?.querySelector('input[name="key_moments[]"]')) {
      const selected = form.querySelectorAll(
        'input[name="key_moments[]"]:checked',
      );
      if (selected.length < 1) {
        showError('key_moments', 'Please choose at least one key moment.');
        return false;
      }
      if (
        selected.length > 1 &&
        form.querySelector(
          'input[name="key_moments[]"][value="not_sure_yet"]:checked',
        )
      ) {
        showError(
          'key_moments',
          'Please choose either specific key moments or not sure yet.',
        );
        return false;
      }

      const otherEnabled =
        form.querySelector('[name="key_moments_other_enabled"]').value ===
        'yes';
      const otherValue = safeTrim(
        form.querySelector('[name="key_moments_other"]').value,
      );
      if (otherEnabled && otherValue.length > 1000) {
        showError(
          'key_moments_other',
          'Please keep your additional key moment notes to 1,000 characters or fewer.',
        );
        return false;
      }
    }

    if (activeStep?.querySelector('input[name="mc_style"]')) {
      const selected = form.querySelector('input[name="mc_style"]:checked');
      if (!selected) {
        showError('mc_style', 'Please pick the MC style that fits your day.');
        return false;
      }
    }

    if (activeStep?.querySelector('input[name="coordinator"]')) {
      const selected = form.querySelector('input[name="coordinator"]:checked');
      if (!selected) {
        showError(
          'coordinator',
          'Please tell me whether you have a planner or coordinator.',
        );
        return false;
      }
    }

    if (activeStep?.querySelector('input[name="dancers[]"]')) {
      const selected = form.querySelectorAll('input[name="dancers[]"]:checked');
      if (selected.length < 1) {
        showError('dancers', 'Please select at least one group of guests.');
        return false;
      }
    }

    if (activeStep?.hasAttribute('data-call-step') && !isEssentials()) {
      const selected = form.querySelector(
        'input[name="meeting_day"]:checked:not([disabled])',
      );
      if (!selected) {
        showError('meeting_day', 'Please select a weekday or skip for now.');
        return false;
      }
    }

    return true;
  }

  function collectFormState() {
    clearErrors();
    syncFormDataFromInputs();
    state.data = {
      ...state.data,
      name: state.name,
      website: '',
      tier: state.tier,
      slug: state.slug,
    };
    applyHiddenFields();
    saveState();
    return state.data;
  }

  function selectedMeetingDay() {
    if (isEssentials()) return '';
    return (
      form.querySelector('input[name="meeting_day"]:checked')?.value ||
      state.data.meeting_day ||
      ''
    );
  }

  async function submitForm() {
    if (!validateCurrentStep()) return;
    collectFormState();

    const payload = new FormData(form);
    payload.set('name', state.name);
    payload.set('website', '');
    payload.set('tier', state.tier);
    payload.set('slug', state.slug);
    if (isEssentials()) {
      payload.delete('meeting_day');
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    try {
      const response = await fetch(form.action, {
        method: form.method || 'POST',
        body: payload,
        headers: {
          Accept: 'application/json',
        },
        credentials: 'same-origin',
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        const errors = result.errors || {
          form: 'I could not send your answers. Please try again.',
        };
        const [firstField, message] = Object.entries(errors)[0] || [
          'form',
          'I could not send your answers. Please try again.',
        ];
        const errorNode = Array.from(
          document.querySelectorAll('.pf-error'),
        ).find((node) => node.dataset.errorFor === firstField);
        if (errorNode) {
          const stepNode = errorNode.closest('.pf-step');
          if (stepNode && stepNode.hidden) {
            goToStep(Number(stepNode.dataset.step));
          }
          errorNode.textContent = message;
        } else {
          window.alert(message);
        }
        return;
      }

      showSuccess();
    } catch (error) {
      window.alert(
        'I could not send your answers right now. Please try again in a moment.',
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send to Misha';
    }
  }

  function goNext() {
    if (!validateCurrentStep()) return;
    syncFormDataFromInputs();
    const nextStep = state.currentStep + 1;
    if (nextStep <= getMaxSteps()) {
      goToStep(nextStep);
    }
  }

  function bindEvents() {
    backBtn.addEventListener('click', () =>
      goToStep(Math.max(0, state.currentStep - 1)),
    );

    nextBtn.addEventListener('click', () => {
      goNext();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitForm();
    });

    form.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      if (event.target instanceof HTMLTextAreaElement) return;
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (state.currentStep >= getMaxSteps()) {
        submitForm();
      } else {
        goNext();
      }
    });

    document
      .querySelectorAll(
        'input[name="parts_of_day[]"], input[name="key_moments[]"], input[data-exclusive], input[data-other-toggle]',
      )
      .forEach((input) => {
        input.addEventListener('change', () => {
          handleExclusiveSelection(input);
          if (input.name === 'parts_of_day[]') {
            updateTimelineSections();
          }
        });
      });

    form.querySelectorAll('.pf-time-adjust').forEach((button) => {
      button.addEventListener('click', () => adjustTimelineTime(button));
    });

    document.querySelectorAll('[data-other-toggle]').forEach((toggle) => {
      if (toggle instanceof HTMLButtonElement) {
        toggle.addEventListener('click', () => {
          const enabledField = form.querySelector(
            `[name="${toggle.dataset.otherToggle}_enabled"]`,
          );
          const valueField = form.querySelector(
            `[name="${toggle.dataset.otherToggle}"]`,
          );
          enabledField.value = enabledField.value === 'yes' ? 'no' : 'yes';
          if (enabledField.value === 'no') valueField.value = '';
          toggleSubFields();
        });
      } else {
        toggle.addEventListener('change', toggleSubFields);
      }
    });
  }

  function showSuccess() {
    form.hidden = true;
    success.hidden = false;
    const meetingDay = selectedMeetingDay();
    if (isEssentials()) {
      successCopy.textContent =
        "I'll look through everything and text you with the details.";
    } else if (meetingDay && meetingDay !== 'skip_for_now') {
      successCopy.textContent =
        "I'll look through everything and text you to confirm our call.";
    } else {
      successCopy.textContent =
        "I'll look through everything and be in touch soon.";
    }
    clearSavedState();
  }

  async function initialize() {
    try {
      const pathSlug = slugFromPath(window.location.pathname);
      const ready = await getInitialState();
      if (!ready) return;

      applyHiddenFields();
      applyTierUi();
      bindEvents();
      const saved = readSavedState();
      const savedSlug = saved ? normalizeSlug(saved.slug) : '';
      const sameLink = pathSlug
        ? savedSlug === pathSlug
        : !savedSlug || savedSlug === state.slug;
      if (saved && saved.name === state.name && saved.currentStep && sameLink) {
        state.currentStep = Math.min(saved.currentStep, getMaxSteps());
        state.data = saved.data || {};
        restoreInputsFromState();
      } else {
        if (saved) clearSavedState();
        state.currentStep = 0;
      }
      applyHiddenFields();
      applyTierUi();
      updateTimelineSections();
      goToStep(state.currentStep);
      toggleSubFields();
    } finally {
      document.documentElement.setAttribute('data-pf-ready', '1');
    }
  }

  initialize();
})();
