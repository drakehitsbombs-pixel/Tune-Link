import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, 
  Headphones, 
  Ear, 
  X, 
  Bug,
  RefreshCw,
  Globe,
  HardDrive
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
import { useDebouncedValue } from "@/hooks/useDebounce";
import { VirtualizedModelGrid } from "@/components/catalog/VirtualizedModelGrid";
import { perfTracker } from "@/components/dev/PerformanceMetrics";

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
  
  if (trimmed === "" || trimmed.includes("?")) {
    return { priceDisplay: null, priceValue: null };
  }
  
  const invalidPatterns = ["priceless", "n/a", "na", "tba", "tbd", "discontinued", "unknown"];
  if (invalidPatterns.some(p => trimmed.toLowerCase() === p)) {
    return { priceDisplay: null, priceValue: null };
  }
  
  if (trimmed.startsWith("$")) {
    const numericStr = trimmed.replace(/[$,]/g, "");
    const numericValue = parseFloat(numericStr);
    
    if (!isNaN(numericValue) && numericValue > 0) {
      return { priceDisplay: trimmed, priceValue: numericValue };
    }
  }
  
  const numericStr = trimmed.replace(/[,]/g, "");
  const numericValue = parseFloat(numericStr);
  if (!isNaN(numericValue) && numericValue > 0) {
    return { priceDisplay: `$${numericValue.toLocaleString()}`, priceValue: numericValue };
  }
  
  return { priceDisplay: null, priceValue: null };
}

// Fetch ALL models from database with extended cache
function useAllCatalogModels() {
  return useQuery({
    queryKey: ["catalog-all-models"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("headphone_models")
        .select("*")
        .order("full_name", { ascending: true });
      
      if (error) throw error;
      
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
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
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
  const [variantDialog, setVariantDialog] = useState<CatalogModel | null>(null);
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [lastClickedModel, setLastClickedModel] = useState<CatalogModel | null>(null);
  const [useRemoteSource, setUseRemoteSource] = useState(false);

  // Debounce search input for performance
  const debouncedSearch = useDebouncedValue(searchQuery, 200);

  // Fetch ALL models
  const { data: models = [], isLoading, refetch } = useAllCatalogModels();
  const { data: indexMeta } = useIndexMetadata();
  const syncMutation = useSyncSquiglinkWithOptions();

  // Derive unique brands from models
  const brands = useMemo(() => {
    const uniqueBrands = [...new Set(models.map(m => m.brand))];
    return uniqueBrands.sort((a, b) => a.localeCompare(b));
  }, [models]);

  // Derive unique types from models
  const types = useMemo(() => {
    const uniqueTypes = [...new Set(models.map(m => m.type).filter(t => t && t !== "unknown"))];
    return uniqueTypes.sort();
  }, [models]);

  // Filter models with debounced search - with performance tracking
  const filteredResults = useMemo(() => {
    const start = performance.now();
    
    let filtered = models;
    
    if (brandFilter && brandFilter !== "all") {
      const normalizedBrandFilter = normalize(brandFilter);
      filtered = filtered.filter(m => normalize(m.brand) === normalizedBrandFilter);
    }
    
    if (typeFilter && typeFilter !== "all") {
      const normalizedTypeFilter = normalize(typeFilter);
      filtered = filtered.filter(m => {
        if (!m.type || m.type === "unknown") return false;
        return normalize(m.type) === normalizedTypeFilter;
      });
    }
    
    if (debouncedSearch.trim()) {
      const normalizedSearch = normalize(debouncedSearch);
      filtered = filtered.filter(m => 
        normalize(m.brand).includes(normalizedSearch) ||
        normalize(m.model).includes(normalizedSearch) ||
        normalize(m.displayName).includes(normalizedSearch)
      );
    }
    
    const end = performance.now();
    perfTracker.recordFilterTime(end - start);
    
    return filtered;
  }, [models, brandFilter, typeFilter, debouncedSearch]);

  // Track models loaded
  useEffect(() => {
    if (models.length > 0) {
      perfTracker.recordModelsLoaded(models.length);
    }
  }, [models.length]);

  // Debug info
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

  const clearFilters = () => {
    setSearchQuery("");
    setBrandFilter("all");
    setTypeFilter("all");
  };

  const hasActiveFilters = searchQuery || brandFilter !== "all" || typeFilter !== "all";
  const isDev = import.meta.env.DEV;

  return (
    <div className="min-h-screen">
      {/* Header Section - more whitespace */}
      <div className="container-full py-16 sm:py-20">
        <p className="label mb-3">Catalog</p>
        <h1 className="mb-4">All Models</h1>
        <p className="text-lg text-muted-foreground min-h-[28px]">
          {isLoading ? (
            <Skeleton className="h-5 w-48 inline-block" />
          ) : (
            <>
              <span className="text-foreground">{models.length.toLocaleString()}</span> headphones and IEMs
            </>
          )}
        </p>
      </div>

      {/* Search & Filters - cleaner */}
      <div className="container-full pb-10">
        <div className="flex flex-col gap-4">
          {/* Main Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by brand or model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-11 h-11"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="w-auto min-w-[130px] h-9 bg-secondary border-0 text-sm">
                <SelectValue placeholder="All Brands" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                <SelectItem value="all">All Brands</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-auto min-w-[110px] h-9 bg-secondary border-0 text-sm">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {types.map((type) => (
                  <SelectItem key={type} value={type}>{type.toUpperCase()}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                Clear
              </Button>
            )}

            {isDev && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowDevPanel(!showDevPanel)}
                className="ml-auto"
              >
                <Bug className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Dev Panel */}
      {isDev && showDevPanel && debugInfo && (
        <div className="container-full pb-8">
          <div className="p-5 rounded-lg bg-secondary/50 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-primary flex items-center gap-2">
                <Bug className="w-3.5 h-3.5" />
                Debug Panel
              </p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs">
                  <HardDrive className={cn("w-3.5 h-3.5", !useRemoteSource && "text-primary")} />
                  <Switch checked={useRemoteSource} onCheckedChange={setUseRemoteSource} />
                  <Globe className={cn("w-3.5 h-3.5", useRemoteSource && "text-primary")} />
                </div>
                <Button size="sm" variant="outline" onClick={handleSync} disabled={syncMutation.isPending}>
                  <RefreshCw className={cn("w-3.5 h-3.5 mr-1", syncMutation.isPending && "animate-spin")} />
                  Sync
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4 text-xs">
              <div><span className="text-muted-foreground">Source:</span> <span className="font-mono">{debugInfo.dataSource}</span></div>
              <div><span className="text-muted-foreground">Total:</span> <span className="font-mono">{debugInfo.totalModels}</span></div>
              <div><span className="text-muted-foreground">Brands:</span> <span className="font-mono">{debugInfo.uniqueBrands}</span></div>
              <div><span className="text-muted-foreground">Null prices:</span> <span className="font-mono">{debugInfo.modelsWithNullPrice}</span></div>
            </div>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="container-full pb-4 min-h-[24px]">
        <p className="text-xs text-muted-foreground">
          {hasActiveFilters ? `${filteredResults.length} results` : ""}
        </p>
      </div>

      {/* Product Grid */}
      <div className="container-full pb-20">
        <VirtualizedModelGrid
          models={filteredResults}
          isLoading={isLoading}
          onModelSelect={handleModelSelect}
        />
      </div>

      {/* Variant Selector Modal */}
      {variantDialog && (
        <VariantSelectorModal
          modelId={variantDialog.id}
          modelName={variantDialog.displayName}
          fileRefs={variantDialog.fileRefs}
          suffixLabels={variantDialog.suffixLabels}
          open={!!variantDialog}
          onOpenChange={(open) => !open && setVariantDialog(null)}
          onSelect={(idx) => handleVariantSelect(variantDialog, idx)}
          isProMode={false}
        />
      )}
    </div>
  );
}
