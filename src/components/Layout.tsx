import { Link, Outlet, useLocation } from "react-router-dom";
import { Headphones, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { UserMenu } from "@/components/nav/UserMenu";
import { useAuthContext } from "@/contexts/AuthContext";
import { UsernameSetup } from "@/components/auth/UsernameSetup";
import { ModelSearch } from "@/components/search/ModelSearch";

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
      {/* Ambient motion background */}
      <div className="bg-ambient" aria-hidden="true" />
      <div className="bg-noise" aria-hidden="true" />
      <div className="fixed inset-0 -z-10 bg-grid opacity-40" aria-hidden="true" />
      
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl">
        <div className="container-full py-4 flex items-center justify-between gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 text-foreground hover:text-primary transition-colors shrink-0">
            <Headphones className="w-6 h-6 text-primary" />
            <span className="font-display font-semibold text-lg tracking-tight">TuneLink</span>
          </Link>

          {/* Center Search */}
          <div className="hidden md:flex flex-1 max-w-md">
            <ModelSearch 
              placeholder="Search headphones..." 
              className="w-full"
            />
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium transition-colors ${
                  location.pathname === link.to 
                    ? "text-foreground" 
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <UserMenu />
          </nav>

          {/* Mobile Menu */}
          <div className="flex items-center gap-3 md:hidden">
            <UserMenu />
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 bg-card border-l border-border">
                <div className="mt-8 mb-8">
                  <ModelSearch 
                    placeholder="Search headphones..." 
                    className="w-full"
                  />
                </div>
                <nav className="flex flex-col gap-2">
                  {navLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-base font-medium py-3 px-4 rounded-xl transition-colors ${
                        location.pathname === link.to 
                          ? "bg-secondary text-foreground" 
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
