import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ConsentProvider } from "./contexts/ConsentContext";
import CookieBanner from "./components/CookieBanner";
import Menu from "./pages/Menu";
import Checkout from "./pages/Checkout";
import AdminShell from "./pages/admin/Shell";
import PrintOrder from "./pages/PrintOrder";
import ScanRedirect from "./pages/ScanRedirect";
import FahrerHome from "./pages/FahrerHome";
import FahrerLieferung from "./pages/FahrerLieferung";
import FahrerScan from "./pages/FahrerScan";
import Impressum from "./pages/Impressum";
import Datenschutz from "./pages/Datenschutz";
import AGB from "./pages/AGB";
import KiTransparenz from "./pages/KiTransparenz";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Menu} />
      <Route path={"/menu"} component={Menu} />
      <Route path={"/checkout"} component={Checkout} />
      <Route path={"/admin"} component={AdminShell} />
      <Route path={"/admin/:rest*"} component={AdminShell} />
      <Route path={"/print/order/:id"} component={PrintOrder} />
      <Route path={"/scan/:id"} component={ScanRedirect} />
      <Route path={"/fahrer"} component={FahrerHome} />
      <Route path={"/fahrer/scan"} component={FahrerScan} />
      <Route path={"/fahrer/lieferung/:id"} component={FahrerLieferung} />
      <Route path={"/impressum"} component={Impressum} />
      <Route path={"/datenschutz"} component={Datenschutz} />
      <Route path={"/agb"} component={AGB} />
      <Route path={"/ki-transparenz"} component={KiTransparenz} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <ConsentProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
            <CookieBanner />
          </TooltipProvider>
        </ConsentProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
