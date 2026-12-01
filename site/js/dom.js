// Shared DOM helpers: decorative sparkle SVG and gentle fade-in

// Four-point sparkle, drawn for this project; decoration only
export function sparkles() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('sparkle', 'sparkle--twinkle');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute(
    'd',
    'M12 1 C 13 7, 17 11, 23 12 C 17 13, 13 17, 12 23 C 11 17, 7 13, 1 12 C 7 11, 11 7, 12 1 Z'
  );
  path.setAttribute('fill', 'currentColor');
  svg.appendChild(path);
  return svg;
}

// Turn the fade-in on after rendering (disabled by prefers-reduced-motion)
export function showFadeIn() {
  requestAnimationFrame(() => {
    for (const node of document.querySelectorAll('.fade-in')) {
      node.classList.add('fade-in--shown');
    }
  });
}
