/** Construit un lien mailto: avec objet et message préremplis */
export function buildMailto(to, subject, lines) {
  const body = (Array.isArray(lines) ? lines : [lines]).filter((l) => l !== null && l !== undefined).join('\n');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Ouvre la messagerie de l'utilisateur */
export function openMail(href) {
  const a = document.createElement('a');
  a.href = href;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
