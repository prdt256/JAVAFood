import { useEffect, useRef } from 'react';

/**
 * Lightweight IntersectionObserver hook inspired by La Liste's GPU-composited
 * `[data-reveal="waiting" | "revealed"]` pattern. Observes any descendant
 * element carrying `data-reveal` inside the returned container ref and marks
 * it `"revealed"` once it enters the viewport — zero per-frame JS work.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(deps: unknown[] = []) {
    const containerRef = useRef<T | null>(null);

    useEffect(() => {
        const root = containerRef.current;
        if (!root) return;

        const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
        if (targets.length === 0) return;

        if (
            typeof IntersectionObserver === 'undefined' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            targets.forEach((el) => el.setAttribute('data-reveal', 'revealed'));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.setAttribute('data-reveal', 'revealed');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { rootMargin: '0px 0px -48px 0px', threshold: 0.08 }
        );

        targets.forEach((el) => {
            if (el.getAttribute('data-reveal') !== 'revealed') {
                el.setAttribute('data-reveal', 'waiting');
                observer.observe(el);
            }
        });

        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return containerRef;
}

