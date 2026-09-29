import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitReveal } from '@/components/SplitReveal';
import { useMotionPreference } from '@/contexts/MotionPreferenceContext';

gsap.registerPlugin(ScrollTrigger);

const GOLD = '#C8A951';

interface ShowcaseItem {
  image: string;
  title: string;
  sub: string;
  price: string;
}

const ITEMS: ShowcaseItem[] = [
  { image: '/images/jumbo-doener.jpg', title: 'JUMBO DÖNER', sub: 'Das Original seit 1994', price: '8,50 €' },
  { image: '/images/pizza-margherita-real.jpg', title: 'PIZZA FAMILIEN', sub: 'Bis zu 60×40 cm', price: 'ab 12,90 €' },
  { image: '/images/lahmacun-premium.jpg', title: 'LAHMACUN', sub: 'Dünn & würzig vom Blech', price: '7,50 €' },
  { image: '/images/doener-kebap-premium.jpg', title: 'KEBAP TELLER', sub: 'Mit Reis, Salat & Sauce', price: '11,90 €' },
];

function Card({ item, index }: { item: ShowcaseItem; index: number }) {
  return (
    <div
      className="showcase-card relative flex-shrink-0 overflow-hidden"
      style={{
        width: 'clamp(300px, 38vw, 480px)',
        height: 'clamp(400px, 60vh, 600px)',
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${item.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 40%, rgba(0,0,0,0.1) 100%)',
        }}
      />

      <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
        <p
          style={{
            fontFamily: '"Inter", sans-serif',
            fontSize: '9px',
            letterSpacing: '0.5em',
            textTransform: 'uppercase',
            color: GOLD,
            marginBottom: '8px',
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </p>
        <h3
          style={{
            fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
            fontSize: 'clamp(2rem, 4vw, 3.2rem)',
            color: '#fff',
            letterSpacing: '0.06em',
            lineHeight: 0.95,
            marginBottom: '6px',
          }}
        >
          {item.title}
        </h3>
        <p
          style={{
            fontFamily: '"Inter", sans-serif',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.45)',
            letterSpacing: '0.1em',
            marginBottom: '12px',
          }}
        >
          {item.sub}
        </p>
        <p
          style={{
            fontFamily: '"Bebas Neue", sans-serif',
            fontSize: '1.4rem',
            color: GOLD,
            letterSpacing: '0.04em',
          }}
        >
          {item.price}
        </p>
      </div>

      <div
        className="absolute top-0 left-0 right-0"
        style={{
          height: '1px',
          background: `linear-gradient(to right, transparent, rgba(200,169,81,0.25), transparent)`,
        }}
      />
    </div>
  );
}

export function HorizontalShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    const totalScroll = track.scrollWidth - window.innerWidth;

    const ctx = gsap.context(() => {
      gsap.to(track, {
        x: -totalScroll,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${totalScroll}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="py-12" style={{ background: '#000' }}>
        <div className="container">
          <p className="text-[9px] tracking-[0.5em] uppercase mb-3" style={{ color: 'rgba(200,169,81,0.5)' }}>
            Unsere Signature Gerichte
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ITEMS.map((item, i) => (
              <Card key={i} item={item} index={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={sectionRef} className="relative overflow-hidden" style={{ background: '#000' }}>
      {/* Section header */}
      <div className="absolute top-8 left-0 right-0 z-10 px-8 sm:px-16">
        <div className="flex items-center gap-3">
          <div style={{ width: '24px', height: '1px', background: GOLD }} />
          <p
            style={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '9px',
              letterSpacing: '0.5em',
              textTransform: 'uppercase',
              color: 'rgba(200,169,81,0.5)',
            }}
          >
            Unsere Signature Gerichte
          </p>
        </div>
        <SplitReveal
          as="h2"
          type="words"
          style={{
            fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
            fontSize: 'clamp(2rem, 5vw, 4rem)',
            color: GOLD,
            letterSpacing: '0.08em',
            marginTop: '8px',
          }}
          start="top 95%"
        >
          Filmstreifen
        </SplitReveal>
      </div>

      {/* Horizontal track */}
      <div
        ref={trackRef}
        className="flex items-center gap-6 sm:gap-10 h-screen px-8 sm:px-16"
        style={{ width: 'max-content', paddingTop: '80px' }}
      >
        {ITEMS.map((item, i) => (
          <Card key={i} item={item} index={i} />
        ))}

        {/* End spacer with CTA */}
        <div
          className="flex-shrink-0 flex flex-col items-center justify-center"
          style={{ width: 'clamp(200px, 30vw, 360px)', height: 'clamp(400px, 60vh, 600px)' }}
        >
          <p
            style={{
              fontFamily: '"Bebas Neue", sans-serif',
              fontSize: 'clamp(1.8rem, 3.5vw, 3rem)',
              color: 'rgba(200,169,81,0.3)',
              letterSpacing: '0.12em',
              textAlign: 'center',
              lineHeight: 1.1,
            }}
          >
            120+ GERICHTE
          </p>
          <div
            style={{
              width: '40px',
              height: '1px',
              background: 'rgba(200,169,81,0.2)',
              margin: '16px 0',
            }}
          />
          <a
            href="#menu"
            style={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '10px',
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              color: GOLD,
              textDecoration: 'none',
            }}
          >
            Zur Speisekarte →
          </a>
        </div>
      </div>

      {/* Bottom progress line */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(200,169,81,0.3), transparent)',
        }}
      />
    </div>
  );
}
