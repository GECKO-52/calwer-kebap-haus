import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { CartProvider } from "@/contexts/CartContext";
import { MotionPreferenceProvider } from "@/contexts/MotionPreferenceContext";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Check reduced-motion: localStorage override first, then OS preference
const _prefersReducedMotion = (() => {
  try {
    const stored = localStorage.getItem('calwer-reduced-motion');
    if (stored !== null) return stored === 'true';
  } catch { /**/ }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
})();

// Only start Lenis when smooth scroll is wanted
if (!_prefersReducedMotion) {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
} else {
  // Without Lenis, keep ScrollTrigger in sync via native scroll
  window.addEventListener('scroll', () => ScrollTrigger.update(), { passive: true });
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Global error handling
queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    console.error("[API Mutation Error]", error);
  }
});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <MotionPreferenceProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </MotionPreferenceProvider>
  </QueryClientProvider>
);
