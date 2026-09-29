import { useEffect, useRef, useCallback } from 'react';

const PROP = '--scroll-velocity';
const PROP_ABS = '--scroll-velocity-abs';
const PROP_PROGRESS = '--scroll-progress';

let listenerCount = 0;
let velocity = 0;
let absVelocity = 0;
let progress = 0;
let rafId = 0;
let lastScroll = 0;
let lastTime = 0;

function tick() {
  const now = performance.now();
  const dt = now - lastTime;
  if (dt > 0) {
    const scrollY = window.scrollY;
    const raw = (scrollY - lastScroll) / dt;
    velocity += (raw - velocity) * 0.15;
    absVelocity = Math.min(Math.abs(velocity) * 800, 1);
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    progress = docH > 0 ? scrollY / docH : 0;
    lastScroll = scrollY;
    lastTime = now;

    const root = document.documentElement;
    root.style.setProperty(PROP, velocity.toFixed(4));
    root.style.setProperty(PROP_ABS, absVelocity.toFixed(4));
    root.style.setProperty(PROP_PROGRESS, progress.toFixed(4));
  }
  rafId = requestAnimationFrame(tick);
}

function start() {
  lastScroll = window.scrollY;
  lastTime = performance.now();
  rafId = requestAnimationFrame(tick);
}

function stop() {
  cancelAnimationFrame(rafId);
  const root = document.documentElement;
  root.style.removeProperty(PROP);
  root.style.removeProperty(PROP_ABS);
  root.style.removeProperty(PROP_PROGRESS);
}

export function useScrollVelocity() {
  useEffect(() => {
    listenerCount++;
    if (listenerCount === 1) start();
    return () => {
      listenerCount--;
      if (listenerCount === 0) stop();
    };
  }, []);

  const getVelocity = useCallback(() => velocity, []);
  const getAbsVelocity = useCallback(() => absVelocity, []);
  const getProgress = useCallback(() => progress, []);

  return { getVelocity, getAbsVelocity, getProgress };
}
