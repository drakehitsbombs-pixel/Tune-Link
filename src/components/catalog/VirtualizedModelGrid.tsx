import { useRef, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Headphones, Ear } from 'lucide-react';
import { CatalogCardSkeleton } from '@/components/ui/skeleton';

interface CatalogModel {
  id: string;
  brand: string;
  model: string;
  displayName: string;
  type: string;
  priceDisplay: string | null;
  fileRefs: string[];
}

interface VirtualizedModelGridProps {
  models: CatalogModel[];
  isLoading: boolean;
  onModelSelect: (model: CatalogModel) => void;
}

// Grid configuration based on viewport
const COLUMNS = {
  sm: 1,
  md: 2,
  lg: 3,
  xl: 4,
};

const ROW_HEIGHT = 140; // Approximate height of each card
const GAP = 16;

export function VirtualizedModelGrid({ models, isLoading, onModelSelect }: VirtualizedModelGridProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  // Determine columns based on container width
  const getColumns = () => {
    if (typeof window === 'undefined') return COLUMNS.md;
    const width = window.innerWidth;
    if (width >= 1280) return COLUMNS.xl;
    if (width >= 1024) return COLUMNS.lg;
    if (width >= 640) return COLUMNS.md;
    return COLUMNS.sm;
  };

  const columns = useMemo(() => getColumns(), []);
  const rowCount = Math.ceil(models.length / columns);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT + GAP,
    overscan: 5,
  });

  const getTypeIcon = (type: string) => {
    if (type === 'iem') return <Ear className="w-5 h-5" />;
    return <Headphones className="w-5 h-5" />;
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <CatalogCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="text-center py-16">
        <Headphones className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <p className="text-lg text-muted-foreground">No models found</p>
        <p className="text-sm text-muted-foreground/70">Try adjusting your search or filters</p>
      </div>
    );
  }

  // For smaller datasets, use simple grid (avoids virtualization overhead)
  if (models.length <= 50) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            onSelect={onModelSelect}
            getTypeIcon={getTypeIcon}
          />
        ))}
      </div>
    );
  }

  // Virtualized grid for large datasets
  return (
    <div
      ref={parentRef}
      className="h-[70vh] overflow-auto"
      style={{ contain: 'strict' }}
    >
      <div
        className="relative w-full"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const startIndex = virtualRow.index * columns;
          const rowModels = models.slice(startIndex, startIndex + columns);

          return (
            <div
              key={virtualRow.key}
              className="absolute top-0 left-0 w-full grid gap-4"
              style={{
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {rowModels.map((model) => (
                <ModelCard
                  key={model.id}
                  model={model}
                  onSelect={onModelSelect}
                  getTypeIcon={getTypeIcon}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ModelCardProps {
  model: CatalogModel;
  onSelect: (model: CatalogModel) => void;
  getTypeIcon: (type: string) => React.ReactNode;
}

function ModelCard({ model, onSelect, getTypeIcon }: ModelCardProps) {
  return (
    <button
      onClick={() => onSelect(model)}
      className="group text-left p-6 rounded-2xl bg-card/40 card-hover relative min-h-[120px]"
    >
      {/* Variants indicator - reserved space to prevent layout shift */}
      <span className="absolute top-4 right-4 text-xs text-muted-foreground font-medium min-w-[60px] text-right">
        {model.fileRefs.length > 1 ? `${model.fileRefs.length} variants` : '\u00A0'}
      </span>

      {/* Icon */}
      <div className="w-12 h-12 rounded-xl bg-secondary/50 flex items-center justify-center mb-4 text-muted-foreground group-hover:text-primary transition-colors">
        {getTypeIcon(model.type)}
      </div>

      {/* Name - fixed height to prevent shift */}
      <h3 className="font-medium text-foreground mb-1 truncate group-hover:text-primary transition-colors leading-6 min-h-[24px]">
        {model.displayName}
      </h3>

      {/* Metadata - fixed height */}
      <p className="text-sm text-muted-foreground min-h-[20px]">
        <span className="capitalize">{model.type !== 'unknown' ? model.type : '\u00A0'}</span>
        {model.priceDisplay && (
          <span className="ml-2 text-muted-foreground/70">{model.priceDisplay}</span>
        )}
      </p>
    </button>
  );
}
