import { useEffect } from 'react';

const isTyping = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * `/` jumps to the composer from anywhere on the page; `Esc` closes the side
 * panel — unless a menu or popover is open, which Esc should close first.
 */
export function useCopilotShortcuts({ onFocusComposer, onEscape }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      const commandK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (commandK || (event.key === '/' && !event.metaKey && !event.ctrlKey && !isTyping(event.target))) {
        event.preventDefault();
        onFocusComposer();
      } else if (event.key === 'Escape' && !document.querySelector('[data-radix-popper-content-wrapper]')) {
        onEscape();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onFocusComposer, onEscape]);
}
