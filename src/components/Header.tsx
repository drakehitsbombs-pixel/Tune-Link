import { Link } from "react-router-dom";

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-sm">
      <nav className="flex items-center justify-between px-8 py-5">
        <Link 
          to="/catalog" 
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Catalog
        </Link>
        
        <Link 
          to="/explore" 
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Explore
        </Link>
        
        <Link 
          to="/learn" 
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          About
        </Link>
        
        <Link 
          to="/checkout" 
          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Get Started
        </Link>
      </nav>
    </header>
  );
}
