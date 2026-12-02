import { CinematicPanel } from "@/components/CinematicSections";

/**
 * PA-0 Owner-Feedback #2: Signature-Food-Showcase, VOR der Speisekarte, genau EINMAL
 * pro Seiten-Render, strukturell außerhalb jeglicher Produktgrid-/Kategorie-Logik.
 *
 * Ersetzt HorizontalShowcase.tsx (GSAP ScrollTrigger `pin:true` + horizontaler
 * Scroll-Track) — dort war der nachgewiesene Root Cause für "Showcase erscheint
 * mehrfach / unterbricht das Produktgrid bei Pizza/Döner/Pommes/Getränken": die Pin-
 * Trigger-Punkte werden einmalig relativ zur Seitenhöhe berechnet, verschieben sich
 * aber, sobald Produktbilder im Grid darunter asynchron nachladen und die Seite höher
 * wird — ohne erzwungenes ScrollTrigger.refresh() landete der gepinnte Bereich dann an
 * einer völlig anderen, durch Scroll-Position bestimmten Stelle mitten im Grid.
 *
 * CinematicPanel (siehe CinematicSections.tsx) nutzt dagegen nur einen normalen
 * Scroll-gekoppelten clipPath-Transform (kein pin, kein Scroll-Trigger-Spacer, kein
 * Positions-Caching-Risiko) — dieselbe, bereits vorhandene, visuell geprüfte Logik,
 * nur ohne Marquee/Statement/zweite "Unsere Speisekarte"-Überschrift. "Filmstreifen"
 * ist laut Owner kein Customer-Begriff und taucht hier bewusst nicht als Headline auf.
 */
export function SignatureShowcase() {
  return (
    <section aria-label="Unsere Signature Gerichte">
      <div className="px-6 sm:px-16 pt-10 pb-4">
        <p
          className="text-[10px] tracking-[0.4em] uppercase"
          style={{ color: "rgba(200,169,81,0.6)", fontFamily: '"Inter", sans-serif' }}
        >
          Unsere Signature Gerichte
        </p>
      </div>

      <CinematicPanel
        image="/images/jumbo-doener.jpg"
        title="DÖNER"
        sub="Zart, saftig, handgeschnitten. Unser Herzstück."
        from="left"
        accent="#C8A951"
      />
      <CinematicPanel
        image="/images/pizza-margherita-real.jpg"
        title="PIZZA"
        sub="Knuspriger Boden, frische Zutaten."
        from="right"
        accent="#C8A951"
      />
      <CinematicPanel
        image="/images/lahmacun-premium.jpg"
        title="LAHMACUN"
        sub="Dünn. Würzig. Direkt vom Blech."
        from="left"
        accent="#C8A951"
      />
    </section>
  );
}
