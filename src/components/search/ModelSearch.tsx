import { useState, useCallback, useRef, useEffect, useMemo, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Clock, Headphones, ChevronRight, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useModelSearch, addToRecentModels, type SearchableModel, type SearchResult } from "@/hooks/useModelSearch";
import { useDebouncedValue } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { parseVariants } from "@/lib/variantParser";

interface ModelSearchProps {
  onSelect?: (model: SearchableModel, variantIndex?: number) => void;
  placeholder?: string;
  className?: string;
  size?: "default" | "lg";
  autoFocus?: boolean;
}

export const ModelSearch = memo(function ModelSearch({
  onSelect,
  placeholder = "Search headphones...",
  className,
  size = "default",
  autoFocus = false,
}: ModelSearchProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Debounce search query for performance (250ms)
  const debouncedQuery = useDebouncedValue(query, 250);
  const { results, isLoading, hasQuery, recentModels } = useModelSearch(debouncedQuery, { limit: 15 });

  // Handle keyboard navigation
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleSelect = useCallback((model: SearchableModel, variantIndex?: number) => {
    // Add to recent
    addToRecentModels(model);
    
    // Close popover
    setOpen(false);
    setQuery("");
    setExpandedModel(null);

    if (onSelect) {
      onSelect(model, variantIndex);
    } else {
      // Default: navigate to viewer with model
      const params = new URLSearchParams();
      if (variantIndex !== undefined && variantIndex >= 0) {
        params.set("variant", String(variantIndex));
      }
      const queryString = params.toString();
      navigate(`/viewer/${model.id}${queryString ? `?${queryString}` : ""}`);
    }
  }, [onSelect, navigate]);

  const handleClear = useCallback(() => {
    setQuery("");
    setExpandedModel(null);
    inputRef.current?.focus();
  }, []);

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "iem":
        return "🎧";
      case "headphone":
        return "🎧";
      case "earbud":
        return "🔊";
      default:
        return "🎵";
    }
  };

  const inputSizeClasses = size === "lg" 
    ? "pl-12 pr-10 py-6 text-lg rounded-xl" 
    : "pl-10 pr-8 py-2 text-sm rounded-lg";

  const iconSizeClasses = size === "lg" ? "w-5 h-5" : "w-4 h-4";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className={cn("relative", className)}>
          <Search className={cn(
            "absolute top-1/2 -translate-y-1/2 text-muted-foreground",
            size === "lg" ? "left-4 w-5 h-5" : "left-3 w-4 h-4"
          )} />
          <Input
            ref={inputRef}
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            className={cn(
              "bg-card border-border shadow-sm cursor-text",
              inputSizeClasses
            )}
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "absolute top-1/2 -translate-y-1/2 h-6 w-6",
                size === "lg" ? "right-4" : "right-2"
              )}
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          {isLoading && query.length > 0 && (
            <Loader2 className={cn(
              "absolute top-1/2 -translate-y-1/2 animate-spin text-muted-foreground",
              size === "lg" ? "right-4 w-5 h-5" : "right-2 w-4 h-4"
            )} />
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0 bg-card border-border shadow-xl"
        align="start"
        sideOffset={4}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <Command shouldFilter={false}>
          <CommandList className="max-h-[400px]">
            {/* Recent section - only when no query */}
            {!hasQuery && recentModels.length > 0 && (
              <CommandGroup heading={
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  Recently Viewed
                </span>
              }>
                {results.slice(0, 5).map(({ model }) => (
                  <ModelResultItem
                    key={model.id}
                    model={model}
                    onSelect={handleSelect}
                    expanded={expandedModel === model.id}
                    onToggleExpand={() => setExpandedModel(
                      expandedModel === model.id ? null : model.id
                    )}
                    getTypeIcon={getTypeIcon}
                  />
                ))}
              </CommandGroup>
            )}

            {/* Search results */}
            {hasQuery && (
              <CommandGroup heading={
                <span className="text-xs text-muted-foreground">
                  {results.length} result{results.length !== 1 ? "s" : ""}
                </span>
              }>
                {results.map(({ model, score }) => (
                  <ModelResultItem
                    key={model.id}
                    model={model}
                    score={score}
                    onSelect={handleSelect}
                    expanded={expandedModel === model.id}
                    onToggleExpand={() => setExpandedModel(
                      expandedModel === model.id ? null : model.id
                    )}
                    getTypeIcon={getTypeIcon}
                  />
                ))}
              </CommandGroup>
            )}

            {/* Empty state */}
            {hasQuery && results.length === 0 && !isLoading && (
              <CommandEmpty className="py-6 text-center">
                <Headphones className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No headphones found for "{query}"
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try a different search term
                </p>
              </CommandEmpty>
            )}

            {/* Initial state - no query, no recent */}
            {!hasQuery && recentModels.length === 0 && results.length > 0 && (
              <CommandGroup heading={
                <span className="text-xs text-muted-foreground">
                  Popular Models
                </span>
              }>
                {results.slice(0, 8).map(({ model }) => (
                  <ModelResultItem
                    key={model.id}
                    model={model}
                    onSelect={handleSelect}
                    expanded={expandedModel === model.id}
                    onToggleExpand={() => setExpandedModel(
                      expandedModel === model.id ? null : model.id
                    )}
                    getTypeIcon={getTypeIcon}
                  />
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
});

interface ModelResultItemProps {
  model: SearchableModel;
  score?: number;
  onSelect: (model: SearchableModel, variantIndex?: number) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  getTypeIcon: (type: string) => string;
}

function ModelResultItem({
  model,
  score,
  onSelect,
  expanded,
  onToggleExpand,
  getTypeIcon,
}: ModelResultItemProps) {
  const variantCount = model.fileRefs.length;
  const hasVariants = variantCount > 1;

  return (
    <div className="relative">
      <CommandItem
        value={model.id}
        onSelect={() => {
          if (hasVariants) {
            onToggleExpand();
          } else {
            onSelect(model);
          }
        }}
        className="flex items-center gap-3 px-3 py-2.5 cursor-pointer"
      >
        {/* Left: Icon - fixed width */}
        <span className="text-lg shrink-0 w-6 flex items-center justify-center">
          {getTypeIcon(model.type)}
        </span>
        
        {/* Middle: Text stack - flexible */}
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{model.fullName}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="capitalize">{model.type}</span>
            {model.price && (
              <>
                <span className="opacity-40">·</span>
                <span>{model.price}</span>
              </>
            )}
          </div>
        </div>

        {/* Right: Badge + Chevron - fixed width container */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Circular badge - only show if has variants */}
          {hasVariants && (
            <span className="w-5 h-5 rounded-full bg-muted/80 text-muted-foreground text-[10px] font-medium flex items-center justify-center">
              {variantCount}
            </span>
          )}
          
          {/* Chevron */}
          <ChevronRight className={cn(
            "w-4 h-4 text-muted-foreground transition-transform duration-150",
            hasVariants && expanded && "rotate-90",
            !hasVariants && "opacity-40"
          )} />
        </div>
      </CommandItem>

      {/* Expanded variants with parsed labels */}
      {hasVariants && expanded && (
        <ExpandedVariants
          model={model}
          onSelect={onSelect}
        />
      )}
    </div>
  );
}

// Helper component for expanded variants with parsed labels
function ExpandedVariants({
  model,
  onSelect,
}: {
  model: SearchableModel;
  onSelect: (model: SearchableModel, variantIndex?: number) => void;
}) {
  const parsedVariants = useMemo(
    () => parseVariants(model.fileRefs, model.suffixLabels),
    [model.fileRefs, model.suffixLabels]
  );

  return (
    <div className="pl-10 pb-1 space-y-0.5">
      {parsedVariants.map((variant) => (
        <button
          key={variant.index}
          onClick={() => onSelect(model, variant.index)}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-left rounded-md hover:bg-accent transition-colors"
        >
          <span className="w-4 h-4 flex items-center justify-center text-xs text-muted-foreground">
            {variant.index + 1}
          </span>
          <span className="truncate">{variant.displayLabel}</span>
        </button>
      ))}
    </div>
  );
}
