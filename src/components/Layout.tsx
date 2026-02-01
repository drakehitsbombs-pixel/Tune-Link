import { Link, Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { UserMenu } from "@/components/nav/UserMenu";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { useAuthContext } from "@/contexts/AuthContext";
import { UsernameSetup } from "@/components/auth/UsernameSetup";
import { PerformanceMetricsPanel } from "@/components/dev/PerformanceMetrics";
import { EQChatbot, EQChatButton } from "@/components/chat/EQChatbot";
const navLinks = [
  { to: "/catalog", label: "Catalog" },
  { to: "/explore", label: "Explore" },
  { to: "/viewer", label: "Viewer" },
  { to: "/library", label: "Library" },
];

export function Layout() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const { user, needsUsername, loading } = useAuthContext();

  if (!loading && user && needsUsername) {
    return <UsernameSetup />;
  }

  const isHome = location.pathname === "/";

  // Don't render the global header on the home page - it has its own integrated nav
  const showHeader = !isHome;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Dev-only panels */}
      <PerformanceMetricsPanel />
      
      {/* Navigation - Only show on non-home pages */}
      {showHeader && (
        <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm">
          <nav className="flex items-center justify-between px-6 sm:px-8 py-4">
            {/* Logo - Left */}
            <Link 
              to="/" 
              className="font-display text-sm font-semibold transition-colors text-foreground hover:text-primary"
            >
              TuneLink
            </Link>

            {/* Desktop Nav - Center */}
            <div className="hidden md:flex items-center gap-8">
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
            </div>

            {/* Right side - Theme + User */}
            <div className="hidden md:flex items-center gap-4">
              <ThemeToggle />
              <UserMenu />
            </div>

            {/* Mobile Menu */}
            <div className="flex items-center gap-2 md:hidden">
              <ThemeToggle />
              <UserMenu />
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Menu className="w-4 h-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 bg-background border-l border-border/50 p-6">
                  <nav className="flex flex-col gap-1 mt-8">
                    {navLinks.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`text-sm py-3 transition-colors ${
                          location.pathname === link.to 
                            ? "text-foreground font-medium" 
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </nav>
        </header>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${showHeader ? 'pt-[56px]' : ''}`}>
        <Outlet />
      </main>

      {/* EQ Chatbot */}
      {chatOpen ? (
        <EQChatbot isOpen={chatOpen} onClose={() => setChatOpen(false)} />
      ) : (
        <EQChatButton onClick={() => setChatOpen(true)} />
      )}
    </div>
  );
}
