import { memo } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { UserMenu } from "@/components/nav/UserMenu";
import { useAuthContext } from "@/contexts/AuthContext";

export const TopNav = memo(function TopNav() {
  const { user } = useAuthContext();

  return (
    <nav className="flex items-center justify-between px-6 sm:px-8 lg:px-10 py-5 sm:py-6 flex-shrink-0">
      {/* Left */}
      <Link 
        to="/catalog" 
        className="nav-link text-[hsl(var(--accent))] hover:opacity-70 transition-opacity"
      >
        Catalog
      </Link>
      
      {/* Center */}
      <div className="flex items-center gap-10 sm:gap-16">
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
      
      {/* Right */}
      <div className="flex items-center gap-6">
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
