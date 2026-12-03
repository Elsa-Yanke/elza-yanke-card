// Shared DOM helper: gentle fade-in after rendering (switched off by prefers-reduced-motion in CSS)
export function showFadeIn() {
  requestAnimationFrame(() => {
    for (const node of document.querySelectorAll('.fade-in')) {
      node.classList.add('fade-in--shown');
    }
  });
}
