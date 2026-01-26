import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, 
  Headphones, 
  Ear, 
  Filter, 
  X, 
  ChevronRight,
  Loader2,
  Database,
  Bug,
  RefreshCw,
  Globe,
  HardDrive
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useIndexMetadata } from "@/hooks/useHeadphoneModels";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { VariantSelectorModal } from "@/components/catalog/VariantSelectorModal";
import { parseVariants } from "@/lib/variantParser";

// Types
interface CatalogModel {
  id: string;
  brand: string;
  model: string;
  displayName: string;
  type: string;
  priceRaw: string | null;
  priceDisplay: string | null;
  priceValue: number | null;
  shopLink: string | null;
  reviewScore: string | null;
  reviewLink: string | null;
  fileRefs: string[];
  suffixLabels: string[];
}

// Virtual list configuration
const ITEMS_PER_PAGE = 50;

// Normalize string for comparison
function normalize(s: string): string {
  return s.trim().toLowerCase();
}

// Parse price for display
function parsePrice(priceRaw: string | null): { priceDisplay: string | null; priceValue: number | null } {
  if (!priceRaw) {
    return { priceDisplay: null, priceValue: null };
  }
  
  const trimmed = priceRaw.trim();
  
  // Check for invalid/placeholder values
  if (trimmed === "" || trimmed.includes("?")) {
    return { priceDisplay: null, priceValue: null };
  }
  
  const invalidPatterns = ["priceless", "n/a", "na", "tba", "tbd", "discontinued", "unknown"];
  if (invalidPatterns.some(p => trimmed.toLowerCase() === p)) {
    return { priceDisplay: null, priceValue: null };
  }
  
  // Check if it starts with $ (valid price format)
  if (trimmed.startsWith("$")) {
    // Extract numeric value: remove $ and commas
    const numericStr = trimmed.replace(/[$,]/g, "");
    const numericValue = parseFloat(numericStr);
    
    if (!isNaN(numericValue) && numericValue > 0) {
      return { priceDisplay: trimmed, priceValue: numericValue };
    }
  }
  
  // Try to parse as plain number
  const numericStr = trimmed.replace(/[,]/g, "");
  const numericValue = parseFloat(numericStr);
  if (!isNaN(numericValue) && numericValue > 0) {
    return { priceDisplay: `$${numericValue.toLocaleString()}`, priceValue: numericValue };
  }
  
  // Invalid price format
  return { priceDisplay: null, priceValue: null };
}

// Fetch ALL models from database
function useAllCatalogModels() {
  return useQuery({
    queryKey: ["catalog-all-models"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("headphone_models")
        .select("*")
        .order("full_name", { ascending: true });
      
      if (error) throw error;
      
      // Transform to CatalogModel with price parsing
      return (data || []).map((row): CatalogModel => {
        const { priceDisplay, priceValue } = parsePrice(row.price);
        
        return {
          id: row.id,
          brand: row.brand_name,
          model: row.model_name,
          displayName: row.full_name,
          type: row.type || "unknown",
          priceRaw: row.price,
          priceDisplay,
          priceValue,
          shopLink: row.shop_link,
          reviewScore: row.review_score,
          reviewLink: row.review_link,
          fileRefs: row.file_refs || [],
          suffixLabels: row.suffix_labels || [],
        };
      });
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Sync mutation with remote toggle
function useSyncSquiglinkWithOptions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (useRemote: boolean) => {
      const { data, error } = await supabase.functions.invoke("sync-squiglink", {
        body: { useRemote }
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalidate queries to refetch fresh data
      queryClient.invalidateQueries({ queryKey: ["catalog-all-models"] });
      queryClient.invalidateQueries({ queryKey: ["headphone-models"] });
      queryClient.invalidateQueries({ queryKey: ["headphone-brands"] });
      queryClient.invalidateQueries({ queryKey: ["index-metadata"] });
    },
  });
}

export default function Catalog() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [variantDialog, setVariantDialog] = useState<CatalogModel | null>(null);
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [lastClickedModel, setLastClickedModel] = useState<CatalogModel | null>(null);
  const [useRemoteSource, setUseRemoteSource] = useState(false);

  // Fetch ALL models (single source of truth)
  const { data: models = [], isLoading, refetch } = useAllCatalogModels();
  const { data: indexMeta } = useIndexMetadata();
  const syncMutation = useSyncSquiglinkWithOptions();

  // Derive unique brands from models (single source of truth)
  const brands = useMemo(() => {
    const uniqueBrands = [...new Set(models.map(m => m.brand))];
    return uniqueBrands.sort((a, b) => a.localeCompare(b));
  }, [models]);

  // Derive unique types from models
  const types = useMemo(() => {
    const uniqueTypes = [...new Set(models.map(m => m.type).filter(t => t && t !== "unknown"))];
    return uniqueTypes.sort();
  }, [models]);

  // Filter models with proper normalization
  const filteredResults = useMemo(() => {
    let filtered = [...models];
    
    // Brand filter (case-insensitive, trimmed)
    if (brandFilter && brandFilter !== "all") {
      const normalizedBrandFilter = normalize(brandFilter);
      filtered = filtered.filter(m => normalize(m.brand) === normalizedBrandFilter);
    }
    
    // Type filter (only filter if user explicitly chose a type)
    if (typeFilter && typeFilter !== "all") {
      const normalizedTypeFilter = normalize(typeFilter);
      filtered = filtered.filter(m => {
        if (!m.type || m.type === "unknown") return false;
        return normalize(m.type) === normalizedTypeFilter;
      });
    }
    
    // Search filter (case-insensitive, matches brand OR model OR displayName)
    if (searchQuery.trim()) {
      const normalizedSearch = normalize(searchQuery);
      filtered = filtered.filter(m => 
        normalize(m.brand).includes(normalizedSearch) ||
        normalize(m.model).includes(normalizedSearch) ||
        normalize(m.displayName).includes(normalizedSearch)
      );
    }
    
    return filtered;
  }, [models, brandFilter, typeFilter, searchQuery]);

  // Debug info for dev panel
  const debugInfo = useMemo(() => {
    if (!showDevPanel) return null;
    
    const modelsWithNullPrice = models.filter(m => m.priceRaw === null).length;
    const first3 = models.slice(0, 3).map(m => ({
      brand: m.brand,
      model: m.model,
      priceRaw: m.priceRaw,
      priceDisplay: m.priceDisplay,
      fileRefsLength: m.fileRefs.length,
    }));
    
    // Parse variants for last clicked model
    let parsedVariants = null;
    if (lastClickedModel && lastClickedModel.fileRefs.length > 1) {
      parsedVariants = parseVariants(lastClickedModel.fileRefs, lastClickedModel.suffixLabels);
    }
    
    return {
      dataSource: useRemoteSource ? "remote" : "local",
      totalModels: models.length,
      uniqueBrands: brands.length,
      modelsWithNullPrice,
      first3,
      lastClickedModel,
      parsedVariants,
    };
  }, [showDevPanel, models, brands, useRemoteSource, lastClickedModel]);

  // Paginate results
  const paginatedResults = useMemo(() => {
    const start = 0;
    const end = page * ITEMS_PER_PAGE;
    return filteredResults.slice(start, end);
  }, [filteredResults, page]);

  const hasMore = paginatedResults.length < filteredResults.length;

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, brandFilter, typeFilter]);

  const handleModelSelect = useCallback((model: CatalogModel) => {
    setLastClickedModel(model);
    if (model.fileRefs.length > 1) {
      setVariantDialog(model);
    } else {
      navigate(`/viewer/${model.id}`);
    }
  }, [navigate]);

  const handleVariantSelect = useCallback((model: CatalogModel, variantIndex: number) => {
    setVariantDialog(null);
    navigate(`/viewer/${model.id}?variant=${variantIndex}`);
  }, [navigate]);

  const handleSync = async () => {
    try {
      await syncMutation.mutateAsync(useRemoteSource);
      toast.success(`Sync completed from ${useRemoteSource ? "remote" : "local"} source!`);
    } catch (error) {
      toast.error("Sync failed");
    }
  };

  const getTypeIcon = (type: string) => {
    if (type === "iem") return <Ear className="w-5 h-5" />;
    return <Headphones className="w-5 h-5" />;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setBrandFilter("all");
    setTypeFilter("all");
  };

  const hasActiveFilters = searchQuery || brandFilter !== "all" || typeFilter !== "all";

  // Check if dev mode
  const isDev = import.meta.env.DEV;

  return (
    <div className="min-h-screen">
      {/* Header Section */}
      <div className="container-full py-12 sm:py-16">
        <div className="max-w-2xl">
          <h1 className="mb-3">All Models</h1>
          <p className="text-lg text-muted-foreground">
            <span className="text-foreground font-medium">{models.length.toLocaleString()}</span> headphones and IEMs in the database
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="container-full pb-8">
        <div className="flex flex-col gap-4">
          {/* Main Search */}
          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search by brand or model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base bg-secondary/30 border-0"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="w-auto min-w-[140px] h-10 bg-transparent border-border/50 hover:border-border">
                <SelectValue placeholder="All Brands" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px] bg-popover">
                <SelectItem value="all">All Brands</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-auto min-w-[120px] h-10 bg-transparent border-border/50 hover:border-border">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="all">All Types</SelectItem>
                {types.map((type) => (
                  <SelectItem key={type} value={type}>{type.toUpperCase()}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
                Clear filters
              </Button>
            )}

            {isDev && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowDevPanel(!showDevPanel)}
                className="ml-auto text-muted-foreground"
              >
                <Bug className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Dev Panel (collapsed by default) */}
      {isDev && showDevPanel && debugInfo && (
        <div className="container-full pb-8">
          <div className="surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-amber-500 flex items-center gap-2">
                <Bug className="w-4 h-4" />
                Debug Panel
              </h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <HardDrive className={cn("w-4 h-4", !useRemoteSource && "text-primary")} />
                  <Switch checked={useRemoteSource} onCheckedChange={setUseRemoteSource} />
                  <Globe className={cn("w-4 h-4", useRemoteSource && "text-primary")} />
                </div>
                <Button size="sm" variant="outline" onClick={handleSync} disabled={syncMutation.isPending}>
                  <RefreshCw className={cn("w-4 h-4 mr-1", syncMutation.isPending && "animate-spin")} />
                  Sync
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div><span className="text-muted-foreground">Source:</span> <span className="font-mono">{debugInfo.dataSource}</span></div>
              <div><span className="text-muted-foreground">Total:</span> <span className="font-mono">{debugInfo.totalModels}</span></div>
              <div><span className="text-muted-foreground">Brands:</span> <span className="font-mono">{debugInfo.uniqueBrands}</span></div>
              <div><span className="text-muted-foreground">Null prices:</span> <span className="font-mono">{debugInfo.modelsWithNullPrice}</span></div>
            </div>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="container-full pb-4">
        <p className="text-sm text-muted-foreground">
          {hasActiveFilters ? `${filteredResults.length} results` : ""}
        </p>
      </div>

      {/* Product Grid */}
      <div className="container-full pb-16">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="p-6 rounded-2xl bg-card/50">
                <Skeleton className="w-12 h-12 rounded-xl mb-4" />
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : paginatedResults.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedResults.map((model) => (
                <button
                  key={model.id}
                  onClick={() => handleModelSelect(model)}
                  className="group text-left p-6 rounded-2xl bg-card/40 hover:bg-card transition-all duration-200 relative"
                >
                  {/* Variants indicator */}
                  {model.fileRefs.length > 1 && (
                    <span className="absolute top-4 right-4 text-xs text-muted-foreground font-medium">
                      {model.fileRefs.length} variants
                    </span>
                  )}

                  {/* Icon */}
                  <div className="w-12 h-12 rounded-xl bg-secondary/50 flex items-center justify-center mb-4 text-muted-foreground group-hover:text-primary transition-colors">
                    {getTypeIcon(model.type)}
                  </div>

                  {/* Name */}
                  <h3 className="font-medium text-foreground mb-1 truncate group-hover:text-primary transition-colors">
                    {model.displayName}
                  </h3>

                  {/* Metadata */}
                  <p className="text-sm text-muted-foreground">
                    <span className="capitalize">{model.type !== "unknown" ? model.type : ""}</span>
                    {model.priceDisplay && (
                      <span className="ml-2 text-muted-foreground/70">{model.priceDisplay}</span>
                    )}
                  </p>
                </button>
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="flex justify-center mt-12">
                <Button variant="outline" size="lg" onClick={() => setPage(p => p + 1)}>
                  Load more
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-24">
            <Headphones className="w-16 h-16 mx-auto mb-6 text-muted-foreground/30" />
            <h3 className="text-xl font-medium mb-2">No models found</h3>
            <p className="text-muted-foreground mb-6">
              {hasActiveFilters ? "Try adjusting your filters" : "Sync the database to load models"}
            </p>
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
            )}
          </div>
        )}
      </div>

      {/* Variant Selection Dialog */}
      {variantDialog && (
        <VariantSelectorModal
          open={!!variantDialog}
          onOpenChange={(open) => !open && setVariantDialog(null)}
          modelId={variantDialog.id}
          modelName={variantDialog.displayName}
          fileRefs={variantDialog.fileRefs}
          suffixLabels={variantDialog.suffixLabels}
          onSelect={(variantIndex) => handleVariantSelect(variantDialog, variantIndex)}
        />
      )}
    </div>
  );
}
