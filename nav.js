// Mobile menu and current page marker. Call initNav() once per page load:
// calling it again would attach a second click listener and the menu would
// open and close on the same click (defect DEF-01).
export function initNav() {
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.site-nav');

  if (btn && nav) {
    const close = () => {
      nav.classList.remove('site-nav--open');
      btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('site-nav--open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        const firstLink = nav.querySelector('a');
        if (firstLink) firstLink.focus();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('site-nav--open')) {
        close();
        btn.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('site-nav--open') && !nav.contains(event.target) && !btn.contains(event.target)) {
        close();
      }
    });
  }

  // Mark the current page in the menu
  const page = document.body.dataset.page;
  if (page === 'notFound') return; // the 404 page is not in the menu
  const file = page === 'home' ? 'index.html' : `${page}.html`;
  for (const link of document.querySelectorAll('.site-nav a')) {
    const href = link.getAttribute('href') || '';
    if (href.startsWith(file)) link.setAttribute('aria-current', 'page');
  }
}
