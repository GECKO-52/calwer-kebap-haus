// PA-0 Owner UX Direction #2/#3: "USTA FRAGEN" in Hero muss den bestehenden
// UnifiedAssistant öffnen können, ohne neue globale State-Architektur — gleiches
// leichtgewichtige Pub/Sub-Muster wie cartFlight.ts.
type OpenListener = () => void;
const listeners: OpenListener[] = [];

export const onUstaOpen = (fn: OpenListener): (() => void) => {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
};

export const triggerUstaOpen = (): void => {
  listeners.forEach((fn) => fn());
};
