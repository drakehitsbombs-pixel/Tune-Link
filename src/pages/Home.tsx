import { Link, useNavigate } from "react-router-dom";
import { Search, ChevronDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";
import { useAuthContext } from "@/contexts/AuthContext";
import { UserMenu } from "@/components/nav/UserMenu";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import heroVideo from "@/assets/hero-background.mp4";

export default function Home() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mode, setMode] = useState<"simple" | "pro">("simple");
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 12);
  const { user } = useAuthContext();

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/catalog");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Full-bleed background video - texture only, blurred, darkened */}
      <div className="fixed inset-0 z-0">
        {/* Static fallback */}
        <div className="absolute inset-0 bg-[hsl(210_15%_8%)]" />
        
        {/* Video - blurred texture */}
        {!prefersReducedMotion && (
          <video
            autoPlay
            loop
            muted
            playsInline
            onLoadedData={() => setVideoLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover blur-sm scale-105 transition-opacity duration-1000 ${
              videoLoaded ? "opacity-60" : "opacity-0"
            }`}
          >
            <source src={heroVideo} type="video/mp4" />
          </video>
        )}
        
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/50" />
      </div>

      {/* Hero section */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6">
        {/* Hero Panel - 84vw × 78vh, 18px radius */}
        <div 
          className="relative bg-card overflow-hidden flex flex-col"
          style={{
            width: '84vw',
            height: '78vh',
            maxWidth: '1400px',
            borderRadius: '18px',
          }}
        >
          {/* Navigation - small, at top */}
          <nav className="flex items-center justify-between px-6 sm:px-8 lg:px-10 py-4 sm:py-5 flex-shrink-0">
            {/* Left */}
            <Link 
              to="/catalog" 
              className="nav-link text-primary hover:text-primary/70 transition-colors"
            >
              Catalog
            </Link>
            
            {/* Center */}
            <div className="flex items-center gap-8 sm:gap-14">
              <Link 
                to="/viewer" 
                className="nav-link text-primary hover:text-primary/70 transition-colors"
              >
                Viewer
              </Link>
              <Link 
                to="/explore" 
                className="nav-link text-primary hover:text-primary/70 transition-colors"
              >
                Explore
              </Link>
            </div>
            
            {/* Right */}
            <div className="flex items-center gap-5 sm:gap-6">
              <Link 
                to="/library" 
                className="nav-link text-primary hover:text-primary/70 transition-colors hidden sm:block"
              >
                Library
              </Link>
              <ThemeToggle />
              {user ? (
                <UserMenu />
              ) : (
                <Link 
                  to="/auth" 
                  className="nav-link text-primary hover:text-primary/70 transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </nav>

          {/* Empty gallery space + wordmark anchored bottom-left */}
          <div className="flex-1 relative">
            {/* Wordmark - very large, cropped by panel edge */}
            <h1 
              className="font-wordmark absolute bottom-0 left-0 flex items-end"
              style={{
                fontSize: 'clamp(5rem, 18vw, 16rem)',
                lineHeight: '0.82',
                marginBottom: '-0.06em',
                marginLeft: '-0.02em',
              }}
            >
              <span className="text-foreground pl-5 sm:pl-7 lg:pl-9">TUNE</span>
              <span 
                className="bg-primary text-primary-foreground"
                style={{
                  padding: '0.08em 0.06em 0.14em 0.06em',
                }}
              >
                LINK
              </span>
            </h1>
          </div>
          
          {/* Bottom bar - audio wave + scroll down */}
          <div className="flex items-center justify-center gap-4 py-3 flex-shrink-0 w-full bg-primary">
            {/* Audio wave animation */}
            <div className="flex items-end gap-[3px] h-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-[3px] bg-primary-foreground/80 rounded-full wave-bar"
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
            
            {/* Scroll down text */}
            <span className="nav-link text-[11px] text-primary-foreground">
              scroll down
            </span>
            
            {/* Audio wave animation (mirrored) */}
            <div className="flex items-end gap-[3px] h-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-[3px] bg-primary-foreground/80 rounded-full wave-bar"
                  style={{ animationDelay: `${(4 - i) * 0.1}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Below-fold content */}
      <div className="relative z-10 bg-background">
        {/* Popular Models Section */}
        <section className="py-24 sm:py-32">
          <div className="max-w-3xl mx-auto px-8 sm:px-10">
            <div className="flex items-center justify-between mb-14">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest">
                Popular Models
              </span>
              <Link to="/catalog">
                <Button variant="ghost" size="sm" className="gap-1 text-xs">
                  View all
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>

            {/* Editorial 2-column list */}
            {modelsLoading ? (
              <div className="grid md:grid-cols-2 gap-x-16">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="py-5 border-b border-border/50">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                ))}
              </div>
            ) : popularModels && popularModels.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-x-16">
                {popularModels.map((model) => (
                  <Link
                    key={model.id}
                    to={`/viewer/${model.id}`}
                    className="group flex items-center justify-between py-5 border-b border-border/50 hover:border-foreground/20 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground group-hover:underline underline-offset-4 truncate">
                        {model.full_name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span className="capitalize">{model.type}</span>
                        {model.price && (
                          <>
                            <span className="opacity-30">·</span>
                            <span>{model.price}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-4" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground border-y border-border/50">
                <p className="text-sm">No models available</p>
              </div>
            )}
          </div>
        </section>

        {/* Getting Started Section */}
        <section className="py-24 sm:py-32 border-t border-border/40">
          <div className="max-w-3xl mx-auto px-8 sm:px-10">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest block mb-14">
              Getting Started
            </span>

            <div className="grid sm:grid-cols-3 gap-12 sm:gap-10">
              <div className="space-y-4">
                <span className="font-display text-4xl text-primary">01</span>
                <h3 className="text-base font-medium text-foreground">Find Your Model</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Search our database of headphones and IEMs with frequency response data.
                </p>
              </div>

              <div className="space-y-4">
                <span className="font-display text-4xl text-primary">02</span>
                <h3 className="text-base font-medium text-foreground">Generate EQ</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pick a target curve and let the algorithm create your custom preset.
                </p>
              </div>

              <div className="space-y-4">
                <span className="font-display text-4xl text-primary">03</span>
                <h3 className="text-base font-medium text-foreground">Export Anywhere</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Download for Wavelet, PowerAmp, Peace, or any parametric EQ app.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 sm:py-32 border-t border-border/40">
          <div className="max-w-xl mx-auto px-8 sm:px-10 text-center">
            <h2 className="font-display text-4xl sm:text-5xl text-foreground mb-4">
              READY TO FIND YOUR SOUND?
            </h2>
            <p className="text-sm text-muted-foreground mb-10 max-w-sm mx-auto leading-relaxed">
              Browse our catalog, compare frequency responses, and generate custom EQ presets.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/catalog">
                  Browse Catalog
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link to="/explore">Explore Tunes</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-16 border-t border-border/40">
          <div className="max-w-3xl mx-auto px-8 sm:px-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8">
              <span className="font-display text-2xl text-foreground">
                TUNELINK
              </span>

              <nav className="flex flex-wrap gap-8 text-xs text-muted-foreground">
                <Link to="/catalog" className="hover:text-foreground transition-colors">
                  Catalog
                </Link>
                <Link to="/explore" className="hover:text-foreground transition-colors">
                  Explore
                </Link>
                <Link to="/viewer" className="hover:text-foreground transition-colors">
                  Viewer
                </Link>
              </nav>
            </div>

            <p className="text-[11px] text-muted-foreground mt-10">
              © {new Date().getFullYear()} TuneLink. Not affiliated with any headphone manufacturer.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
