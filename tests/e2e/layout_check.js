/* Auditoria de layout: devolve a lista de problemas visíveis na página (vazia = tudo certo). */
() => {
  const W = document.documentElement.clientWidth, issues = [];
  const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('.side') && !e.closest('.ov') };
  if (document.documentElement.scrollWidth > W + 1) issues.push('rolagem lateral: ' + document.documentElement.scrollWidth + ' > ' + W);
  // texto vazando da própria caixa (ignora reticências intencionais)
  for (const e of document.querySelectorAll('main *, .top *')) {
    if (!vis(e) || e.closest('svg') || e.tagName === 'IFRAME' || e.classList.contains('av') || e.classList.contains('sr') || e.closest('.skip')) continue;
    const cs = getComputedStyle(e);
    if (cs.textOverflow === 'ellipsis' || e.closest('.tabs') ) continue;
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && cs.overflowX !== 'auto' && cs.display !== 'inline') issues.push('vaza: ' + (e.className.baseVal !== undefined ? 'svg' : (e.className || e.tagName)) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    const r = e.getBoundingClientRect();
    if (r.right > W + 1 && !e.closest('.cover') && !e.closest('.tabs')) issues.push('fora da tela: ' + (e.className.baseVal !== undefined ? 'svg' : (e.className || e.tagName)) + ' right=' + Math.round(r.right));
  }
  // botões/links que se sobrepõem
  for (const grp of ['.top button', '.acts > *', '.cb > *']) { const ctrls = [...document.querySelectorAll(grp)].filter(vis);
  for (let i = 0; i < ctrls.length; i++) for (let j = i + 1; j < ctrls.length; j++) {
    const a = ctrls[i].getBoundingClientRect(), b = ctrls[j].getBoundingClientRect();
    if (ctrls[i].contains(ctrls[j]) || ctrls[j].contains(ctrls[i])) continue;
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 1 && oy > 1) issues.push('sobreposição: ' + (ctrls[i].id || ctrls[i].textContent.trim().slice(0,10)) + ' x ' + (ctrls[j].id || ctrls[j].textContent.trim().slice(0,10)));
  } }
  return [...new Set(issues)].slice(0, 12);
}
