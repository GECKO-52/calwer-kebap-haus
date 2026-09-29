import { useRef, useEffect, type ReactNode, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delta?: number;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  'data-cursor-hover'?: boolean;
}

export function MagneticButton({
  children,
  className,
  style,
  delta = 0.35,
  onClick,
  type = 'button',
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    // Only on pointer:fine devices (desktop)
    const mq = window.matchMedia('(pointer: fine)');
    if (!mq.matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      xTo((e.clientX - cx) * delta);
      yTo((e.clientY - cy) * delta);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [reducedMotion, delta]);

  return (
    <button
      ref={ref}
      type={type}
      className={className}
      style={style}
      onClick={onClick}
      disabled={disabled}
      data-cursor-hover
      {...rest}
    >
      {children}
    </button>
  );
}
