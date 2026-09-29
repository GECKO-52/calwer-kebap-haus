import { useEffect } from "react";
import { gsap } from "gsap";
import { onCartFly } from "@/lib/cartFlight";

export default function CartFlight() {
  useEffect(() => {
    return onCartFly((fromX, fromY, imageUrl) => {
      const cartBtn = document.getElementById("cart-button-header");
      const targetRect = cartBtn?.getBoundingClientRect();
      const targetX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth - 60;
      const targetY = targetRect ? targetRect.top + targetRect.height / 2 : 40;

      const dx = targetX - fromX;
      const dy = targetY - fromY;

      const bubble = document.createElement("div");
      bubble.style.cssText = `
        position: fixed;
        left: ${fromX - 28}px;
        top: ${fromY - 28}px;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background-image: url(${imageUrl});
        background-size: cover;
        background-position: center;
        border: 2px solid #C8A951;
        box-shadow: 0 0 28px rgba(200,169,81,0.8), 0 4px 16px rgba(0,0,0,0.6);
        z-index: 9999;
        pointer-events: none;
        will-change: transform, opacity;
      `;
      document.body.appendChild(bubble);

      gsap.to(bubble, {
        keyframes: [
          { x: dx * 0.35, y: dy * 0.1 - 55, scale: 1.15, duration: 0.22, ease: "power1.out" },
          { x: dx, y: dy, scale: 0.22, opacity: 0, duration: 0.48, ease: "power3.in" },
        ],
        onComplete: () => {
          bubble.remove();
          if (cartBtn) {
            gsap.fromTo(
              cartBtn,
              { scale: 1 },
              { scale: 1.3, duration: 0.1, yoyo: true, repeat: 1, ease: "power2.out" }
            );
          }
        },
      });
    });
  }, []);

  return null;
}
