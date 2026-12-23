// Chargé avant l'affichage : pose le mode sombre ou clair sans éclair blanc, et signale que JavaScript marche.
// Le mode suit l'appareil tant que le visiteur n'a pas choisi avec le bouton de l'en-tête.
(() => {
  const root = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: light)');
  const lu = () => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  };
  const poser = (theme) => {
    root.dataset.theme = theme;
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = theme === 'clair' ? '#f7f8f8' : '#0b0d0d';
    for (const b of document.querySelectorAll('.theme-bouton')) b.setAttribute('aria-label', theme === 'clair' ? 'Passer en mode sombre' : 'Passer en mode clair');
    dispatchEvent(new Event('themechange'));
  };
  const suivre = () => poser(/^(clair|sombre)$/.test(lu() || '') ? lu() : mq.matches ? 'clair' : 'sombre');

  root.classList.add('js');
  if (document.currentScript.hasAttribute('data-chargement')) root.classList.add('en-chargement');
  // Script principal introuvable (réseau coupé) : la page s'affiche quand même, comme sans JavaScript.
  addEventListener('error', (e) => e.target.tagName === 'SCRIPT' && root.classList.remove('js', 'en-chargement'), true);
  suivre();
  mq.addEventListener('change', suivre);
  document.addEventListener('DOMContentLoaded', suivre);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.theme-bouton')) return;
    const theme = root.dataset.theme === 'clair' ? 'sombre' : 'clair';
    try {
      localStorage.setItem('theme', theme);
    } catch {}
    poser(theme);
  });
})();
