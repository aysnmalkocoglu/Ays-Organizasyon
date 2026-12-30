import { useEffect } from 'react';

/**
 * Enforces `no-referrer` on client-rendered Auth pages during SPA navigation
 * and restores the previous meta state cleanly on unmount.
 */
export function useAuthPageSecurity(): void {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.head) return;

    const existing = document.head.querySelector<HTMLMetaElement>('meta[name="referrer"]');
    const previousContent = existing?.getAttribute('content') ?? null;

    let created = false;
    let meta = existing;
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'referrer');
      document.head.appendChild(meta);
      created = true;
    }
    meta.setAttribute('content', 'no-referrer');

    return () => {
      if (created) {
        meta?.remove();
      } else if (previousContent !== null) {
        meta?.setAttribute('content', previousContent);
      } else {
        meta?.removeAttribute('content');
      }
    };
  }, []);
}
