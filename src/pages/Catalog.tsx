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
    <div className="container-wide py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-display text-3xl font-bold">All Models</h1>
          {isDev && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShowDevPanel(!showDevPanel)}
              className="text-muted-foreground"
            >
              <Bug className="w-4 h-4 mr-1" />
              Dev
            </Button>
          )}
        </div>
        <p className="text-muted-foreground">
          <Database className="w-4 h-4 inline mr-1" />
          <span className="font-medium">{models.length.toLocaleString()}</span> models in database
        </p>
      </div>

      {/* Dev Panel */}
      {isDev && showDevPanel && debugInfo && (
        <Card className="mb-6 border-amber-500/50 bg-amber-500/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-amber-500 flex items-center gap-2">
                <Bug className="w-4 h-4" />
                Debug Panel
              </h3>
              <div className="flex items-center gap-4">
                {/* Remote Source Toggle */}
                <div className="flex items-center gap-2">
                  <HardDrive className={cn("w-4 h-4", !useRemoteSource && "text-primary")} />
                  <Switch
                    checked={useRemoteSource}
                    onCheckedChange={setUseRemoteSource}
                    id="remote-toggle"
                  />
                  <Globe className={cn("w-4 h-4", useRemoteSource && "text-primary")} />
                  <Label htmlFor="remote-toggle" className="text-xs">
                    {useRemoteSource ? "Remote" : "Local"}
                  </Label>
                </div>
                
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={handleSync}
                  disabled={syncMutation.isPending || indexMeta?.sync_status === "syncing"}
                >
                  {syncMutation.isPending || indexMeta?.sync_status === "syncing" ? (
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-1" />
                  )}
                  Sync Now
                </Button>
              </div>
            </div>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
              <div>
                <p className="text-muted-foreground">Data Source</p>
                <p className="font-mono font-bold text-lg flex items-center gap-1">
                  {debugInfo.dataSource === "remote" ? (
                    <><Globe className="w-4 h-4" /> Remote</>
                  ) : (
                    <><HardDrive className="w-4 h-4" /> Local</>
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Models Loaded</p>
                <p className="font-mono font-bold text-lg">{debugInfo.totalModels.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Unique Brands</p>
                <p className="font-mono font-bold text-lg">{debugInfo.uniqueBrands}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Models with NULL priceRaw</p>
                <p className="font-mono font-bold text-lg">{debugInfo.modelsWithNullPrice}</p>
              </div>
            </div>

            {/* First 3 Records */}
            <div className="mb-4">
              <p className="text-muted-foreground text-sm mb-2">First 3 Records:</p>
              <div className="bg-background/50 rounded-md p-3 overflow-x-auto">
                <table className="text-xs font-mono w-full">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left pr-4">Brand</th>
                      <th className="text-left pr-4">Model</th>
                      <th className="text-left pr-4">priceRaw</th>
                      <th className="text-left pr-4">priceDisplay</th>
                      <th className="text-left">fileRefs.length</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debugInfo.first3.map((r, i) => (
                      <tr key={i}>
                        <td className="pr-4 py-1">{r.brand}</td>
                        <td className="pr-4 py-1">{r.model}</td>
                        <td className="pr-4 py-1 text-amber-400">{r.priceRaw ?? "(null)"}</td>
                        <td className="pr-4 py-1 text-green-400">{r.priceDisplay ?? "(null)"}</td>
                        <td className="py-1">{r.fileRefsLength}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected Model Info */}
            {debugInfo.lastClickedModel && (
              <div className="p-3 rounded-md bg-primary/10 border border-primary/30">
                <p className="text-sm font-medium text-primary mb-2">Last Clicked Model:</p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">ID:</span>
                    <code className="ml-1 bg-secondary px-1 rounded text-[10px]">{debugInfo.lastClickedModel.id.slice(0, 8)}...</code>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Brand:</span>
                    <span className="ml-1">{debugInfo.lastClickedModel.brand}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Model:</span>
                    <span className="ml-1">{debugInfo.lastClickedModel.model}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Variants:</span>
                    <span className="ml-1 font-bold text-primary">{debugInfo.lastClickedModel.fileRefs.length}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">priceRaw:</span>
                    <span className="ml-1 text-amber-400">{debugInfo.lastClickedModel.priceRaw || "(null)"}</span>
                  </div>
                </div>
                
                {/* Parsed variants info */}
                {debugInfo.parsedVariants && debugInfo.parsedVariants.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-primary/20">
                    <p className="text-xs text-muted-foreground mb-2">Parsed Variants (first 5):</p>
                    <div className="space-y-1">
                      {debugInfo.parsedVariants.slice(0, 5).map((v, i) => (
                        <div key={i} className="text-[10px] font-mono bg-background/30 px-2 py-1 rounded">
                          <span className="text-muted-foreground">#{v.index + 1}</span>
                          <span className="ml-2 text-green-400">{v.displayLabel}</span>
                          {v.firmware && <span className="ml-2 text-blue-400">FW:{v.firmware}</span>}
                          {v.volume !== null && <span className="ml-2 text-amber-400">Vol:{v.volume}%</span>}
                          {v.accommodation && <span className="ml-2 text-purple-400">{v.accommodation.category}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {indexMeta?.sync_error && (
              <p className="text-xs text-red-400 mt-2">Error: {indexMeta.sync_error}</p>
            )}
            {indexMeta?.last_synced_at && (
              <p className="text-xs text-muted-foreground mt-2">
                Last synced: {new Date(indexMeta.last_synced_at).toLocaleString()}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by brand or model..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
              onClick={() => setSearchQuery("")}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Brand Filter - derived from models */}
        <Select value={brandFilter} onValueChange={setBrandFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="All Brands" />
          </SelectTrigger>
          <SelectContent className="max-h-[300px]">
            <SelectItem value="all">All Brands ({brands.length})</SelectItem>
            {brands.map((brand) => (
              <SelectItem key={brand} value={brand}>
                {brand}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Type Filter */}
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[150px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {types.map((type) => (
              <SelectItem key={type} value={type}>
                {type.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          Showing {paginatedResults.length} of {filteredResults.length} models
          {hasActiveFilters && " (filtered)"}
        </p>
      </div>

      {/* Model Grid */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Card key={i} className="glass-card">
              <CardContent className="p-4 flex items-center gap-4">
                <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : paginatedResults.length > 0 ? (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedResults.map((model) => (
              <Card
                key={model.id}
                className="glass-card card-interactive cursor-pointer group relative"
                onClick={() => handleModelSelect(model)}
              >
                {/* Variants Badge - Top Right */}
                {model.fileRefs.length > 1 && (
                  <div className="absolute top-3 right-3 z-10 flex items-center justify-center min-w-[28px] h-[28px] px-2 rounded-full text-xs font-semibold bg-neutral-800/90 text-white border border-neutral-700">
                    {model.fileRefs.length}
                  </div>
                )}
                
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0 text-muted-foreground group-hover:text-foreground transition-colors">
                    {getTypeIcon(model.type)}
                  </div>
                  <div className="min-w-0 flex-1 pr-6">
                    <p className="font-medium truncate">{model.displayName}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{model.type !== "unknown" ? model.type : "—"}</span>
                      <span>•</span>
                      <span>{model.priceDisplay || "—"}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-50 group-hover:opacity-100 transition-opacity shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Load More */}
          {hasMore && (
            <div className="flex justify-center mt-8">
              <Button
                variant="outline"
                onClick={() => setPage(p => p + 1)}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Load More ({filteredResults.length - paginatedResults.length} remaining)
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16">
          <Headphones className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="font-medium mb-2">No models found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {hasActiveFilters 
              ? "Try adjusting your filters or search term"
              : "No models in the database. Click 'Dev' then 'Sync Now' to load models."}
          </p>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      )}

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
