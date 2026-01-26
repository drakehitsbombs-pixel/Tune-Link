import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  RefreshCw
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useModelSearch, type SearchableModel } from "@/hooks/useModelSearch";
import { useHeadphoneBrands, useHeadphoneModelCount, useIndexMetadata, useSyncSquiglink } from "@/hooks/useHeadphoneModels";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Virtual list configuration
const ITEMS_PER_PAGE = 50;

export default function Catalog() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [variantDialog, setVariantDialog] = useState<SearchableModel | null>(null);
  const [showDevPanel, setShowDevPanel] = useState(false);

  // Fetch brands for filter dropdown
  const { data: brands, isLoading: brandsLoading } = useHeadphoneBrands();
  const { data: totalCount } = useHeadphoneModelCount();
  const { data: indexMeta } = useIndexMetadata();
  const syncMutation = useSyncSquiglink();

  // Use model search with higher limit
  const { results, isLoading, totalModels } = useModelSearch(searchQuery, { limit: 2000 });

  // Filter results by brand and type
  const filteredResults = useMemo(() => {
    let filtered = results.map(r => r.model);
    
    if (brandFilter && brandFilter !== "all") {
      filtered = filtered.filter(m => m.brandName === brandFilter);
    }
    
    if (typeFilter && typeFilter !== "all") {
      filtered = filtered.filter(m => m.type === typeFilter);
    }
    
    return filtered;
  }, [results, brandFilter, typeFilter]);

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

  const handleModelSelect = useCallback((model: SearchableModel) => {
    if (model.fileRefs.length > 1) {
      setVariantDialog(model);
    } else {
      navigate(`/viewer/${model.id}`);
    }
  }, [navigate]);

  const handleVariantSelect = useCallback((model: SearchableModel, variantIndex: number) => {
    setVariantDialog(null);
    navigate(`/viewer/${model.id}?variant=${variantIndex}`);
  }, [navigate]);

  const handleSync = async () => {
    try {
      await syncMutation.mutateAsync();
      toast.success("Sync completed!");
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
          <span className="font-medium">{totalCount?.toLocaleString() || "..."}</span> models in database
        </p>
      </div>

      {/* Dev Panel */}
      {isDev && showDevPanel && (
        <Card className="mb-6 border-amber-500/50 bg-amber-500/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-amber-500 flex items-center gap-2">
                <Bug className="w-4 h-4" />
                Debug Info
              </h3>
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
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Total in DB</p>
                <p className="font-mono font-bold">{totalCount?.toLocaleString() || "0"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Brands</p>
                <p className="font-mono font-bold">{brands?.length || 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Search Results</p>
                <p className="font-mono font-bold">{results.length}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Filtered</p>
                <p className="font-mono font-bold">{filteredResults.length}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Sync Status</p>
                <p className={cn(
                  "font-mono font-bold",
                  indexMeta?.sync_status === "syncing" && "text-amber-500",
                  indexMeta?.sync_status === "error" && "text-red-500",
                  indexMeta?.sync_status === "idle" && "text-green-500"
                )}>
                  {indexMeta?.sync_status || "unknown"}
                </p>
              </div>
            </div>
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

        {/* Brand Filter */}
        <Select value={brandFilter} onValueChange={setBrandFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="All Brands" />
          </SelectTrigger>
          <SelectContent className="max-h-[300px]">
            <SelectItem value="all">All Brands</SelectItem>
            {brands?.map((brand) => (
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
            <SelectItem value="iem">IEM</SelectItem>
            <SelectItem value="headphone">Headphone</SelectItem>
            <SelectItem value="earbud">Earbud</SelectItem>
            <SelectItem value="tws">TWS</SelectItem>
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
                className="glass-card card-interactive cursor-pointer group"
                onClick={() => handleModelSelect(model)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0 text-muted-foreground group-hover:text-foreground transition-colors">
                    {getTypeIcon(model.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{model.fullName}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="capitalize">{model.type}</span>
                      {model.price && (
                        <>
                          <span>•</span>
                          <span>{model.price}</span>
                        </>
                      )}
                      {model.fileRefs.length > 1 && (
                        <>
                          <span>•</span>
                          <Badge variant="secondary" className="text-[10px] px-1 py-0">
                            {model.fileRefs.length} variants
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-50 group-hover:opacity-100 transition-opacity" />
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
      <Dialog open={!!variantDialog} onOpenChange={() => setVariantDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Variant</DialogTitle>
          </DialogHeader>
          {variantDialog && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-4">
                {variantDialog.fullName} has {variantDialog.fileRefs.length} measurement variants:
              </p>
              <ScrollArea className="max-h-[300px]">
                <div className="space-y-2">
                  {variantDialog.fileRefs.map((fileRef, idx) => {
                    const label = variantDialog.suffixLabels[idx] || fileRef;
                    return (
                      <Button
                        key={idx}
                        variant="outline"
                        className="w-full justify-start h-auto py-3"
                        onClick={() => handleVariantSelect(variantDialog, idx)}
                      >
                        <span className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs mr-3">
                          {idx + 1}
                        </span>
                        <span className="truncate">{label || `Variant ${idx + 1}`}</span>
                      </Button>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
