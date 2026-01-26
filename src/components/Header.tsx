import { Headphones, Compass, Database } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container-wide py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
          <Headphones className="w-6 h-6 text-primary" />
          <span className="font-display font-semibold text-lg">Custom EQ Tune-Up</span>
        </Link>
        
        <nav className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/catalog" className="gap-2">
              <Database className="w-4 h-4" />
              <span className="hidden sm:inline">Catalog</span>
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/explore" className="gap-2">
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Explore</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
