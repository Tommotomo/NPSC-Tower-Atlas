import {sceneIcons} from './scene/icons.mjs';

const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

export function icon(name) {
  const svg = Object.hasOwn(sceneIcons, name) ? sceneIcons[name] : '';
  return `<span class="icon scene-icon" aria-hidden="true">${svg}</span>`;
}

// The static renderer follows components/scene-tabs.tsx. Actions are dispatched
// by the game's delegate so both the exploration and lookup maps share one UI.
export function renderTabs({id, label, items, value, action, className = ''}) {
  const tabs = items.map(([key, text]) => {
    const prefix = escapeHTML(id);
    const name = escapeHTML(key);
    const active = key === value;
    return `<button type="button" role="tab" id="${prefix}-tab-${name}" aria-controls="${prefix}-panel-${name}" aria-selected="${active}" tabindex="${active ? 0 : -1}" data-act="${escapeHTML(action)}" data-id="${name}">${escapeHTML(text)}</button>`;
  }).join('');
  return `<div class="scene-tabs ${escapeHTML(className)}" role="tablist" aria-label="${escapeHTML(label)}">${tabs}</div>`;
}

// Register this handler once on the game shell or document, including dialogs.
export function tabsKeydown(event) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const tab = event.target.closest?.('[role="tab"]');
  const list = tab?.parentElement;
  if (!list?.matches('.scene-tabs[role="tablist"]')) return;
  const buttons = [...list.querySelectorAll(':scope > [role="tab"]')];
  const current = buttons.indexOf(tab);
  if (current === -1) return;
  let next;
  if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = buttons.length - 1;
  else next = (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  event.preventDefault();
  event.stopPropagation();
  const destination = buttons[next];
  destination.focus({preventScroll: true});
  destination.click();
  // A delegated change can replace the entire tablist synchronously.
  if (!destination.isConnected) document.getElementById(destination.id)?.focus({preventScroll: true});
}
