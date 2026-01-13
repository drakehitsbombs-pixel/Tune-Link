import { Headphones } from "lucide-react";
import { Link } from "react-router-dom";

export function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container-wide py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
          <Headphones className="w-6 h-6 text-primary" />
          <span className="font-display font-semibold text-lg">Custom EQ Tune-Up</span>
        </Link>
      </div>
    </header>
  );
}
