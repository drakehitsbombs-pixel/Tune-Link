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
import { Skeleton, CatalogCardSkeleton } from "@/components/ui/skeleton";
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
    staleTime: 10 * 60 * 1000, // 10 minutes - extended cache
    gcTime: 30 * 60 * 1000, // 30 minutes garbage collection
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

  // Filter models with debounced search
  const filteredResults = useMemo(() => {
    let filtered = [...models];
    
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
    
    return filtered;
  }, [models, brandFilter, typeFilter, debouncedSearch]);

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
      {/* Header Section */}
      <div className="container-full py-12 sm:py-16">
        <div className="max-w-2xl">
          <h1 className="mb-3">All Models</h1>
          <p className="text-lg text-muted-foreground min-h-[28px]">
            {isLoading ? (
              <Skeleton className="h-5 w-48 inline-block" />
            ) : (
              <>
                <span className="text-foreground font-medium">{models.length.toLocaleString()}</span> headphones and IEMs in the database
              </>
            )}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="container-full pb-8">
        <div className="flex flex-col gap-4">
          {/* Main Search - debounced */}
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

      {/* Dev Panel */}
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

      {/* Results Count - fixed height */}
      <div className="container-full pb-4 min-h-[28px]">
        <p className="text-sm text-muted-foreground">
          {hasActiveFilters ? `${filteredResults.length} results` : ""}
        </p>
      </div>

      {/* Product Grid - Virtualized for large datasets */}
      <div className="container-full pb-16">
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
