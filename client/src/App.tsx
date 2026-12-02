import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ConsentProvider } from "./contexts/ConsentContext";
import CookieBanner from "./components/CookieBanner";
import CinematicCursor from "./components/CinematicCursor";
import AtmosphereLayer from "./components/AtmosphereLayer";
import StickyCartBar from "./components/StickyCartBar";
import { Suspense, useEffect, useRef, useState, lazy } from "react";
import { useScrollVelocity } from "./hooks/useScrollVelocity";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "wouter";
import Menu from "./pages/Menu";
import Checkout from "./pages/Checkout";
import Impressum from "./pages/Impressum";
import Datenschutz from "./pages/Datenschutz";
import UeberUns from "./pages/UeberUns";
import AGB from "./pages/AGB";
import KiTransparenz from "./pages/KiTransparenz";
import OrderTracking from "./pages/OrderTracking";
import MeinKonto from "./pages/MeinKonto";

// Slice 1, Phase G: Admin/Driver/Print sind Operations-/Betriebsoberflächen, die ein
// Customer-Besucher nie aufruft — vorher lud JEDER Besucher (auch mobil) deren Code
// im selben Hauptbundle mit (u. a. recharts fürs Admin-Analytics, Leaflet fürs
// Fahrer-Tracking). React.lazy + Suspense trennt das in eigene Chunks, die erst beim
// tatsächlichen Aufruf dieser Routen geladen werden. Menu/Checkout/Tracking/Konto
// bleiben eager, weil sie der Customer-Critical-Path sind.
const AdminShell = lazy(() => import("./pages/admin/Shell"));
const PrintOrder = lazy(() => import("./pages/PrintOrder"));
const ScanRedirect = lazy(() => import("./pages/ScanRedirect"));
const FahrerHome = lazy(() => import("./pages/FahrerHome"));
const FahrerLieferung = lazy(() => import("./pages/FahrerLieferung"));
const FahrerScan = lazy(() => import("./pages/FahrerScan"));

function RouteFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen" role="status" aria-label="Seite wird geladen">
      <Spinner className="size-8 text-primary" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Switch>
        <Route path={"/"} component={Menu} />
        <Route path={"/menu"} component={Menu} />
        <Route path={"/checkout"} component={Checkout} />
        <Route path={"/admin"} component={AdminShell} />
        <Route path={"/admin/:rest*"} component={AdminShell} />
        <Route path={"/print/order/:id"} component={PrintOrder} />
        <Route path={"/scan/:token"} component={ScanRedirect} />
        <Route path={"/fahrer"} component={FahrerHome} />
        <Route path={"/fahrer/scan"} component={FahrerScan} />
        <Route path={"/fahrer/lieferung/:id"} component={FahrerLieferung} />
        <Route path={"/impressum"} component={Impressum} />
        <Route path={"/datenschutz"} component={Datenschutz} />
        <Route path={"/ueber-uns"} component={UeberUns} />
        <Route path={"/agb"} component={AGB} />
        <Route path={"/ki-transparenz"} component={KiTransparenz} />
        <Route path={"/bestellung/:token"} component={OrderTracking} />
        <Route path={"/mein-konto"} component={MeinKonto} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const scrolled = el.scrollTop;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? scrolled / total : 0);
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => { window.removeEventListener('scroll', update); cancelAnimationFrame(rafRef.current); };
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-[9995] h-px pointer-events-none">
      <div
        style={{
          height: "2px",
          width: `${progress * 100}%`,
          background: "linear-gradient(to right, rgba(200,169,81,0.4), #C8A951)",
          transition: "width 0.1s linear",
          boxShadow: "0 0 8px rgba(200,169,81,0.6)",
        }}
      />
    </div>
  );
}

function FilmGrain() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9990]"
      style={{
        opacity: 0.028,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: "180px 180px",
        mixBlendMode: "screen",
      }}
    />
  );
}

function RouteTransition() {
  const [location] = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        initial={{ scaleX: 1, transformOrigin: "left" }}
        animate={{ scaleX: 0, transformOrigin: "right" }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[9985] pointer-events-none"
        style={{ background: "#C8A951", transformOrigin: "right" }}
      />
    </AnimatePresence>
  );
}

function ScrollVelocityProvider() {
  useScrollVelocity();
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <ConsentProvider>
          <TooltipProvider>
              <RouteTransition />
              <ScrollProgressBar />
              <FilmGrain />
              <CinematicCursor />
              <ScrollVelocityProvider />
              <AtmosphereLayer />
              <Toaster />
              <Router />
              <StickyCartBar />
              <CookieBanner />
            </TooltipProvider>
        </ConsentProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
