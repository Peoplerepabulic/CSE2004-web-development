const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab, focus = false) {
  tabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next !== undefined) { event.preventDefault(); selectTab(tabs[next], true); }
  });
});
const notes = document.getElementById('notes');
document.getElementById('notes-open').addEventListener('click', () => notes.showModal());
document.getElementById('notes-close').addEventListener('click', () => notes.close());
notes.addEventListener('click', event => { if (event.target === notes) { const r = notes.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) notes.close(); } });
const navLinks = [...document.querySelectorAll('.section-nav a')];
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => { if (entry.isIntersecting) navLinks.forEach(link => { const active = link.hash === '#' + entry.target.id; link.classList.toggle('active', active); if (active) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); }); });
}, {rootMargin:'-10% 0px -65% 0px', threshold:0});
navLinks.forEach(link => observer.observe(document.querySelector(link.hash)));

// Expand a research area with pointer, touch or keyboard activation.
const researchPanels = [...document.querySelectorAll('.research-panel')];
researchPanels.forEach(panel => {
  const control = panel.querySelector('button');
  control.addEventListener('click', () => {
    const expand = control.getAttribute('aria-expanded') !== 'true';
    researchPanels.forEach(item => {
      const active = item === panel && expand;
      item.classList.toggle('is-active', active);
      item.querySelector('button').setAttribute('aria-expanded', String(active));
      item.querySelector('.research-detail').hidden = !active;
      item.querySelector('.expand-mark').textContent = active ? '−' : '+';
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
});
const motionToggle = document.getElementById('motion-toggle');
motionToggle.addEventListener('click', () => {
  const paused = motionToggle.getAttribute('aria-pressed') !== 'true';
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.textContent = paused ? 'Resume motion' : 'Pause motion';
  motionToggle.closest('.field-strip').classList.toggle('is-paused', paused);
});

// Motion progressively enhances the fully visible static page.
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-copy', {y:16, opacity:0, duration:.8, ease:'power2.out'});
  });
  media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const paragraph = document.querySelector('.research-intro');
    const original = paragraph.textContent;
    const words = original.trim().split(/\s+/);
    paragraph.textContent = '';
    words.forEach((word, index) => {
      const span = document.createElement('span');
      span.textContent = word;
      paragraph.append(span);
      if (index < words.length - 1) paragraph.append(' ');
    });
    gsap.fromTo(paragraph.children, {opacity:.1}, {opacity:1, stagger:.12, ease:'none', scrollTrigger:{trigger:paragraph,start:'top 94%',end:'top 66%',scrub:true}});
    gsap.fromTo('.campus-photo', {scale:.8}, {scale:1,ease:'none',scrollTrigger:{trigger:'.place-layout',start:'top 95%',end:'top 45%',scrub:true}});
    gsap.fromTo('.campus-photo > img', {opacity:1}, {opacity:.2,immediateRender:false,ease:'none',scrollTrigger:{trigger:'.place-layout',start:'bottom 20%',end:'bottom top',scrub:true}});
    return () => { paragraph.textContent = original; };
  });
  window.addEventListener('load', () => ScrollTrigger.refresh(), {once:true});
}
