import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { LanguageProvider } from "@/contexts/language-context";
import { Skeleton } from "@/components/ui/skeleton";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login-page";
import CitizenDashboard from "@/pages/citizen-dashboard";
import MapPage from "@/pages/map";
import AlertsPage from "@/pages/alerts-page";
import ReportPage from "@/pages/report-page";
import AuthorityDashboard from "@/pages/authority/authority-dashboard";
import SensorsPage from "@/pages/authority/sensors-page";
import FloodsManagement from "@/pages/authority/floods-management";
import ReportsManagement from "@/pages/authority/reports-management";
import PredictionsPage from "@/pages/authority/predictions-page";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
      refetchInterval: 60000,
    },
  },
});

function AuthorityGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "authority") return <Redirect to="/" />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (user?.role === "authority" && (location === "/" || location === "")) {
      setLocation("/authority");
    }
  }, [user?.role, location, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
        <div className="space-y-3 text-center">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center mx-auto animate-pulse">
            <svg className="h-6 w-6 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
            </svg>
          </div>
          <p className="text-blue-300/60 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <Layout>
      <Switch>
        <Route path="/" component={CitizenDashboard} />
        <Route path="/map" component={MapPage} />
        <Route path="/alerts" component={AlertsPage} />
        <Route path="/report" component={ReportPage} />
        <Route path="/authority">
          <AuthorityGuard><AuthorityDashboard /></AuthorityGuard>
        </Route>
        <Route path="/authority/sensors">
          <AuthorityGuard><SensorsPage /></AuthorityGuard>
        </Route>
        <Route path="/authority/floods">
          <AuthorityGuard><FloodsManagement /></AuthorityGuard>
        </Route>
        <Route path="/authority/reports">
          <AuthorityGuard><ReportsManagement /></AuthorityGuard>
        </Route>
        <Route path="/authority/predictions">
          <AuthorityGuard><PredictionsPage /></AuthorityGuard>
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AppRoutes />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
