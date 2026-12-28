import {
  CLIENT_EVENT_CATALOG,
  formatInvestment,
  formatRelativeTime,
  formatUpdatedStamp,
  interpolate,
  resolveDrawerGroups,
  resolveSpecGroups,
  retainerLines,
  statusLabels,
} from './catalog.js';
import {
  clearChildren,
  cloneTemplate,
  fillEventName,
  setHidden,
  setText,
} from './dom.js';

function appendGroup(container, template, groupTemplate, itemTemplate, group) {
  const groupEl = cloneTemplate(groupTemplate);
  if (!groupEl) return;
  const heading = groupEl.querySelector('[data-ce-group-heading]');
  const list = groupEl.querySelector('[data-ce-group-list]');
  setText(heading, group.heading);
  group.items.forEach((item) => {
    const li = cloneTemplate(itemTemplate);
    if (!li) return;
    setText(li, item);
    list.appendChild(li);
  });
  container.appendChild(groupEl);
}

export function renderEvent(root, payload) {
  const event = payload.event;
  const labels = statusLabels(event.status);
  const catalog = CLIENT_EVENT_CATALOG;
  const specResult = resolveSpecGroups(event.spec_config);
  const drawerGroups = resolveDrawerGroups(event.spec_config);

  setText(root.querySelector('[data-ce-eyebrow]'), labels.eyebrow);
  const updated = formatUpdatedStamp(event.updated_at);
  const updatedEl = root.querySelector('[data-ce-updated]');
  setText(updatedEl, updated);
  setHidden(updatedEl, !updated);

  fillEventName(root.querySelector('[data-ce-event-name]'), event.event_name);
  const subtitleEl = root.querySelector('[data-ce-subtitle]');
  setText(subtitleEl, event.event_subtitle || '');
  setHidden(subtitleEl, !event.event_subtitle);

  setText(root.querySelector('[data-ce-date]'), event.event_date_display || '');
  setText(root.querySelector('[data-ce-venue]'), event.venue_display || '');
  setText(
    root.querySelector('[data-ce-guests]'),
    event.guest_count_display || '',
  );
  setText(
    root.querySelector('[data-ce-coverage]'),
    event.coverage_display || '',
  );

  const vision = root.querySelector('[data-ce-vision]');
  const visionText = (event.vision_summary || '').trim();
  const vibes = Array.isArray(event.vibe_tags)
    ? event.vibe_tags.filter(Boolean)
    : [];
  setHidden(vision, !visionText && vibes.length === 0);
  setText(root.querySelector('[data-ce-vision-copy]'), visionText);
  setHidden(root.querySelector('[data-ce-vision-copy]'), !visionText);
  const pills = root.querySelector('[data-ce-pills]');
  clearChildren(pills);
  const pillTemplate = root.querySelector('[data-ce-pill-template]');
  vibes.forEach((tag) => {
    const pill = cloneTemplate(pillTemplate);
    if (!pill) return;
    setText(pill, tag);
    pills.appendChild(pill);
  });
  setHidden(pills, vibes.length === 0);

  setText(root.querySelector('[data-ce-spec-heading]'), labels.spec_heading);
  const specGroups = root.querySelector('[data-ce-spec-groups]');
  clearChildren(specGroups);
  specResult.groups.forEach((group) => {
    appendGroup(
      specGroups,
      null,
      root.querySelector('[data-ce-spec-group-template]'),
      root.querySelector('[data-ce-spec-item-template]'),
      group,
    );
  });
  const customNote = root.querySelector('[data-ce-custom-note]');
  setText(customNote, specResult.customNote || '');
  setHidden(customNote, !specResult.customNote);

  const drawerList = root.querySelector('[data-ce-drawer-groups]');
  clearChildren(drawerList);
  drawerGroups.forEach((group) => {
    appendGroup(
      drawerList,
      null,
      root.querySelector('[data-ce-drawer-group-template]'),
      root.querySelector('[data-ce-drawer-item-template]'),
      group,
    );
  });
  setText(
    root.querySelector('[data-ce-drawer-toggle-label]'),
    catalog.drawer.trigger_closed,
  );

  setText(
    root.querySelector('[data-ce-investment]'),
    formatInvestment(event.total_investment),
  );
  const retainer = root.querySelector('[data-ce-retainer]');
  clearChildren(retainer);
  retainerLines(event.retainer_note).forEach((line, index, lines) => {
    retainer.appendChild(document.createTextNode(line));
    if (index < lines.length - 1) {
      retainer.appendChild(document.createElement('br'));
    }
  });

  const confirmed = ['confirmed', 'booked', 'completed'].includes(event.status);
  const booked = event.status === 'booked' || event.status === 'completed';
  setHidden(retainer, booked);
  setHidden(root.querySelector('[data-ce-primary]'), confirmed);
  setText(root.querySelector('[data-ce-primary]'), catalog.ui.primary_cta);

  const banner = root.querySelector('[data-ce-confirmed]');
  setHidden(banner, !confirmed);
  const bannerCopy =
    event.status === 'booked' || event.status === 'completed'
      ? catalog.ui.reserved_banner
      : catalog.ui.confirmed_banner;
  setText(
    root.querySelector('[data-ce-confirmed-copy]'),
    interpolate(bannerCopy, {
      event_date_display: event.event_date_display || '',
    }),
  );

  const secondary = root.querySelector('[data-ce-secondary]');
  setHidden(secondary, !labels.secondary_cta);
  setText(secondary, labels.secondary_cta || '');
  const note = root.querySelector('[data-ce-note]');
  setHidden(note, true);
  const textarea = root.querySelector('[data-ce-note-input]');
  if (textarea) textarea.placeholder = labels.note_placeholder || '';
  setText(root.querySelector('[data-ce-note-submit]'), catalog.ui.note_submit);
  setHidden(root.querySelector('[data-ce-note-sent]'), true);

  setHidden(root.querySelector('[data-ce-phase2]'), !booked);

  const preview = root.querySelector('[data-ce-preview]');
  if (payload.preview) {
    setHidden(preview, false);
    setText(
      preview,
      interpolate(catalog.ui.preview_bar, {
        views: payload.preview.views ?? 0,
        unique: payload.preview.unique ?? 0,
        relative_time: formatRelativeTime(payload.preview.last_viewed_at),
      }),
    );
  } else {
    setHidden(preview, true);
    setText(preview, '');
  }

  if (event.event_name) {
    document.title = `${event.event_name} · DJ Misha`;
  }

  setHidden(root.querySelector('[data-ce-pass]'), false);
  setHidden(root.querySelector('[data-ce-missing]'), true);
}

export function showMissing(root) {
  setHidden(root.querySelector('[data-ce-pass]'), true);
  setHidden(root.querySelector('[data-ce-preview]'), true);
  setHidden(root.querySelector('[data-ce-missing]'), false);
}
