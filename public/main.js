(() => {
  const announce = (message) => {
    const target = document.getElementById('announcement');
    if (target) target.textContent = message;
  };

  const tools = document.querySelector('[data-filter-tools]');
  if (tools) {
    const rows = Array.from(document.querySelectorAll('[data-post]'));
    const tabs = Array.from(document.querySelectorAll('[data-filter]'));
    const search = document.getElementById('post-search');
    const results = document.getElementById('result-count');
    const empty = document.getElementById('empty-state');
    const params = new URLSearchParams(location.search);
    const defaultCategory = tools.dataset.defaultCategory || '全部';
    const allowedCategories = ['全部', '技术', '随笔'];
    let category = allowedCategories.includes(params.get('category')) ? params.get('category') : defaultCategory;
    search.value = params.get('q') || '';
    tools.hidden = false;

    function update(syncUrl = true) {
      const term = search.value.trim().toLocaleLowerCase();
      let count = 0;
      rows.forEach((row) => {
        const match = (category === '全部' || row.dataset.category === category) && (!term || row.dataset.search.includes(term));
        row.hidden = !match;
        if (match) count++;
      });
      tabs.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
      results.textContent = `${count} 篇文章`;
      empty.hidden = count > 0;
      if (syncUrl) {
        const next = new URL(location.href);
        category === defaultCategory ? next.searchParams.delete('category') : next.searchParams.set('category', category);
        term ? next.searchParams.set('q', search.value.trim()) : next.searchParams.delete('q');
        history.replaceState(null, '', next);
      }
    }
    tabs.forEach((button) => button.addEventListener('click', () => { category = button.dataset.filter; update(); }));
    search.addEventListener('input', () => update());
    document.getElementById('reset-search').addEventListener('click', () => { category = defaultCategory; search.value = ''; update(); search.focus(); });
    window.addEventListener('popstate', () => {
      const latest = new URLSearchParams(location.search);
      category = allowedCategories.includes(latest.get('category')) ? latest.get('category') : defaultCategory;
      search.value = latest.get('q') || '';
      update(false);
    });
    update(false);
  }

  document.querySelectorAll('[data-copy-code]').forEach((button) => {
    button.addEventListener('click', async () => {
      const code = button.closest('.code-block').querySelector('code').textContent;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(code);
        button.textContent = '已复制 ✓';
        announce('代码已复制');
        setTimeout(() => { button.textContent = '复制代码'; }, 2000);
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(button.closest('.code-block').querySelector('code'));
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = '代码已选中';
        announce('已选中代码，请使用系统复制快捷键');
      }
    });
  });
  document.querySelectorAll('[data-print]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => window.print());
  });
})();
