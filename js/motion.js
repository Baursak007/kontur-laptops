export function installMotion() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const top = document.createElement('button');
  top.type='button';
  top.textContent='↑ Наверх';
  top.className='to-top soft';
  document.body.append(top);
  function showTop() { top.hidden = window.scrollY < 480; }
  top.addEventListener('click',()=>{
    const main = document.querySelector('main');
    main.tabIndex=-1;
    main.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
  });
  window.addEventListener('scroll',showTop,{passive:true});
  showTop();
  if (!('IntersectionObserver' in window)) return;
  const visible = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      visible.unobserve(entry.target);
      if (!reduce.matches) entry.target.classList.add('arrive');
    }
  });
  function visit(node, operation) {
    if (!(node instanceof Element)) return;
    if (node.matches('.product,.tile')) operation(node);
    node.querySelectorAll('.product,.tile').forEach(operation);
  }
  const main=document.querySelector('main');
  visit(main,card=>visible.observe(card));
  new MutationObserver(changes=>{
    for (const change of changes) {
      change.removedNodes.forEach(node=>visit(node,card=>visible.unobserve(card)));
      change.addedNodes.forEach(node=>visit(node,card=>visible.observe(card)));
    }
  }).observe(main,{subtree:true,childList:true});
}
