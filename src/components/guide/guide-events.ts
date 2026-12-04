'use client';
/** Opens the interactive guide from anywhere (shell button, help links, keyboard shortcut). */
export const GUIDE_EVENT = 'rcc:open-guide';
export function openGuide(topic?: string) {
  window.dispatchEvent(new CustomEvent(GUIDE_EVENT, {detail: {topic}}));
}
