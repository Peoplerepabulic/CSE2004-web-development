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
  });
});
