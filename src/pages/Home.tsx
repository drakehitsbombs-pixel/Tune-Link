import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";
import { BackgroundMedia } from "@/components/home/BackgroundMedia";
import { HeroPanel } from "@/components/home/HeroPanel";

export default function Home() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 12);

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background */}
      <BackgroundMedia prefersReducedMotion={prefersReducedMotion} />

      {/* Hero section */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <HeroPanel prefersReducedMotion={prefersReducedMotion} />
      </div>

      {/* Below-fold content */}
      <div className="relative z-10 bg-background">
        {/* Popular Models Section - tightened */}
        <section className="py-16 sm:py-20">
          <div className="max-w-2xl mx-auto px-6 sm:px-8">
            <div className="flex items-center justify-between mb-10">
              <span className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Popular Models
              </span>
              <Link to="/catalog">
                <Button variant="ghost" size="sm" className="gap-1 text-xs h-8">
                  View all
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>

            {/* Minimal 2-column list */}
            {modelsLoading ? (
              <div className="grid md:grid-cols-2 gap-x-12">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="py-4 border-b border-border/30">
                    <Skeleton className="h-4 w-3/4 mb-1.5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                ))}
              </div>
            ) : popularModels && popularModels.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-x-12">
                {popularModels.slice(0, 8).map((model) => (
                  <Link
                    key={model.id}
                    to={`/viewer/${model.id}`}
                    className="group flex items-center justify-between py-4 border-b border-border/30 hover:border-foreground/20 transition-colors duration-150"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors duration-150 truncate">
                        {model.full_name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span className="capitalize">{model.type}</span>
                        {model.price && (
                          <>
                            <span className="opacity-30">·</span>
                            <span>{model.price}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-shrink-0 ml-3" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground border-y border-border/30">
                <p className="text-sm">No models available</p>
              </div>
            )}
          </div>
        </section>

        {/* Getting Started Section - compact */}
        <section className="py-16 sm:py-20 border-t border-border/20">
          <div className="max-w-2xl mx-auto px-6 sm:px-8">
            <span className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground block mb-10">
              Getting Started
            </span>

            <div className="grid sm:grid-cols-3 gap-8 sm:gap-6">
              <div className="space-y-2">
                <span className="font-display text-2xl text-primary">01</span>
                <h3 className="text-sm font-medium text-foreground">Find Your Model</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Search our database of headphones with frequency response data.
                </p>
              </div>

              <div className="space-y-2">
                <span className="font-display text-2xl text-primary">02</span>
                <h3 className="text-sm font-medium text-foreground">Generate EQ</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Pick a target curve and create your custom preset.
                </p>
              </div>

              <div className="space-y-2">
                <span className="font-display text-2xl text-primary">03</span>
                <h3 className="text-sm font-medium text-foreground">Export Anywhere</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Download for Wavelet, PowerAmp, Peace, or any EQ app.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section - compact */}
        <section className="py-16 sm:py-20 border-t border-border/20">
          <div className="max-w-md mx-auto px-6 sm:px-8 text-center">
            <h2 className="font-display text-3xl sm:text-4xl text-foreground mb-3">
              READY TO FIND YOUR SOUND?
            </h2>
            <p className="text-xs text-muted-foreground mb-8 max-w-xs mx-auto leading-relaxed">
              Browse our catalog, compare frequency responses, and generate custom EQ presets.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
              <Button asChild size="default" className="rounded-md">
                <Link to="/catalog">Browse Catalog</Link>
              </Button>
              <Button variant="outline" size="default" asChild className="rounded-md">
                <Link to="/explore">Explore Tunes</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Footer - minimal */}
        <footer className="py-10 border-t border-border/20">
          <div className="max-w-2xl mx-auto px-6 sm:px-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
              <span className="font-display text-xl text-foreground">TUNELINK</span>

              <nav className="flex flex-wrap gap-6 text-xs text-muted-foreground">
                <Link to="/catalog" className="hover:text-foreground transition-colors duration-150">
                  Catalog
                </Link>
                <Link to="/explore" className="hover:text-foreground transition-colors duration-150">
                  Explore
                </Link>
                <Link to="/viewer" className="hover:text-foreground transition-colors duration-150">
                  Viewer
                </Link>
              </nav>
            </div>

            <p className="text-[10px] text-muted-foreground/60 mt-6">
              © {new Date().getFullYear()} TuneLink. Not affiliated with any headphone manufacturer.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
