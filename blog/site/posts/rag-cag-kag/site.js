(() => {
  const tr = document.documentElement.lang === 'tr';
  const theme = document.querySelector('[data-theme-toggle]');
  const updateThemeLabel = () => {
    const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
    theme.textContent = dark ? '☀' : '☾';
    theme.setAttribute('aria-label', tr ? (dark ? 'Açık tema' : 'Koyu tema') : (dark ? 'Light theme' : 'Dark theme'));
  };
  theme.addEventListener('click', () => {
    const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('los-theme', next); } catch (_) {}
    updateThemeLabel();
  });
  // Normalize the system preference so colorScheme is a single effective value.
  if (!['light', 'dark'].includes(document.documentElement.dataset.theme)) {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  updateThemeLabel();

  const toc = document.querySelector('[data-toc]');
  document.querySelectorAll('.prose h2').forEach((heading, index) => {
    heading.id ||= `section-${index + 1}`;
    const link = document.createElement('a');
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent;
    const item = document.createElement('li');
    item.append(link);
    toc.append(item);
  });
  document.querySelectorAll('.code').forEach(block => {
    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    const label = document.createElement('span');
    label.textContent = block.dataset.lang || '';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = tr ? 'Kopyala' : 'Copy';
    button.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(block.querySelector('code').textContent);
        button.textContent = tr ? 'Kopyalandı' : 'Copied';
      } catch (_) {
        button.textContent = tr ? 'Kopyalanamadı' : 'Copy failed';
      }
      setTimeout(() => { button.textContent = tr ? 'Kopyala' : 'Copy'; }, 2000);
    });
    toolbar.append(label, button);
    block.prepend(toolbar);
  });
  const updateProgress = () => {
    const height = document.documentElement.scrollHeight - innerHeight;
    const progress = height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 1;
    document.querySelector('[data-progress]').style.width = `${progress * 100}%`;
    const minutes = Math.ceil(Number(document.querySelector('.prose').dataset.minutes) * (1 - progress));
    document.querySelector('[data-left]').textContent = tr ? `${minutes} dk kaldı` : `${minutes} min left`;
  };
  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();
})();
