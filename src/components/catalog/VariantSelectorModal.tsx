import { useState, useMemo, useEffect, useCallback } from "react";
import { Search, ChevronDown, ChevronRight, Cpu, Music, Volume2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  parseVariants,
  groupVariants,
  findDefaultVariant,
  hasMultipleFirmwares,
  getRememberedVariant,
  setRememberedVariant,
  searchVariants,
  type ParsedVariant,
  type VariantGroup,
} from "@/lib/variantParser";
import { cn } from "@/lib/utils";

interface VariantSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelId: string;
  modelName: string;
  fileRefs: string[];
  suffixLabels: string[];
  onSelect: (variantIndex: number) => void;
  isProMode?: boolean;
}

export function VariantSelectorModal({
  open,
  onOpenChange,
  modelId,
  modelName,
  fileRefs,
  suffixLabels,
  onSelect,
  isProMode = false,
}: VariantSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [showProFeatures, setShowProFeatures] = useState(isProMode);

  // Parse variants
  const variants = useMemo(
    () => parseVariants(fileRefs, suffixLabels),
    [fileRefs, suffixLabels]
  );

  // Group variants
  const groups = useMemo(() => groupVariants(variants), [variants]);

  // Search-filtered variants and groups
  const filteredVariants = useMemo(
    () => searchVariants(variants, searchQuery),
    [variants, searchQuery]
  );

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;

    // Filter groups to only include variants matching search
    const filteredSet = new Set(filteredVariants.map((v) => v.index));

    return groups
      .map((group) => ({
        ...group,
        variants: group.variants.filter((v) => filteredSet.has(v.index)),
      }))
      .filter((g) => g.variants.length > 0);
  }, [groups, filteredVariants, searchQuery]);

  // Check if we have multiple firmwares (affects Simple mode behavior)
  const multipleFirmwares = useMemo(
    () => hasMultipleFirmwares(variants),
    [variants]
  );

  // Find default variant
  const defaultVariantIndex = useMemo(() => {
    // Check for remembered selection first
    const remembered = getRememberedVariant(modelId);
    if (remembered !== null && remembered < variants.length) {
      return remembered;
    }
    return findDefaultVariant(variants);
  }, [modelId, variants]);

  // Auto-select in Simple mode when only one firmware
  useEffect(() => {
    if (open && !showProFeatures && !multipleFirmwares && variants.length > 1) {
      // Auto-select default variant without showing modal
      handleSelect(defaultVariantIndex);
    }
  }, [open, showProFeatures, multipleFirmwares, variants.length]);

  // Expand first group by default
  useEffect(() => {
    if (groups.length > 0 && expandedGroups.size === 0) {
      setExpandedGroups(new Set([groups[0].key]));
    }
  }, [groups]);

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const handleSelect = useCallback(
    (variantIndex: number) => {
      setRememberedVariant(modelId, variantIndex);
      onSelect(variantIndex);
      onOpenChange(false);
    },
    [modelId, onSelect, onOpenChange]
  );

  // In Simple mode with multiple firmwares, still show modal
  // but with simplified UI
  const shouldShowSimplified = !showProFeatures && !multipleFirmwares;

  // Don't render modal if auto-selecting
  if (shouldShowSimplified && open) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-lg">Select Variant</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {modelName} • {variants.length} measurement variants
          </DialogDescription>
        </DialogHeader>

        {/* Pro mode toggle + Search */}
        <div className="space-y-3 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch
                id="pro-mode"
                checked={showProFeatures}
                onCheckedChange={setShowProFeatures}
                className="scale-90"
              />
              <Label htmlFor="pro-mode" className="text-xs text-muted-foreground">
                Pro mode
              </Label>
            </div>
            {showProFeatures && (
              <Badge variant="outline" className="text-[10px]">
                {filteredVariants.length} of {variants.length}
              </Badge>
            )}
          </div>

          {showProFeatures && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search variants (firmware, volume, etc.)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
          )}
        </div>

        {/* Grouped variant list */}
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-3 pb-4">
            {filteredGroups.map((group) => (
              <VariantGroupSection
                key={group.key}
                group={group}
                expanded={expandedGroups.has(group.key) || filteredGroups.length === 1}
                onToggle={() => toggleGroup(group.key)}
                onSelect={handleSelect}
                defaultIndex={defaultVariantIndex}
                showProFeatures={showProFeatures}
              />
            ))}

            {filteredGroups.length === 0 && searchQuery && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No variants match "{searchQuery}"
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// Group section component
function VariantGroupSection({
  group,
  expanded,
  onToggle,
  onSelect,
  defaultIndex,
  showProFeatures,
}: {
  group: VariantGroup;
  expanded: boolean;
  onToggle: () => void;
  onSelect: (index: number) => void;
  defaultIndex: number;
  showProFeatures: boolean;
}) {
  const GroupIcon = group.type === "firmware" ? Cpu : group.type === "accommodation" ? Music : Volume2;

  // If only one group, don't show collapsible header
  const showHeader = showProFeatures;

  if (!showHeader) {
    return (
      <div className="space-y-1.5">
        {group.variants.map((variant) => (
          <VariantButton
            key={variant.index}
            variant={variant}
            onSelect={onSelect}
            isDefault={variant.index === defaultIndex}
          />
        ))}
      </div>
    );
  }

  return (
    <Collapsible open={expanded} onOpenChange={onToggle}>
      <CollapsibleTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-2 w-full px-3 py-2 rounded-lg",
            "bg-secondary/50 hover:bg-secondary transition-colors",
            "text-left text-sm font-medium"
          )}
        >
          <GroupIcon className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1">{group.label}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5">
            {group.variants.length}
          </Badge>
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-1.5">
        <div className="space-y-1.5 pl-2">
          {group.variants.map((variant) => (
            <VariantButton
              key={variant.index}
              variant={variant}
              onSelect={onSelect}
              isDefault={variant.index === defaultIndex}
            />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

// Individual variant button
function VariantButton({
  variant,
  onSelect,
  isDefault,
}: {
  variant: ParsedVariant;
  onSelect: (index: number) => void;
  isDefault: boolean;
}) {
  return (
    <Button
      variant={isDefault ? "secondary" : "ghost"}
      className={cn(
        "w-full justify-start h-auto py-2.5 px-3",
        "text-left font-normal",
        isDefault && "ring-1 ring-primary/30 bg-primary/5"
      )}
      onClick={() => onSelect(variant.index)}
    >
      <div className="flex items-center gap-3 w-full min-w-0">
        <span
          className={cn(
            "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs",
            isDefault
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground"
          )}
        >
          {variant.index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="truncate text-sm">{variant.displayLabel}</div>
          {variant.suffix && variant.displayLabel !== variant.suffix && (
            <div className="text-[10px] text-muted-foreground/70 truncate mt-0.5">
              {variant.suffix}
            </div>
          )}
        </div>
        {isDefault && (
          <Badge variant="outline" className="text-[10px] flex-shrink-0">
            Recommended
          </Badge>
        )}
      </div>
    </Button>
  );
}

export default VariantSelectorModal;
