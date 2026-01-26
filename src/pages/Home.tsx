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
        {/* Popular Models Section */}
        <section className="py-24 sm:py-32">
          <div className="max-w-3xl mx-auto px-8 sm:px-10">
            <div className="flex items-center justify-between mb-14">
              <span className="nav-link text-muted-foreground">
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
            <span className="nav-link text-muted-foreground block mb-14">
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
