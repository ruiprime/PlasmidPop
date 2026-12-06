import type { KeyboardEvent } from 'react';

/** Keyboard navigation shared by the document menus and the file browser's menu bar. */
export function navigateApplicationMenu(event: KeyboardEvent<HTMLDivElement>): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return;
  const target = event.target;
  const bar = event.currentTarget;
  if (
    !(target instanceof HTMLElement) ||
    !bar.contains(target) ||
    target.closest('[role="dialog"], [role="alertdialog"]')
  )
    return;

  const menu = target.closest('.menu');
  if (event.key === 'Escape') {
    menu?.querySelector<HTMLButtonElement>('.toolbar__command[aria-expanded="true"]')?.focus();
    return;
  }
  // Text fields and selects in Format keep their own arrow-key behavior.
  if (!(target instanceof HTMLButtonElement)) return;
  const triggers = Array.from(bar.querySelectorAll<HTMLButtonElement>('.toolbar__command:enabled'));
  const trigger = target.matches('.toolbar__command')
    ? target
    : menu?.querySelector<HTMLButtonElement>('.toolbar__command');
  if (!trigger || !triggers.includes(trigger)) return;
  const opened = trigger.getAttribute('aria-expanded') === 'true';
  const items = () =>
    Array.from(
      menu?.querySelector('.menu__list')?.querySelectorAll<HTMLButtonElement>('button:enabled') ??
        [],
    );

  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowRight': {
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? 1 : -1;
      const next = triggers[(triggers.indexOf(trigger) + triggers.length + step) % triggers.length];
      next?.focus();
      if (opened && next?.getAttribute('aria-haspopup') === 'menu') next.click();
      break;
    }
    case 'ArrowUp':
    case 'ArrowDown': {
      if (trigger.getAttribute('aria-haspopup') !== 'menu') return;
      event.preventDefault();
      const down = event.key === 'ArrowDown';
      if (target === trigger) {
        if (!opened) trigger.click();
        requestAnimationFrame(() => {
          if (document.activeElement === trigger)
            items()
              .at(down ? 0 : -1)
              ?.focus();
        });
      } else {
        const choices = items();
        const index = choices.indexOf(target);
        if (index >= 0)
          choices[(index + choices.length + (down ? 1 : -1)) % choices.length]?.focus();
      }
      break;
    }
  }
}
