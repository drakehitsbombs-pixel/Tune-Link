import { memo } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { UserMenu } from "@/components/nav/UserMenu";
import { useAuthContext } from "@/contexts/AuthContext";

export const TopNav = memo(function TopNav() {
  const { user } = useAuthContext();

  return (
    <nav className="flex items-center justify-between py-4 sm:py-5 flex-shrink-0">
      {/* Left - single item */}
      <div className="flex-1 flex justify-start">
        <Link 
          to="/catalog" 
          className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity"
        >
          Catalog
        </Link>
      </div>
      
      {/* Center - evenly spaced */}
      <div className="flex items-center gap-8 sm:gap-12">
        <Link 
          to="/viewer" 
          className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity"
        >
          Viewer
        </Link>
        <Link 
          to="/explore" 
          className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity"
        >
          Explore
        </Link>
      </div>
      
      {/* Right - group */}
      <div className="flex-1 flex items-center justify-end gap-5 sm:gap-6">
        <Link 
          to="/library" 
          className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity hidden sm:block"
        >
          Library
        </Link>
        <ThemeToggle />
        {user ? (
          <UserMenu />
        ) : (
          <Link 
            to="/auth" 
            className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity"
          >
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
});
