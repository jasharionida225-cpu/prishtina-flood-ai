import { Link, useLocation } from "wouter";
import {
  ShieldAlert,
  Map,
  Bell,
  MessageSquareWarning,
  LayoutDashboard,
  Radio,
  Droplets,
  FileText,
  BrainCircuit,
  Menu,
  X,
  Globe,
  LogOut,
  User,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { toast } = useToast();

  const isAuthority = location.startsWith("/authority");

  const citizenLinks = [
    { href: "/", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/map", label: t.nav.riskMap, icon: Map },
    { href: "/alerts", label: t.nav.alerts, icon: Bell },
    { href: "/report", label: t.nav.reportBlockage, icon: MessageSquareWarning },
  ];

  const authorityLinks = [
    { href: "/authority", label: t.nav.commandCenter, icon: ShieldAlert },
    { href: "/authority/sensors", label: t.nav.sensors, icon: Radio },
    { href: "/authority/floods", label: t.nav.activeFloods, icon: Droplets },
    { href: "/authority/reports", label: t.nav.citizenReports, icon: FileText },
    { href: "/authority/predictions", label: t.nav.aiPredictions, icon: BrainCircuit },
  ];

  const links = isAuthority ? authorityLinks : citizenLinks;

  const canAccessAuthority = user?.role === "authority";

  const handleLogout = async () => {
    await logout();
    navigate("/");
    toast({ title: t.auth.loggedOut });
  };

  const handleSwitchToAuthority = () => {
    if (canAccessAuthority) {
      navigate("/authority");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/50 bg-card/70 backdrop-blur-xl sticky top-0 z-[1000] shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href={isAuthority ? "/authority" : "/"}>
            <div className="flex items-center gap-2.5 shrink-0 cursor-pointer group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-shadow">
                <Droplets className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-base tracking-tight hidden sm:block">{t.appName}</span>
            </div>
          </Link>

          {/* Panel indicator */}
          <div className="hidden sm:flex">
            <Badge
              variant="outline"
              className={`text-xs font-medium ${isAuthority
                ? "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400"
                : "border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"
              }`}
            >
              {isAuthority ? t.nav.commandCenter : t.nav.dashboard}
            </Badge>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5 flex-1 justify-center max-w-xl">
            {links.map((link) => {
              const isActive = location === link.href || (link.href !== "/" && link.href !== "/authority" && location.startsWith(link.href));
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`gap-2 text-xs font-medium transition-all ${isActive
                      ? "bg-primary/10 text-primary hover:bg-primary/15"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <link.icon className="h-3.5 w-3.5" />
                    {link.label}
                  </Button>
                </Link>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Panel switch — only authority users see it when on citizen panel */}
            {!isAuthority && canAccessAuthority && (
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:flex text-xs gap-1.5 border-orange-500/30 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10"
                onClick={handleSwitchToAuthority}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.nav.switchToAuthority}
              </Button>
            )}
            {isAuthority && (
              <Link href="/">
                <Button variant="outline" size="sm" className="hidden sm:flex text-xs gap-1.5 border-cyan-500/30 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {t.nav.switchToCitizen}
                </Button>
              </Link>
            )}

            {/* Language toggle */}
            <button
              onClick={() => setLanguage(language === "en" ? "sq" : "en")}
              className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-2 py-1.5 rounded-md hover:bg-muted transition-colors"
            >
              <Globe className="h-3.5 w-3.5" />
              {language === "en" ? "SQ" : "EN"}
            </button>

            {/* User dropdown */}
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 text-xs pl-2 pr-1.5">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                      <User className="h-3 w-3 text-white" />
                    </div>
                    <span className="hidden sm:block max-w-[100px] truncate">{user.displayName}</span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium truncate">{user.displayName}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {user.role === "citizen" ? t.auth.role.citizen : t.auth.role.authority}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  {canAccessAuthority && !isAuthority && (
                    <DropdownMenuItem onClick={handleSwitchToAuthority} className="gap-2 text-sm">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {t.nav.switchToAuthority}
                    </DropdownMenuItem>
                  )}
                  {isAuthority && (
                    <DropdownMenuItem asChild>
                      <Link href="/" className="flex items-center gap-2 text-sm cursor-pointer">
                        <LayoutDashboard className="h-3.5 w-3.5" />
                        {t.nav.switchToCitizen}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => setLanguage(language === "en" ? "sq" : "en")}
                    className="gap-2 text-sm"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {language === "en" ? "Shqip" : "English"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="gap-2 text-sm text-destructive focus:text-destructive">
                    <LogOut className="h-3.5 w-3.5" />
                    {t.nav.logout}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Mobile menu toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-8 w-8"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Nav — rendered as a fixed overlay below the header so it never pushes page content */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed top-16 left-0 right-0 z-[999] border-b shadow-lg bg-card/98 backdrop-blur-xl p-3 space-y-1">
          {links.map((link) => {
            const isActive = location === link.href || (link.href !== "/" && link.href !== "/authority" && location.startsWith(link.href));
            return (
              <Link key={link.href} href={link.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className="w-full justify-start gap-2 text-sm h-9"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Button>
              </Link>
            );
          })}
          <div className="h-px bg-border my-2" />
          {!isAuthority && canAccessAuthority && (
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm h-9 border-orange-500/30 text-orange-600"
              onClick={() => { handleSwitchToAuthority(); setMobileMenuOpen(false); }}
            >
              <ShieldAlert className="h-4 w-4" />
              {t.nav.switchToAuthority}
            </Button>
          )}
          {isAuthority && (
            <Link href="/">
              <Button variant="outline" className="w-full justify-start gap-2 text-sm h-9" onClick={() => setMobileMenuOpen(false)}>
                <LayoutDashboard className="h-4 w-4" />
                {t.nav.switchToCitizen}
              </Button>
            </Link>
          )}
          <button
            onClick={() => { setLanguage(language === "en" ? "sq" : "en"); setMobileMenuOpen(false); }}
            className="w-full flex items-center gap-2 text-sm px-4 py-2 rounded-md hover:bg-muted text-muted-foreground"
          >
            <Globe className="h-4 w-4" />
            {language === "en" ? "Shqip / Albanian" : "English"}
          </button>
          {user && (
            <button
              onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-2 text-sm px-4 py-2 rounded-md hover:bg-destructive/10 text-destructive"
            >
              <LogOut className="h-4 w-4" />
              {t.nav.logout}
            </button>
          )}
        </div>
      )}

      <main className="flex-1 container mx-auto p-4 md:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
