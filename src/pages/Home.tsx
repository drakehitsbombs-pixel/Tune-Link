import { useState, useCallback, useMemo, memo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Headphones, Ear, ChevronDown, ChevronUp, Sliders, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ModelSearch } from "@/components/search/ModelSearch";
import { useHeadphoneModels, useHeadphoneBrands } from "@/hooks/useHeadphoneModels";
import { useExploreTunes } from "@/hooks/useTunes";
import { cn } from "@/lib/utils";
import type { SearchableModel } from "@/hooks/useModelSearch";

// Memoized type icon getter
const getTypeIcon = (type: string) => {
  if (type === "iem") return <Ear className="w-4 h-4" />;
  return <Headphones className="w-4 h-4" />;
};

export default function Home() {
  const navigate = useNavigate();
  const [selectedModel, setSelectedModel] = useState<SearchableModel | null>(null);
  const [isProMode, setIsProMode] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Fetch data for rails
  const { data: trendingModels, isLoading: modelsLoading } = useHeadphoneModels("", 8);
  const { data: communityTunes, isLoading: tunesLoading } = useExploreTunes({}, 6);
  const { data: brands } = useHeadphoneBrands();

  const handleModelSelect = useCallback((model: SearchableModel, variantIndex?: number) => {
    setSelectedModel(model);
  }, []);

  const handleOpenViewer = useCallback(() => {
    if (selectedModel) {
      navigate(`/viewer/${selectedModel.id}?mode=${isProMode ? 'pro' : 'simple'}`);
    }
  }, [selectedModel, isProMode, navigate]);

  const handleGenerateEQ = useCallback(() => {
    if (selectedModel) {
      navigate(`/viewer/${selectedModel.id}?mode=${isProMode ? 'pro' : 'simple'}&autoGenerate=true`);
    }
  }, [selectedModel, isProMode, navigate]);

  const handleClearModel = useCallback(() => {
    setSelectedModel(null);
  }, []);

  const handleToggleFilters = useCallback(() => {
    setShowFilters(prev => !prev);
  }, []);

  const handleScrollToTool = useCallback(() => {
    document.getElementById('tool-module')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  // Memoized bar heights for curve preview
  const curveBarHeights = useMemo(() => [20, 35, 50, 65, 80, 70, 55, 40, 45, 60, 75, 55], []);

  return (
    <div className="flex flex-col min-h-[calc(100vh-60px)]">
      {/* Hero Section - Two Column */}
      <section className="relative py-16 md:py-24 lg:py-32 overflow-hidden">
        {/* Accent glow for hero */}
        <div className="bg-glow-accent" aria-hidden="true" />
        <div className="bg-glow-accent !left-auto !right-[5%] !top-[30%] !opacity-50" aria-hidden="true" />
        <div className="container-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            {/* Left Column - Headlines */}
            <div className="max-w-xl">
              <h1 className="mb-6">
                Make your headphones
                <br />
                sound <span className="text-gradient">exactly right.</span>
              </h1>
              
              <p className="text-lg text-muted-foreground mb-8 max-w-md">
                See the frequency response, compare to targets, and generate EQ presets in seconds.
              </p>
              
              <Button 
                variant="default" 
                size="lg" 
                className="gap-2"
                onClick={handleScrollToTool}
              >
                Search your gear
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Right Column - Tool Module */}
            <div id="tool-module" className="w-full">
              <div className="rounded-xl bg-card p-6 shadow-lg">
                {/* Search */}
                <div className="mb-4">
                  <ModelSearch 
                    placeholder="Search for your headphone or IEM..."
                    size="lg"
                    className="w-full"
                    onSelect={handleModelSelect}
                  />
                </div>

                {/* Filters Toggle */}
                <button
                  onClick={handleToggleFilters}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Filters
                  {showFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {/* Collapsible Filters */}
                {showFilters && (
                  <div className="flex gap-3 mb-4 pb-4 border-b border-border/50">
                    <Select value={brandFilter} onValueChange={setBrandFilter}>
                      <SelectTrigger className="w-[140px] h-9 bg-secondary border-0 text-sm">
                        <SelectValue placeholder="Brand" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        <SelectItem value="all">All Brands</SelectItem>
                        {brands?.map((brand) => (
                          <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="w-[120px] h-9 bg-secondary border-0 text-sm">
                        <SelectValue placeholder="Type" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="iem">IEM</SelectItem>
                        <SelectItem value="headphone">Headphone</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Selected Model Preview */}
                {selectedModel ? (
                  <div className="space-y-4">
                    {/* Model Info */}
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                      <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground">
                        {getTypeIcon(selectedModel.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{selectedModel.fullName}</p>
                        <p className="text-xs text-muted-foreground capitalize">{selectedModel.type}</p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={handleClearModel}
                        className="text-xs"
                      >
                        Clear
                      </Button>
                    </div>

                    {/* Curve Preview Placeholder */}
                    <div className="aspect-[2/1] rounded-lg bg-secondary/30 flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-full h-12 flex items-end justify-center gap-0.5 mb-2">
                          {curveBarHeights.map((h, i) => (
                            <div 
                              key={i} 
                              className="w-1.5 bg-primary/40 rounded-t"
                              style={{ height: `${h}%` }}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">Frequency response preview</p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button 
                        variant="outline" 
                        className="flex-1"
                        onClick={handleOpenViewer}
                      >
                        Open in Viewer
                      </Button>
                      <Button 
                        variant="default" 
                        className="flex-1"
                        onClick={handleGenerateEQ}
                      >
                        Generate EQ
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Headphones className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Search and select a model to get started</p>
                  </div>
                )}

                {/* Simple/Pro Toggle */}
                <div className="mt-6 pt-4 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{isProMode ? "Pro Mode" : "Simple Mode"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {isProMode 
                          ? "Full control over targets, smoothing, and filters" 
                          : "Pick a goal, generate EQ, and export"
                        }
                      </p>
                    </div>
                    <Switch 
                      checked={isProMode} 
                      onCheckedChange={setIsProMode}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Rail */}
      <section className="py-12 border-t border-border/30">
        <div className="container-full">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <p className="label mb-1">Trending</p>
              <h3>Popular models</h3>
            </div>
            <Link to="/catalog">
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
                View all
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
          
          <div className="flex gap-3 overflow-x-auto pb-4 -mx-6 px-6 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 scrollbar-hide">
            {modelsLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[200px]">
                  <div className="p-4 rounded-lg bg-secondary/30">
                    <Skeleton className="w-10 h-10 rounded-lg mb-3" />
                    <Skeleton className="h-4 w-3/4 mb-1.5" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))
            ) : trendingModels && trendingModels.length > 0 ? (
              trendingModels.map((model) => (
                <Link 
                  key={model.id} 
                  to={`/viewer/${model.id}`}
                  className="flex-shrink-0 w-[200px] group"
                >
                  <div className="p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors h-full">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center mb-3 text-muted-foreground group-hover:text-foreground transition-colors">
                      {getTypeIcon(model.type)}
                    </div>
                    <p className="font-medium text-sm truncate mb-1">{model.full_name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{model.type}</span>
                      {model.price && (
                        <>
                          <span className="opacity-50">·</span>
                          <span>{model.price}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="flex-1 text-center py-8 text-muted-foreground">
                <p className="text-sm">No models available yet</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Community Picks Rail */}
      <section className="py-12 border-t border-border/30">
        <div className="container-full">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <p className="label mb-1">Community</p>
              <h3>Recent tunes</h3>
            </div>
            <Link to="/explore">
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
                Explore all
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
          
          <div className="flex gap-3 overflow-x-auto pb-4 -mx-6 px-6 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 scrollbar-hide">
            {tunesLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[240px]">
                  <div className="p-4 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-2 mb-3">
                      <Skeleton className="w-6 h-6 rounded-full" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))
            ) : communityTunes && communityTunes.length > 0 ? (
              communityTunes.map((tune) => (
                <Link 
                  key={tune.id} 
                  to={`/tune/${tune.id}`}
                  className="flex-shrink-0 w-[240px] group"
                >
                  <div className="p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors h-full">
                    {/* Creator */}
                    <div className="flex items-center gap-2 mb-3">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={tune.owner?.avatar_url || undefined} />
                        <AvatarFallback className="text-[10px] bg-secondary">
                          {tune.owner?.username?.slice(0, 2).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground truncate">
                        @{tune.owner?.username || "unknown"}
                      </span>
                    </div>
                    
                    {/* Tune Info */}
                    <p className="font-medium text-sm truncate mb-1 group-hover:text-primary transition-colors">
                      {tune.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mb-2">
                      {tune.custom_model_name || tune.model_id || "Custom"}
                    </p>
                    
                    {/* Tags */}
                    {tune.goal_tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {tune.goal_tags.slice(0, 2).map((tag) => (
                          <Badge 
                            key={tag} 
                            variant="secondary" 
                            className="text-[10px] px-1.5 py-0"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              ))
            ) : (
              <div className="flex-1 text-center py-8 text-muted-foreground">
                <p className="text-sm">No community tunes yet</p>
                <p className="text-xs mt-1">Be the first to share your EQ preset!</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 mt-auto border-t border-border/30">
        <div className="container-full text-center">
          <p className="text-xs text-muted-foreground">
            © 2025 TuneLink · Not affiliated with any headphone manufacturer
          </p>
        </div>
      </footer>
    </div>
  );
}
