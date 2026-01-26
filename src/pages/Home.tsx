import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";

export default function Home() {
  const { data: trendingModels, isLoading: modelsLoading } = useHeadphoneModels("", 6);

  return (
    <div className="flex flex-col min-h-[calc(100vh-56px)]">
      {/* Hero Section - Clean, minimal, centered */}
      <section className="relative flex-1 flex flex-col bg-card">
        {/* Main content - Large centered typography */}
        <div className="flex-1 flex items-center justify-center px-8">
          <h1 className="text-[14vw] sm:text-[12vw] md:text-[10vw] lg:text-[8vw] font-bold tracking-tighter text-muted-foreground/20 leading-none select-none text-center">
            TUNE<span className="text-foreground/15">LINK</span>
          </h1>
        </div>
        
        {/* Bottom scroll indicator bar */}
        <div className="bg-primary overflow-hidden">
          <div className="flex animate-marquee whitespace-nowrap py-2.5">
            {[...Array(16)].map((_, i) => (
              <span key={i} className="mx-6 text-xs font-medium text-primary-foreground flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground/60" />
                scroll down
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Models Section */}
      <section className="py-16 sm:py-24 bg-background">
        <div className="max-w-4xl mx-auto px-8">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Popular Models
            </h2>
            <Link to="/catalog">
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground text-xs">
                View all
                <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
            {modelsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-4">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : trendingModels && trendingModels.length > 0 ? (
              trendingModels.map((model) => (
                <Link 
                  key={model.id} 
                  to={`/viewer/${model.id}`}
                  className="group py-4 border-b border-border hover:border-primary transition-colors"
                >
                  <p className="font-medium text-sm text-foreground group-hover:text-primary transition-colors truncate mb-1">
                    {model.full_name}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{model.type}</span>
                    {model.price && (
                      <>
                        <span className="opacity-40">·</span>
                        <span>{model.price}</span>
                      </>
                    )}
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <p className="text-sm">No models available</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 sm:py-24 bg-card border-t border-border">
        <div className="max-w-2xl mx-auto px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">
            Find your perfect sound
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Browse our catalog of headphones and IEMs, compare frequency responses, and generate custom EQ presets.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild>
              <Link to="/catalog" className="gap-2">
                Browse Catalog
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/explore">Explore Tunes</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-background border-t border-border">
        <div className="max-w-4xl mx-auto px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <Link to="/" className="text-sm font-semibold text-foreground">
              TuneLink
            </Link>
            
            <nav className="flex flex-wrap gap-6 text-sm text-muted-foreground">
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
          
          <p className="text-xs text-muted-foreground mt-8">
            © {new Date().getFullYear()} TuneLink. Not affiliated with any headphone manufacturer.
          </p>
        </div>
      </footer>
    </div>
  );
}
