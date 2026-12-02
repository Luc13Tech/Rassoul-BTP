/**
 * Apparition progressive au défilement : tout élément portant la classe
 * « reveal » reçoit « is-in » lorsqu'il entre dans l'écran.
 * Respecte « réduire les animations » et fonctionne sans IntersectionObserver.
 */
export function initReveal() {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    document.documentElement.classList.add('no-reveal');
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  );
  const scan = () => document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => io.observe(el));
  scan();
  const mo = new MutationObserver(() => scan());
  mo.observe(document.body, { childList: true, subtree: true });
  return () => {
    io.disconnect();
    mo.disconnect();
  };
}
