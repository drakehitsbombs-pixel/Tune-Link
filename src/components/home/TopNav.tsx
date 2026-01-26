import { memo } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { UserMenu } from "@/components/nav/UserMenu";
import { useAuthContext } from "@/contexts/AuthContext";

const NavLink = memo(function NavLink({ 
  to, 
  children, 
  className = "" 
}: { 
  to: string; 
  children: React.ReactNode; 
  className?: string;
}) {
  return (
    <Link 
      to={to} 
      className={`text-xs font-medium uppercase tracking-[0.1em] text-[hsl(var(--accent))] hover:opacity-60 transition-opacity duration-150 ${className}`}
    >
      {children}
    </Link>
  );
});

export const TopNav = memo(function TopNav() {
  const { user } = useAuthContext();

  return (
    <nav className="flex items-center justify-between">
      {/* Left */}
      <div className="flex-1 flex justify-start">
        <NavLink to="/catalog">Catalog</NavLink>
      </div>
      
      {/* Center */}
      <div className="flex items-center gap-6 sm:gap-10">
        <NavLink to="/viewer">Viewer</NavLink>
        <NavLink to="/explore">Explore</NavLink>
      </div>
      
      {/* Right */}
      <div className="flex-1 flex items-center justify-end gap-4 sm:gap-5">
        <NavLink to="/library" className="hidden sm:block">Library</NavLink>
        <ThemeToggle />
        {user ? (
          <UserMenu />
        ) : (
          <NavLink to="/auth">Sign In</NavLink>
        )}
      </div>
    </nav>
  );
});
