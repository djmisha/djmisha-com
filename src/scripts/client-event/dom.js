export function setText(el, value) {
  if (!el) return;
  el.textContent = value == null ? '' : String(value);
}

export function setHidden(el, hidden) {
  if (!el) return;
  el.hidden = Boolean(hidden);
}

export function clearChildren(el) {
  if (!el) return;
  el.replaceChildren();
}

export function cloneTemplate(template) {
  if (!template || !template.content || !template.content.firstElementChild) {
    return null;
  }
  return template.content.firstElementChild.cloneNode(true);
}

export function fillEventName(el, name) {
  if (!el) return;
  el.replaceChildren();
  const text = name == null ? '' : String(name);
  if (!text.includes('&')) {
    el.textContent = text;
    return;
  }
  const parts = text.split('&');
  parts.forEach((part, index) => {
    if (index > 0) {
      const amp = document.createElement('span');
      amp.className = 'ce-amp';
      amp.textContent = '&';
      el.appendChild(amp);
    }
    if (part) el.appendChild(document.createTextNode(part));
  });
}

export function slugFromPath(pathname) {
  const match = String(pathname || '').match(
    /^\/client\/event\/([a-z0-9-]+)\/?$/i,
  );
  if (!match) return '';
  const slug = match[1].toLowerCase();
  if (slug === 'index.html' || slug === 'index') return '';
  return slug;
}

export function publicEventUrl(slug, origin = window.location.origin) {
  return `${origin}/client/event/${slug}`;
}
