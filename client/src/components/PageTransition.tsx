import { useRef, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { gsap } from 'gsap';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

interface PageTransitionProps {
  children: ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const [location] = useLocation();
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useMotionPreference();
  const prevLocation = useRef(location);
  const [displayedChildren, setDisplayedChildren] = useState(children);

  useEffect(() => {
    if (location === prevLocation.current) return;
    prevLocation.current = location;

    if (reducedMotion) {
      setDisplayedChildren(children);
      return;
    }

    const overlay = overlayRef.current;
    const content = contentRef.current;
    if (!overlay || !content) return;

    const tl = gsap.timeline();

    // Curtain down
    tl.set(overlay, { scaleY: 0, transformOrigin: 'top center', display: 'block' })
      .to(overlay, { scaleY: 1, duration: 0.35, ease: 'power3.inOut' })
      .call(() => {
        setDisplayedChildren(children);
        window.scrollTo(0, 0);
      })
      // Curtain up
      .set(overlay, { transformOrigin: 'bottom center' })
      .to(overlay, { scaleY: 0, duration: 0.35, ease: 'power3.inOut' })
      .set(overlay, { display: 'none' });

    // Content fade
    tl.from(content, { opacity: 0, y: 12, duration: 0.4, ease: 'power2.out' }, '-=0.2');

  }, [location, reducedMotion, children]);

  return (
    <>
      {/* Black curtain overlay */}
      <div
        ref={overlayRef}
        style={{
          position: 'fixed',
          inset: 0,
          background: '#0a0a0a',
          zIndex: 9990,
          display: 'none',
          pointerEvents: 'none',
        }}
      />
      <div ref={contentRef}>
        {displayedChildren}
      </div>
    </>
  );
}
