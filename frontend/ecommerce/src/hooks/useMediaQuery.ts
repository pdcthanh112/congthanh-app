import { useCallback, useSyncExternalStore } from 'react';

/** Theo dõi một media query; phía server luôn trả false (chưa biết kích thước màn hình). */
export const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onChange);
      return () => mediaQuery.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
};

//   const isMobile = useMediaQuery("(max-width: 768px)");

//   return <div>{isMobile ? <p>Mobile View</p> : <p>Desktop View</p>}</div>;
