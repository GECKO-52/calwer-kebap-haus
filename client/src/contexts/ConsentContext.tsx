import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type ConsentCategory = 'necessary' | 'analytics' | 'ai';

export interface ConsentState {
  necessary: true;
  analytics: boolean;
  ai: boolean;
  version: number;
  decidedAt: string | null;
}

const STORAGE_KEY = 'calwer-consent-v1';
const CURRENT_VERSION = 1;

const DEFAULT_STATE: ConsentState = {
  necessary: true,
  analytics: false,
  ai: false,
  version: CURRENT_VERSION,
  decidedAt: null,
};

interface ConsentContextValue {
  consent: ConsentState;
  hasDecided: boolean;
  acceptAll: () => void;
  rejectAll: () => void;
  update: (partial: Partial<Pick<ConsentState, 'analytics' | 'ai'>>) => void;
  reopen: () => void;
  isBannerOpen: boolean;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

function loadState(): ConsentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as ConsentState;
    if (parsed.version !== CURRENT_VERSION) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...parsed, necessary: true };
  } catch {
    return DEFAULT_STATE;
  }
}

function persist(state: ConsentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<ConsentState>(() => loadState());
  const [isBannerOpen, setIsBannerOpen] = useState(false);

  useEffect(() => {
    if (!consent.decidedAt) setIsBannerOpen(true);
  }, [consent.decidedAt]);

  const save = (next: ConsentState) => {
    persist(next);
    setConsent(next);
    setIsBannerOpen(false);
  };

  const acceptAll = () =>
    save({ ...DEFAULT_STATE, analytics: true, ai: true, decidedAt: new Date().toISOString() });

  const rejectAll = () =>
    save({ ...DEFAULT_STATE, analytics: false, ai: false, decidedAt: new Date().toISOString() });

  const update = (partial: Partial<Pick<ConsentState, 'analytics' | 'ai'>>) =>
    save({ ...consent, ...partial, decidedAt: new Date().toISOString() });

  const reopen = () => setIsBannerOpen(true);

  return (
    <ConsentContext.Provider
      value={{ consent, hasDecided: !!consent.decidedAt, acceptAll, rejectAll, update, reopen, isBannerOpen }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}

export function hasConsent(category: ConsentCategory): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return category === 'necessary';
    const parsed = JSON.parse(raw) as ConsentState;
    if (parsed.version !== CURRENT_VERSION) return category === 'necessary';
    return !!parsed[category];
  } catch {
    return category === 'necessary';
  }
}
