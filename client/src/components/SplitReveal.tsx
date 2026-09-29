import React, { useRef, useEffect, type ReactNode, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ease, dur, stagger } from '@/lib/animation/tokens';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

gsap.registerPlugin(ScrollTrigger, SplitText);

interface SplitRevealProps {
  children: ReactNode;
  as?: keyof React.JSX.IntrinsicElements;
  type?: 'lines' | 'words' | 'chars';
  delay?: number;
  className?: string;
  style?: CSSProperties;
  start?: string;
  kinetic?: boolean;
}

export function SplitReveal({
  children,
  as: Tag = 'div',
  type = 'lines',
  delay = 0,
  className,
  style,
  start = 'top 85%',
  kinetic = false,
}: SplitRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    const split = new SplitText(el, { type, mask: type });
    const targets = type === 'lines' ? split.lines : type === 'words' ? split.words : split.chars;
    const staggerVal = type === 'lines' ? stagger.lines : type === 'words' ? stagger.words : 0.04;

    const anim = gsap.from(targets, {
      yPercent: 110,
      opacity: 0,
      duration: type === 'chars' ? dur.fast : dur.reveal,
      ease: ease.outHard,
      stagger: staggerVal,
      delay,
      scrollTrigger: {
        trigger: el,
        start,
        toggleActions: 'play none none none',
      },
    });

    const kineticAnims: gsap.core.Tween[] = [];

    if (kinetic && targets.length > 1) {
      targets.forEach((target, i) => {
        const speed = 1 + (i % 3) * 0.4;
        const dir = i % 2 === 0 ? 1 : -1;

        const ka = gsap.to(target, {
          yPercent: dir * speed * 25,
          rotateZ: dir * speed * 1.5,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
        kineticAnims.push(ka);
      });
    }

    return () => {
      anim.kill();
      kineticAnims.forEach(ka => ka.kill());
      split.revert();
    };
  }, [reducedMotion, type, delay, start, kinetic]);

  // @ts-expect-error dynamic tag
  return <Tag ref={ref} className={className} style={style}>{children}</Tag>;
}
