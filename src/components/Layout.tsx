import { Link, Outlet, useLocation } from "react-router-dom";
import { Headphones, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { UserMenu } from "@/components/nav/UserMenu";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { useAuthContext } from "@/contexts/AuthContext";
import { UsernameSetup } from "@/components/auth/UsernameSetup";
import { ModelSearch } from "@/components/search/ModelSearch";
import { BackgroundTuningPanel } from "@/components/dev/BackgroundTuningPanel";
import { PerformanceMetricsPanel } from "@/components/dev/PerformanceMetrics";

const navLinks = [
  { to: "/viewer", label: "Viewer" },
  { to: "/explore", label: "Explore" },
  { to: "/library", label: "Library" },
];

export function Layout() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, needsUsername, loading } = useAuthContext();

  if (!loading && user && needsUsername) {
    return <UsernameSetup />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Layered water-like animated background */}
      <div className="bg-ambient" aria-hidden="true" />
      <div className="bg-flow-1" aria-hidden="true" />
      <div className="bg-flow-2" aria-hidden="true" />
      <div className="bg-flow-3" aria-hidden="true" />
      <div className="bg-noise" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-vignette" aria-hidden="true" />
      
      {/* Dev-only panels */}
      <BackgroundTuningPanel />
      <PerformanceMetricsPanel />
      
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="container-full py-3 flex items-center justify-between gap-8">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors shrink-0">
            <Headphones className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold text-base tracking-tight">TuneLink</span>
          </Link>

          {/* Center Search */}
          <div className="hidden md:flex flex-1 max-w-md">
            <ModelSearch 
              placeholder="Search headphones..." 
              className="w-full"
            />
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-4">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm transition-colors ${
                  location.pathname === link.to 
                    ? "text-foreground font-medium" 
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <ThemeToggle />
            <UserMenu />
          </nav>

          {/* Mobile Menu */}
          <div className="flex items-center gap-2 md:hidden">
            <UserMenu />
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 bg-background border-l border-border/50">
                <div className="mt-6 mb-6">
                  <ModelSearch 
                    placeholder="Search headphones..." 
                    className="w-full"
                  />
                </div>
                <nav className="flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-base py-3 px-4 rounded-lg transition-colors ${
                        location.pathname === link.to 
                          ? "bg-secondary text-foreground font-medium" 
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
