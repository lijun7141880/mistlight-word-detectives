export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

let toastTimer = 0;

export function toast(message: string, kind: 'ok' | 'err' | 'info' = 'info') {
  const host = document.getElementById('toast');
  if (!host) return;
  const item = document.createElement('div');
  item.className = `toast-item ${kind === 'ok' ? 'ok' : kind === 'err' ? 'err' : ''}`;
  item.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.2L20 10l-5.8 1.8L12 18l-2.2-6.2L4 10l5.8-1.8Z" fill="currentColor"/></svg><span>${esc(message)}</span>`;
  host.innerHTML = '';
  host.appendChild(item);
  host.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => host.classList.remove('show'), 2800);
}

type SheetHandle = {
  close: () => void;
};

const stack: Array<() => void> = [];

export function openSheet(
  el: HTMLElement,
  opts: { onClose?: () => void; closeOnBackdrop?: boolean } = {},
): SheetHandle {
  const layer = document.getElementById('layer');
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  backdrop.appendChild(el);
  layer?.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    backdrop.remove();
    const index = stack.indexOf(close);
    if (index >= 0) stack.splice(index, 1);
    if (!document.querySelector('.sheet-backdrop')) document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    opts.onClose?.();
  };
  const onKey = (event: KeyboardEvent) => {
    if (stack[stack.length - 1] !== close) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };
  stack.push(close);
  document.addEventListener('keydown', onKey);
  if (opts.closeOnBackdrop !== false) {
    backdrop.addEventListener('pointerdown', (event) => {
      if (event.target === backdrop) close();
    });
  }
  window.setTimeout(() => {
    el.setAttribute('tabindex', '-1');
    el.style.outline = 'none';
    el.focus({ preventScroll: true });
  }, 30);
  return { close };
}
