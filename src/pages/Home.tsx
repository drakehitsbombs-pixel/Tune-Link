import { useState, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Zap, Target, Download, Headphones, Sparkles, Ear } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import modelsData from "@/data/models.json";
import { HeadphoneModel } from "@/types/audio";

const models = modelsData as HeadphoneModel[];

const popularModelIds = ["hd600", "dt770-80", "sundara", "blessing2", "hd560s", "k371"];
const popularModels = models.filter(m => popularModelIds.includes(m.id));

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
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredModels = useMemo(() => {
    if (!searchQuery) return models.slice(0, 8);
    const query = searchQuery.toLowerCase();
    return models.filter(
      m =>
        m.name.toLowerCase().includes(query) ||
        m.brand.toLowerCase().includes(query) ||
        m.tags.some(t => t.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  const handleSelectModel = useCallback((modelId: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    navigate(`/model/${modelId}?mode=simple`);
  }, [navigate]);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4">
        <div className="container-tight text-center">
          <h1 className="font-display text-3xl md:text-5xl font-bold mb-6 leading-tight">
            Find your headphone.{" "}
            <span className="text-gradient">See the curve.</span>
            <br />
            Generate EQ in one click.
          </h1>
          
          {/* Big Search Bar with Autocomplete */}
          <div className="relative max-w-xl mx-auto mt-10 mb-12">
            <Popover open={searchOpen} onOpenChange={setSearchOpen}>
              <PopoverTrigger asChild>
                <div className="relative cursor-pointer">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input 
                    placeholder="Search for a headphone model..." 
                    className="pl-12 pr-4 py-6 text-lg bg-card border-border rounded-xl shadow-lg cursor-pointer"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (!searchOpen) setSearchOpen(true);
                    }}
                    onFocus={() => setSearchOpen(true)}
                  />
                </div>
              </PopoverTrigger>
              <PopoverContent 
                className="w-[var(--radix-popover-trigger-width)] p-0 bg-card border-border" 
                align="start"
                sideOffset={4}
              >
                <Command className="bg-transparent">
                  <CommandList>
                    <CommandEmpty>No models found.</CommandEmpty>
                    <CommandGroup heading="Models">
                      {filteredModels.map((model) => (
                        <CommandItem
                          key={model.id}
                          value={`${model.brand} ${model.name}`}
                          onSelect={() => handleSelectModel(model.id)}
                          className="cursor-pointer"
                        >
                          <div className="flex items-center gap-3 w-full">
                            {model.type === "IEM" ? (
                              <Ear className="w-4 h-4 text-primary shrink-0" />
                            ) : (
                              <Headphones className="w-4 h-4 text-primary shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">
                                {model.brand} {model.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {model.type} • {model.tags.slice(0, 2).join(", ")}
                              </p>
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Mode Selection Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <Link to="/model/hd600?mode=simple">
              <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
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

            <Link to="/model/hd600?mode=pro">
              <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group h-full">
                <CardHeader className="pb-3">
                  <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-3 group-hover:bg-secondary/80 transition-colors">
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
      <section className="py-16 bg-card/30">
        <div className="container-wide">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-12">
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
      <section className="py-16">
        <div className="container-wide">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-center mb-12">
            Popular models
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {popularModels.map((model) => (
              <Link key={model.id} to={`/model/${model.id}?mode=simple`}>
                <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                      {model.type === "IEM" ? (
                        <Ear className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <Headphones className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{model.brand} {model.name}</p>
                      <p className="text-xs text-muted-foreground">{model.type}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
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
