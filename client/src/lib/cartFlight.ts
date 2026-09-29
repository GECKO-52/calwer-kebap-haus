type FlightListener = (x: number, y: number, imageUrl: string) => void;
const listeners: FlightListener[] = [];

export const onCartFly = (fn: FlightListener): (() => void) => {
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i >= 0) listeners.splice(i, 1);
  };
};

export const triggerCartFly = (x: number, y: number, imageUrl: string): void => {
  listeners.forEach((fn) => fn(x, y, imageUrl));
};
