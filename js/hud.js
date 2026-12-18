/* 探索面板的收起状态单独保存，不影响学习存档。 */
(() => {
  const key = 'wordbound-hud-v1';
  const mobile = matchMedia('(max-width:760px)').matches;
  const collapsed = { status:false, quest:mobile, map:mobile, tools:mobile };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const id of Object.keys(collapsed)) {
      if (typeof saved?.[id] === 'boolean') collapsed[id] = saved[id];
    }
  } catch {}

  function render(id) {
    const block = document.querySelector(`[data-hud="${id}"]`);
    const button = block.querySelector('[data-hud-toggle]');
    const label = button.querySelector('.hud-label').textContent;
    block.classList.toggle('is-collapsed', collapsed[id]);
    document.getElementById(`hud-${id}-content`).hidden = collapsed[id];
    button.setAttribute('aria-expanded', String(!collapsed[id]));
    button.setAttribute('aria-label', `${collapsed[id] ? '展开' : '收起'}${label}`);
    button.title = button.getAttribute('aria-label');
    document.getElementById('hud').classList.toggle(`${id}-collapsed`, collapsed[id]);
  }
  for (const id of Object.keys(collapsed)) render(id);
  document.querySelectorAll('[data-hud-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const id = button.dataset.hudToggle;
      collapsed[id] = !collapsed[id];
      render(id);
      try { localStorage.setItem(key, JSON.stringify(collapsed)); } catch {}
    });
  });

  // 每次加载仅在真正进入丛林时播放一次，不因打开菜单重播。
  let introShown = false;
  WB.showWorldIntro = () => {
    if (introShown) return;
    introShown = true;
    const title = document.querySelector('.world-title');
    title.setAttribute('aria-hidden', 'false');
    title.classList.add('intro-visible');
    setTimeout(() => {
      title.classList.remove('intro-visible');
      title.setAttribute('aria-hidden', 'true');
    }, 4800);
  };
})();
