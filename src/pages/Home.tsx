import { Link, useNavigate } from "react-router-dom";
import { Search, ChevronDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";
import heroVideo from "@/assets/hero-background.mp4";

export default function Home() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mode, setMode] = useState<"simple" | "pro">("simple");
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 12);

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
      {/* Full-viewport background video */}
      <div className="fixed inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/60" />
      </div>

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
        {/* Poster Panel */}
        <div className="w-full max-w-2xl bg-card/95 backdrop-blur-xl rounded-3xl p-8 sm:p-12 lg:p-16 shadow-2xl">
          {/* Wordmark */}
          <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl font-bold tracking-tighter text-foreground text-center mb-4">
            TUNELINK
          </h1>

          {/* Headline */}
          <p className="text-xl sm:text-2xl font-display font-semibold text-foreground text-center tracking-wide mb-2">
            FIND. CURVE. TUNE.
          </p>

          {/* Subtext */}
          <p className="text-sm sm:text-base text-muted-foreground text-center mb-8">
            Pick a model, generate EQ, export anywhere.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search headphones or IEMs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 h-14 text-base bg-secondary/80 border-0 rounded-xl focus-visible:ring-primary"
              />
            </div>
          </form>

          {/* Mode toggles */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <button
              onClick={() => setMode("simple")}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === "simple"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              Simple
            </button>
            <button
              onClick={() => setMode("pro")}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                mode === "pro"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              Pro
            </button>
          </div>

          {/* Browse catalog link */}
          <div className="text-center">
            <Link
              to="/catalog"
              className="text-sm text-muted-foreground hover:text-primary transition-colors underline underline-offset-4"
            >
              Browse catalog
            </Link>
          </div>
        </div>
      </div>

      {/* Minimal scroll indicator */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20">
        <div className="flex flex-col items-center gap-2 text-white/60 animate-pulse">
          <span className="text-xs font-medium tracking-wider uppercase">Scroll</span>
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {/* Below-fold content */}
      <div className="relative z-10 bg-background">
        {/* Popular Models Section - Editorial List */}
        <section className="py-20 sm:py-28">
          <div className="max-w-4xl mx-auto px-6 sm:px-8">
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Popular Models
              </h2>
              <Link to="/catalog">
                <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground text-xs hover:text-foreground">
                  View all
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            </div>

            {/* Editorial 2-column list */}
            {modelsLoading ? (
              <div className="grid md:grid-cols-2 gap-x-12">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="py-4 border-b border-border">
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            ) : popularModels && popularModels.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-x-12">
                {popularModels.map((model) => (
                  <Link
                    key={model.id}
                    to={`/viewer/${model.id}`}
                    className="group flex items-center justify-between py-4 border-b border-border hover:border-primary/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground group-hover:underline underline-offset-4 truncate">
                        {model.full_name}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                        <span className="capitalize">{model.type}</span>
                        {model.price && (
                          <>
                            <span className="opacity-40">·</span>
                            <span>{model.price}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-4" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground border-y border-border">
                <p className="text-sm">No models available</p>
              </div>
            )}
          </div>
        </section>

        {/* Getting Started Section */}
        <section className="py-20 sm:py-28 border-t border-border">
          <div className="max-w-4xl mx-auto px-6 sm:px-8">
            <div className="flex items-center justify-between mb-12">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Getting Started
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-8">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-display font-bold">1</span>
                </div>
                <h3 className="font-display font-semibold text-foreground">Find Your Model</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Search our database of headphones and IEMs with frequency response data.
                </p>
              </div>

              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-display font-bold">2</span>
                </div>
                <h3 className="font-display font-semibold text-foreground">Generate EQ</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pick a target curve and let the algorithm create your custom preset.
                </p>
              </div>

              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-display font-bold">3</span>
                </div>
                <h3 className="font-display font-semibold text-foreground">Export Anywhere</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Download for Wavelet, PowerAmp, Peace, or any parametric EQ app.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 sm:py-28 border-t border-border">
          <div className="max-w-2xl mx-auto px-6 sm:px-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground mb-4">
              Ready to find your sound?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Browse our catalog of headphones and IEMs, compare frequency responses, and generate custom EQ presets.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="gap-2">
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
        <footer className="py-12 border-t border-border">
          <div className="max-w-4xl mx-auto px-6 sm:px-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
              <Link to="/" className="font-display text-lg font-bold text-foreground">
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
    </div>
  );
}
