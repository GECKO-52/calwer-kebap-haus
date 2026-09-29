import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

gsap.registerPlugin(ScrollTrigger);

const ZONES = [
  { trigger: '[data-atmosphere="hero"]', color: 'rgba(180,100,0,0.08)', temperature: 'warm' },
  { trigger: '[data-atmosphere="food"]', color: 'rgba(200,80,0,0.1)', temperature: 'fire' },
  { trigger: '[data-atmosphere="statement"]', color: 'rgba(200,169,81,0.05)', temperature: 'gold' },
  { trigger: '[data-atmosphere="menu"]', color: 'rgba(0,0,0,0)', temperature: 'neutral' },
] as const;

export default function AtmosphereLayer() {
  const layerRef = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    if (reducedMotion) return;
    const layer = layerRef.current;
    if (!layer) return;

    const triggers: ScrollTrigger[] = [];

    ZONES.forEach(({ trigger, color }) => {
      const el = document.querySelector(trigger);
      if (!el) return;

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 60%',
        end: 'bottom 40%',
        onEnter: () => gsap.to(layer, { background: color, duration: 0.8, ease: 'power2.out' }),
        onEnterBack: () => gsap.to(layer, { background: color, duration: 0.8, ease: 'power2.out' }),
      });
      triggers.push(st);
    });

    return () => {
      triggers.forEach(st => st.kill());
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={layerRef}
      className="pointer-events-none fixed inset-0 z-[1] transition-colors"
      style={{ background: 'rgba(0,0,0,0)', mixBlendMode: 'screen' }}
    />
  );
}
