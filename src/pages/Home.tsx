import { Link } from "react-router-dom";
import { Search, Zap, Target, Download, Headphones, Sparkles, Ear } from "lucide-react";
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
  // Fetch some popular models from the database
  const { data: popularModels, isLoading: modelsLoading } = useHeadphoneModels("", 6);

  const getTypeIcon = (type: string) => {
    if (type === "iem") return <Ear className="w-5 h-5 text-muted-foreground" />;
    return <Headphones className="w-5 h-5 text-muted-foreground" />;
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="py-12 md:py-20 px-4">
        <div className="container-tight text-center">
          <h1 className="font-display text-3xl md:text-5xl font-bold mb-5 leading-tight">
            Find your headphone.{" "}
            <span className="text-gradient">See the curve.</span>
            <br />
            Generate EQ in one click.
          </h1>
          
          {/* Big Search Bar with Autocomplete */}
          <div className="relative max-w-xl mx-auto mt-8 mb-10">
            <ModelSearch 
              placeholder="Search for a headphone model..."
              size="lg"
              className="w-full"
            />
          </div>

          {/* Mode Selection Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <Link to="/viewer?mode=simple">
              <Card className="glass-card card-interactive cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-all duration-200">
                    <Sparkles className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">Simple Mode</CardTitle>
                  <CardDescription>Recommended for most users</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Pick a goal, generate EQ, and export. No technical knowledge required.
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link to="/viewer?mode=pro">
              <Card className="glass-card card-interactive cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-3 group-hover:bg-secondary/80 transition-all duration-200">
                    <Zap className="w-6 h-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">Pro Mode</CardTitle>
                  <CardDescription>For advanced users</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Full control over targets, smoothing, band count, and more.
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-14 bg-card/30">
        <div className="container-wide">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-10">
            How it works
          </h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {howItWorks.map((step, index) => (
              <div key={step.title} className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 relative">
                  <step.icon className="w-7 h-7 text-primary" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Models */}
      <section className="py-14">
        <div className="container-wide">
          <div className="flex items-center justify-between mb-10">
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Popular models
            </h2>
            <Link to="/catalog">
              <Button variant="ghost" size="sm">
                View all models →
              </Button>
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {modelsLoading ? (
              // Loading skeletons
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="glass-card">
                  <CardContent className="p-4 flex items-center gap-4">
                    <Skeleton className="w-10 h-10 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-3/4 mb-2" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : popularModels && popularModels.length > 0 ? (
              popularModels.map((model) => (
                <Link key={model.id} to={`/viewer/${model.id}`}>
                  <Card className="glass-card card-interactive cursor-pointer">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                        {getTypeIcon(model.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{model.full_name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="capitalize">{model.type}</span>
                          {model.price && (
                            <>
                              <span>•</span>
                              <span>{model.price}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <Headphones className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No models available yet.</p>
                <p className="text-sm">Sync the Squiglink index from the admin panel.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="container-wide text-center">
          <p className="text-sm text-muted-foreground">
            TuneLink is not affiliated with any headphone manufacturer. Frequency response data is sourced from community measurements.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            © 2025 TuneLink. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
