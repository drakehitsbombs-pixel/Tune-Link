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
      {/* Full-viewport background with video/fallback */}
      <div className="fixed inset-0 z-0">
        {/* Static fallback - always present */}
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(200_15%_12%)] via-[hsl(210_10%_8%)] to-[hsl(220_15%_6%)]" />
        
        {/* Video - lazy loaded, respects reduced motion */}
        {!prefersReducedMotion && (
          <video
            autoPlay
            loop
            muted
            playsInline
            onLoadedData={() => setVideoLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
              videoLoaded ? "opacity-100" : "opacity-0"
            }`}
          >
            <source src={heroVideo} type="video/mp4" />
          </video>
        )}
        
        {/* Dark overlay - heavier for panel dominance */}
        <div className="absolute inset-0 bg-black/70" />
        
        {/* Vignette effect */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, transparent 0%, transparent 40%, rgba(0,0,0,0.4) 100%)"
          }}
        />
        
        {/* Subtle film grain overlay */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            backgroundRepeat: "repeat",
            backgroundSize: "150px 150px"
          }}
        />
      </div>

      {/* Main content - Poster Slab */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-8">
        {/* Poster Panel - flat, rectangular, poster-like */}
        <div className="w-[92%] md:w-[80%] lg:w-[75%] min-h-[85vh] bg-[hsl(40_20%_96%)] dark:bg-[hsl(40_5%_12%)] rounded-lg flex flex-col">
          
          {/* Integrated Navigation - inside the panel */}
          <nav className="flex items-center justify-between px-6 sm:px-10 py-6 border-b border-foreground/10">
            {/* Left */}
            <Link 
              to="/catalog" 
              className="text-xs tracking-wide text-primary hover:text-primary/80 transition-colors"
            >
              Catalog
            </Link>
            
            {/* Center */}
            <div className="flex items-center gap-8 sm:gap-12">
              <Link 
                to="/viewer" 
                className="text-xs tracking-wide text-primary hover:text-primary/80 transition-colors"
              >
                Viewer
              </Link>
              <Link 
                to="/explore" 
                className="text-xs tracking-wide text-primary hover:text-primary/80 transition-colors"
              >
                Explore
              </Link>
            </div>
            
            {/* Right */}
            <div className="flex items-center gap-4 sm:gap-6">
              <Link 
                to="/library" 
                className="text-xs tracking-wide text-primary hover:text-primary/80 transition-colors"
              >
                Library
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                {user ? (
                  <UserMenu />
                ) : (
                  <Link 
                    to="/auth" 
                    className="text-xs tracking-wide text-primary hover:text-primary/80 transition-colors"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </nav>

          {/* Poster Content - editorial layout, not centered */}
          <div className="flex-1 flex flex-col px-8 sm:px-12 lg:px-16 py-8">
            
            {/* Empty space above - pushes content down */}
            <div className="flex-[2]" />
            
            {/* Wordmark - large, in middle-lower area */}
            <h1 className="font-wordmark text-[4rem] sm:text-[6rem] md:text-[8rem] lg:text-[11rem] xl:text-[14rem] mb-3 flex items-baseline">
              <span className="text-foreground">TUNE</span>
              <span className="bg-primary text-primary-foreground px-[0.08em] py-[0.02em] -ml-[0.02em]">LINK</span>
            </h1>

            {/* Slogan - restrained, beneath wordmark */}
            <p className="font-slogan text-sm sm:text-base md:text-lg text-muted-foreground mb-1">
              FIND. CURVE. TUNE.
            </p>

            {/* Subtext - small, muted */}
            <p className="text-[11px] sm:text-xs text-muted-foreground/50 max-w-[280px] mb-0">
              Pick a model, generate EQ, export anywhere.
            </p>
            
            {/* Breathing space */}
            <div className="flex-[1.5]" />
            
            {/* Lower section - search + controls */}
            <div className="space-y-6 pb-4">
              {/* Search bar - minimal */}
              <form onSubmit={handleSearch} className="max-w-sm">
                <div className="relative">
                  <Search className="absolute left-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40" />
                  <Input
                    type="text"
                    placeholder="Search models..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-7 pr-3 h-9 text-xs bg-transparent border-0 border-b border-foreground/10 rounded-none focus-visible:ring-0 focus-visible:border-foreground/30 placeholder:text-muted-foreground/40"
                  />
                </div>
              </form>
              
              {/* Mode toggle + Browse link - inline, minimal */}
              <div className="flex items-center justify-between">
                {/* Subtle segmented text toggle */}
                <div className="flex items-center gap-0 text-[10px] tracking-wide">
                  <button
                    onClick={() => setMode("simple")}
                    className={`px-2 py-1 transition-colors ${
                      mode === "simple"
                        ? "text-foreground"
                        : "text-muted-foreground/40 hover:text-muted-foreground"
                    }`}
                  >
                    Simple
                  </button>
                  <span className="text-muted-foreground/20">/</span>
                  <button
                    onClick={() => setMode("pro")}
                    className={`px-2 py-1 transition-colors ${
                      mode === "pro"
                        ? "text-foreground"
                        : "text-muted-foreground/40 hover:text-muted-foreground"
                    }`}
                  >
                    Pro
                  </button>
                </div>
                
                {/* Browse catalog - small text link */}
                <Link
                  to="/catalog"
                  className="text-[10px] text-muted-foreground/50 hover:text-muted-foreground transition-colors"
                >
                  Browse catalog →
                </Link>
              </div>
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
