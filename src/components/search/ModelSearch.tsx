import { useState, useCallback, useRef, useEffect, useMemo, memo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Clock, Headphones, ChevronRight, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useModelSearch, addToRecentModels, type SearchableModel } from "@/hooks/useModelSearch";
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
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isMouseDownInsideRef = useRef(false);
  
  // Debounce search query for performance (250ms)
  const debouncedQuery = useDebouncedValue(query, 250);
  const { results, isLoading, hasQuery, recentModels } = useModelSearch(debouncedQuery, { limit: 15 });

  // Handle autofocus
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setExpandedModel(null);
      }
    };

    if (isOpen) {
      // Use mousedown to detect clicks before blur fires
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        setExpandedModel(null);
        inputRef.current?.blur();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSelect = useCallback((model: SearchableModel, variantIndex?: number) => {
    // Add to recent
    addToRecentModels(model);
    
    // Close dropdown
    setIsOpen(false);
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

  const handleClear = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuery("");
    setExpandedModel(null);
    inputRef.current?.focus();
  }, []);

  const handleInputFocus = useCallback(() => {
    setIsOpen(true);
  }, []);

  const handleInputBlur = useCallback(() => {
    // Only close if the mousedown wasn't inside the dropdown
    if (!isMouseDownInsideRef.current) {
      // Small delay to allow click events to complete
      setTimeout(() => {
        if (!isMouseDownInsideRef.current) {
          setIsOpen(false);
          setExpandedModel(null);
        }
      }, 150);
    }
  }, []);

  // Prevent blur from closing dropdown when clicking inside
  const handleDropdownMouseDown = useCallback(() => {
    isMouseDownInsideRef.current = true;
    // Reset after click completes
    setTimeout(() => {
      isMouseDownInsideRef.current = false;
    }, 200);
  }, []);

  const inputSizeClasses = size === "lg" 
    ? "pl-12 pr-10 py-6 text-lg rounded-xl" 
    : "pl-10 pr-8 py-2 text-sm rounded-lg";

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className={cn(
          "absolute top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none",
          size === "lg" ? "left-4 w-5 h-5" : "left-3 w-4 h-4"
        )} />
        <Input
          ref={inputRef}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          className={cn(
            "bg-card border-border cursor-text",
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
            onMouseDown={handleClear}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
        {isLoading && query.length > 0 && (
          <Loader2 className={cn(
            "absolute top-1/2 -translate-y-1/2 animate-spin text-muted-foreground pointer-events-none",
            size === "lg" ? "right-4 w-5 h-5" : "right-2 w-4 h-4"
          )} />
        )}
      </div>

      {/* Dropdown - always mounted, visibility controlled */}
      {isOpen && (
        <div 
          className="absolute top-full left-0 right-0 mt-1 z-50 bg-card border border-border rounded-lg shadow-lg overflow-hidden"
          onMouseDown={handleDropdownMouseDown}
        >
          <Command shouldFilter={false}>
            <CommandList className="max-h-[400px] overflow-y-auto">
              {/* Recent section - only when no query */}
              {!hasQuery && recentModels.length > 0 && (
                <CommandGroup heading={
                  <span className="flex items-center gap-2 text-xs text-muted-foreground px-1">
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
                    />
                  ))}
                </CommandGroup>
              )}

              {/* Search results */}
              {hasQuery && (
                <CommandGroup heading={
                  <span className="text-xs text-muted-foreground px-1">
                    {results.length} result{results.length !== 1 ? "s" : ""}
                  </span>
                }>
                  {results.map(({ model }) => (
                    <ModelResultItem
                      key={model.id}
                      model={model}
                      onSelect={handleSelect}
                      expanded={expandedModel === model.id}
                      onToggleExpand={() => setExpandedModel(
                        expandedModel === model.id ? null : model.id
                      )}
                    />
                  ))}
                </CommandGroup>
              )}

              {/* Empty state */}
              {hasQuery && results.length === 0 && !isLoading && (
                <CommandEmpty className="py-8 text-center">
                  <Headphones className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    No headphones found for "{query}"
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    Try a different search term
                  </p>
                </CommandEmpty>
              )}

              {/* Initial state - no query, no recent */}
              {!hasQuery && recentModels.length === 0 && results.length > 0 && (
                <CommandGroup heading={
                  <span className="text-xs text-muted-foreground px-1">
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
                    />
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </div>
      )}
    </div>
  );
});

interface ModelResultItemProps {
  model: SearchableModel;
  onSelect: (model: SearchableModel, variantIndex?: number) => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

function ModelResultItem({
  model,
  onSelect,
  expanded,
  onToggleExpand,
}: ModelResultItemProps) {
  const variantCount = model.fileRefs.length;
  const hasVariants = variantCount > 1;

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (hasVariants) {
      onToggleExpand();
    } else {
      onSelect(model);
    }
  }, [hasVariants, onToggleExpand, onSelect, model]);

  return (
    <div className="relative">
      <CommandItem
        value={model.id}
        onMouseDown={(e) => e.preventDefault()}
        onSelect={() => {
          if (hasVariants) {
            onToggleExpand();
          } else {
            onSelect(model);
          }
        }}
        className="flex items-center gap-3 px-3 py-3 cursor-pointer data-[selected=true]:bg-accent"
      >
        {/* Left: Icon - fixed width column */}
        <div className="w-8 h-8 shrink-0 rounded-md bg-muted/50 flex items-center justify-center">
          <Headphones className="w-4 h-4 text-muted-foreground" />
        </div>
        
        {/* Middle: Text stack - flexible, truncates */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <p className="text-sm font-medium truncate text-foreground">
            {model.fullName}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="capitalize shrink-0">{model.type}</span>
            <span className="opacity-40">·</span>
            <span className="shrink-0">{model.price || "—"}</span>
          </div>
        </div>

        {/* Right: Badge + Chevron - fixed width column */}
        <div className="w-14 shrink-0 flex items-center justify-end gap-2">
          {/* Circular badge - only show if has variants */}
          {hasVariants && (
            <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center justify-center">
              {variantCount}
            </span>
          )}
          
          {/* Chevron */}
          <ChevronRight className={cn(
            "w-4 h-4 text-muted-foreground/50 transition-transform duration-150",
            hasVariants && expanded && "rotate-90 text-primary"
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
const ExpandedVariants = memo(function ExpandedVariants({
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
    <div className="ml-11 mr-3 mb-2 pl-3 border-l-2 border-border/50 space-y-0.5">
      {parsedVariants.map((variant) => (
        <button
          key={variant.index}
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(model, variant.index);
          }}
          className="w-full flex items-center gap-2 px-2 py-2 text-sm text-left rounded-md hover:bg-accent transition-colors duration-100"
        >
          <span className="w-5 h-5 rounded-full bg-muted/60 flex items-center justify-center text-[10px] font-medium text-muted-foreground shrink-0">
            {variant.index + 1}
          </span>
          <span className="truncate text-foreground/80">{variant.displayLabel}</span>
        </button>
      ))}
    </div>
  );
});
