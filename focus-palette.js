const preview = document.querySelector('[data-palette-preview]');

if (preview) {
  const image = preview.querySelector('img');
  const caption = preview.querySelector('figcaption');
  let request = 0;
  let selected;

  for (const link of document.querySelectorAll('.palette a')) {
    const button = document.createElement('button');
    const active = link.href === image.src;
    button.type = 'button';
    button.replaceChildren(...link.childNodes);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-controls', preview.id);
    link.replaceWith(button);
    if (active) selected = button;

    button.addEventListener('click', async () => {
      const current = ++request;
      if (button === selected) {
        caption.textContent = link.dataset.caption;
        return;
      }

      const next = new Image();
      next.src = link.href;

      try {
        await next.decode();
      } catch {
        if (current === request) caption.textContent = preview.dataset.error;
        return;
      }

      if (current !== request) return;
      image.src = next.src;
      image.alt = link.dataset.alt;
      caption.textContent = link.dataset.caption;
      selected?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      selected = button;
    });
  }
}
