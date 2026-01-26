import { Link } from "react-router-dom";
import { Search, Zap, Target, Download, Headphones, Sparkles, Ear, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ModelSearch } from "@/components/search/ModelSearch";
import { useHeadphoneModels } from "@/hooks/useHeadphoneModels";

const howItWorks = [
  {
    icon: Search,
    title: "Search",
    description: "Find your headphone model in our database",
  },
  {
    icon: Target,
    title: "Pick a goal",
    description: "Choose what you want to improve or match a target",
  },
  {
    icon: Download,
    title: "Export preset",
    description: "Get your EQ preset for any app in one click",
  },
];

export default function Home() {
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 6);

  const getTypeIcon = (type: string) => {
    if (type === "iem") return <Ear className="w-5 h-5 text-muted-foreground" />;
    return <Headphones className="w-5 h-5 text-muted-foreground" />;
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="py-16 md:py-24 lg:py-28">
        <div className="container-tight text-center">
          <h1 className="mb-6">
            Find your headphone.{" "}
            <span className="text-gradient">See the curve.</span>
            <br />
            Generate EQ in one click.
          </h1>
          
          {/* Search Bar */}
          <div className="relative max-w-xl mx-auto mt-10 mb-14">
            <ModelSearch 
              placeholder="Search for a headphone model..."
              size="lg"
              className="w-full"
            />
          </div>

          {/* Mode Selection Cards */}
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8 max-w-2xl mx-auto">
            <Link to="/viewer?mode=simple" className="block">
              <div className="surface surface-interactive p-8 h-full text-left">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <h3 className="mb-2">Simple Mode</h3>
                <p className="text-sm text-muted-foreground mb-4">Recommended for most users</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Pick a goal, generate EQ, and export. No technical knowledge required.
                </p>
              </div>
            </Link>

            <Link to="/viewer?mode=pro" className="block">
              <div className="surface surface-interactive p-8 h-full text-left">
                <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-5">
                  <Zap className="w-5 h-5 text-foreground" />
                </div>
                <h3 className="mb-2">Pro Mode</h3>
                <p className="text-sm text-muted-foreground mb-4">For advanced users</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Full control over targets, smoothing, band count, and more.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="section-sm bg-card/30">
        <div className="container-wide">
          <h2 className="text-center mb-12">How it works</h2>
          <div className="grid md:grid-cols-3 gap-10 max-w-4xl mx-auto">
            {howItWorks.map((step, index) => (
              <div key={step.title} className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5 relative">
                  <step.icon className="w-6 h-6 text-primary" />
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Models */}
      <section className="section-sm">
        <div className="container-wide">
          <div className="flex items-center justify-between mb-10">
            <h2>Popular models</h2>
            <Link to="/catalog">
              <Button variant="ghost" size="sm" className="gap-2">
                View all models
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {modelsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="surface p-5 flex items-center gap-4">
                  <Skeleton className="w-11 h-11 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))
            ) : popularModels && popularModels.length > 0 ? (
              popularModels.map((model) => (
                <Link key={model.id} to={`/viewer/${model.id}`}>
                  <div className="surface surface-interactive p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                      {getTypeIcon(model.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{model.full_name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span className="capitalize">{model.type}</span>
                        {model.price && (
                          <>
                            <span>•</span>
                            <span>{model.price}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                <Headphones className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium text-foreground mb-1">No models available yet.</p>
                <p className="text-sm">Sync the Squiglink index from the admin panel.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-card/30 mt-auto">
        <div className="container-full text-center">
          <p className="text-sm text-muted-foreground mb-2">
            TuneLink is not affiliated with any headphone manufacturer. Frequency response data is sourced from community measurements.
          </p>
          <p className="text-xs text-muted-foreground">
            © 2025 TuneLink. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
