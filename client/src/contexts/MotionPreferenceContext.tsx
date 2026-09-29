import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface MotionPreferenceContextValue {
  reducedMotion: boolean;
  toggleMotion: () => void;
}

const MotionPreferenceContext = createContext<MotionPreferenceContextValue>({
  reducedMotion: false,
  toggleMotion: () => {},
});

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState(() => {
    try {
      const stored = localStorage.getItem('calwer-reduced-motion');
      if (stored !== null) return stored === 'true';
    } catch { /**/ }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => {
      try {
        if (localStorage.getItem('calwer-reduced-motion') === null) {
          setReducedMotion(e.matches);
        }
      } catch { setReducedMotion(e.matches); }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const toggleMotion = () => {
    setReducedMotion(prev => {
      const next = !prev;
      try { localStorage.setItem('calwer-reduced-motion', String(next)); } catch { /**/ }
      return next;
    });
  };

  return (
    <MotionPreferenceContext.Provider value={{ reducedMotion, toggleMotion }}>
      {children}
    </MotionPreferenceContext.Provider>
  );
}

export const useMotionPreference = () => useContext(MotionPreferenceContext);
