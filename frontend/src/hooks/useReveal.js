import { useEffect } from 'react';

/**
 * Fades elements marked with data-reveal up into place the first time they
 * scroll into view. Stagger them with style={{ '--reveal-delay': '120ms' }}.
 *
 * Elements marked data-reveal="hero" skip the observer: they animate from
 * the first paint (see index.css).
 *
 * The hook sets data-revealed rather than a class, so React re-rendering
 * className (for example on a theme switch) never hides them again.
 */
export function useReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]:not([data-revealed]):not([data-reveal="hero"])');
    const show = (el) => el.setAttribute('data-revealed', '');

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      elements.forEach(show);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            show(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}
