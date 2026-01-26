import { Link } from "react-router-dom";
import { Search, Zap, Target, Download, Headphones, Sparkles, Ear, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ModelSearch } from "@/components/search/ModelSearch";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";

const howItWorks = [
  {
    step: "01",
    icon: Search,
    title: "Search",
    description: "Find your headphone model in our database",
  },
  {
    step: "02",
    icon: Target,
    title: "Pick a goal",
    description: "Choose what you want to improve or match a target",
  },
  {
    step: "03",
    icon: Download,
    title: "Export preset",
    description: "Get your EQ preset for any app in one click",
  },
];

export default function Home() {
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 6);

  const getTypeIcon = (type: string) => {
    if (type === "iem") return <Ear className="w-4 h-4 text-muted-foreground" />;
    return <Headphones className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section - More whitespace, bolder typography */}
      <section className="py-20 md:py-28 lg:py-36">
        <div className="container-tight text-center">
          <h1 className="mb-5">
            Find your headphone.
            <br />
            <span className="text-gradient">Generate EQ in one click.</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-md mx-auto mb-12">
            See the frequency response curve, pick a target, and export a preset for any EQ app.
          </p>
          
          {/* Search Bar - clean, prominent */}
          <div className="relative max-w-lg mx-auto mb-16">
            <ModelSearch 
              placeholder="Search for a headphone model..."
              size="lg"
              className="w-full"
            />
          </div>

          {/* Mode Selection - minimal cards */}
          <div className="grid md:grid-cols-2 gap-4 max-w-xl mx-auto">
            <Link to="/viewer?mode=simple" className="block group">
              <div className="p-6 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors text-left">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="text-base">Simple Mode</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Pick a goal, generate EQ, and export. No technical knowledge required.
                </p>
              </div>
            </Link>

            <Link to="/viewer?mode=pro" className="block group">
              <div className="p-6 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors text-left">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                    <Zap className="w-4 h-4 text-foreground" />
                  </div>
                  <h3 className="text-base">Pro Mode</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Full control over targets, smoothing, band count, and more.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* How it Works - editorial layout */}
      <section className="section-sm">
        <div className="container-wide">
          <p className="label text-center mb-4">How it works</p>
          <h2 className="text-center mb-16">Three steps to better sound</h2>
          
          <div className="grid md:grid-cols-3 gap-12 max-w-4xl mx-auto">
            {howItWorks.map((item) => (
              <div key={item.title} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary mb-5">
                  <item.icon className="w-5 h-5 text-foreground" />
                </div>
                <h3 className="mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Models - cleaner grid */}
      <section className="section-sm">
        <div className="container-wide">
          <div className="flex items-baseline justify-between mb-10">
            <div>
              <p className="label mb-2">Popular</p>
              <h2>Featured models</h2>
            </div>
            <Link to="/catalog">
              <Button variant="ghost" size="sm" className="gap-1.5">
                View all
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {modelsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-4 rounded-lg bg-secondary/30 flex items-center gap-3">
                  <Skeleton className="w-10 h-10 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-1.5" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))
            ) : popularModels && popularModels.length > 0 ? (
              popularModels.map((model) => (
                <Link key={model.id} to={`/viewer/${model.id}`}>
                  <div className="p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      {getTypeIcon(model.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-foreground truncate">{model.full_name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span className="capitalize">{model.type}</span>
                        {model.price && (
                          <>
                            <span className="opacity-50">·</span>
                            <span>{model.price}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-16 text-muted-foreground">
                <Headphones className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium text-foreground mb-1">No models available</p>
                <p className="text-sm">Sync the index from the admin panel.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer - minimal */}
      <footer className="py-16 mt-auto border-t border-border/30">
        <div className="container-full text-center">
          <p className="text-sm text-muted-foreground mb-1.5">
            TuneLink is not affiliated with any headphone manufacturer.
          </p>
          <p className="text-xs text-muted-foreground/70">
            © 2025 TuneLink
          </p>
        </div>
      </footer>
    </div>
  );
}
